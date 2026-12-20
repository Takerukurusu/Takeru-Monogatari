# 《猛物語》6.0 · Takeru Gatari 技术交接

**基线**　Sites 保存版本 23，源提交 `8835fd04f94b3c52408b593b3cc01119467d6241`，与核验时正式发布记录对应。目标仓库 Takerukurusu/Takeru-Monogatari，接收分支 original/6.0-2026-12-21。正式源树位于 `sites-v23/`，以下路径均相对该目录。五份报告在 `handover-v23/`。本报告与归档仅供获授权的私有研发使用。

## 1. 证据和范围

- **源码确认**　以下实现来自该提交。完整包 184 个文件，其中 183 个与 Git 内容一致，唯一模板化的是 .openai/hosting.json 的项目 ID。目录职责及清单见 FILE_TREE.md，核验表见 EXPORT_MANIFEST.md。正式基线包含业务初始值和照片，切勿改为公开仓库或公开预览。
- **平台元数据确认**　核验时正式项目 active，发布类型 publish，结果 succeeded，访问模式 public。GitHub 源码仓库是 private。二者权限独立。
- **历史反馈**　用户曾报告 iPhone 首次加载失败，随后反馈可以打开。未据此认定故障根因或修复。旧动画问题仅作回归项。
- **未核实**　生产表内容、数据量、云端备份实际可恢复性、运行期身份、自动化执行结果及设备表现均未检查。没有读取或更新存档。Git 源码不含托管层实现、外部 GPT 调度配置或部署凭据。

## 2. 技术栈与入口

React 和 React DOM 19.2.6、Next 16.3.4 接口、vinext 1.0.0-beta.5、Vite 8.0.13、Cloudflare Vite 插件 1.37.1、Wrangler 4.92.0、TypeScript 5.9.3、Drizzle ORM 0.45.2、Zod 3.25.76、Tailwind CSS 4.2.1。完整锁定版本和脚本见 DEPENDENCIES.md。README.md 是原脚手架文档。

- app/layout.tsx 引入 globals.css，配置标题、图标、清单和 viewport。app/page.tsx 的 Page 组合 Gate、Opening、Game。app/showcase.tsx 以本机模式区分演示和真实界面。演示退出码只控制本机视图。
- Game 用 view 在单页内切换 0 首页、1 任务、2 角色、3 资产、4 成就、5 档案、6 车库、7 设置、8 历史、9 创作、10 关系、11 探索、12 年度、13 存档、14 回忆录。#garage 与 #settings 可直达。view 和 Task.section 是两套编号。
- 业务分布在 Chronicle.tsx、collection.tsx、garage.tsx、life.tsx、widgets.tsx 和 vault.tsx。components/ui 是库，存在于树中不等于界面实际使用。脚本及依赖以原树为准，Business 的 labs 不会自动参与正式构建。

## 3. 请求、身份与数据

worker/index.ts 把每次请求的连接器绑定放入 lib/connector-context.ts，再交给 vinext/server/fetch-handler。开发模式有临时绑定逻辑。vite.config.ts 读取 hosting.json 映射 DB 和 BUCKET，使用占位资源。db/index.ts 通过 cloudflare:workers 的 env.DB 建立 Drizzle D1 客户端。

| 路由 | 机制 |
|---|---|
| GET /api | app/chatgpt-auth.ts 要求平台注入用户 ID 和邮箱。正式环境缺失返回 401。全量读取还尝试建立检查点。正安全整数 after 返回后续事件及偏移量。带 backups 且未走增量时先建检查点再列出备份。 |
| POST /api | JSON 请求。无身份或类型不合返回 403。普通请求含 rev、changes、settle。恢复请求含 rev、op、source。冲突 409，存储故障 503，其他校验错误 400。 |
| /media | 以用户 ID 和图片 ID 拼接 R2 键。POST 限 JPEG、特定照片请求头和 3,000,000 字节，校验起始字节，生成 UUID。GET 返回私有且不缓存的 JPEG。开发模式媒体和数据回退用户标识不同。 |
| GET /sky | 服务端调用 Open-Meteo 成田固定位置，5 秒超时，成功缓存 900 秒，失败返回空天气码。 |
| POST /mcp | JSON-RPC 工具入口，独立读取平台用户 ID 头。详见下节。 |

表结构由 db/schema.ts、drizzle/0000 和 0001 SQL 定义。events(owner, rev, stamp, body) 以 owner、rev 联合唯一，backups(owner, day, rev, body) 以 owner、day 联合唯一。body 是 JSON 文本。事件按用户和连续 rev 升序读取，读到断号即失败。正式存档归属依赖平台身份，界面中的槽位名并非表主键。不同身份不能假定共享数据。

app/store.ts 的 read 会加载恢复事件引用的 R2 快照，校验用户路径前缀和内容散列。data.ts 的 effective 从最后一个带 snap 的事件取快照，再接后续事件。restore 从内置 seed 和基线经验回放。因此只迁移数据库结构无法还原进度，修改种子顺序或初始数值也会改变回放结果。

## 4. GPT 和应用同步

app/mcp/route.ts 声明 server/discover、initialize、tools/list、notifications/ 前缀和 tools/call。源码声明协议 2026-07-28，初始化可回显传入版本。发现与列表分支在身份检查之前。实际调用要求 oai-authenticated-user-id。外部部署必须由可信网关验证并注入身份，不能直接信任浏览器自填头。

| 定义 | 参数与结果 |
|---|---|
| read_mou_save | 参数为空对象。按 owner 读事件并还原，返回 rev、plan、audit、exp、lv、sp、backup、schoolToday、finance、maintenance、garage、allocated、paid、dictionary、all、last、lastRestore。last 为有效日志末八项。 |
| sync_mou_save | 必填整数 rev 及对象数组 changes，可选布尔 settle。更新传 id，新增省略 id 可由服务端生成。回传 rev、exp、lv、sp 和传入 rev 后的变化。只有严格 true 才请求结算。 |

changes 字段按 tools/list 分组如下。Zod 及业务规则还会进一步限制取值。

- 字符串为 id、title、note、next、date、due、code、jTitle、jNote、jNext。
- 整数为 cat、status、action、kind、section、xp、km、cost。litres 为数值。arch、priority、full 为布尔值。
- 日期可为空或日期串，部分分区要求填写。状态 0–3 对应未开始、进行中、已完成、待确认。section 0–16 依次为任务、角色、资产、成就、履历、关系、创作、车库、培养、同步、财务、保养节点、互动、校历、存档操作、回忆录、车库档案。14 保留。车库 kind 0–5 对应里程、机油机滤、加油、维修、改装、其他支出。
- 输出置于 content 文本中的 JSON，section ≥15 的 next 被省略。调用失败可返回 isError。两工具均会尝试 checkpoint，读取工具也可能写入备份。本次未调用。

网页和工具共用 app/store.ts，按相同 owner 读写事件。网页首次及跨日全量拉取，同日有基础事件时请求 after，正常前台刷新约 60 秒，15 秒超时。请求序号、写锁、偏移和长度检查减少过期结果覆盖。失败时首屏受 ready 保护。同步回执依据 sync-check 的日期、事件位置和时间戳；工具调用成功本身不等于写入核对回执。

## 5. 冲突、奖励和恢复

1. write 先全读比对 rev，输入 changes 限 1–60，再扩展已有车辆支出的联动记录。使用 Zod、重复 ID、分区、任务编号、日期、SP 和校历校验，按递增版本批量插入。冲突后重新读取。page.tsx 的 recheck 及 reconcile.ts 做基准、本机、远端三方字段比较，同字段分歧交用户处理，遇恢复事件拒绝盲合并。
2. data.ts 以 s、q、r 等 ID 组织任务和其他条目。store.ts 仅在请求结算、普通任务、未归档、非取消、非周期、已完成且未支付时赋奖。XP 允许 0、10、30、80、200、500、2000。已设非零奖励不会被普通补丁覆盖。restore 按 paid 集合去重。周期按东京日、周一或特定月首重置。
3. 等级为 floor((1+sqrt(1+0.08×EXP))/2)，级内进度为 EXP−50×Lv×(Lv−1)，SP 总量为 Lv−1。sp-plan 记录九项分配，剩余量扣减已用值。page.tsx 的 unlocks 和 book 处理成就与展示，Chronicle.tsx 检查历史和纪念画，annualCompletions 处理年度统计。展示解锁和追加奖励分别处理。
4. funds 按日期取各项余额，现金流另算，流水不会自动改余额。bike 与 maintenance 计算车况、费用和提醒。page.tsx 可创建 linked- 关联支出，store.ts 维护已有联动。关键历史基线分散在多个文件。
5. checkpoint 每个用户每天最多一个，R2 保存有效事件快照，D1 保存引用。recover 支持 undo、version、daily、import，按 rev 校验，版本恢复禁止切开同一批时间戳。恢复通过追加事件保留历史。撤销奖励时还检查 SP 分配。每日检查点不保证包含当日最后一次修改。
6. vault.tsx 和 portable.ts 区分 JSON 与含图 .tgbackup，兼容旧 .mou。JSON 使用 MOU-001/1 和 SHA-256 摘要。MOU2 封包含四字节头长度、JSON 头和按序 JPEG，对 section 15、16 的匹配引用去重及核验，导入时可重新上传并重映射 ID。普通导出未加密。离线只读摘要单独用 PBKDF2 和 AES-GCM 保存至 localStorage。离线摘要不能恢复整套存档。

## 6. 美术、语言和时间

World.tsx 的 dress 使用正方形图集格，普通衣装 4×2，骑行装索引 4 和人民服各用专图，八套之外的索引 8 表示按月自动选衣。Street.tsx 的 Sprites 管理姿态、行走、摸猫序列、预载、左右停车和骑行。loading 或 ride 选择骑行服，骑行三个阶段约 1050、1560、1360 毫秒，结束回调进入 Workshop，抵达状态约 1250 毫秒。standArm、kickArm、图集帧和 globals.css 一起决定显示。环境音由 Web Audio 生成。public 下的图标、图集与原 CSS 一并保留。

widgets.tsx 的 timeSlot 自动按东京时间 05、08、16、18、23 点分段，也可手动覆盖。Scene 用月份、时段和天气类选择图层。collection.tsx 的 useSky 打开后约半小时刷新。language.ts 的 jp 优先处理特例及手填日文，种子字段匹配时使用 ja.ts 对应行，否则保留原文。设置保存在本机，生产环境注册 public/mou-sw.js，离线导航可回退 reader.html。

## 7. Business 接手与安全回传

1. 从 original/6.0-2026-12-21 创建单独研发分支，进入 sites-v23。保留现有 main 和 labs。授权范围仅包括源内固定内容，禁止把真实云存档、上传对象、日志或凭据加入仓库。原配置模板不指向生产。不要公开 CI 产物或启用自动托管。
2. 完整包已在隔离目录使用现有锁文件对应安装依赖执行 npm run build 成功，生成客户端和服务器产物。未从空缓存重装，未启动业务页面。两份 SQL 在内存 SQLite 创建空表并验证联合主键。reconcile 的独立字段、相同修改、冲突字段三例通过。无完整端到端测试结论。
3. 独立开发需 Node、npm、Worker 本地运行环境、隔离 D1/R2、测试身份和虚构夹具。先在测试副本隔离内置个人基线，再按 DEPENDENCIES.md 操作。禁用外部网络和真实通知。不得连接原正式服务做测试。纯静态托管不能运行这些后端。平台登录和 MCP 网关不会随 GitHub 自动迁移。
4. 回传时提交相对本分支的文件差异、测试记录和迁移影响说明。个人工作空间重新核对原 Sites 最新正式提交，按相对路径只应用获批准的增量，排除报告、labs、模板和正式绑定。版本漂移时逐文件三方合并。GitHub 分支没有被本次操作设置成 Sites 自动发布源。
5. 原项目后续发布须单独授权。只使用原项目源码工作流核对、构建、保存并发布到原项目，保留原访问与存储绑定。不得用当前空 ID 模板覆盖线上配置。变更数据结构前另行取得备份与恢复演练授权，先验证旧事件重放、旧快照和照片引用、重复请求、并发冲突、跨日和降级兼容。无法证明可回退时暂停迁移。代码回滚与数据恢复分开审批。
