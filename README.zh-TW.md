# agent-worktree

[简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [English](README.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

每個修正方案各用一個 Git 分支和工作樹。`agent-worktree` 將每個方案記為一次嘗試（attempt），方便你從同一筆提交出發，用同一組測試比較結果。

## 建置與環境檢查

準備 Git、Node.js 20+ 和 npm，在本儲存庫的根目錄建置這個私有套件。`doctor` 會列出本機偵測到的工具。

```sh
npm ci
npm run build
node dist/cli/index.js doctor --json
```

## 在獨立工作樹中試做

請先確認 `HEAD` 指向有效的提交。以下指令會從該提交建立分支和工作樹，尚未提交的修改會留在原目錄。這一步不會啟動代理程式。

```sh
node dist/cli/index.js attempt create --task-id fix-parser --json
node dist/cli/index.js attempt list --json
git worktree list
```

從建立結果中找出 `data.attempt.attemptId` 和 `worktreePath`，對照 Git 清單核對路徑，確認 `status` 為 `created`。進入新工作樹執行代理程式與測試。沿用相同的任務 ID 再建立一次，即可試做另一個方案。

預設會在 `~/.local/share/agent-worktree` 下以 `attempts/` 存放資訊清單，以 `worktrees/` 存放工作樹。若要分開管理，可將 `AGENT_WORKTREE_STATE_ROOT` 設為儲存庫外的目錄，後續指令請沿用此設定。

回到原儲存庫，將 `ATTEMPT_ID` 換成傳回的嘗試 ID。移除工作樹前，請先儲存要保留的內容。

```sh
node dist/cli/index.js attempt cleanup --attempt-id ATTEMPT_ID --json
node dist/cli/index.js attempt list --json
```

檢查 `data.cleanup.outcome`。分支與資訊清單會保留，列表中仍可看到狀態為 `cleaned` 的紀錄。若清單已有工作階段紀錄，可能無法清理。若列出嘗試時出現 `VALIDATION_ERROR`，請檢查資訊清單是否遺失或格式有誤。

## 公開指令與相容範圍

第 4 階段公開了相容性診斷及上述三個管理嘗試的指令。Tier 1 代表優先支援的目標。

| 指令 | 判讀方式 |
| --- | --- |
| `compat list`, `compat show codex-cli` | 工具目錄使用 `tier`，診斷與嘗試紀錄使用 `supportTier`。 |
| `compat probe codex-cli` | 只有 Codex CLI 會探測執行檔。Claude Code、Gemini CLI 與 OpenCode 僅提供介面卡的描述資料。 |
| `compat smoke codex-cli` | 必須設定 `RUN_CODEX_SMOKE=1` 才會實際呼叫 Codex。未啟用時，即使 `ok` 為真，`smokeStatus` 仍會是 `skipped`。 |

OpenClaw 與通用介面卡仍在實驗階段。以下預留指令會傳回 `NOT_IMPLEMENTED`。

`init` · `attempt attach` · `attempt stop` · `attempt checkpoint` · `attempt merge`

## 設計與限制

專案先訂定公開規格。簡單任務可只試一個方案，複雜任務則希望透過可重複的檢查比較多個獨立方案。代管平台、自製程式開發代理與通用編排框架均不在範圍內。

第 5 階段的驗證、篩選與交接功能僅供內部使用。第 6 階段仍在為限制並行數量做準備。公開介面尚未支援執行任務、MCP 傳輸、衍生、等待、關閉或恢復工作階段。資訊清單可在執行前寫入，`sourceKind` 與選填的 `parentAttemptId` 供追溯來源。

## Start Here

請依序參閱規格、英文 README 與文件索引。AGENTS.md 補充儲存庫協作規則。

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

[指令規格](docs/specs/cli.md) · [執行資訊清單](docs/specs/runtime-manifest.md) · [參與貢獻](CONTRIBUTING.md)

對話紀錄、本機設定與交接檔案（`*.local.md`）請勿提交。專案尚未選定授權條款。
