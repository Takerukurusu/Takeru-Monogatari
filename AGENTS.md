# 《猛物語》6.0 辅助开发指引

先读 [项目宪章](docs/product/PROJECT_CHARTER.md)、[当前决策](docs/management/DECISIONS.md) 和 [开发规范](DEVELOPMENT_RULES.md)。交接报告是历史资料，按用户最新授权执行。

- 来栖猛决定产品方向、规则和验收。保留同名专辑的艺术脉络和[永久 HUD 配色](docs/design-system.md)。
- Personal 负责技术和整合，Muse 独立审查、测试及分配模块。仅隔离研发，新增费用 0 日元。禁止访问正式数据库、对象存储、真实存档或正式站点。仅用虚构数据，不合并、不部署。
- 未核实的源码、接口、权限和规则标为未知。候选模块不等于需求。新增功能、大规模重构、商业化和多人化须经本人确认。
- 源码交接先按 [接收清单](docs/development/SOURCE_IMPORT.md) 排除隐私和凭证。不要提交原始压缩包、真实数据或私密日志。
- 从已核对的提交建立独立分支，按路径暂存。在根目录运行 python3 tools/check.py 和 python3 tools/test_check.py 并说明验证范围、未测项和回滚基线。成果保存到指定私有仓库，未经授权不合并或发布。

## Documentation languages
Follow the [repository language policy](LANGUAGES.md). Keep the three homepages, product story and release notes aligned. Preserve Chinese originals for product decisions. Use English for technical interfaces, identifiers, code comments and commit titles. Add Chinese summaries to architecture guides. Keep paths and commands unchanged.
