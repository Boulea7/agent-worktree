# agent-worktree

[简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [English](README.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

用独立的 Git 分支和工作树试验每个修复方案。`agent-worktree` 把每个方案记为一次尝试（attempt），方便你从同一提交出发，用同一套测试比较结果。

## 构建并检查环境

准备好 Git、Node.js 20+ 和 npm，在本仓库根目录构建这个私有包。`doctor` 会列出本机能检测到的工具。

```sh
npm ci
npm run build
node dist/cli/index.js doctor --json
```

## 在独立工作树中试验

确保 `HEAD` 指向有效提交。以下命令从该提交创建分支和工作树，未提交的改动会留在原目录。创建过程不会启动代理。

```sh
node dist/cli/index.js attempt create --task-id fix-parser --json
node dist/cli/index.js attempt list --json
git worktree list
```

从创建结果中找到 `data.attempt.attemptId` 和 `worktreePath`，对照 Git 列表核实路径，确认 `status` 为 `created`。进入新工作树运行代理和测试。沿用同一任务 ID 再创建一次，就可以试验另一种方案。

默认在 `~/.local/share/agent-worktree` 下用 `attempts/` 保存清单，用 `worktrees/` 存放工作树。如需单独存放，可将 `AGENT_WORKTREE_STATE_ROOT` 设为仓库外的目录，后续命令沿用该设置。

回到原仓库，把 `ATTEMPT_ID` 换成返回的尝试 ID。移除工作树前先保存需要保留的内容。

```sh
node dist/cli/index.js attempt cleanup --attempt-id ATTEMPT_ID --json
node dist/cli/index.js attempt list --json
```

检查 `data.cleanup.outcome`。分支和清单会保留，列表中仍能看到状态为 `cleaned` 的记录。清单中有会话记录时，清理可能被阻止。若列表返回 `VALIDATION_ERROR`，检查清单是否缺失或格式无效。

## 公开命令与兼容范围

第 4 阶段公开了兼容性诊断和上面三个尝试管理命令。Tier 1 表示优先适配目标。

| 命令 | 如何解读 |
| --- | --- |
| `compat list`, `compat show codex-cli` | 目录使用 `tier`，诊断和尝试记录使用 `supportTier`。 |
| `compat probe codex-cli` | 仅 Codex CLI 会探测可执行文件。Claude Code、Gemini CLI 和 OpenCode 只提供适配器描述。 |
| `compat smoke codex-cli` | 仅设置 `RUN_CODEX_SMOKE=1` 才会实际调用 Codex。未开启时，即使 `ok` 为真，`smokeStatus` 也会是 `skipped`。 |

OpenClaw 和通用适配器仍处于实验阶段。以下占位命令返回 `NOT_IMPLEMENTED`。

`init` · `attempt attach` · `attempt stop` · `attempt checkpoint` · `attempt merge`

## 设计与限制

项目先写清公开契约。简单任务可只试一种方案，复杂任务则希望用可重复的检查比较多个独立方案。托管平台、自研编码代理和通用编排框架都不在范围内。

第 5 阶段的验证、筛选和交接仅供内部使用。第 6 阶段仍在为限制并发量做准备。公开接口尚不支持执行任务、MCP 传输、派生、等待、关闭或恢复会话。清单可在执行前写入，`sourceKind` 和可选的 `parentAttemptId` 用于追溯来源。

## Start Here

依次阅读规格、英文 README 和文档索引。AGENTS.md 补充仓库协作规则。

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

[命令行契约](docs/specs/cli.md) · [运行清单](docs/specs/runtime-manifest.md) · [参与贡献](CONTRIBUTING.md)

会话记录、本地设置和交接文件（`*.local.md`）不入库。项目尚未选定许可证。
