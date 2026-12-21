# 猛物語 6.0 — Business 辅助开发

> 历史资料 / Historical reference / 過去の資料 · [6.1 · V29](../CHANGELOG.md)

本目录保存独立功能模块及模拟测试，不是正式 Sites 工程。

- 项目：M00 基础模块与 M01 独立 UI 组件，v0.2.1-alpha。
- 禁止新建或部署替代站点；禁止连接或修改正式数据库；禁止读写 真实存档。
- v23 源码已在独立分支接收。正式架构见[技术说明](../docs/en/ENGINEERING.md)。本目录仅做模拟实验。
- 所有测试仅使用虚构数据；仅提交经审核可公开的脱敏成果。
- 正式工程合并必须在获取授权及源码、确认接口并人工审核后另行进行。

## 本地测试（不联网，不需要安装依赖）

在 Node.js 24 环境执行 `npm test`。测试不启动网站，不创建任何持久化存档。

## 文档与入口

- [开发规范](../docs/governance/DEVELOPMENT_RULES.md)
- [模块路线图](../docs/roadmap.md)
- [架构说明](../docs/architecture.md)
- [设计规范](../docs/design-system.md)
- [未来集成检查](../integration/README.md)
- [本地模拟契约](adapters/contracts/README.md)
- [M01 UI 使用指南](modules/ui/README.md)
- [视觉参考记录](../docs/m01-visual-reference.md)
- [版本日志](CHANGELOG.md)

## 项目交接入口
- [产品原文](../docs/product/PRODUCT_HANDOVER.md) · [项目宪章](../docs/product/PROJECT_CHARTER.md) · [研发指引](../AGENTS.md)
- [源码接收清单](../docs/development/SOURCE_IMPORT.md) · [跨空间交接单](../docs/development/WORKSPACE_HANDOVER.md)
- [当前决策](../docs/management/DECISIONS.md) · [研发安排](../docs/management/ROADMAP.md) · [问题登记](../docs/management/KNOWN_ISSUES.md)
