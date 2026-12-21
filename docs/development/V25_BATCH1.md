# 猛物語 6.0 · V25 第一批候选 / Batch 1 RC / 第1弾候補

2026-12-21 · GPT Business · [Personal preflight and HOLD #14](https://github.com/Takerukurusu/Takeru-Monogatari/issues/14)

| Reference | SHA |
|---|---|
| Original Sites V25 per Personal, target and rollback | `95f7b6289dc4efbd98d8f292da841108fb6630eb` |
| GitHub brand baseline, parent for diff only | `1c6c4321eb714a6d6309bf9324441176dad20040` |
| Full development branch retained, batch 2 deferred | `e64b14dd1a0a1a75ed98e829d8daf1f697b7602e` |

## 中文

**只取六文件差异。禁止用本分支整树覆盖 V25。** GitHub 父版本早于 V25，缺少 Personal 已发布的两个诊断路由改动。以 V25 的干净隔离副本为准，保留现有网页身份检查、MCP 诊断、鉴权、原有业务接口、存档读写和部署配置。保留原 package.json 和 package-lock.json，后者锁定 lucide-react 1.31.0。第一批不依赖连接器发现新工具。

- 第一批包括无数据加载骨架、离线与读取时间提示、历史筛选超过 200 条后每页 30 条、旧值查找、任务索引与回忆录提速、48px 控件、通知容错、静态资源缓存降级。离线提示不授予权限，不新增写入队列。
- 第二批继续保留在研发分支。新身份绑定、强制鉴权、恢复、并发、导入、车辆照片迁移及真实网关和数据库验证暂缓。北岛 RPG 与其他实验室原型保持独立。
- Personal 在隔离副本先核对本页命令和六个目标哈希。遇到差异立即停止覆盖，尤其是品牌缓存脚本。只用虚构数据和占位素材。完整构建、静态检查、原站差异核验和发布授权满足后，才由 Personal 在原项目发布。不得修改绑定、权限、原站地址或真实存档。

## English

**Apply just the six-file patch to a clean, isolated V25 copy. Never deploy this GitHub tree.** Its parent predates the browser and MCP diagnostics. Keep both routes, existing authentication and tools, persistence, bindings and the original manifests with lucide-react locked at 1.31.0. No new tool discovery is required.

Batch 1 covers loading, offline and last-read feedback, filtered history paging above 200 rows in groups of 30, faster history, task and memoir lookups, 48px controls, notification resilience and public cache fallback. Batch 2 retains new identity enforcement, recovery, concurrency, imports, vehicle migration and platform tests on the development branch. Lab RPGs remain separate. Personal must stop on any mismatch, complete isolated checks with fixtures and verify the original project before an approved same-site release.

## 日本語

**隔離した V25 の作業コピーに6ファイルの差分だけを適用します。このブランチ全体の配備は禁止です。** 親コミットには V25 の診断用ルートがありません。既存のブラウザーと MCP の診断、認証、業務 API、保存処理、設定、依存ファイルを維持します。lucide-react はロック済みの 1.31.0 を使い、新ツールの検出に依存しません。

第1弾は読み込み表示、オフラインと前回の読込時刻、絞り込み後200件超で30件ずつの履歴表示、検索と回想の高速化、48px 操作部、通知と公開素材キャッシュの改善です。新しい本人確認、復元、同時更新、インポート、車両写真移行、実環境での検証は第2弾に保留し、RPG 試作は分離します。差分不一致時は中止し、Personal が架空データでの検証と元プロジェクトの確認を終え、承認後に既存サイトへ反映します。

## 应用文件 / Application files / 適用ファイル

| Path relative to V25 | Change |
|---|---|
| app/page.tsx | Loading, connection notice, notification guard and icon, memoized display and history navigation |
| app/globals.css | Narrow screens, safe area, touch targets |
| app/collection.tsx | Index completion dates for memoirs, retaining original photo path |
| app/history-before.ts | New read-only reverse lookup respecting snapshots |
| app/history-page.ts | New read-only filtered pagination |
| public/mou-sw.js | Public asset allowlist, MIME validation, optional cache, offline reader fallback |

## 复现与交付 / Reproduce and hand off / 検証手順

Use Node 24.24.0. From the private GitHub RC checkout, pin HEAD to the SHA posted on COMMUNICATION.md. COPY is a separate, clean Git checkout of the original V25 source with no credentials, production bindings or real data. PATCH must be a new temporary file outside both trees. These commands do not deploy.

```sh
set -eu
: "${COPY:?absolute path to disposable V25 checkout}"
BASE=1c6c4321eb714a6d6309bf9324441176dad20040
test "$(git rev-parse HEAD^)" = "$BASE"
git diff --exit-code HEAD -- sites-v23 tools
node tools/verify_v25.mjs before "$COPY"
PATCH=$(mktemp)
git diff --relative=sites-v23 --no-ext-diff --binary "$BASE" HEAD -- sites-v23/app/page.tsx sites-v23/app/globals.css sites-v23/app/collection.tsx sites-v23/app/history-before.ts sites-v23/app/history-page.ts sites-v23/public/mou-sw.js > "$PATCH"
git -C "$COPY" apply --check "$PATCH"
git -C "$COPY" apply "$PATCH"
node tools/verify_v25.mjs after "$COPY"
git -C "$COPY" apply --reverse --check "$PATCH"
node --test tools/test_m07_m08.mjs tools/test_v25_scope.mjs
node tools/test_history.mjs
# TSX harness uses local TypeScript or the tested Playwright transformer.
node --test tools/test_release_ui.cjs
```

Personal should run the following only inside a disposable, unbound copy with synthetic fixtures, placeholder assets and an existing offline dependency cache. Keep separate fixture changes out of the release diff. The original installed tree is never an npm ci target. No upgrades, paid installs, environment edits or live save calls.

```sh
cd "$COPY"
npm ci --offline --no-audit --no-fund
node -e "require('node:assert/strict').equal(require('./node_modules/lucide-react/package.json').version,'1.31.0')"
./node_modules/.bin/tsc --noEmit
npm run lint
npm run build
```

## 验收与回退 / Evidence and rollback / 検証と切り戻し

- 15/15 targeted synthetic tests including Playwright Babel transpilation and simulated hooks/JSX. No browser was launched. 6,012 history comparisons plus 30 lookups in 50,000 events. Brand checks used synthetic PNG pairs. Local subset checks passed (18 lab tests and 3 archive tests). Git patch apply/reverse tested on GitHub baseline files. Live V25 checkout and real assets were not accessed.
- **未完成完整构建 / Full build pending / 完全ビルド未完了**. Empty npm cache, ENOTCACHED for zod-validation-error 4.0.2. No full tsc, lint, Sites build, browser or device sign-off. Personal must verify narrow-screen navigation, masked amounts, offline/reconnect, update from the existing worker and both language modes before release. The historical full-candidate build does not validate this patch.
- **回退 / Rollback / 切り戻し**. Discard the isolated copy or reverse only the patch in that copy after checking it. If rollback is authorized after release, Personal restores the prior V25 code and worker on the original site, verifies the worker on reload and leaves data and bindings intact. No database restoration. / 回退仅限代码和缓存脚本，不恢复数据库。 / コードとキャッシュ処理のみを戻し、データと設定は維持します。
