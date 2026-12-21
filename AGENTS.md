# 《猛物語》6.0 辅助开发指引

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

每次开工，先读最新工单与 coordination/live，核对目标 SHA 和交接，再认领。未回读成功前不要开始写入。 / Check the Issue, handoff and SHA. Confirm the remote claim before editing. / 最新の Issue、引継ぎ、SHA を照合し、担当の登録を確認してから着手します。

先读 [项目宪章](docs/product/PROJECT_CHARTER.md)、[当前决策](docs/management/DECISIONS.md) 和 [开发规范](DEVELOPMENT_RULES.md)。交接报告是历史资料，按用户最新授权执行。

- 来栖猛决定产品方向、规则和验收。保留同名专辑的艺术脉络和[永久 HUD 配色](docs/design-system.md)。
- Business 仅做隔离研发。禁止访问正式数据库或读写 SAVE SLOT 001，禁止部署、替代站点和未经授权的正式工程修改。测试只用虚构数据。
- 未核实的源码、接口、权限和规则标为未知。候选模块不等于需求。新增功能、大规模重构、商业化和多人化须经本人确认。
- 源码交接先按 [接收清单](docs/development/SOURCE_IMPORT.md) 排除隐私和凭证。不要提交原始压缩包、真实数据或私密日志。
- 从已核对的提交建立独立分支，按路径暂存。在 main 运行 python3 tools/check.py 和 python3 tools/test_check.py，含交接源码的候选分支按 [测试指南](TESTING.md) 做定向检查。说明验证范围、未测项和回滚基线。成果保存到指定私有仓库，未经授权不合并或发布。

## Documentation languages
Follow the [repository language policy](LANGUAGES.md). Keep the three homepages, product story and release notes aligned. Preserve Chinese originals for product decisions. Use English for technical interfaces, identifiers, code comments and commit titles. Add Chinese summaries to architecture guides. Keep paths and commands unchanged.

## 联合研发 · Shared review

从 main 读取[团队分工](TEAM.md)、[协作流程](WORKFLOW.md)及[验收标准](QA.md)。[Muse](MUSE.md) 读取验收指引。Gemini 已退出。记录规范版本和待测提交，不把两个分支混用。若连接器无法读取指定版本，明确报告缺口。

- 每项任务记录负责人、允许路径、完整 SHA、测试与回退依据。仅在明确授权范围内写入，禁止自行合并、改权限或启动后台任务。
- 已有私有工程内容只在获准的环境中处理。工单与评论只留脱敏证据。禁止访问正式对象存储、调用真实存档工具或把线上身份用于测试。
- 角色指引不会开通访问。保持既有测试 Space 冻结，不恢复每日刷新，不接入私人消息。
