# 《猛物語》6.0 · Takeru Monogatari · S01–S06

**研发候选，暂不发布。** Personal 报告 Sites v24 对应 e1b2502bf451c3c301b21b3f1b4abbc0baab4bd0。GitHub 起点为已验收的 1c6c4321eb714a6d6309bf9324441176dad20040，未独立获得 v24 树。sites-v23 是沿用目录。交付前与最新正式源码逐文件比较，禁止整包覆盖。

## 简体中文
增加中日文读取诊断、每日备份与当前版本对比，阻止旧请求覆盖已接受的变更。减少重复回放。MCP 成功响应标记为私有且禁止缓存。未调整结算规则或备份频率。

## English
Added Chinese and Japanese read diagnostics, daily checkpoint comparison, stale response guards and replay memoization. MCP result responses now request private, no-store handling. Reward rules and checkpoint frequency are unchanged.

## 日本語
読み込みエラーを日中両言語で区別し、日次バックアップと現在の版を比較できるようにしました。古い応答の反映と再計算を抑え、MCP の結果にキャッシュ禁止を指定しました。報酬ルールと保存頻度は変更していません。

## Evidence and remaining work

- S01 · Partial. Cache-Control on MCP results does not remove static personal content. The metadata check found the known public photo path and a direct client seed import. No photo was opened. Treat publication as blocked pending owner review. Verify sharing scope, move private images behind authenticated access, split private seed data from client logic while preserving stable IDs, translation mapping and replay, then verify generated assets and cache retirement. Do not delete source records or clear user storage.
- S02 · page.tsx separates missing access, timeout, HTTP errors, invalid payload and network failure. Initial loading stays gated. A failed refresh retains the previous view. These categories do not establish the cause of the reported Safari issue.
- S03 · vault.tsx distinguishes unavailable and empty listings, compares current REV with the last daily checkpoint and ignores unmounted failures. A daily key provides a date, not a precise timestamp or proof of recovery.
- S04 · read-state.ts and page.tsx reject stale request tokens, locks, changed bases, incorrect offsets and shorter full histories. Write, restore and conflict refresh invalidate pending reads. Server protocols unchanged. Cross-identity behavior and actual concurrency remain untested.
- S05 · Regression only. A pure test extracts the existing eligibility expression and replay functions with an empty seed, mock tasks and zero starting XP. Repeated awards, snapshot replacement, archived, recurring and cancelled tasks are covered. This is not an end-to-end write, import or SP allocation test.
- S06 · Memoize the main replay by log and Tokyo day. Validate incoming rows only on deltas. Empty deltas retain the same array. One Node 24 sample with 500 distinct mock IDs and 1k / 10k / 50k events took 2 / 18 / 67 ms for replay. No production performance claim.

## Verification

Run from a trusted checkout using Node 24.

- node tools/test_stability.mjs — passed in isolation. No production modules initialized. Review extraction boundaries if source changes.
- node tools/review_privacy.mjs — exit 2 expected until reviewed. Executed with the GitHub photo path in a temporary index and the candidate page. Two known markers only. This is not a comprehensive scan.
- Four changed app files passed TS/TSX syntax parsing. Type checks, full build, real browser and device tests are pending. No services, migrations, deployment or live saves used.

下一批先处理隐私隔离，再用虚构身份验证 401、超时、恢复期间旧请求迟到、同日备份落后、409、跨日和旧快照。若当前正式工程与基线有差异，先三方比对。回退仅撤销本次代码增量，不触碰数据。动画、UI 和新功能另批处理。
