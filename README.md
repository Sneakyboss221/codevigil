<div align="center">

# codevigil

`PR / Diff  ──►  [ Static Analysis · Code Graph · Memory ]  ──►  Multi-Agent LLM Review  ──►  Inline Findings`

**Multi-agent AI code reviewer with 19 static analysis plugins, persistent review memory, and issue triage.**
*Runs as a GitHub Action, local CLI, or self-hosted server/worker stack with a React dashboard.*

[![CI](https://github.com/Sneakyboss221/codevigil/actions/workflows/ci.yml/badge.svg)](https://github.com/Sneakyboss221/codevigil/actions/workflows/ci.yml)
[![Node >=22.22.2](https://img.shields.io/badge/Node-%3E%3D22.22.2-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![pnpm 12.30.1](https://img.shields.io/badge/pnpm-12.30.1-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

</div>

---

## Why codevigil?

Single-prompt PR bots skim a diff in isolation. They miss cross-file blast radius, re-report issues a team already dismissed, and waste tokens flagging syntax problems a linter catches deterministically in milliseconds.

**codevigil** pairs deterministic analysis with structured multi-agent review:
- **19 static analysis plugins run first** (`semgrep`, `trivy`, `gitleaks`, `ruff`, `clippy`, `golangci-lint`, `bandit`, `zizmor`, and more) — LLM passes focus on logic, architecture, and security context instead of linting.
- **Persistent review memory** (SQLite + FTS5 in CLI/Action, PostgreSQL in server) remembers prior observations across runs with privacy stripping before storage.
- **Suggestion verification** checks security fix proposals against known unsafe patterns before posting them.
- **One review engine, three runtimes** — GitHub Action, local CLI (GitHub PRs, GitLab MRs, git hooks), and a self-hosted Hono + BullMQ server with a React dashboard.

---

## What It Ships

| Area | Details |
| --- | --- |
| **Review Modes** | `simple`, `workflow`, `consensus`, `diagnostic`, `fan-out`, and `hybrid-4r` (pinned multi-lens fan-out). |
| **Static Analysis Registry** | 19 auto-detected plugins under `packages/core/src/tools/plugins/` with explicit `enabled-tools` / `disabled-tools` overrides. |
| **Code Graph & Blast Radius** | Tree-sitter WASM + SCIP indexers build `graph.json` so agents see direct importers, imports, and affected symbols. |
| **Review Memory** | Keyword search (FTS5 / Postgres tsvector) plus optional semantic search via any OpenAI-compatible `/v1/embeddings` API. |
| **Provider Support** | `gateway` (`mcp-llm-bridge`), `openai-compatible` (Groq, OpenRouter, LM Studio, vLLM, etc.), `cli-bridge` (local coding CLIs), and `ollama`. |
| **Issue Triage** | `codevigil-triage-engine` manages triage queues, GitHub/GitLab issue adapters, and a local approval UI. |
| **Self-Hosted Stack** | Hono API server, BullMQ/Redis worker, PostgreSQL 16 (Drizzle ORM), AES-256-GCM BYOK encryption, and React/Vite dashboard. |

---

## Architecture

```mermaid
flowchart LR
    A["PR / MR / Local Diff"] --> B["Static Analysis<br/>(19-Tool Registry)"]
    A --> C["Code Graph<br/>(Tree-sitter / SCIP)"]
    A --> D["Review Memory<br/>(FTS5 / pg / Embeddings)"]
    B --> E["codevigil-core<br/>Review Pipeline"]
    C --> E
    D --> E
    E --> F["Verify & Redact"]
    F --> G["GitHub Action"]
    F --> H["CLI / Git Hooks"]
    F --> I["Server / Worker + Dashboard"]
```

### Project Structure

```text
codevigil/
├── apps/
│   ├── action/           # GitHub Action entrypoint (@codevigil/action)
│   ├── cli/              # CLI & git hooks (codevigil)
│   ├── dashboard/        # React + Vite web dashboard (@codevigil/dashboard)
│   └── server/           # Hono API server & BullMQ worker (@codevigil/server)
├── packages/
│   ├── core/             # Review pipeline, agents, providers, memory, 19 tool plugins
│   ├── db/               # Drizzle ORM schema, queries, AES-256-GCM crypto helpers
│   ├── forge/            # GitHub & GitLab forge adapters
│   ├── triage-engine/    # Issue triage queue, forge adapters, local review UI
│   └── types/            # Shared API and domain TypeScript types
├── scripts/              # Release, npm publish, and floating major tag scripts
├── templates/            # Reusable GitHub Actions workflow (codevigil-inline.yml)
├── action.yml            # GitHub Action interface (node24)
└── docker-compose.yml    # Self-hosted server, worker, PostgreSQL, Redis stack
```

---

## Quickstart

### GitHub Action

```yaml
name: Code Review
on:
  pull_request:
    types: [opened, synchronize]

permissions:
  contents: read
  pull-requests: write

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: Sneakyboss221/codevigil@v3
        with:
          provider: openai-compatible
          base-url: https://api.groq.com/openai/v1
          model: openai/gpt-oss-120b
          mode: simple
          api-key: ${{ secrets.GROQ_API_KEY }}
          github-token: ${{ github.token }}
```

| Input | Default | Description |
| --- | --- | --- |
| `provider` | `gateway` | `gateway`, `openai-compatible`, `cli-bridge`, `ollama`, or deprecated `groq` alias |
| `model` | — | Model ID (`auto` for `gateway`/`cli-bridge`; required for `openai-compatible`) |
| `base-url` | — | OpenAI-compatible `/v1` root URL (required for `openai-compatible`) |
| `mode` | `simple` | `simple`, `workflow`, `consensus`, `diagnostic`, `fan-out`, or `hybrid-4r` |
| `api-key` | — | Provider credential (never logged) |
| `enabled-tools` / `disabled-tools` | `""` | Comma-separated tool names to force-enable or force-disable |
| `enable-memory` | `true` | Cache review observations between runs via `@actions/cache` |
| `embedding-provider` | `none` | `none` (keyword-only) or `openai-compatible` |

Outputs: `status` (`PASSED`, `FAILED`, `NEEDS_HUMAN_REVIEW`, `SKIPPED`) and `findings-count`.

### CLI

```bash
codevigil login              # GitHub Device Flow auth (sets defaultProvider: gateway)
codevigil review             # Review staged/uncommitted changes
codevigil review --pr        # Review a GitHub pull request
codevigil review --mr        # Review a GitLab merge request
codevigil audit              # Audit repository
codevigil index              # Build code graph index (graph.json)
codevigil hooks install      # Install pre-commit and commit-msg git hooks
codevigil memory search      # Search stored review observations
codevigil triage             # Issue triage workflows
codevigil status             # Show current config and status
codevigil health             # Check provider and tool availability
```

Other commands: `memory list`, `dismiss`, `feedback`, `logout`. Config is stored at `~/.config/codevigil/config.json`.

### Self-Hosted Server & Worker

Copy [`.env.example`](.env.example) to `.env`, set `DATABASE_URL`, `REDIS_URL`, `GITHUB_APP_ID`, `GITHUB_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET`, `ENCRYPTION_KEY`, and `STATE_SECRET`, then run:

```bash
docker compose up -d
docker compose logs -f server
```

This starts the `server` (Hono API on `:3000`), `worker` (BullMQ consumer), `postgres` (16-alpine), and `redis` (7-alpine).

### Local Development

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

```bash
pnpm test:coverage       # Vitest with coverage thresholds
pnpm test:security-fp    # Deterministic security false-positive harness (no LLM keys)
pnpm test:production-fp  # Deterministic production-quality false-positive harness
```

---

## Static Analysis Plugins

`actionlint` · `bandit` · `biome` · `clippy` · `cpd` · `gitleaks` · `golangci-lint` · `hadolint` · `lizard` · `markdownlint` · `pmd` · `psalm` · `ruff` · `semgrep` · `shellcheck` · `sonarqube` · `squawk` · `trivy` · `zizmor`

---

## Security

See [`SECURITY.md`](SECURITY.md) for vulnerability reporting and the security model:
- AES-256-GCM encryption at rest for stored API keys
- HMAC-SHA256 webhook verification using `crypto.timingSafeEqual`
- Domain-separated HMAC-signed runner callbacks and OAuth state
- Installation-scoped API queries
- Secret/PII redaction before review memory persistence

---

## License

[MIT](LICENSE) © sneakyboss221
