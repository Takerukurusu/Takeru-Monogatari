# 猛物語 · 协作指引

[协作索引 / Collaboration / 共同作業](docs/governance/README.md) · [团队](docs/governance/TEAM.md) · [工作流](docs/governance/WORKFLOW.md) · [开发规范](docs/governance/DEVELOPMENT_RULES.md) · [测试](docs/governance/TESTING.md) · [验收](docs/governance/QA.md) · [语言](docs/governance/LANGUAGES.md)

- 这是公开仓库。先读 [安全说明](SECURITY.md)、[项目宪章](docs/product/PROJECT_CHARTER.md)、[决策](docs/management/DECISIONS.md)和最新工单。核对 coordination/live 的认领、交接和基线。确认写入范围并回读后再编辑。
- 一项工单一位写入人。使用独立分支及虚构数据，只发布脱敏结论。核对提交署名、材料来源和[授权范围](COPYRIGHT.md)。不接触正式站、存档、数据库或私密资料，不部署或创建替代站点。
- 在仓库根运行 python3 -B tools/check.py 与 python3 -B tools/test_check.py。候选工程按对应测试指南执行，记录未测项和回退方案。协作角色本身不授予权限。
- 拾音与 [Muse](MUSE.md) 参与研发与复核；现行授权分工见 [TEAM.md](docs/governance/TEAM.md)。

制作人分别批准合并与原 Sites 正式发布。发布只在原站由获得明确授权且有权限的操作方执行，不由 GitHub 事件自动触发。现行分工以 [TEAM.md](docs/governance/TEAM.md) 为准。

See [Team](docs/governance/TEAM.md) for current roles. The producer approves merging and live publication separately. / 現行の分担は [Team](docs/governance/TEAM.md) に準拠し、統合と公開は個別に承認します。

## 防臃肿法则 / Repository hygiene / 肥大化防止

此处为共同规则唯一来源，不另建重复文档。

1. **完成关 Issue、删分支：** 核实验收与交接后关闭 Issue；待验项并入主议题跟踪。仅删确认已合入、无独有提交、未决 PR 或回退依赖的临时分支。
2. **同类合并议题：** 先搜索现有 Issue，同类问题用一个主 Issue，保留关联和未完事项。
3. **不堆文档/二进制：** 更新现有文档与清单；不重复上传报告、源码副本、base64、构建包和无用素材。保留必要、获授权且有来源的最小文件。
4. **合并后自动删分支：** 对已核实可删的临时 PR 分支，合并后自动清理；平台设置不可用时在合并收尾执行。保护 main、coordination/live、original/*、有效发布/回退分支和协作者未完成工作。合并不触发部署。
5. **每轮顺带清理：** 交付前核对本轮有关的已完 Issue、已合并分支、重复文档与冗余资源，不新增清理报告。
6. **拿不准不删：** 用途、引用（包括动态资源/旧 PWA）、验收、回退或协作状态不明时先标待确认。不得强推、改写历史、删除真实存档/DB/R2。

English: Close verified completed issues; consolidate related issues; update existing docs and avoid redundant binaries; automatically remove eligible merged temporary branches; review related clutter each round; never delete if uncertain. Protect active work, original/rollback refs and real data.

日本語：検収済み Issue を閉じ、類似議題を統合し、既存文書を更新して不要なバイナリを増やさない。統合済みで安全な一時ブランチは自動削除、毎回関連する整理を行い、不明なら削除しない。作業中・原本・切戻し用 ref と実データを保護する。
