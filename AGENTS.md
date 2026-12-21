# 猛物語 · 协作指引

[协作索引 / Collaboration / 共同作業](docs/governance/README.md) · [团队](docs/governance/TEAM.md) · [工作流](docs/governance/WORKFLOW.md) · [开发规范](docs/governance/DEVELOPMENT_RULES.md) · [测试](docs/governance/TESTING.md) · [验收](docs/governance/QA.md) · [语言](docs/governance/LANGUAGES.md)

- 这是公开仓库。先读 [安全说明](SECURITY.md)、[项目宪章](docs/product/PROJECT_CHARTER.md)、[决策](docs/management/DECISIONS.md)和最新工单。核对 coordination/live 的认领、交接和基线。确认写入范围并回读后再编辑。
- 一项工单一位写入人。使用独立分支及虚构数据，只发布脱敏结论。核对提交署名、材料来源和[授权范围](COPYRIGHT.md)。不接触正式站、存档、数据库或私密资料，不部署或创建替代站点。
- 在仓库根运行 python3 -B tools/check.py 与 python3 -B tools/test_check.py。候选工程按对应测试指南执行，记录未测项和回退方案。协作角色本身不授予权限。
- [Muse](MUSE.md) 参与研发与复核。[Gemini](GEMINI.md) 为历史指引，未获重新指派不参与。

过渡期由 Business 与 Muse 分工开发、交叉复核。交接以记录和制作人确认为准，不因时间自动生效。制作人分别批准合并与发布，正式站由 Personal 操作。

Business and Muse cross-review during transition. Handover requires confirmation. The producer approves merging and publishing separately. Personal operates the live site.

移管中は Business と Muse が分担し、相互に確認します。移管には確認が必要です。マージと公開は個別に承認し、本番公開は Personal が担当します。
