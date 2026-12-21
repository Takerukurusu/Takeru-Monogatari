# 《猛物語》6.0 · Takeru Monogatari

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

每次开工，先读最新工单与 coordination/live，核对目标 SHA 和交接，再认领。未回读成功前不要开始写入。 / Check the Issue, handoff and SHA. Confirm the remote claim before editing. / 最新の Issue、引継ぎ、SHA を照合し、担当の登録を確認してから着手します。
## 团队分工 · Team · チーム

[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

来栖猛决定产品方向、规则、验收和发布。每项工作指定一名负责人。协作规范保存在 main，测试以工单指定的完整提交为准。

| 角色 / Role / 担当 | 交付内容 / Deliverable / 成果物 | 边界 / Limit / 制約 |
|---|---|---|
| 来栖猛 | 产品决策 · Product approval · 最終判断 | 决定合并与发布范围 |
| Business | 架构、实现与集成 · Integration · 設計と統合 | 核实反馈，集中交付，不部署 |
| Gemini | 已退出团队（2026-12-21）· Left the team | 历史审查记录保留 |
| [Muse](MUSE.md) | 独立开发、审查与验收 · Development, review & QA | 独立分支开发，不自行合并/部署，不碰正式存档 |
| Personal | 原站复核 · Release verification · 本番反映の確認 | 仅在制作人批准后更新原站 |

## 接入状态 · Access · 接続状況

过渡阶段（2026-12-21）：Gemini 已退出；GPT Business 高级模型额度受限且工作空间即将到期，剩余期间参与架构与复核；GPT Personal 负责正式运营与发布复核；Muse 负责独立开发、审查与自动化验收。Muse 的 GitHub 读写已实测（Issue #5/#9/#10、PR #11 已合并至 integration）。任务分工不授予技术权限。不要在聊天、工单或 Git 中交换密钥。交接细节见 [HANDOVER.md](HANDOVER.md)。

Check each participant’s current access. No unattended tasks are enabled. An issue records a request. It does not start an agent. Use the approved service and identity for this repository only.

各担当者の接続権限を確認します。自動実行は無効です。Issue の作成だけでは処理は始まりません。各担当者は対象コミットと権限を確認してください。

[协作流程](WORKFLOW.md) · [验收标准](QA.md) · [安全规范](SECURITY.md)
