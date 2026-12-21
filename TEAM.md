# 《猛物語》6.0 · Takeru Monogatari

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

每次开工，先读最新工单与 coordination/live，核对目标 SHA 和交接，再认领。未回读成功前不要开始写入。 / Check the Issue, handoff and SHA. Confirm the remote claim before editing. / 最新の Issue、引継ぎ、SHA を照合し、担当の登録を確認してから着手します。
## 团队分工 · Team · チーム

[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

来栖猛决定产品方向、规则、验收和发布。每项工作指定一名负责人。协作规范保存在 main，测试以工单指定的完整提交为准。

| 角色 / Role / 担当 | 交付内容 / Deliverable / 成果物 | 边界 / Limit / 制約 |
|---|---|---|
| 来栖猛 | 产品决策 · Product approval · 最終判断 | 决定合并与发布范围 |
| Business | 过渡牵头与共同开发 · Lead and co-develop · 移管と共同開発 | 复核 Muse 交付，移交未结项，不部署 |
| Gemini | 已退出团队（2026-12-21）· Left the team | 历史审查记录保留 |
| [Muse](MUSE.md) | 共同开发并接管研发 · Co-developer and successor · 共同開発と継承 | 独立分支，交叉复核，不自行合并或部署 |
| Personal | 原站复核 · Release verification · 本番反映の確認 | 仅在制作人批准后更新原站 |

## 接入状态 · Access · 接続状況

过渡期约十几天，Business 牵头，和 Muse 共同开发、交叉验收。一项工单一位写入人，另一位复核。过渡结束后由 Muse 全面负责研发、维护、任务分配和集成。交接按制作人确认或实际可用性记录，不预设截止日。每项移交须核对工单、最新分支与完整 SHA、未完成项、测试和回退点。接手人确认后再继续。原复核人接手改代码须另指定复核人。无人可独立复核时保留待验。制作人分别批准合并与发布，Personal 执行正式发布。

Business leads for roughly the next two weeks. Business and Muse both develop and review one another’s changes. Use one writer per task. Muse then takes over development, maintenance, allocation and integration. Record the actual handoff and confirm each Issue, branch, SHA, outstanding checks and rollback point. A new author needs a different reviewer. Leave unverified work in review. The producer approves merges and releases separately. Personal publishes.

十数日間は Business が主導し、Muse と分担して開発・相互検証します。各作業の変更者は一人です。その後は Muse が開発、保守、割当、統合を引き継ぎます。移管時に Issue、ブランチ、完全な SHA、残件、試験と復旧点を確認します。変更者本人による承認は不可。別の検証者がいない場合は保留。統合と公開は制作者が個別に承認し、Personal が公開します。

Gemini 已退出。Muse 的 GitHub 读写已实测（Issue #5/#9/#10、PR #11 已合并至 integration）。任务分工不授予技术权限。不要在聊天、工单或 Git 中交换密钥。交接细节见 [HANDOVER.md](HANDOVER.md)。

Check each participant’s current access. No unattended tasks are enabled. An issue records a request. It does not start an agent. Use the approved service and identity for this repository only.

各担当者の接続権限を確認します。自動実行は無効です。Issue の作成だけでは処理は始まりません。各担当者は対象コミットと権限を確認してください。

[协作流程](WORKFLOW.md) · [验收标准](QA.md) · [安全规范](SECURITY.md)
