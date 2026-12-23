# 猛物語 · Team / 分工 / 役割

## 现行团队 / Current team / 現行チーム

2026-12-23：拾音与 Muse 共同研发，Business 进入终期交接并停止常规研发，Personal 不再负责 Sites 发布。制作人保留最终决策。常规 PR 固定最新 head、相关测试通过、无冲突和已知阻塞、有另一方核对证据时可自主合并；不重复全套已通过验收，不自审自合。正式 Sites 发布、正式数据/权限变更、远程历史改写及未明确授权的删除、墨团新动作更新须另获对应批准。角色不授予账户或数据权限。

2026-12-23: Shiyin and Muse co-develop; Business is in final handover and no longer handles routine development; Personal no longer publishes Sites. The producer retains final decisions. Routine PRs may merge on a pinned latest head with relevant passing checks, another contributor's review evidence, and no conflicts or known blockers; do not repeat passing suites or self-approve. Live publication, production data/permission changes, history rewrites, unapproved deletions and new Motuan animation updates require separate authorization.

2026-12-23：拾音と Muse が共同開発。Business は最終引継ぎのみ、Personal は Sites の公開担当外。制作者が最終判断します。固定した最新 head に関連テストの成功、他担当の確認証拠、競合・既知の阻害事項がなければ通常の PR を統合できます。合格済みの全検証を繰り返す必要はなく、自己承認は禁止です。本番公開、実データ・権限の変更、履歴改変、未承認の削除、墨团の新動作更新は別途承認が必要です。

| 角色 / Role / 担当 | 交付内容 / Deliverable / 成果物 | 边界 / Limit / 制約 |
|---|---|---|
| 制作人 · Producer · 制作者 | 产品决策、最终验收、发布范围 · Final decisions · 最終判断 | 保留最终决策及正式发布批准 |
| 拾音 · Shiyin | 联合开发、测试、原 Sites 版本保存及获准发布、GitHub 公开资料维护 · Co-development, QA, approved release and maintenance · 共同開発、検証、承認された公開と保守 | 独立分支；按上文合并；不自审自合、不擅自部署、改权限或访问真实存档 |
| [Muse](../../MUSE.md) | 联合开发、独立审查与复测 · Co-development and independent review · 共同開発・独立検証 | 独立分支；按上文合并；不自审自合或擅自部署 |
| Personal | 研发建议或复核（另行安排） · Advisory/review support when assigned · 指示に応じた開発・検証支援 | 不再负责 Sites 发布 · No Sites publication · 公開担当外 |
| Business | 终期交接 · Final handover · 最終引継ぎ | 保留历史贡献；仅交接任务 |


## 交接边界 / Handover boundaries / 移管の範囲

- 一项工单一位写入人；另一位核对同一提交与相关测试证据；已通过的检查无需重复，变更影响的检查须重新验证。未验不标通过。
- 原 Sites 只做经批准的差异更新，保留已有 URL、身份、数据库和存档；不上传私人资料、真实存档、密钥或构建包至公开 GitHub，不创建替代正式站。
- GitHub 公开资料只记录可公开的代码、版本、脱敏验收证据与贡献；不公开账户信息、私密工作空间内容或未经许可的素材。
- No additional spending without approval; no production data access in tests. Preserve the current rollback point. / 追加費用・権限変更は承認が必要。検証は架空データのみ。

[协作流程](WORKFLOW.md) · [验收](QA.md) · [安全](../../SECURITY.md)
