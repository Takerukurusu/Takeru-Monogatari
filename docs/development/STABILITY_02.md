# 《猛物語》6.0 · Takeru Monogatari · 第二批隔离验证

**仅供私有研发，禁止直接发布。** 本次接入基于 5970505。已上线的 Sites v24 不包含本批变更。正式差异尚未比对。

## 研发摘要 · Development summary · 開発概要

- 中文 · 限制初始资料和车辆照片的访问，主界面收到拒绝响应后隐藏内容。恢复前复核快照。网页与 GPT 身份一致性和构建产物尚待验证，暂停发布。
- English · Restrict profile and vehicle photo access, hide the main screen on API denial and verify snapshots before recovery. Release is on hold pending Web/GPT identity checks and build inspection.
- 日本語 · 初期データと車両写真へのアクセスを制限し、API が拒否した場合はメイン画面を閉じます。復元前にスナップショットを検証します。Web と GPT の本人確認およびビルド成果物の検査が完了するまで公開を保留します。

## 使用体验和边界

沿用 ChatGPT 登录和原 MCP 工具。普通使用不增加口令或重复输入。身份检查依赖可信平台网关注入的信息，网页仍要求平台用户 ID 与邮箱，MCP 工具调用仍使用平台用户 ID。工具发现与实际数据访问分别检查。无绑定或身份不符时拒绝访问。未新增数据库表、迁移或托管配置。

## Owner check before any release

The candidate requires an independently verified, server-only MOU_OWNER_ID binding. Never infer ownership from the first login, the first stored row or a browser field. Do not post identifiers to chats, GitHub or logs. Confirm that the platform supports trusted identity injection and this binding before any rollout. If it does not, hold the candidate.

Use node tools/check_owner.mjs in a trusted environment. The check compares that binding with independently verified MOU_VERIFIED_WEB_ID and MOU_VERIFIED_MCP_ID supplied only to the check process. It never prints values. Exit 2 means stop. A match is a prerequisite only. The check is manual and does not intercept deployment. Separately confirm Web and GPT behavior with isolated identities. Do not use production save tools to test.

## Privacy

The private profile supplies initial tasks, translations, starting balances and selected vehicle history through a restricted response. The original vehicle image blob moved outside public and is served via a guarded route. Review generated assets for embedded data, other fixed constants, source maps and old cached copies. The source scan covers selected markers only. No claim of complete removal or retroactive protection.

## Recovery

New snapshot references require a successful object readback and digest check. The daily list verifies its latest checkpoint. Recovery validates the selected snapshot and today's checkpoint before appending a restoration event. Existing per-day semantics remain. A readable checkpoint does not prove full recoverability. The client checks stale revisions, record arrays, photo bytes, declared sizes and digests. Cross-store rollback and interrupted uploads require further isolated testing.

## Verification and rollback

Run the three candidate checks in [TESTING.md](../../TESTING.md). Synthetic tests passed for authorization, mock MCP dispatch, snapshot loss and corruption, daily deduplication, package handling, conflicts and replay. TS and TSX syntax parsed. The blank identity preflight returned HOLD as intended. No clean build, full type check, compiled asset review, device test or live access. Before handoff compare the current Sites tree and test the worker image import, account switching, identity denial, restore failures, old snapshots, translations and replay with synthetic profiles.

If an issue occurs, discard the candidate or revert its code delta against 5970505. This leaves the original site alone. Do not restore the legacy public photo path in a deployment, reset a save or change production bindings to test.
