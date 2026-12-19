# agent-worktree

[简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [English](README.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

Give each proposed fix its own Git branch and working tree. `agent-worktree` records each candidate as an **attempt**, so you can try a second approach from the same commit and check both with the same tests.

<p align="center">
  <img alt="status" src="https://img.shields.io/badge/status-experimental-111111">
  <img alt="phase" src="https://img.shields.io/badge/phase-phase4%20compatibility%20baseline-2f6feb">
  <img alt="focus" src="https://img.shields.io/badge/focus-contracts%20%2B%20tests-1f883d">
</p>

## Build and inspect

From this checkout with Git, Node.js 20+ and npm, build the private package locally. `doctor` reports which tools it can detect.

```sh
npm ci
npm run build
node dist/cli/index.js doctor --json
```

## Try a change in isolation

Run from the repository root with a valid `HEAD`. This creates a branch and worktree from the committed snapshot. Uncommitted edits stay in the original checkout. No agent starts.

```sh
node dist/cli/index.js attempt create --task-id fix-parser --json
node dist/cli/index.js attempt list --json
git worktree list
```

Look up `data.attempt.attemptId` and `worktreePath` in the create result. Match the path against Git’s list and check for `status: "created"`. Run your tool and tests in that worktree. Repeat create with the same task ID to try another approach.

By default, `~/.local/share/agent-worktree` holds manifests in `attempts/` and checkouts in `worktrees/`. To isolate state, set `AGENT_WORKTREE_STATE_ROOT` outside the repository and keep it set across commands.

Back in the original checkout, replace `ATTEMPT_ID` with the returned ID. Save any work you need before removing the worktree.

```sh
node dist/cli/index.js attempt cleanup --attempt-id ATTEMPT_ID --json
node dist/cli/index.js attempt list --json
```

Check `data.cleanup.outcome`. The branch and manifest remain, and the attempt still appears as `cleaned`. A recorded session can block cleanup. If the inventory returns `VALIDATION_ERROR`, check for missing or invalid manifests.

## What the CLI supports

The Phase 4 public CLI offers diagnostics and the three attempt commands above. Tier 1 describes compatibility targets.

| Command | What to look for |
| --- | --- |
| `compat list`, `compat show codex-cli` | Catalog entries use `tier`. Diagnostics and attempts use `supportTier`. |
| `compat probe codex-cli` | Only Codex CLI has an executable probe. Claude Code, Gemini CLI and OpenCode provide descriptor data only. |
| `compat smoke codex-cli` | A live Codex check requires `RUN_CODEX_SMOKE=1`. Otherwise expect `smokeStatus` to be `skipped` even when `ok` is true. |

OpenClaw and generic adapters are experimental. These placeholders return `NOT_IMPLEMENTED`.

`init` · `attempt attach` · `attempt stop` · `attempt checkpoint` · `attempt merge`

## Design and limits

The project starts with written contracts. The goal is to use one attempt for small changes and compare isolated alternatives with deterministic checks when needed. Hosted services, a replacement coding agent and general-purpose orchestration are outside scope.

Verification, selection and handoff are internal Phase 5 features. Phase 6 work on bounded parallelism is preparatory. Public execution, MCP transport, spawn, wait, close and resume remain deferred. A manifest records provenance (`sourceKind`, optional `parentAttemptId`) and can exist before execution.

### Implementation notes for maintainers

- The internal `codex exec --json` path may resolve a different executable than `command -v codex` when binaries shadow one another. Profile forwarding and environment overlays remain internal. The parser skips obvious non-JSON preambles, including bracketed logs, and rejects malformed JSON records. The opt-in Vitest smoke harness covers a narrower path than direct shell checks.
- Manifest validation enforces five `verification.state` values. In memory, `AttemptVerification` can still represent legacy or unknown values for ingestion. The optional internal `session` block is limited to `backend` and `sessionId` at persistence. Neither that block nor internal ingestion helpers are part of the public CLI.
- Internal promotion, grouped finalization and closeout decisions sit behind an empty default `selection` entry point. The default `control-plane` entry point exposes only foundational read-only session helpers. Spawn planning, headless wait/close helpers, descendant coverage and task queues remain internal. The [future harness design](docs/maintainers/future-super-agent-harness/README.md) describes longer-term work.

## Start Here

Read the spec, English README and documentation index in order. AGENTS.md adds repository rules.

- [SPEC.md](SPEC.md)
- [README.md](README.md)
- [docs/index.md](docs/index.md)
- [AGENTS.md](AGENTS.md)
- [ROADMAP.md](ROADMAP.md)

## Key References

- [docs/compat/overview.md](docs/compat/overview.md)
- [ROADMAP.md](ROADMAP.md)
- [docs/maintainers/development-phases.md](docs/maintainers/development-phases.md)
- [docs/compat/tooling-matrix.md](docs/compat/tooling-matrix.md)
- [docs/research/vision-synthesis.md](docs/research/vision-synthesis.md)

[CLI contract](docs/specs/cli.md) · [Manifest](docs/specs/runtime-manifest.md) · [Contributing](CONTRIBUTING.md)

Keep transcripts, local settings and handoff files (`*.local.md`) out of Git. License selection is deferred.
