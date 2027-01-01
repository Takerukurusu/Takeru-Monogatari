<h1 align="center"><img src="./assets/brand/monogatari.svg" width="100%" alt="猛物語 · Takeru Monogatari"></h1>

**当前发布版 6.7.0（游戏 6.7 · Sites V44，制作人已体验并批准发布）。**

<p align="center"><strong>◆ 简体中文</strong>　 · 　<a href="./README.en.md">English</a>　 · 　<a href="./README.ja.md">日本語</a></p>

<p align="center"><strong>把今天做过的事，写进自己的冒险。</strong></p>

<p align="center"><a href="CHANGELOG.md"><strong>6.7.0 已发布</strong></a>　◆　<a href="docs/zh-CN/ORIGINS.md">创作背景</a>　◆　<a href="CHANGELOG.md">更新日志</a></p>

《猛物語》从同名自传式音乐专辑走到手机屏幕上。在这款个人生活 RPG 里，完成一项委托、给车加一次油、写下一段回忆，都会成为以后能查到的记录。

## 从街头出发

<p align="center"><a href="./assets/screens/street.webp"><img width="49%" src="./assets/screens/street.webp" alt="夜晚的主街，角色和墨团站在街灯下"></a> <a href="./assets/screens/garage.webp"><img width="49%" src="./assets/screens/garage.webp" alt="像素车库里的车辆与部件检查入口"></a></p>

**主画面**　成田全景进入各生活模块。点击地面步行，连接地点可走到出口切换；允许骑行的区域接近车辆后选择骑行或车库。

**车库**　记下里程、油量和花费。相邻两次都加满时，可查看每升行驶公里数。换油提醒按里程计算。

## 一件事，从计划到回顾

<p align="center"><a href="./assets/screens/tasks.webp"><img width="32%" src="./assets/screens/tasks.webp" alt="任务大厅"></a> <a href="./assets/screens/archive.webp"><img width="32%" src="./assets/screens/archive.webp" alt="档案"></a> <a href="./assets/screens/settings.svg"><img width="32%" src="./assets/screens/settings.svg" alt="设置"></a></p>

**任务大厅**　用任务树区分主线、支线和等待触发的事项。切到日程安排日期，完成后再结算。

**档案**　按名称、编号、备注或日期搜索。打开历史记录查看变化，或从年度回顾重新翻阅这一年。

**设置**　选择中文、日语或日中对照，调整环境与车辆音效，也可以关闭天气联动。

<sub>历史界面示例，拍摄版本未核实。设置页为不含个人资料的示意图。</sub>

## 比如，一次周末骑行

出发前，在任务大厅记下“检查轮胎”。到加油站后，在车库录入表显里程和加油量，勾选关联支出即可把费用记入流水。回家后，完成任务，再把沿途的故事写进回忆录。

- **角色成长**　符合条件的任务完成后结算经验。角色页能查看等级、距离升级还差多少经验，以及各条成长路线。
- **收支与余额**　按月查看收入和支出。车费可以关联流水，账户余额另行记录，方便和实际账面核对。
- **历史与回忆**　历史记录保留修改轨迹，回忆录用来写下当时的感受。网页和 GPT 通过同一套事件记录衔接。

## ✨ 功能亮点

| 模块 | 说明 |
|---|---|
| 任务大厅 | 主线/支线/等待触发，经验结算，角色成长 |
| 像素车库 | 里程油耗、保养提醒、车辆档案与本人照片 |
| 音乐与墨团 | 可扩展曲库、旋转黑胶、状态动作 |
| 财务 | 收支流水、账户余额、月度报表 |
| 回忆录 | 历史轨迹、年度回顾、故事记录 |
| 界面显示 | 中文 / 日本語 / 日中对照（两种语言，三种显示模式） |

## 6.7 发布范围

- 七组男装步态过渡帧，锁定原有脸部与头部尺寸；女装正面、背面以及黑制服侧面改进。
- 三猫户外特色动作 V2；主页女装背面引用修正；商场与车站夜间局部照明优化。
- 17 首原有 8-bit 场景 BGM 保持，CD 优先；没有新增运行时依赖。
- 制作人已实际体验并批准发布；收集的后续动画、房间、衣柜、纪念画及加载体验改进归入 6.8，不在本版宣称已经修复。
- [素材及署名](docs/assets/ASSET_INVENTORY.md) · [第三方许可](docs/assets/THIRD_PARTY_NOTICES.md)

## 6.6 发布范围

- 全新成田全景主界面、统一深蓝金 HUD 和独立地标。17 个场景（12 个新增）含东成田站入口、改札、站台和连络通道。
- 九套服装四向行走、真实近远比例、独立脚步声、前景遮挡与三猫特色动作；两处允许骑行的区域支持上下车、停车和轮胎随位移转动。
- 七组双向步行连接、京成三站免费场景交通；不产生真实或游戏扣费。PixiJS 步行渲染目标 60 FPS，停留 30 FPS（不承诺实机持续达到）。
- 17 首原创新场景 8-bit BGM，CD 播放时让位；新增昼夜季节、天气与交通细节。
- 伙伴档案、年度人生画报图片导出和每日核对差异刷新；实际记录始终由本人确认。
- [素材及创作者](docs/assets/ASSET_INVENTORY.md) · [第三方许可](docs/assets/THIRD_PARTY_NOTICES.md)

### 新场景原画（非实机截图）

<p align="center"><img width="49%" src="sites-v23/public/narita-scenes/naritasan-main-hall-v1.webp" alt="成田山新胜寺"> <img width="49%" src="sites-v23/public/narita-scenes/keisei-narita-platform-v1.webp" alt="京成成田站"></p>

## 6.5 发布范围

- [x] 三猫伙伴、回家场景与纪念角：独立互动和同行切换，天使猫飞行、电子猫代码形态、关系图鉴。
- [x] 墨团智能建议、免费 GPT 每日核对桥、语音/文字拆任务和章节草案；本人确认才写入与结算。
- [x] 出征与等待回音、晚间总结、低精力模式；房间挂历、音乐和休息热点。
- [x] 成田像素地图、地标唱片、四季天气；原有隐私开关和手动播放保留。
- [x] 音乐收藏墙、年度及进度分享卡预览与下载、九号衣装。

- [x] V39 稳定性更新：九套服装动作、三猫互动、五地点切换、年度图卡选择和挂历；修复人物/车辆素材加载失败、出发卡顿、缓存及语音冻结。


- [x] V40 / 6.5.1：九套衣装和三猫动作细化、地图独有地标、离线公开底图预览、标题模糊搜索、车库出行估算、黑胶收藏墙、勋章及四季分享卡。地图逐步接入 Tiled、Fuse.js、Dexie、PixiJS 与 Howler。

### 6.5.1 / V40 新界面（隔离环境）

<p align="center"><a href="./assets/screens/v40-map.jpg"><img width="32%" src="./assets/screens/v40-map.jpg" alt="成田地图与地标"></a> <a href="./assets/screens/v40-vinyl.jpg"><img width="32%" src="./assets/screens/v40-vinyl.jpg" alt="黑胶收藏墙"></a> <a href="./assets/screens/v40-seasons.jpg"><img width="32%" src="./assets/screens/v40-seasons.jpg" alt="四季分享卡"></a></p>

<sub>V40 公版组件在 WebKit 隔离浏览器运行，仅虚构数据，非 iPhone 实机截图。</sub>

### 6.5 实际界面（隔离环境）

<p align="center"><a href="./assets/screens/v65-home.jpg"><img width="49%" src="./assets/screens/v65-home.jpg" alt="6.5 Home"></a> <a href="./assets/screens/v65-map.jpg"><img width="49%" src="./assets/screens/v65-map.jpg" alt="6.5 Narita map"></a></p>

<sub>截图为 V39 公版实际房间组件和地图的隔离浏览器运行画面，仅虚构数据；不含私人资料或真实存档，并非 iPhone 真机。</sub>

## 第三方开源技术

V40 选择免费开源库的本地功能，不使用付费 API、新增订阅或外部分析服务。

- **地图/搜索：** [Tiled](https://github.com/mapeditor/tiled)（开发期地图编辑）、[Fuse.js](https://github.com/krisk/Fuse) 7.5.0（标题模糊检索）、[Dexie.js](https://github.com/dexie/Dexie.js) 4.4.7（公开地图离线预览）、[PixiJS](https://github.com/pixijs/pixijs) 8.24.0（地图天气）、[Howler.js](https://github.com/goldfire/howler.js) 2.2.4（地图刻度音效）。
- **开发测试：** [Playwright](https://github.com/microsoft/playwright) 1.66.1、[Pixelmatch](https://github.com/mapbox/pixelmatch)、[PNGJS](https://github.com/pngjs/pngjs)、[Web Vitals](https://github.com/GoogleChrome/web-vitals)、[esbuild](https://github.com/evanw/esbuild)，仅本地测试、画面比较与诊断，不是新增生产功能。

[查看完整依赖、许可证、版本与边界](docs/assets/THIRD_PARTY_NOTICES.md)。本项目原创内容并未因此授予开源许可。

## 6.4 发布范围

- [x] 黑胶唱片显示当前专辑封面，播放时旋转、暂停冻结；新增可扩展曲库与选曲
- [x] 墨团按保存、复核、等待同步及庆祝状态切换动作；不再遮挡离线提示
- [x] 车库照片仅本人可上传、查看、替换；读回核对，失败保留原照片
- [x] 继承 AS-01 私有内容隔离，增强安全回归测试、缓存一致性和离线恢复验证，精简未使用资源

### 6.4 实际界面（隔离环境）

<p align="center"><a href="./assets/screens/v64-music.jpg"><img width="32%" src="./assets/screens/v64-music.jpg" alt="黑胶音乐与选曲"></a> <a href="./assets/screens/v64-motuan.jpg"><img width="32%" src="./assets/screens/v64-motuan.jpg" alt="墨团状态动作"></a> <a href="./assets/screens/v64-vehicle.jpg"><img width="32%" src="./assets/screens/v64-vehicle.jpg" alt="车库照片管理"></a></p>

<sub>截图来自 6.4 正式组件在隔离浏览器中的运行演示；仅虚构数据，不含真实存档或私人照片，并非 iPhone 真机截图。</sub>

## 6.3 发布范围

- [x] 真实任务前置关系与首页每日行动建议，任务完成仍由本人确认
- [x] 财务与车库数字快速录入，统一摘要隐私开关与按月预算
- [x] MOU-001/2 存档兼容保护、照片备份与恢复改进
- [x] 墨团统一素材、资源压缩、依赖升级及自动化检查

## 6.2 发布范围

- [x] 十个只读展望：本周、成长、财务、车库、年度、存档、探索、成就、回忆、历史
- [x] 《夜行成田》8-bit REMIX 背景音乐，深蓝金唱片 HUD，默认关闭、手动播放、收起后继续循环
- [x] 本机离线阅读器移除与旧快照写回竞态保护
- [x] 继承 6.1 原站功能与存档安全边界

## 6.1 已发布功能

- [x] 模块面板与到期提醒
- [x] 搜索、日历和快速新增支出
- [x] 转场、成就、界面优化和按需加载

### 后续验收

- [ ] 面板已接入记录，真实环境的数据显示仍待验收
- [ ] 真机与读屏验收

## 版本与开发

6.7 已在原 Sites 发布（V44）；V43 及此前版本保留回退。GitHub 公开源码为 6.7.0，真实存档、私人资料和生产配置不入仓。禁止用公开归档覆盖正式站。

[历史记录 · 6.0 · V26](docs/zh-CN/V26.md) · [GitHub Releases](https://github.com/Takerukurusu/Takeru-Monogatari/releases) · [产品档案](docs/product) · [实验模块](labs/README.md)

[个人原创作品，仅供展示与授权协作。保留所有权利。](COPYRIGHT.md) · [协作索引](docs/governance/README.md)

## 团队与贡献者

- **制作人 来栖猛**　产品决策、最终验收与发布批准
- **拾音（GPT）**　美术与原创音源主导、联合开发、测试、原 Sites 保存及公开资料
- **Muse（Meta Muse AI）**　联合开发、功能整合、独立审查与复测
- **ChatGPT（制作人账户 Personal、Business）**　联合开发、技术攻关及质量保障；Business 已退出，贡献署名保留
- **Grok（Grok Bot）**　独立研发、架构审查、技术攻关及世界观考据（含代码审查与 QA）；2027-01-01 起任期 14 日，任期结束后仍署名
- **Gemini**　已于 2026-12-21 退出，历史审查贡献署名保留

无论参与长短，贡献者均署名。角色与授权见 [TEAM.md](docs/governance/TEAM.md)。

<details>
<summary>开发协作</summary>

仅在隔离副本使用虚构数据。现行分工与授权见 [TEAM.md](docs/governance/TEAM.md)。

[交接指南](docs/governance/HANDOVER.md) · [团队分工](docs/governance/TEAM.md) · [验收清单](docs/governance/QA.md) · [安全规范](SECURITY.md) · [作品署名](COPYRIGHT.md) · [协作看板](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md)

[START HERE](docs/governance/START_HERE.md) · [Workflow](docs/governance/WORKFLOW.md) · [Muse](MUSE.md) · [Engineering](docs/en/ENGINEERING.md) · [Languages](docs/governance/LANGUAGES.md) · [Source intake](docs/development/SOURCE_IMPORT.md)

</details>
