# 《猛物語》6.0 · Takeru Monogatari

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

每次开工，先读最新工单与 coordination/live，核对目标 SHA 和交接，再认领。未回读成功前不要开始写入。 / Check the Issue, handoff and SHA. Confirm the remote claim before editing. / 最新の Issue、引継ぎ、SHA を照合し、担当の登録を確認してから着手します。

先读[产品宪章](docs/product/PROJECT_CHARTER.md)、[开发边界](AGENTS.md)和[安全指南](SECURITY.md)。来栖猛负责最终决定。

1. [正式源码交接](https://github.com/Takerukurusu/Takeru-Monogatari/tree/caff7adb703654c73f1ec7bd62c082d438d516ac/sites-v23) 保留 v23 原件。Personal 已发布 v24 英文名称与图标兼容更新。两者之间的对应关系见[版本索引](docs/management/BASELINES.md)。
2. [研发分支](https://github.com/Takerukurusu/Takeru-Monogatari/tree/integration/v24-stability) 基于已验收增量。目录名 sites-v23 沿用交接路径。Personal 已确认原站 V26 发布，候选源码与原站分别核对。
3. [架构](docs/architecture.md) · [研发安排](docs/management/ROADMAP.md) · [待验证事项](docs/management/KNOWN_ISSUES.md) · [测试](TESTING.md)
4. Business 合并一批候选改动后交付[交接单](docs/development/WORKSPACE_HANDOVER.md)。Personal 核实原项目最新差异、模拟验收，经授权再发布。禁止整包覆盖或改动正式绑定。

## 联合研发

[团队](TEAM.md) · [协作](WORKFLOW.md) · [Muse](MUSE.md) · [首轮验收](QA.md)

先从 main 读取指引，再按验收单核对研发提交。初次接入只读，不需要提供真实身份或存档。
