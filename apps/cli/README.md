# CODEVIGIL CLI

AI-powered code review from the command line. The CLI is MIT-licensed. A review still needs a configured `gateway`, `cli-bridge`, or `ollama` provider.

```bash
npx codevigil login
npx codevigil review
```

Login only stores the GitHub token and selects `gateway`. The model call still needs a gateway, a local CLI, or Ollama.

## What is CODEVIGIL?

CODEVIGIL is a multi-agent AI code reviewer. CLI `--mode` values: `simple`, `workflow`, `consensus`, `fan-out`, and `hybrid-4r`. The CLI rejects `diagnostic`.

| Mode          | Speed  | Depth                                         | LLM Calls |
| ------------- | ------ | --------------------------------------------- | --------- |
| **simple**    | ~2s    | Single-pass review                            | 1         |
| **workflow**  | ~15s   | 5 specialist agents + synthesis               | 6         |
| **consensus** | ~7s    | Three perspectives + algorithmic vote         | 3         |
| **fan-out**   | varies | Parallel lenses                               | ~5        |
| **hybrid-4r** | varies | Fan-out with lenses pinned to the first model | ~5        |

## Quick Start

### 1. Login (one time)

```bash
npx codevigil login
```

This authenticates with GitHub using Device Flow and saves `defaultProvider: gateway`. Configure the gateway (mcp-llm-bridge), a local CLI, or Ollama before a review can call a model.

### 2. Review your code

```bash
# Review staged/uncommitted changes (simple mode)
npx codevigil review

# Thorough review with 5 specialist agents
npx codevigil review --mode workflow

# Balanced review with for/against/neutral voting
npx codevigil review --mode consensus

# See detailed progress of each step
npx codevigil review --mode workflow --verbose
```

### 3. Check your status

```bash
npx codevigil status    # Show auth & config
npx codevigil logout    # Clear credentials
```

### 4. Install git hooks (optional)

```bash
npx codevigil hooks install    # Auto-review on every commit
npx codevigil hooks status     # Check hook status
npx codevigil hooks uninstall  # Remove hooks
```

### 5. Manage review memory

```bash
npx codevigil memory list                    # List stored observations
npx codevigil memory search "error handling" # Search by content
npx codevigil memory stats                   # Database statistics
```

## Global Installation

If you use it frequently:

```bash
npm install -g codevigil

codevigil login
codevigil review
codevigil review -m workflow -v
```

## Global Options

```
  --plain     Disable styled terminal output (auto-enabled in non-TTY/CI)
  --version   Show version number
  --help      Show help
```

> The CLI uses [`@clack/prompts`](https://github.com/natemoo-re/clack) for styled terminal output (spinners, colored headers). In non-TTY or CI environments, output automatically falls back to plain `console.log`.

## Review Options

```
Usage: codevigil review [options] [path]

Options:
  -m, --mode <mode>          Review mode: simple, workflow, consensus, fan-out, hybrid-4r (default: "simple")
  -p, --provider <provider>  LLM provider: gateway, cli-bridge, ollama (default: "gateway")
  --model <model>            LLM model identifier (default: auto)
  --api-key <key>            LLM provider API key
  -o, --output <format>      Output format: markdown, json, sarif (default: "markdown")
  --enhance                  AI-powered post-analysis enhancement (groups findings, adds fix suggestions)
  --issue <target>           Create (new) or update (<number>) a GitHub issue with review results
  -v, --verbose              Show detailed progress during review
  --enable-tool <name>       Force-enable a specific tool (can be repeated)
  --disable-tool <name>      Force-disable a specific tool (can be repeated)
  --list-tools               Show all 17 available tools with status
  --no-memory                Disable review memory (skip search and persist)
  --memory-backend <type>    Memory backend: sqlite (default) or engram
  --staged                   Review only staged files (for pre-commit hook)
  --quick                    Static analysis only, skip AI review (~5-10s)
  --commit-msg <file>        Validate commit message from file
  --exit-on-issues           Exit with code 1 if critical/high issues found
  -c, --config <path>        Path to .codevigil.json config file
```

## Git Hooks

Install git hooks for automatic code review on every commit:

```bash
codevigil hooks install                  # Install pre-commit + commit-msg hooks
codevigil hooks install --force          # Overwrite existing hooks (backs up originals)
codevigil hooks install --pre-commit     # Only pre-commit hook
codevigil hooks install --commit-msg     # Only commit-msg hook
codevigil hooks uninstall                # Remove CODEVIGIL-managed hooks
codevigil hooks status                   # Show hook status
```

Hooks auto-detect `codevigil` in PATH and fail gracefully if not found. Installed hooks use `--plain --exit-on-issues` automatically.

## Memory Subcommands

```bash
codevigil memory list [--repo <owner/repo>] [--type <type>] [--limit <n>]
codevigil memory search [--repo <owner/repo>] [--limit <n>] <query>
codevigil memory show <id>
codevigil memory delete [--force] <id>
codevigil memory stats
codevigil memory clear [--repo <owner/repo>] [--force]
```

Memory is stored locally at `~/.config/codevigil/memory.db` (SQLite + FTS5). Observations are automatically extracted from reviews and used to provide context in future reviews.

### Deprecated Flags

The following flags still work but show deprecation warnings:

```
  -f, --format <format>      Use --output instead
  --no-semgrep               Use --disable-tool semgrep instead
  --no-trivy                 Use --disable-tool trivy instead
  --no-cpd                   Use --disable-tool cpd instead
```

## Health Command

Run a project health assessment with scoring, historical trends, and actionable recommendations:

```bash
# Basic health check
codevigil health

# Health check on a specific path
codevigil health ./src

# Show top 10 issues
codevigil health --top 10

# JSON output for CI integration
codevigil health --output json
```

Options:

| Option              | Default    | Description                                |
| ------------------- | ---------- | ------------------------------------------ |
| `[path]`            | `.`        | Path to repository or subdirectory         |
| `--top <n>`         | `5`        | Number of top issues to display            |
| `--output <format>` | `markdown` | Output format (inherits global `--output`) |

## BYOK (Bring Your Own Key)

CLI providers are `gateway`, `cli-bridge`, and `ollama`. A BYOK key goes through `gateway` (mcp-llm-bridge), not a removed SDK name. Legacy `--provider github|anthropic|openai|google|qwen|...` exits 1.

```bash
# gateway (default; saved by codevigil login)
codevigil review
codevigil review --provider gateway --api-key <gateway-key>

# Ollama (local, no API key)
codevigil review --provider ollama
codevigil review --provider ollama --model codellama:13b
```

## Local Models with Ollama

Run reviews 100% offline with [Ollama](https://ollama.com):

```bash
# 1. Install Ollama and pull a model
ollama pull qwen2.5-coder:7b

# 2. Review with local AI (no API key, no internet needed)
codevigil review --provider ollama

# Recommended models for code review:
#   qwen2.5-coder:7b    (~5 GB RAM, great for code)
#   codellama:13b        (~8 GB RAM, solid analysis)
#   deepseek-coder-v2:16b (~10 GB RAM, excellent quality)
#   llama3.1:8b          (~5 GB RAM, general purpose)
```

## Environment Variables

```bash
CODEVIGIL_API_KEY=<key>              # API key for the LLM provider
CODEVIGIL_PROVIDER=<provider>        # LLM provider override
CODEVIGIL_MODEL=<model>              # Model identifier override
CODEVIGIL_MEMORY_BACKEND=<type>      # Memory backend: sqlite (default) or engram
CODEVIGIL_ENGRAM_HOST=<url>          # Engram server URL (default: http://localhost:7437)
CODEVIGIL_ENGRAM_TIMEOUT=<seconds>   # Engram connection timeout (default: 5)
GITHUB_TOKEN=<token>              # GitHub token (fallback for github provider)
```

## Config File

Create a `.codevigil.json` in your project root:

```json
{
  "mode": "workflow",
  "enabledTools": ["ruff", "bandit"],
  "disabledTools": ["markdownlint"],
  "ignorePatterns": ["*.test.ts", "*.spec.ts"],
  "reviewLevel": "strict"
}
```

> The legacy fields `enableSemgrep`, `enableTrivy`, `enableCpd` still work but are deprecated. Use `enabledTools`/`disabledTools` arrays instead.

## How It Works

1. Gets your `git diff` (staged or uncommitted changes; `--staged` uses `git diff --cached`)
2. Parses the diff and detects tech stacks
3. Runs static analysis (Semgrep, Trivy, CPD) if available
4. Searches memory for relevant past observations (SQLite + FTS5 at `~/.config/codevigil/memory.db`, or Engram if `--memory-backend engram`)
5. Sends the diff + static findings + memory context to the AI review agent (skipped with `--quick`)
6. Returns findings with severity, file, line, and suggestions
7. Persists new observations (decisions, patterns, bug fixes) to local memory for future reviews

With `codevigil hooks install`, steps 1-7 run automatically on every commit via pre-commit and commit-msg hooks.

## Requirements

- Node.js >= 22.22.2
- Git (for diff detection)
- A GitHub account (for forge and PR access)

## License

MIT

## Links

- [GitHub Repository](https://github.com/sneakyboss221/codevigil)
- [Full CLI Guide](https://codevigil.dev/docs/#/cli) — Complete setup guide with troubleshooting
- [Documentation](https://codevigil.dev/docs/)
- [Landing Page](https://codevigil.dev/)
