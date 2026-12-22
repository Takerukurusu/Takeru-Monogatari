# 6.3 · 实用性改造候选 / Practical improvements / 実用性の改善

**HOLD · #120 · Not released / 未发布 / 未公開**  
Pinned repository base: `main@4a52893654ff84e73a87f871c409a6ce14a49269` (#116). This is a repository source baseline, not a verified live deployment. Supersedes the fixed-template direction in #118; do not merge either candidate automatically.

## 中文

- **任务前置关系：** 在已有普通任务详情中选择一个已有任务作前置，可搜索、清除；任务大厅显示未满足或需核对状态。前置链只辅助安排，允许本人自行决定实际完成顺序；不自动下发任务、强制锁死编辑、结算额外经验。循环、失效则提示核对。日常/周常和取消任务不作为前置。
- **今日行动：** 复用现有日程排序，优先逾期、今日及优先任务，再考虑近期、无日期但需要行动的事项。首页指向真实下一步（前置待处理时打开该任务），仍显示目标日期；最多三个候选，不新增导航或面板。
- **快速录入：** 新收支打开原编辑器时直接聚焦金额，新里程/换油/加油聚焦表显。新流水默认空金额而非 0。原确认保存、撤销和并发机制不变；iPhone 是否少一次点击需真机核验。
- **统一摘要隐私：** 现有首页眼睛、资产及模块开关统一控制；默认隐藏，后台切换后还原隐藏。资产收支、财务展望、周回顾、模块提醒、车库展望摘要受控。只在已有页面主动查看/编辑时展示记录详情；本功能不是身份鉴权、加密或全站截图防护，不缓存私密金额或隐私状态。
- **月度预算：** 在原财务展望中设置本月支出上限。显示剩余、80%接近、达到或超出，既有月末估算高于预算时明确提示“估算”。不推断个人应设预算，不改余额。以已记流水计，车辆关联支出仍采用原规则，不重复计算。0 清除；次月不会自动继承。本月预算使用现有日志的一条普通元数据记录，使用固定月 ID 与明确类型标记；碰撞时停止设置。尚无真实流水数据的财务展望依旧不显示。
- **存档范围：** 一项可选字段 `prerequisiteId`（旧记录不添加默认字段）及每个设置月份最多一条元数据记录；未增表、接口、独立存档、包依赖或服务。旧读写端未必理解新字段，需完成真实代码的隔离导入/导出及回退验证后才允许接入正式版本。

## English

- **Real prerequisites:** Pick, search or clear one existing ordinary task in the native task editor. Show unsatisfied or invalid links in the task hall. Guide order, not enforce completion; no generated tasks or new EXP. Cycles and missing links are reviewable. Repeating and canceled tasks cannot be prerequisites.
- **Today:** Reuse the existing briefing order (overdue, today, priority, upcoming and genuinely undated actionable work), with up to three choices. Open the real actionable prerequisite when applicable and retain the target deadline. No new screen.
- **Quick entry:** Focus the primary numeric input for a new flow or mileage/oil/fuel entry; new flow amount starts empty. Existing confirmation/revision/undo remain. Actual iPhone tap savings are unverified.
- **Shared summary privacy:** Existing home, assets and modules controls share one default-hidden state; hide on background. Protect affected finance, weekly, reminder and garage outlook summaries. Deliberately opened detailed records can remain visible. Not authentication, encryption or universal screenshot prevention; no private amount or privacy-state cache.
- **Budget:** A user-entered current-month cap in Finance Outlook, remaining amount, 80% near limit, at limit, over, and an explicitly estimated pace warning. Recorded expense only; no balance write or double-counting. Zero clears; next month has no automatic cap. One fixed-ID, marked metadata journal record per configured month; incompatible record collisions stop editing. Outlook remains absent when no real flow data is available.
- **Save compatibility:** One optional task field, omitted by old records, and at most one budget record per configured month. No new table, API, dependency, service or extra save. Older writers may not understand the field: isolated full schema/legacy backup/rollback checks are release gates.

## 日本語

- **実タスクの前提条件：** 既存の単発クエスト詳細で検索・選択・解除。未達成・確認要の状態を一覧に表示し、順序は案内のみ。自動受注・強制ロック・追加EXPなし。循環・無効な参照は確認を促す。繰り返し・中止のクエストは前提にしない。
- **今日の行動：** 既存の予定順（超過、今日、優先、近日、日付なしの要対応）を利用。最大3件、前提が必要なら実際に対応すべきクエストを開き、目標期限を保持。画面追加なし。
- **簡易入力：** 新規入出金の金額、走行・交換・給油の表顕入力を優先フォーカス。新規入出金は空欄から。既存の保存確認・競合・取消を保持。iPhoneの操作回数は未検証。
- **共通の概要プライバシー：** ホーム・資産・モジュールの既存操作を統一。初期は非表示、バックグラウンド移行時も非表示。対象の家計・週次・通知・車庫見通しの概要を保護。明示的に開いた詳細は表示される場合がある。認証・暗号化・全画面の撮影防止ではなく、私的金額や設定のキャッシュなし。
- **月間予算：** 既存の家計見通しで当月の上限を本人が設定。残額、80%接近、到達、超過、月末見込みの警告（推定）を表示。記録済み支出のみを利用し、残高を操作せず二重計上しない。0で解除、翌月の自動継承なし。設定月に固定ID・識別子付きの既存ジャーナル記録1件、競合時は設定を停止。実データがない場合は見通しを表示しない。
- **保存互換性：** 旧記録にない任意項目1つと設定月ごと最大1件の予算記録。テーブル・API・依存・サービス・別セーブは増やさない。旧版の書込み・バックアップ互換と復元の完全確認まで公開しない。

## Integration & evidence / 接入与证据 / 接続と証拠

Only in an **unbound disposable copy** of the pinned source. The public branch stores new generic modules and an exact-hash substring wiring manifest, not the existing page/data blobs or private neighboring context. The source changes were applied and reversed byte-for-byte locally. The branch itself requires the following explicit wiring step before full build.

```sh
node tools/apply_v63_practical.mjs --check
node tools/apply_v63_practical.mjs --apply
node --experimental-strip-types --test tools/test_v63_practical.mjs tools/test_panel_privacy.mjs
# Run the project's full original lint, tsc, build and relevant suite gates.
node tools/apply_v63_practical.mjs --reverse
```

- 22/22 new tests passed (including backup format and quick-focus/privacy regressions); synthetic records, actual isolated briefing/finance algorithms, extracted restore control flow with empty synthetic seed/XP, mock selector callbacks, legacy field omission, snapshot, daily reset, cycle and missing links, budget isolation, simulated two-device revision conflict, 7,310 synthetic records.
- 4/4 pre-existing privacy source tests and 5/5 extracted existing page/component source guards passed. Four existing test files' source expectations are updated in the wiring manifest, not weakened to skip real wiring. Complete old suites were not executed.
- 13-file exact-hash source/test adjustment (including the backup-format guard), rollback, repeat apply/reverse and source-drift rejection passed. No raw source copy included.
- Remaining: no complete dependency installation or actual React browser render, server schema execution / full backup import-export, regression-suite build, ESLint, TypeScript compiler, root repository-wide checks, physical iPhone, or screen reader. Source-level and synthetic evidence do not replace these. Authorized operator reconciles against actual target after independent Muse review and separate producer approvals.

## Five-minute acceptance / 五分钟验收 / 5分確認

Use fictional records only in the unbound fixture after the complete gate.

| 操作 / Action / 操作 | 预期 / Expected / 期待 |
| --- | --- |
| Add prerequisite in existing task detail, save / 原详情关联后保存 / 前提を保存 | Waiting label; home opens real predecessor; no duplicate task or EXP |
| Complete prerequisite, restore older journal / 完成前置并回退 / 完了・復元 | Target becomes actionable; old saves without links still open |
| Open quick expense and mileage / 快捷支出、里程 / 簡易入力 | Native numeric field, existing save confirmation, no accidental write |
| Toggle existing privacy switch, background / 切换隐私、后台 / 非表示切替・背景 | Summary amounts hidden consistently, hidden again on background |
| Set cap, enter fictional spend, clear cap / 预算、支出、清除 / 設定・支出・解除 | Correct remaining/status, no balance change or duplicate expense; 0 clears |

Stop for premature write, missing task, XP change, mismatched amount or lost association. Preserve the original live source and save. No automatic deployment or fee.

## 6.3 backup compatibility guard / 降级保护
Exports now declare MOU-001/2; the 6.3 server and preview accept MOU-001/1 and MOU-001/2 only, and verify the digest before restoring. Old V31 only accepts MOU-001/1, so it rejects new backups instead of silently discarding prerequisite metadata. No D1 schema or log migration. Rollback of code must preserve existing live logs; do not export and re-import 6.3 state using the immutable old V31 importer. Keep an original V2 backup and restore it using a compatible application.

## QA22 reader and version marks
Typing a new passphrase independently invalidates a pending reader request; stale success/failure cannot hide the form, reveal content, or erase fresh input. Background and removal still clear. The cache is bumped to v63-1 and the PWA/product labels show 6.3; install ID, origin, schema and live bindings remain unchanged. A mixed interrupted wiring state must be rebuilt from a verified disposable baseline, not blindly reversed.

## UI interaction follow-up
Local fictional-data browser checks revealed that React autoFocus before showModal did not focus the numeric field. The dialog now explicitly focuses the marked field after opening, and the budget editor has its own heading. The asset-to-garage summary masks mileage when shared privacy is hidden. Physical iPhone keyboard behavior remains a separate gate.
