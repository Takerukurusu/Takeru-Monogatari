# 《猛物語》6.0 接手指南

来栖猛以同名自传式音乐专辑为起点，创作了这款记录现实行动与成长的个人 RPG。产品方向和验收由来栖猛决定。

## 接手第一步
先看 [研发指引](AGENTS.md)、[项目宪章](docs/product/PROJECT_CHARTER.md)、[决策](docs/management/DECISIONS.md) 和 [安全边界](SECURITY.md)。核实当前分支及提交，再读[待办](https://github.com/Takerukurusu/Takeru-Monogatari/issues)。使用 GitHub 时先确认仓库为私有。

## 当前阶段
个人工作空间持有正式 Sites。此处仅有产品资料、品牌横幅和 [labs](labs/README.md) 辅助实验。M00、M01、M01.1 尚未与正式源码比对。未收到净化源码前暂停新业务模块，不推测规则、数据结构或 MCP 实现。禁止连接正式数据库、读写 SAVE SLOT 001、新建站点或部署。

## 怎样继续
- 先在根目录运行 python3 tools/check.py 与 python3 tools/test_check.py。浏览器渲染另行检查。
- 收到文件后按[接收清单](docs/development/SOURCE_IMPORT.md)处理。历史版本见[提交索引](docs/management/BASELINES.md)。
- 在独立分支操作。交接时写明提交、已测和未测范围，使用[交接单](docs/development/WORKSPACE_HANDOVER.md)。正式回传尚未验证。

[贡献流程](CONTRIBUTING.md) · [测试指南](TESTING.md) · [源码比对表](docs/development/SOURCE_COMPARISON.md)
