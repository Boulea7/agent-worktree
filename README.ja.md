# agent-worktree

[简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [English](README.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

修正案ごとに Git のブランチと作業ツリーを分けます。`agent-worktree` は一つの案を一回の試行（attempt）として記録します。同じコミットから複数の案を試し、同じテストで結果を比較できます。

## ビルドと環境の確認

Git、Node.js 20 以上、npm を用意し、このリポジトリのルートで非公開パッケージをビルドします。`doctor` でローカル環境にあるツールを確認できます。

```sh
npm ci
npm run build
node dist/cli/index.js doctor --json
```

## 作業ツリーを分けて試す

`HEAD` が有効なコミットを指していることを確認します。次のコマンドはそのコミットからブランチと作業ツリーを作成します。未コミットの変更は元のディレクトリに残ります。エージェントは起動しません。

```sh
node dist/cli/index.js attempt create --task-id fix-parser --json
node dist/cli/index.js attempt list --json
git worktree list
```

作成結果の `data.attempt.attemptId` と `worktreePath` を確認します。パスが Git の一覧と一致し、`status` が `created` であれば、新しい作業ツリーでエージェントやテストを実行できます。同じタスク ID でもう一度作成すると別案を試せます。

既定では `~/.local/share/agent-worktree` の `attempts/` にマニフェスト、`worktrees/` に作業ツリーを保存します。保存先を分けるには `AGENT_WORKTREE_STATE_ROOT` にリポジトリ外のディレクトリを指定し、以降の操作でも同じ設定を使います。

元のディレクトリに戻り、`ATTEMPT_ID` を取得した試行 ID に置き換えます。作業ツリーを削除する前に必要な変更を保存してください。

```sh
node dist/cli/index.js attempt cleanup --attempt-id ATTEMPT_ID --json
node dist/cli/index.js attempt list --json
```

`data.cleanup.outcome` を確認します。ブランチとマニフェストは残り、一覧には `cleaned` と表示されます。セッションの記録があると削除できない場合があります。一覧の取得時に `VALIDATION_ERROR` が出たら、マニフェストの欠落や形式の誤りを確認してください。

## 公開コマンドと互換性

フェーズ 4 で利用できるのは互換性診断と上記の三つの試行管理コマンドです。Tier 1 は優先的に対応する対象を示します。

| コマンド | 結果の読み方 |
| --- | --- |
| `compat list`, `compat show codex-cli` | カタログでは `tier`、診断と試行の記録では `supportTier` を使います。 |
| `compat probe codex-cli` | 実行ファイルを調べるのは Codex CLI のみです。Claude Code、Gemini CLI、OpenCode ではアダプターの定義情報だけを返します。 |
| `compat smoke codex-cli` | Codex を実際に呼び出すには `RUN_CODEX_SMOKE=1` が必要です。無効時は `ok` が真でも `smokeStatus` は `skipped` です。 |

OpenClaw と汎用アダプターは実験段階です。以下の予約済みコマンドは `NOT_IMPLEMENTED` を返します。

`init` · `attempt attach` · `attempt stop` · `attempt checkpoint` · `attempt merge`

## 設計と制約

まず公開仕様を定め、簡単な作業は一回の試行で済ませ、必要に応じて複数の案を再現可能な検証で比較する方針です。ホスティングサービス、独自のコーディングエージェント、汎用のオーケストレーション基盤は対象外です。

フェーズ 5 の検証・選択・引き継ぎは内部機能です。フェーズ 6 の並列数を制限した実行は準備段階です。公開 API ではタスク実行、MCP 通信、セッションの生成・待機・終了・再開は未対応です。マニフェストは実行前にも作成され、`sourceKind` と任意の `parentAttemptId` は試行の由来を記録します。

## Start Here

仕様、英語版 README、ドキュメント索引の順にお読みください。AGENTS.md はリポジトリの作業規則を補足します。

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

[CLI 仕様](docs/specs/cli.md) · [マニフェスト](docs/specs/runtime-manifest.md) · [開発への参加](CONTRIBUTING.md)

会話ログ、ローカル設定、引き継ぎファイル（`*.local.md`）はコミットしないでください。ライセンスは未定です。
