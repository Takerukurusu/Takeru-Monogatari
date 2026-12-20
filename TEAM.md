# 《猛物語》6.0 · Takeru Monogatari
## 团队分工 · Team · チーム

[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

来栖猛决定产品方向、规则、验收和发布。每项工作指定一名负责人。协作规范保存在 main，测试以工单指定的完整提交为准。

| 角色 / Role / 担当 | 交付内容 / Deliverable / 成果物 | 边界 / Limit / 制約 |
|---|---|---|
| 来栖猛 | 产品决策 · Product approval · 最終判断 | 决定合并与发布范围 |
| Business | 架构、实现与集成 · Integration · 設計と統合 | 核实反馈，集中交付，不部署 |
| [Gemini](GEMINI.md) | 独立审查 · Code review · コードレビュー | 明确分配后可独立开发，不自行合并 |
| [Muse](MUSE.md) | 隔离验收 · QA evidence · 独立検証 | 记录实际结果，不改验收对象 |
| Personal | 原站复核 · Release verification · 本番反映の確認 | 仅在制作人批准后更新原站 |

## 接入状态 · Access · 接続状況

本次建立协作规范。Gemini 与 Muse 在本仓库的访问、写回和无人值守运行均待实测。任务分工不授予技术权限。接入时只选本仓库，通过官方界面授权。不要在聊天、工单或 Git 中交换密钥。

Access and unattended runs are unverified. An issue records a request. It does not start an agent. Use the approved service and identity for this repository only.

接続と自動実行は未検証です。Issue の作成だけでは処理は始まりません。各担当者は対象コミットと権限を確認してください。

[协作流程](WORKFLOW.md) · [验收标准](QA.md) · [安全规范](SECURITY.md)
