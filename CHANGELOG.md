# 更新日志

**简体中文** · [English](CHANGELOG.en.md) · [日本語](CHANGELOG.ja.md)

## 6.3 · Sites V32 · 2026-12-23

- 实用性改造：任务前置、首页今日行动、财务与车库快速录入、统一摘要隐私、本月预算；不增加自动奖励。
- MOU-001/2 备份兼容保护，修复离线阅读器与照片 ID 偶发失败，保留原有存档及认证边界。
- 墨团统一素材、静态资源压缩、依赖升级与 GitHub Actions 自动检查。
- 制作人批准后在原 Sites 发布成功；V31 为回退点。公开代码基线为 [8e53d594](https://github.com/Takerukurusu/Takeru-Monogatari/commit/8e53d5949b259515544c0a2f2b5e2ea5a0357a14)，脱敏仓库不得直接覆盖正式站。
- 正式候选隔离专项 67/67、TypeScript、ESLint、构建，以及模拟 D1/R2 完整照片备份与恢复通过；制作人确认正式站标题 6.3。iPhone 完整交互、读屏和正式并发仍待验收。V31 不支持导入 MOU-001/2 新备份。[发布回执](https://github.com/Takerukurusu/Takeru-Monogatari/issues/14#issuecomment-7977798244)

## 6.2 · Sites V31 · 2026-12-22

- 音乐播放器改为深蓝金色唱片 HUD；默认收起，展开显示曲名、封面及播放、暂停、停止。收起时继续播放。
- 仅调整播放器与样式，不修改音乐控制器、原站存储逻辑和身份绑定。隔离浏览器交互验证通过，音乐回归 9/9，TypeScript、构建通过，ESLint 0 错误、0 警告。
- 原 Sites V31 正式发布成功，V30 保留回退点；iPhone 真机与读屏验收仍待完成。

## 6.2 · Sites V30 · 2026-12-22

- 十个只读展望、《夜行成田》8-bit REMIX 背景音乐（默认关闭、循环）、离线副本移除与旧版本写回竞态保护。
- 已按原站 V29 做差异集成，保留其已有功能及身份、存储绑定和回退点。正式部署确认成功；未经读取或修改真实存档。
- 候选与最终集成的隔离回归均为 37/37 文件通过；独立 QA17 测试 8 个场景通过；TypeScript、构建通过，ESLint 0 错误、1 个图片提示。iPhone 实机、读屏、持续运行验收仍待完成。
- GitHub [PR #113](https://github.com/Takerukurusu/Takeru-Monogatari/pull/113) 是研发候选，非原 Sites 完全一致源码。未合并该 PR。
- 制作人确认拾音加入联合研发及维护；Muse 继续共同开发与独立审查。[团队分工](docs/governance/TEAM.md)

## 6.1 · Sites V29 · 发布记录日期 2026-12-22

- 模块面板与到期提醒
- 搜索、日历和快速新增支出
- 转场、成就、界面优化和按需加载
- 隔离回归 174/174，ESLint 0 错误、0 警告。真机和读屏验收待完成。

## 6.0 · Sites V28 · 2026-12-21

- 改进弱网存档和编辑冲突处理，完成代码质量整改。

## 2026-12-21 · [猛物語 6.0 · V26](docs/zh-CN/V26.md)

历史记录分批加载，翻看较早的修改时可以回到上一次记录。断网时显示离线提示，重新连接后可重新读取。静态资源缓存异常时会尝试从网络加载。

## 2026-12-21 · 三方联合研发 1.0

新增单一任务登记、路径预留、版本与依赖检查、独立复验和接力记录。正式 V26 未变。

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

## 历史候选 · 当时未发布

候选分支已接入所有者核对与快照回读，改进读取诊断和版本提示。身份映射与构建产物待验证，暂停发布。新增联合研发指引及工单、验收和 PR 模板。 [QA](docs/governance/QA.md)

## Sites v24 · 2026-12-21

Personal 已发布英文名称统一更新。新旧图标路径并存，产品保持 6.0。

## lab-v0.3.0-alpha · 2026-12-21

改进 ZIP 分类初筛，修正基线与路径，新增视觉素材、字体、第三方声明和源码比对模板，统一辅助环境与贡献测试指南。

## 2026-12-21 · 辅助仓库整合

辅助模块移至 labs，增加交接、安全、素材来源、事项模板与离线检查。

## 文档整理 · 2026-12-21

统一三语入口与更新记录，内部文档按用途选择语言。归档交接报告，校准五项 HUD 配色并整理源码接收清单。

## v0.2.1-alpha · M01.1

加入像素图标、经验条、折叠分组和底部导航。

## v0.2.0-alpha · M01

加入原生 DOM 组件和局部样式。

## v0.1.0-alpha · M00

建立模块注册表、纯内存模拟数据与隔离测试。

[研发明细](labs/CHANGELOG.md) · [简体中文](./README.md)
