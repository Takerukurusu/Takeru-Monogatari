# M00 架构说明

本模块使用零第三方依赖的 JavaScript ES modules，在 Node.js 24 环境测试；这只是辅助仓库的临时技术选择，不代表正式 Sites 的运行时。

| 路径 | 职责 |
|---|---|
| labs/modules/core | 模块描述校验、注册表 |
| labs/modules/ui | 作用域 CSS 设计变量与 M01 原生 DOM 组件 |
| labs/adapters/contracts | 本地模拟记录契约说明 |
| labs/adapters/mock | 无网络、无文件持久化的内存模拟适配器 |
| labs/mocks | 明确标记的虚构示例 |
| labs/tests | 独立、可重复的单元测试 |
| integration | 未来合并检查，不含真实适配实现 |

依赖方向：调用方注入模拟适配器 → 模块纯逻辑；UI 只消费呈现输入，不访问持久层。

M00 的记录只是通用测试夹具，不是角色、真实存档或数据库模式。没有 MCP 客户端、数据库连接、HTTP 请求、服务器、站点入口或部署配置。

[English architecture guide](en/ENGINEERING.md) · [Offline tests](../TESTING.md)
