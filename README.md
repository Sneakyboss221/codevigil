# codevigil

Multi-agent AI code reviewer with built-in static analysis, review memory, and issue triage. Runs as a GitHub Action, CLI, or self-hosted server/worker stack with a React dashboard.

## Monorepo Layout

```
apps/
  action/         GitHub Action entrypoint (@codevigil/action)
  cli/            Command-line interface (codevigil)
  dashboard/      React + Vite web dashboard (@codevigil/dashboard)
  server/         Hono API server & BullMQ worker (@codevigil/server)
packages/
  core/           Review pipeline, agents, providers, memory, and 19-tool plugin registry (codevigil-core)
  db/             Drizzle ORM schema, queries, and AES-256-GCM crypto helpers (codevigil-db)
  forge/          GitHub & GitLab forge adapters (codevigil-forge)
  triage-engine/  Issue triage queue, forge adapters, and local review UI (codevigil-triage-engine)
  types/          Shared API and domain TypeScript types (@codevigil/types)
scripts/          Release, npm publish, and floating major tag scripts
templates/        Reusable GitHub Actions workflow template (codevigil-inline.yml)
```

## Requirements

- Node.js `>= 22.22.2`
- pnpm `>= 12.10.0` (repo pins `pnpm@12.30.1`)
- PostgreSQL 16 and Redis 7 (only required for `apps/server` and the worker)

## Development

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

Additional test commands:

```bash
pnpm test:coverage       # Run Vitest with coverage thresholds across workspaces
pnpm test:security-fp    # Security false-positive fixture evaluation (no LLM keys needed)
pnpm test:production-fp  # Production-quality false-positive fixture evaluation
```

## Distribution Modes

### 1. GitHub Action

Defined in [`action.yml`](action.yml). Runs on `node24` with `apps/action/dist/index.js` as its entrypoint.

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
      - uses: sneakyboss221/codevigil@v3
        with:
          provider: openai-compatible
          base-url: https://api.groq.com/openai/v1
          model: openai/gpt-oss-120b
          mode: simple
          api-key: ${{ secrets.GROQ_API_KEY }}
          github-token: ${{ github.token }}
```

Key inputs:

| Input | Default | Description |
| --- | --- | --- |
| `provider` | `gateway` | `gateway` (mcp-llm-bridge), `openai-compatible`, `cli-bridge`, `ollama`, or deprecated `groq` alias |
| `model` | — | Model identifier (`auto` for `gateway`/`cli-bridge`; required for `openai-compatible`) |
| `base-url` | — | OpenAI-compatible `/v1` root URL (required for `openai-compatible`) |
| `mode` | `simple` | `simple`, `workflow`, `consensus`, `diagnostic`, `fan-out`, or `hybrid-4r` |
| `api-key` | — | Provider credential (not logged) |
| `enabled-tools` / `disabled-tools` | `""` | Comma-separated tool names to force-enable or force-disable |
| `enable-memory` | `true` | Cache review observations between runs via `@actions/cache` |
| `embedding-provider` | `none` | `none` (keyword-only) or `openai-compatible` for semantic memory search |

Outputs: `status` (`PASSED`, `FAILED`, `NEEDS_HUMAN_REVIEW`, or `SKIPPED`) and `findings-count`.

### 2. CLI

Install or run from the workspace (`apps/cli`):

```bash
codevigil login              # GitHub Device Flow authentication (saves defaultProvider: gateway)
codevigil review             # Review staged/uncommitted changes
codevigil review --pr        # Review a GitHub pull request
codevigil review --mr        # Review a GitLab merge request
codevigil audit              # Audit repository
codevigil index              # Build code graph index (graph.json)
codevigil hooks install      # Install pre-commit and commit-msg git hooks
codevigil memory list        # List stored review observations
codevigil memory search      # Search stored review observations
codevigil triage             # Issue triage workflows
codevigil status             # Show current config and status
codevigil health             # Check provider and tool availability
codevigil dismiss            # Dismiss findings
codevigil feedback           # Record review feedback
codevigil logout             # Clear stored credentials/config
```

Config is stored at `~/.config/codevigil/config.json`.

### 3. Self-Hosted Server & Worker

Copy `.env.example` to `.env`, populate the required variables (`DATABASE_URL`, `REDIS_URL`, `GITHUB_APP_ID`, `GITHUB_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET`, `ENCRYPTION_KEY`, `STATE_SECRET`), and start the stack:

```bash
docker compose up -d
docker compose logs -f server
```

The Compose stack runs:
- `server` (`SERVICE_TYPE=server`): Hono HTTP server handling GitHub webhooks, OAuth, runner callbacks, and dashboard API routes on port `3000`.
- `worker` (`SERVICE_TYPE=worker`): BullMQ job processor consuming review jobs from Redis.
- `postgres`: PostgreSQL 16 database.
- `redis`: Redis 7 queue backend.

See [`apps/server/.env.example`](apps/server/.env.example) and [`.env.example`](.env.example) for full environment variable options.

## Providers

Runtime providers supported across the core pipeline and Action:
- **`gateway`**: Delegates to `mcp-llm-bridge` (default in `codevigil login` and Action).
- **`openai-compatible`**: Any OpenAI-compatible `/v1` chat API (requires `base-url`, `api-key`, and `model`).
- **`cli-bridge`**: Local coding CLI adapters.
- **`ollama`**: Local Ollama server.
- **`groq`**: Deprecated alias for `openai-compatible` pinned to `https://api.groq.com/openai/v1`.

Legacy provider names (`github`, `anthropic`, `openai`, `google`, `qwen`, etc.) are remapped to `gateway` when read from saved config.

## Static Analysis Registry

19 tool plugins live under `packages/core/src/tools/plugins/`:

`actionlint`, `bandit`, `biome`, `clippy`, `cpd`, `gitleaks`, `golangci-lint`, `hadolint`, `lizard`, `markdownlint`, `pmd`, `psalm`, `ruff`, `semgrep`, `shellcheck`, `sonarqube`, `squawk`, `trivy`, `zizmor`.

## Security

See [`SECURITY.md`](SECURITY.md) for reporting guidelines and the security model (AES-256-GCM encryption at rest, HMAC-SHA256 webhook verification with `timingSafeEqual`, installation-scoped API routes, HMAC-signed runner callbacks, and privacy stripping before memory persistence).

## License

[MIT](LICENSE) © sneakyboss221
