# 《猛物語》6.0 工程架构

依据 [v23 技术审查](https://github.com/Takerukurusu/Takeru-Monogatari/blob/2137d6b6efcb25eaf5e3122cb6af68ba2c4c7cde/docs/development/V23_REVIEW.md)。Personal 报告 v24 更新了英文名与图标。下表使用源码内相对路径。

| 入口 | 职责 |
|---|---|
| app/page.tsx · app/World.tsx · app/Street.tsx | React 单页、场景及动作 |
| worker/index.ts · vite.config.ts | vinext、Vite 与 Cloudflare Worker 请求环境 |
| app/api/route.ts · app/mcp/route.ts | 网页与 GPT 的两个入口，共用 app/store.ts |
| db/schema.ts · app/store.ts | Drizzle 与 D1 记录事件和每日索引，R2 存放快照与图片 |
| app/data.ts · app/reconcile.ts | 事件回放、奖励去重、编辑冲突比较 |
| app/vault.tsx · app/portable.ts | 备份导入导出、照片引用和离线摘要 |

完整读取也可能创建检查点。版本号、每日备份和离线摘要用途不同。测试不得调用真实接口。M00 的内存记录不能替代正式存储。M01 与 M01.1 仅复用通过审查的视觉和交互规则。

[English](en/ENGINEERING.md) · [实验目录](../labs/README.md)
