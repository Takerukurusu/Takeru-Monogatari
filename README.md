<h1 align="center"><img src="./assets/brand/monogatari.svg" width="100%" alt="猛物語 6.0 · Takeru Monogatari"></h1>

<p align="center"><strong>◆ 简体中文</strong>　 · 　<a href="./README.en.md">English</a>　 · 　<a href="./README.ja.md">日本語</a></p>

<p align="center"><em>音乐专辑记录过去，人生 RPG 管理现在，成长系统规划未来。</em></p>

<p align="center"><a href="docs/zh-CN/ORIGINS.md">创作背景</a> &nbsp;·&nbsp; <a href="CHANGELOG.md">更新日志</a> &nbsp;·&nbsp; <a href="docs/en/ENGINEERING.md">技术说明</a> &nbsp;·&nbsp; <a href="LANGUAGES.md">语言规范</a></p>

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

源自来栖猛的同名自传式音乐专辑，《猛物語》将现实行动与长期成长记录结合，构成一款个人专属的人生 RPG。

## ◆ 仓库导览

**《猛物語》6.0 · Takeru Monogatari** 把现实任务、角色成长、车辆养护和人生档案串在一起。网页与 GPT 通过同一套事件记录同步进度。

| 工程状态 | 入口 |
|---|---|
| 正式运行 | Personal 已确认 Sites V26 发布，产品版本仍为 6.0 |
| 源码交接 | [v23 原始基线](https://github.com/Takerukurusu/Takeru-Monogatari/tree/caff7adb703654c73f1ec7bd62c082d438d516ac/sites-v23) · [技术审查](https://github.com/Takerukurusu/Takeru-Monogatari/blob/2137d6b6efcb25eaf5e3122cb6af68ba2c4c7cde/docs/development/V23_REVIEW.md) |
| 当前研发 | [隐私与存档可靠性](https://github.com/Takerukurusu/Takeru-Monogatari/tree/integration/v24-stability) · 未发布 |
| 分工 | Business 集中开发与模拟验证，Personal 复核差异并负责正式更新 |

main 汇总资料和独立实验。正式源码与候选改动分别保存在上方分支。GitHub 用于版本管理，不保存真实存档备份。

| 入口 | 内容 |
|---|---|
| [产品档案](docs/product) | 创作背景、项目沿革、设计原则 |
| [辅助模块](labs/README.md) | M00 基础框架、M01 组件库与 M01.1 深藏蓝金色 HUD |
| [源码接收流程](docs/development/SOURCE_IMPORT.md) | 交接、敏感文件排查与备份验证 |

[接手指南](START_HERE.md) · [安全规范](SECURITY.md) · [作品署名](COPYRIGHT.md) · [事项管理](docs/management/ISSUES.md)

## ◆ 联合研发

Business 负责拆分与集成，Muse 独立开发或验收，Personal 核对原站并按制作人批准发布。

[团队分工](TEAM.md) · [协作流程](WORKFLOW.md) · [验收清单](QA.md) · [Muse](MUSE.md)

## ◆ 开发边界

只用虚构数据测试，成果保存在本私有仓库。禁止创建或部署替代站点、连接或修改正式数据库、读写唯一正式存档 SAVE SLOT 001。技术栈、数据库结构与 MCP 接口以源码核实为准。正式集成须取得授权和源码，确认接口并经人工审核。
