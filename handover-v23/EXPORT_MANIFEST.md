# 交付清单 · 两个独立归档

《猛物語》6.0 · Takeru Gatari  ·  Sites v23  ·  Git `8835fd04f94b3c52408b593b3cc01119467d6241`

## 私有完整源码包

`Takeru-Monogatari-6.0-Source.zip` 于 2026-12-21T04:15:12+09:00（东京）封装。按补充授权保留源内固定个人信息、历史基线、日文对照、角色图、实车照片。**本包含明文私人资料，限本人及获授权研发人员使用。** 不含云端存档、R2 内容、生产凭据或 Git 历史。

184 个原路径，183 个文件和 Git 原文逐字节一致。唯一差异是 .openai/hosting.json，项目 ID 留空，原逻辑、文件权限、DB、BUCKET、mcp 声明保留。大小 17,992,706 字节。ZIP SHA-256 为 `831b1fe8a9a3eb555c0634bb147052ee6ed82bc091f5aa98da0714580bdd6987`。已核对路径集合、解压 CRC、各成员与正式提交的对应关系。下面的排除行号与 218 个成员只适用于另一个脱敏包。两个 ZIP 不重复纳入 Git，分支以展开的完整包为准。

两个 ZIP 共用下表中 173 个原件。完整包不含 _handover 和 .example。为核验完整包，将下表中这两类路径替换为下列 11 个成员。

| 私有包路径 | 字节 | SHA-256 |
|---|---|---|
| .openai/hosting.json | 90 | 183baf07d4f7d82c8626fe6edb250c44b7b3cd61e1fc4a0950be569dbe4eb691 |
| app/Chronicle.tsx | 5320 | 5ace28d5600e8685e8eea5ceaa27306d1442d165017a817cfdabf12e063574ce |
| app/collection.tsx | 10557 | 435f171d31a36126246f3c22c30b1f1d35447980e38f12994a5be0a21531af59 |
| app/data.ts | 20736 | 013dc41985a807b0615f6f56c8666ac1160f7ca9cf4d165e02c263da16f17837 |
| app/garage.tsx | 8967 | 6484ec2eb72bfb0771a26c0ba5d6d45de90872f0ea59653bd1471cc8652e6f08 |
| app/ja.ts | 9668 | c6b03f25c77f02c72351f31c13bc8e5ef91f53dad34546495d5a86c297a089bb |
| app/language.ts | 1855 | 006c3a366ee0078aef29c63f724d9effed52c457057759131be36b94ae879f76 |
| app/life.tsx | 11036 | d3169450df1cc979e0e2835794d85edafe7faf03c2109e1f0f6df3a1d918795b |
| app/page.tsx | 52219 | 9b9734fbe16e9b939877f497f3a6f6c98d2547151c432d756f1d3668b5df6529 |
| app/widgets.tsx | 5916 | f042f4ba4be408c7d1488e4db5a4c5bb7f08cae6653dbbbd40893e8c71d477ce |
| public/v161s.jpg | 649518 | 450a459099f65fee0bc0d7cc69abf9306deb9891702c6bcaa97054aa2c89e0b9 |

## 脱敏审阅包

《猛物語》6.0 · Takeru Gatari  ·  Sites v23  ·  Git `8835fd04f94b3c52408b593b3cc01119467d6241`

打包时间为 2026-12-21T04:12:57+09:00（日本时间）。Sites 元数据核对结果为最新版 23，部署类型 publish，状态 succeeded，部署地址匹配当时正式地址。保存版本 source.commit_sha 与本地 HEAD 一致。文件取自该提交 Git blob，不取工作目录生成物。诊断阶段仅对首页和登录路径做无会话 HEAD 检查，未执行页面或请求存档。

**仅供代码审阅和增量研发，不可整包覆盖、构建或部署。**

- 正式树共 184 项。原路径逐字节原件 173 个，其中 public 原件 46 个。另有 44 份原行片段及 1 个空项目 ID 模板，ZIP 共 218 个文件。五份 Markdown 单独提供。
- ZIP 文件名为 Takeru-Monogatari-6.0-Redacted.zip，大小 17,339,864 字节，解压后 18,074,908 字节。
- ZIP SHA-256 为 `e33f71aee4a15534c46b3659be86a52c657a3040aa88017be51febd2223a761a`。可用 `shasum -a 256 Takeru-Monogatari-6.0-Redacted.zip` 比对。所有成员已解压读回并通过 CRC、路径及内容核查。原件与指定提交逐一比较，片段与原文件对应行比较。下表仅对交付内容计算 SHA-256。
- 白名单限该提交。排除版本历史、.git、运行状态、构建产物、日志、缓存、依赖目录、音乐、真实存档、实车照片、上传对象、账户资料、令牌和正式配置。对文本作凭据模式和私人常量排查、对图片作缩略图及元数据标记筛查。保留用户要求的游戏角色造型、宠物、车绘、书法标志和场景。仍属个人作品，限私有交接。模式检查不能证明绝无遗漏。
- 未读取或写入正式存档，未连接 D1 或 R2，未调用存档工具，未修改、重新发布或新建正式站点。GitHub 交付采用展开的私有源码树，脱敏片段不重复入库。SQL 只在独立内存 SQLite 上验证。平台内部网关、托管配置实值、外部自动化和生产服务不在此 Git 树内。

## 脱敏包未原样交付的 11 个路径

| 路径 | 处理方式及排除行号 |
|---|---|
| .openai/hosting.json | 正式项目绑定，提供空 ID 模板 |
| app/Chronicle.tsx | 原文分段，排除原行 16 27-28 |
| app/collection.tsx | 原文分段，排除原行 29 32 34 38-39 42 48-49 55-57 |
| app/data.ts | 原文分段，排除原行 6-27 32-43 45-91 94-99 110-112 117 152-153 156-157 169-171 185 192-193 197 |
| app/garage.tsx | 原文分段，排除原行 6-18 25 36 38-41 |
| app/ja.ts | 日文历史任务及备注原文 |
| app/language.ts | 原文分段，排除原行 8 |
| app/life.tsx | 原文分段，排除原行 21 45 52 63 79 |
| app/page.tsx | 原文分段，排除原行 54 74 207-211 223 |
| app/widgets.tsx | 原文分段，排除原行 25 |
| public/v161s.jpg | 实车照片，按私人原片处理 |

排除范围涉及个人履历、生日、初始任务与结算、翻译、资金、账户、车辆维修与加油、日程、纪念节点和地理标记。按整行保守排除，可能同样移除相邻逻辑。未用虚构值替换。模板保留 DB、BUCKET 与 MCP 能力名称；生产项目 ID 为空。证据以正式源树及版本元数据为准，未用历史记忆补全。

## 脱敏 ZIP 成员核验表

| 相对路径 | 字节 | SHA-256 |
|---|---|---|
| .gitignore | 614 | 5ca3c39bdc1288c108a1931b3f6bc5795464b6253e9457390617774259deed0c |
| .npmrc | 45 | a3909ac0447c469fda12c57374993be70f47ce73e49fd3124678c7c047f2214d |
| .openai/hosting.json.example | 90 | 183baf07d4f7d82c8626fe6edb250c44b7b3cd61e1fc4a0950be569dbe4eb691 |
| README.md | 10934 | 6a8169063d2b024fcbe791837621e0f2bd9863968b5d654d2a0975e76e2ad7f8 |
| _handover/excerpts/app/Chronicle.tsx/L001-L015.txt | 1339 | 224cf5a2fedbbc1d6990bed1c87564751b86ba6c991ad24261d56d0f4e1ace40 |
| _handover/excerpts/app/Chronicle.tsx/L017-L026.txt | 665 | 9f0d37361064cce7175c119f7b534aaf013c6712e887525876889b6c1fd20a4b |
| _handover/excerpts/app/Chronicle.tsx/L029-L039.txt | 2916 | e4a688de376340ac6f3378c268123102c2dd39880134ae5175cd2888d2067d6c |
| _handover/excerpts/app/collection.tsx/L001-L028.txt | 2565 | 942080e06da065e2d5be53b2b33db402fe0b09168b90c7d19d9c1a64cd5397b5 |
| _handover/excerpts/app/collection.tsx/L030-L031.txt | 178 | 70ea1fe5348273046f90c25e31abae089bc2709365dcf65f898367b5af7ebcff |
| _handover/excerpts/app/collection.tsx/L033-L033.txt | 95 | 7c8fd045b9308f119701167c6f8425c54c7093f532c2933b71f777bc5759afe2 |
| _handover/excerpts/app/collection.tsx/L035-L037.txt | 102 | 097451184c4481f3d5e362213ad1c1b7d2b12bab83a785eaa0324a98dbc7b81d |
| _handover/excerpts/app/collection.tsx/L040-L041.txt | 207 | 11ec38e53168687ef174a618e6a378790be94ca9133e0fadb33191047974e68c |
| _handover/excerpts/app/collection.tsx/L043-L047.txt | 1806 | 2e188baab04cf4d14542602b566bc08de313dfdb1b2f0f2c75525750b242799a |
| _handover/excerpts/app/collection.tsx/L050-L054.txt | 1048 | 5aa69e007fca0cc762b5026382eea48a8b577a9978983a70adb36fe6b1cccd32 |
| _handover/excerpts/app/collection.tsx/L058-L073.txt | 1807 | 365a76db4240a349ac8d327ec0347af09e33bfd3a5ca7387a768040bda6a7535 |
| _handover/excerpts/app/data.ts/L001-L005.txt | 635 | 1002527ff2449d9188218c5b63f34f9a473c0fbf9d9f88b2414aff1142c520ef |
| _handover/excerpts/app/data.ts/L028-L031.txt | 478 | ef6a48a80bc05bf34d63417b18a1425567529de8b9c8f336cd2c8125111a0000 |
| _handover/excerpts/app/data.ts/L044-L044.txt | 85 | 9fdb1c9ea5860850a7c979de55fb6d587c71ba6a914d074504dde230ea55c6e4 |
| _handover/excerpts/app/data.ts/L092-L093.txt | 402 | af05c9618b95a854df4839d0e9347fba8e2bb9e5f94f77ea8039481f987a43c2 |
| _handover/excerpts/app/data.ts/L100-L109.txt | 599 | 06a3a519de96730f758c652d32d9b2e2d989857bf01ffa9cce1ac0130b01c913 |
| _handover/excerpts/app/data.ts/L113-L116.txt | 285 | eecc8c04b7eaa04e22da006bab447dae01a7a2f411848ec9a693d896fef9b61e |
| _handover/excerpts/app/data.ts/L118-L151.txt | 1585 | 01f84dc348844f031d3e518b9d2cdc8194d66869fb8554b0cb6af49b92552d36 |
| _handover/excerpts/app/data.ts/L154-L155.txt | 206 | 4d45f434b19d78db6817f84b6fd773e64ff6e5dd355c7555c009a8cad5252412 |
| _handover/excerpts/app/data.ts/L158-L168.txt | 726 | 5bbb1b2f83a52434becf086a3e970f2346c6b410537739ffb5aaf245b47f40ea |
| _handover/excerpts/app/data.ts/L172-L184.txt | 656 | 56c9358d8b94986528c3c7ac696a39771cc91e09da87f157ea1fa9fba16f0452 |
| _handover/excerpts/app/data.ts/L186-L191.txt | 691 | e4cc3d2d1478f4265d5ca0e4831c76ab4c84b0025387dbf55085e3bdff2276a2 |
| _handover/excerpts/app/data.ts/L194-L196.txt | 151 | 816986b76e04380cf98bc4a8c91784589bd83b6410ecfee7295d70815a7cb87c |
| _handover/excerpts/app/data.ts/L198-L229.txt | 1845 | fd91aea26a68dbe79f760217c4dca10d9be0ec1102120ef2951a876714071b97 |
| _handover/excerpts/app/garage.tsx/L001-L005.txt | 264 | b0b617d43fcc2c97166da80d23e6ab42c4cb24f4c13c2afe7c5a8e08301378ee |
| _handover/excerpts/app/garage.tsx/L019-L024.txt | 592 | 60723c7882d6ba8d2922f910cc323512807d274bfbd267a04ef148d24779eab4 |
| _handover/excerpts/app/garage.tsx/L026-L035.txt | 2621 | ba133be23a4b392b6c90cda580636695dfb705330e67a6c6b7df95cae40fc657 |
| _handover/excerpts/app/garage.tsx/L037-L037.txt | 48 | ef9f932144ff9f60d443f0f4c9041337362e23736aa5e4f894182ac6a2c3bb55 |
| _handover/excerpts/app/garage.tsx/L042-L043.txt | 52 | 30eef1898ca0b0c844ba8c36910c71bd1a5778f1d5ee132e1f40570609af4a0a |
| _handover/excerpts/app/language.ts/L001-L007.txt | 246 | ce398f225ff10b18e191753e0c7cdbf6f8002fbbc588472737658a0bf1f27a56 |
| _handover/excerpts/app/language.ts/L009-L020.txt | 1345 | d41b9b27dce4698d307114892cb36b7653ccaa87b071e4fca15d3cf3689112c3 |
| _handover/excerpts/app/life.tsx/L001-L020.txt | 1695 | 26c1e2a483db5fd322a4698498f62f181c6dad7963cf35ac9429571ab8894b2e |
| _handover/excerpts/app/life.tsx/L022-L044.txt | 3758 | a18b02b998409512a6017848fed2d7dd458ef5d91218d2bb8aee89c8ad490bce |
| _handover/excerpts/app/life.tsx/L046-L051.txt | 1285 | 07df0be761a94471eb46e9cd1518bce3fc9aa48ef9b77afc896a549715f11eb1 |
| _handover/excerpts/app/life.tsx/L053-L062.txt | 1001 | 30b3e6d739a4a623d3224804e2266b7a633a6ccbfac139f78adc0656fe634ca4 |
| _handover/excerpts/app/life.tsx/L064-L078.txt | 1978 | d0a165184e3d88c3613c408e7a88ceaecde383d82d55338a2efaea10228456f4 |
| _handover/excerpts/app/life.tsx/L080-L081.txt | 218 | 7e3cb6ccf5d373d70cadbcd4cc1eae9695d7f384b66c324808721ae92379ebf0 |
| _handover/excerpts/app/page.tsx/L001-L053.txt | 4848 | 0e9a8ca6dc6e4eeef900c7cf02a856ef32606805f421a2798f012404944e2f24 |
| _handover/excerpts/app/page.tsx/L055-L073.txt | 3098 | 08cd1d0a8e98225e4ef69430695c8ef93df211090985348d76683c620d3da493 |
| _handover/excerpts/app/page.tsx/L075-L206.txt | 17071 | bbfab12f9b00a32bc9c61a2c163bd1bc7cf2d154941177cbb7fa90f3486918bc |
| _handover/excerpts/app/page.tsx/L212-L222.txt | 4801 | 88396b6aa0521d6ca62dd15eda24e5f945f165fc7f708033002349769461cd48 |
| _handover/excerpts/app/page.tsx/L224-L272.txt | 20075 | d04d7321b93d04aa6c5dccf4d819bb812823490926c46d7be8647636330ad2e2 |
| _handover/excerpts/app/widgets.tsx/L001-L024.txt | 3549 | 648cf2b77b71e9a8b1eb173f9edda9da4d86c986bc2338baf496913b039357cf |
| _handover/excerpts/app/widgets.tsx/L026-L036.txt | 1629 | e41e11e7ad2be02b49e790f762101781c2df8d6339e3d3de883c9b03d0b7d062 |
| app/Emblem.tsx | 2728 | a56f640038efabb97cb3d2313f3e16c64c1456bf95e6dc4bd57c8a13cf6c6b6f |
| app/Street.tsx | 7673 | 076c175990c6fb907e493bd488ce3270219826e83d967db4ac06a4ede64598fd |
| app/World.tsx | 4250 | b2228d9ec4b0d6e812a88890544104b827684d702058e2467fe9d01553e9b772 |
| app/api/route.ts | 1374 | 7096afbb188508298e0a74bb575a4b9d812cd68a98d955417db711169b193c9f |
| app/chatgpt-auth.ts | 2550 | 4265a2e7c2dcb3a6f4b7026f762bf5b6e4caec76cc13c0a45987ee9a9f2e42cc |
| app/globals.css | 45367 | fce80f2185df38279fa2fdf46c33c1b227b5ac01551dd2f0ae29fda66cf54b11 |
| app/layout.tsx | 546 | 7f94f9af08307e5c8adaf5def7b50fc197bd21f63ce205629c0b95c03510297d |
| app/mcp/route.ts | 3639 | 863c2bf2a4f3990e38e1d42ce22731e799968f1baa514523d0eea962c9a7b6b5 |
| app/media/route.ts | 1099 | b24b0cca9f079c982a7570be34391c59270334a87581b59264b5ea53c9041dba |
| app/portable.ts | 2365 | 95184a7efd361405e0ffe5db7a552072525bd8679660ecf2239bb39e2648568b |
| app/reconcile.ts | 390 | 629a357eb892e9e021da4570a49703a99407d954f8964dcd915ce28765c2d0b7 |
| app/showcase.tsx | 4919 | 3a55342c3b75b99b37fc9409b2edeff3214b80e455d7ebc79f170b6594c7db19 |
| app/sky/route.ts | 483 | 214e61c810c475f82c01c37159a3f75dc0692defaad043b6282d624bd719ab23 |
| app/store.ts | 8481 | 79f2eae2ba1a50396e85b5b6ec05c75ccee292e6decc34d2e39840cb0a2604b7 |
| app/vault.tsx | 9222 | bae3f64244960b408e6aba210ea1e715a4ca5fdc60584cd6f5e2d1fc04569041 |
| cloudflare-env.d.ts | 99 | 8b0eca84aa3364cc7ccc43cc3af6beb88dd34ebd410de08690bf094ce39fbcb0 |
| components.json | 420 | 31f4ca67a4a62572571003d3d5aac85ee6fbfca67a192924bac6b168d95e98fd |
| components/connector-error.tsx | 1082 | 2d0d04559952ce9c9a327cca499f4b99f35d885cccfce375230e116695d3f155 |
| components/ui/accordion.tsx | 2048 | a4f153089ba886dfcf73fac26b5c01ca933fa12fbe88df6fb723912bfffdfbb0 |
| components/ui/alert-dialog.tsx | 5439 | 9a8d950f2b9b4352d5ebb762fb44d5c28c2d353aa29712071973656a8736e311 |
| components/ui/alert.tsx | 1614 | 2cc59b5f7bda91c1670884b1bf46bfc8a2a6f226cef184f5762acc037188885b |
| components/ui/aspect-ratio.tsx | 274 | b1c157886236782cb92d8fbcd4749532aaf6d8aabefd6e157ca40358f902f407 |
| components/ui/attachment.tsx | 6002 | ae8a25dd1a896d3964e3ef54d97e51221b418cde287dfd794428b89951c5c790 |
| components/ui/avatar.tsx | 2916 | 58a846bf1617b94b9681921db9b8461d0145f311424663d11678a06b6153cb34 |
| components/ui/badge.tsx | 1776 | 46a0de5224f6a5d5d63d45246534288518dce888f031064bff925bbc7fe6ad97 |
| components/ui/breadcrumb.tsx | 2350 | d4c0831bba2212e778248f54a6ace6ef378df8bba4616d1abf27787a31eabae5 |
| components/ui/bubble.tsx | 4699 | 870cc0c5cfc8a515053f7e41e706a6bd017a909b45f1305fd3b164a52cc4483b |
| components/ui/button-group.tsx | 2202 | 784c89d8ee683e1bc972ae69e6ea8225a7f63abe22aa1b5fc3423ae8a2a399c0 |
| components/ui/button.tsx | 2392 | cc36af0f8b5019c33cc039fbf03bb952a513072b15b55b53c592b78af3e5f4c4 |
| components/ui/calendar.tsx | 7832 | 3855fbe0d3f8ad3a4b93071f98b76a9f6782d46ec8b05f5d2ddbee1e4e39bc84 |
| components/ui/card.tsx | 1987 | c48dd3b96be90a7066f1aebf294f0af9d00ebcdc367d5d4aca55429ade570c1c |
| components/ui/carousel.tsx | 5556 | b7ea0dda3903d972c186f739e23da61f547bc83b5a0bf13b16856577846d5fc3 |
| components/ui/chart.tsx | 10614 | 45aa5ea4a386f4fb5b8869ff4bab3a08cf89255190ee322043baf84c3e950b6a |
| components/ui/checkbox.tsx | 1214 | b23ab9d4deeedf2ac8f512c368361ede681aa383437ef48563a6f9b7dbe95f27 |
| components/ui/collapsible.tsx | 795 | c6598e5584f4258b5d9fefadbc5ad6a66888ad58729f4b634a0bb2d9c513188b |
| components/ui/combobox.tsx | 9158 | 2d68e78b2dc7e38a085f222dede60a80b4f8229a6e91732c484605e204d46735 |
| components/ui/command.tsx | 4818 | 361193df1e3d64a9e9b5048f045264782fcb387aab3f00f2b805fdcbf538b16a |
| components/ui/context-menu.tsx | 8268 | 2cf1fcf59df0649a3e2a126d1df2f639145f6b6bf5689ee54af1f40ab1245017 |
| components/ui/dialog.tsx | 4303 | dce39c6adc47d997bd2567f8b7a72f466b0134715105cd42f9194007b8ecdb14 |
| components/ui/direction.tsx | 506 | 84ae2ad658207f0e0f367978e5508cd8027cd00c29c41d3d13db21a708c3d1e6 |
| components/ui/drawer.tsx | 4255 | cb6eaf58eb0757ca91af284e5d925b89a42ad7eb19cb3f44c575a3487aa9350f |
| components/ui/dropdown-menu.tsx | 8418 | 98f0dcdae38225b73734aceeb9213dd751fea2c72ea520df31003cd133deac8a |
| components/ui/empty.tsx | 2396 | ae95bdcf367a076ae02e7925f14522a148798f72d9651749c6d55497dba584c0 |
| components/ui/field.tsx | 6159 | ba67d76f017ac059fc86cf8c344e0b2991c4322d3619e125498c19b87f6eefbd |
| components/ui/form.tsx | 3757 | 315b46bb75ab7d1c6061b5d750aa4bedf6e7a455e15e2d7f9182f053d5972b1e |
| components/ui/hover-card.tsx | 1526 | f5d8df42c59370ec14d61bcc54f7d68e9bb7dfa0d6a872b2f7cffc2aafbf23b8 |
| components/ui/input-group.tsx | 5065 | 6afbd58fea4c438e6252dc4568bddc122e84ababead4ad5cee50ace01100c9a0 |
| components/ui/input-otp.tsx | 2254 | 161946daa89f0eda2575b9271c0494e35807c4ffb55598a49f67160c17fec299 |
| components/ui/input.tsx | 962 | 8c4612a7c41319ac5049daa3b34b080f9784b6245c17780eb87c127e58e473db |
| components/ui/item.tsx | 4486 | 6e2144d6d87142dbbe56d568810bf546318c8aa661447ebb0d76ebbf382cb45f |
| components/ui/kbd.tsx | 862 | 6088c3a5432338b1719c17e9b5d0e1fa74fd1f66060f248fc88909d33a82cd13 |
| components/ui/label.tsx | 606 | a476e41f08b9de5bd447de66a33d8bc2ad18f2fa6b96c064778bab4b6f439f4c |
| components/ui/marker.tsx | 1864 | 3d798763f094b2bb5e7ade2d5cd1b9bab498bc8ca7fd4cfaf4e5835bdedc34a0 |
| components/ui/menubar.tsx | 8389 | 9243af8afcea03703398ccd1c2a8c0a87ad6cbaf2bd272fb609f5b79fe46aebb |
| components/ui/message-scroller.tsx | 3992 | bb7660a248e4e9589c3816c7c1c199ea1381a70d2c8476ae895b567a7a4d86cf |
| components/ui/message.tsx | 2232 | 9d2952bf3b641081f09aa2739535e6bbd1be0a4946789752a2c20d8aaef43185 |
| components/ui/native-select.tsx | 1995 | 007516b111fca8c98a6c40c94ab91bb68cc5b52afce1ed1f5e510c3d86e7347c |
| components/ui/navigation-menu.tsx | 6658 | 889d358a77de88e9cb6f39ea4895ea4c76eaf01d731b74e44f1c41e97a78a044 |
| components/ui/pagination.tsx | 2717 | 374ad135c3d4ff3ec080a0009cd9745cdd0e12faa89d2b0e86074f11e5127fd1 |
| components/ui/popover.tsx | 2357 | 31c350309ff5d3034e6ecf1b0eda75ba8855bdbf987fc7ad6d71f0ef07c5a447 |
| components/ui/progress.tsx | 755 | c8c26e8f5f041c3cdf4915347dc1d9c022f9448f149990fadcaf303e952fa57d |
| components/ui/radio-group.tsx | 1460 | fe5ce39636d0818c2bf9c4eebddff893d1225fa2c81b5fa4bb8cbb39a8c913ce |
| components/ui/resizable.tsx | 1815 | bc63958467aa00557c551bb0d96a5ae4c965c1e1ba2380e595949d933b132f7c |
| components/ui/scroll-area.tsx | 1639 | 8bd9d986b2844c9a87de825c6de4787b6739b36c3dc9a05ccf3eb107160e4043 |
| components/ui/select.tsx | 6353 | 0b796a108a4eb5ba52d9ad938b7aea36dc56ae66c703a6d0a23dbc24f96daff3 |
| components/ui/separator.tsx | 694 | 6da346505c8629a4668420d2a5ca48891383bbe0b0ceb14163537c671879427e |
| components/ui/sheet.tsx | 4188 | 63863cf2df8f8973e52b3459ac9bdbf81be1262dbc70eb53d5271ffb03488e16 |
| components/ui/sidebar.tsx | 21526 | 4a8d73e7730a2b1fcecfca31299ed26db65c2307b84197a59c6ec7c01c7ad28e |
| components/ui/skeleton.tsx | 276 | ba48dd5be5a6a1378bd4e011028654b5bf419f1e7d20ee4b9f8330c1264e7239 |
| components/ui/slider.tsx | 1991 | 0e37484f4b416e79ac18c655cac961aefacf6e67085cfc2b320ea8af545635a3 |
| components/ui/sonner.tsx | 1034 | 13ccc9b0fe4248e622f83a1d3b2f0566b72b5e04162d7d0c8db8945ecc71b55f |
| components/ui/spinner.tsx | 331 | 3e6e6e8d37fb4069f8e43e55318f8db06fbc36e6c8be0096da3c9337c1c798b9 |
| components/ui/switch.tsx | 1408 | 386d4d4deb39f34126f9700fe9bf5393d238485dd94018bba9d154dda84c62ae |
| components/ui/table.tsx | 2478 | 20e5a7f224959c6b75802995706a97e9da171f693d4b6b1b436388fcd9df96f3 |
| components/ui/tabs.tsx | 3782 | 865d0194331b9b2be36723fa79d3575dc83078b4cb941cafee87cb72fc2cff46 |
| components/ui/textarea.tsx | 759 | 253cdeb487c73beaaccdf47fc163e36e7d5b7ae6ddf09a4f64998a109a112979 |
| components/ui/toggle-group.tsx | 2308 | 69f643e889e933f05c1439084480d8646f66a161c7d1cf0730ee926382ade35e |
| components/ui/toggle.tsx | 1565 | ba4d0b0a2b2fee75dc36dfc19e32082e721024b919050c97fd5dc70faa924e16 |
| components/ui/tooltip.tsx | 1830 | a0784eb77831a799fad7991df4f1b666f876201565a80175e1aa68733574a2e4 |
| db/index.ts | 423 | dc7610b00b918e0ffff1360a63626f16655ced3064b2eaf96095a4101fb14bcd |
| db/schema.ts | 435 | 7da89b806cfc681d09b43240daaa38a4a82aed0b736e65c5a967853d1d72da70 |
| drizzle.config.ts | 148 | af081f7384aaeb0082cf422e29f139d137ca2f6a57c69b2c37b9fb1f8479867b |
| drizzle/0000_sparkling_amphibian.sql | 152 | e0317bee6ffcc4f0a74ffea235a6a09449dfe13b36ff6573ecd4a4e8a5630a92 |
| drizzle/0001_thick_sumo.sql | 151 | f3fcad4cb97afc6386f5ff83e7cb68cec2ec233763920c75d1bd6df4f368c4a9 |
| drizzle/meta/0000_snapshot.json | 1375 | 8f82d06116ce6cd9e7ebe4c8da1e261ce8eba939ed4dd5b85806247cd3d0fd56 |
| drizzle/meta/0001_snapshot.json | 2447 | 625d4995db8253dcce10d81fe7fb56b428fac2a73d03bb8a7204feffed5d885a |
| drizzle/meta/_journal.json | 347 | 0aebdb135779369edd19f2e8cf73f1636bd31dc8fb2a45c0c4bb82b5b7621667 |
| eslint.config.mjs | 791 | eeda7faabe9560fa9fdb26675b0011fa78461ca7061989732f5da9245b87e315 |
| examples/d1/app/api/notes/route.ts | 1700 | a3d4a74fd53b7bf53e2df41f169d9d9d44a8b22aeb6d92f4e754956079af8909 |
| examples/d1/db/schema.ts | 370 | d89eabd95716ce404f5f7ca2a254220435be8ddce7c899d7ef461ff22ec80454 |
| hooks/use-mobile.ts | 565 | ad0936f84f1df79d3697bfbff9c18f8ad58431c1cbaf2359c6a853b0fcc9f28b |
| lib/connector-context.ts | 612 | bbddff68689cb0f6926fecd4b8b96f12f2054277c296e97b0df07d4ad5ece24e |
| lib/connector-contract.mts | 5362 | e1a7b24a8793af34b595690d9b1300c897c7321c14f215cedf58ad95799d7c3e |
| lib/connector-errors.mts | 2717 | a22edf13d6873ae832c4a2a0d579fc666c73ec996ef0722d39172649d38f0871 |
| lib/connector-preview.d.ts | 433 | abd69a94f7f61f1359063bb557574faae35e8ff5a028cc4c04b9ee248ef52642 |
| lib/connectors.ts | 416 | 1c93d747e384c8e17e3e3dd5361b24412babf5eba2a11d2ae7a75f4e0924112c |
| lib/utils.ts | 177 | 53f3d3d070f0a9082934da25b875f9499855c2b0693868dd28be8c23d8730f68 |
| next.config.ts | 133 | 614bce25b089c3f19b1e17a6346c74b858034040154c6621e7d35303004767cc |
| package-lock.json | 504152 | eedaeab6870c0f70f9db869fcaa24abae9b0f945cbc9acb8a43b6e7ed6bcbfca |
| package.json | 2102 | eb7b53ec5bdce1db5a8576b2ffc3b63ddd8c5fdee0f97dcb341674abbf69843a |
| postcss.config.mjs | 94 | dfac7ac2d86d326a0e5adb024e7943c181393ed17a5fcb8f0315b24c7da6ddde |
| public/action.webp | 184656 | 6683db26e4a197e95210584aa2712cfb0c00d7893d09f6a96abe5204f5738a1a |
| public/asanoha.svg | 581 | 4f53a64128062d5f5630659b38cc3735e20003daca6724ae2aa8ce32ba1fc781 |
| public/board-l.webp | 503150 | 5f365df1bd78fb12b95d67fa506041386c7ea0419784a8d5162e57018cba6bef |
| public/board.webp | 506978 | e1ce404ee4376728496eba4b6933b959d11d1f7d322ed8100db65bbf05eac08f |
| public/cats.webp | 207958 | fd062f51ee4ad060f871447057a24567973ace39b00def1e4ff640611c3095b7 |
| public/closet.webp | 336502 | 5d4d580b4635000d32eafcf356bda016ca9f089818e168690365a3f731449701 |
| public/crest.svg | 961 | 378d32bcc8029b5952cb016b1bc9da6a8111860cb3025af2246e7486e20a6212 |
| public/crouch.webp | 501842 | 450c8d50ddb1458350c924d6eb8cb591eb05f3d6c4729e70caa7611c9ebbf52d |
| public/dawn.webp | 426166 | 0f32974804752e71a6a372ac2b5ff197e16152008ad953a18b5981c9a625dbb5 |
| public/day.webp | 551838 | 311954f2c34424ad1ba0edb6df8e681ee64b888f308b8fd9130121d88753f62e |
| public/dusk.webp | 284332 | a7608a37dead9bcfaf51e57cd7080ca12cfde67c81cfaa75732749558c16afef |
| public/gallery.webp | 810602 | e54f33b520f0493a835478977eac32f3cd8cb902ffbd8ab086c138c6c23a94ac |
| public/kurusu.png | 13651 | 3e0690530fd31ae940ed0f2af920d2d03b82af6338cf9624cb406c98d95d5fb7 |
| public/left.webp | 447040 | 1bb89dca89e9f17b6a2888852a7f353137c4c3228d1db681cac6e3680fd4c601 |
| public/manifest.webmanifest | 355 | 678a5ba376652877ba031927155f0201e481e867da4a43c9371595f57ed4ee81 |
| public/midnight.webp | 418940 | 69f91183dd9d13c829290687a3caf2bf83221f0e86e28b9bafad629d9b20c71d |
| public/motuan.webp | 2212850 | 6baef61b524581875824b0005f467e8fa1152ebb1bce1f0ed47f0988ae38b388 |
| public/mou-sw.js | 1723 | 4e92b8ed320de01081167fa1c19f063fe58c3c1f9c4e99a6b3229e1a8bfb1b9a |
| public/mou192.png | 15029 | f9a313689cc6d6a3d68011994f3da50583e61d66984323ed200c3cc302d27fb0 |
| public/mou512.png | 47045 | bfccc73b40fa9cd014e66552daa04d3bbff5ab35fd23a837f0dfd4eaa69b1705 |
| public/narita.webp | 537228 | d5bb992ceda0bdb013bd2f301239d2e0f585bb8b49b65b7eeb96d42230f5f5d2 |
| public/park.webp | 160146 | 310c31cdc20909e057578d299807842cbe5d16b1b4a5b6a4de84387ad07111a4 |
| public/pet.webp | 419278 | 99ada31dd6afed2c01f430a4346656789b88960b836dacabde4192d94ec0cb51 |
| public/reader.html | 880 | 6b0be7d2d4dd1e890a03cdfe489d54c55f62e5a351249893eb4f0d535b32a7b9 |
| public/reader.js | 1313 | 42a79f7d15e092991ac06e07bbbd7985f00686165007f23479bfd162f104c4f0 |
| public/ride.webp | 197254 | e588f793a9f96d1ec418fee5e5749263918dbb878da2f9bc67f7f7cc5848c562 |
| public/rider.webp | 130460 | 9e3fe75d5f9b4f1bb64907ee6325b73d5342c62f3e0f99c72aee34132000970a |
| public/rourou.webp | 182318 | f383a6f6acae0d57926c33a3143a62d76ea4bebae510d68477bc7bc09af5bbbf |
| public/seasons.webp | 782124 | 626f4a6332d47a31407c72d2553fd0cd04eb3d1af057fc531454967e69ac20be |
| public/stride.webp | 372142 | c0eb7d4026ad524bedb9956d7496834a48aeeee9c92c1823bf86f7e45182c01a |
| public/sun.webp | 611280 | 8ef219044c5b2a59ecc85aea94c6345eaea0b3dab7d31c90f6a393b1e54f9b35 |
| public/sunset.webp | 485388 | c037454fa0a85009abfa81a6e9347a56c45f82d7cad60b90361eaf0d899685fa |
| public/takeru-1024.png | 1565972 | bad9c2dfd69bb6e55192df66249732908451b8d315dd29ea98316dd875e05a5d |
| public/takeru-180.png | 68690 | 9ba5ee0943acefb4034eb79207544ec618d1c5f8faf05e0b60f18afce6883f87 |
| public/takeru-192.png | 77060 | 1ffe8e58219eda1a28c1b045b5ac5ba1286f68c9989e858183f70dc9f1d82686 |
| public/takeru-512.png | 447554 | 1ded4fcdb872cb0fd3e37eb06f5e4423ec44fb7ca3908d80c4443628a435c29e |
| public/takeru-gatari-1024.png | 1837602 | bf740aa34df332cf5e08d854c90e349d67683345f03ee3cad3c91ca01eee145d |
| public/takeru-gatari-180.png | 52625 | 18fa75af2941ef9f3b5d4f4e74047baf73a4ad7bdae9d60e0273e7ae9cc155fe |
| public/takeru-gatari-192.png | 59267 | 7becea6ea1a972fc3be6345e71b5bb90c93edc77a233fac2daa9a83ea98bcba7 |
| public/takeru-gatari-512.png | 400720 | f2a704d79061f0689d06f6cbccba6784d59075897a813027e4ddff293ae52898 |
| public/takeru-title.webp | 204096 | 636b3efe90167e96422684f4c40ef20ae8bceb8d5cb30549aea81e60a4f0af6d |
| public/takeru.webp | 487884 | 1e4b9f0c4d4fd4c32a8baddc93c0965f5f32575196c35f4178117388f1ee9f1d |
| public/touch.png | 13892 | e18d195fc91752624a56371f577ed1f817919465215e0fbf9902061e257962db |
| public/tunic-flap.webp | 124826 | dd0d508f341a7177316d628b394157b18940ab98775b8fbf8eb6b2e6ab535ccd |
| public/tunic.webp | 112120 | 6369a549be4ef1d135ecd157fb95c7d4995ec80b0735e0005056b08631a55291 |
| public/workshop.webp | 237156 | 1ad49dcfdd41b37e150fd4fa8759f28b5d893a08b4873b70f88511f0809ab2af |
| scripts/build-verified.sh | 661 | 2ae5329ac860076070c9217a43106a15cb5ecf907a0f7baeb9ef903f76b53c68 |
| scripts/connector-preview/connector-preview-session.mjs | 6855 | 57224ad185a25115a14fccc68d3217e55b199260c3dd98a2c807beffec1a0a9b |
| scripts/connector-preview/host-binding.mjs | 7793 | 9e44ab6864133a5c82f834a5904ebb7d6104cb783c24efba3c0fe1a161182cea |
| scripts/connector-preview/protocol.mjs | 1781 | 111e062ebf08d3f180130f5bc3dcb3c1414c1d7be3c032c9d675a61c0c7513a8 |
| scripts/connector-preview/worker.mjs | 618 | bd9c98fc68f29d975fe10508dfc9029bb681dc5789a62861d5c938bdea2064bb |
| scripts/execution-profile.mjs | 624 | 2e71116f4d2b70cff8bb70436f8dd5c709ec7ff62893424530f404e0193d3630 |
| scripts/install-ci.mjs | 1685 | 4a5a92d60a08d0ba54effd8373da2da06284312c55b767287c68a0bec7200da7 |
| scripts/install-ci.sh | 6783 | 10d8764a61be50351dc3496e13588270de7956f0aa5f1189c49cabb2d89fe5c0 |
| scripts/install-pnpm.sh | 9015 | a684c02c2b493dfbf262a66252a5cd36f81ca995a4024761728662ae63aa40c0 |
| scripts/npm-install.mjs | 7025 | 9715c6a32d1d4a0289ef6376a0e819c3b6a6416b8a9877733d9fb4339ce626b6 |
| scripts/pnpm-install.mjs | 10633 | a83164e344c1947053def83b546be8115deaa827314bbaead7afe6b6451c5cdf |
| scripts/run-framework.mjs | 993 | 9bf9f41a29314cabe0238b8e9c540ec3f7b5a6adafc7c8fb6c3940722d061dca |
| scripts/sites-env.mjs | 522 | 21d7bde6acb9f716287e652c1b0e43ae4803d79be367ca2192fcba14740b5338 |
| scripts/sites-env.sh | 1600 | d18af7b222db748c9de257d5955b9d7f77ec350dab6321f114f0bc44c20388ac |
| scripts/tool-environment.mjs | 791 | 6da99286e0eb7905595ca851e68983bedf94a0f93814819d61f2b1f3a0342ba2 |
| scripts/vite/connector-preview-plugin.mjs | 7211 | a6a9fe2086e302f94a3f91e3c1a68a45bb3aa07d4a79faf01b14732191eb4e80 |
| scripts/vite/sites-vite-plugin.LICENSE | 1063 | 7de1e115d165f176e68f962acdb809b5ab8d8ae78d3981e0701392b2ac50c713 |
| scripts/vite/sites-vite-plugin.ts | 7185 | 07af20e7097d9ed1d76f7c446d02997550b8fc5ca89668b249e25eabd62c6834 |
| tsconfig.json | 893 | a4c1cc83b63ef9d39641d3babaefffa063dccbbc93338e18017b5013d713163e |
| vendor/shadcn-tailwind-4.13.0.LICENSE.md | 1063 | 1564074e13439397221ffd522e2e504d56561994a23d371aa5e3ad43e4f5423f |
| vendor/shadcn-tailwind-4.13.0.css | 16041 | bc7d83425702955b4cb67cb14ede9d603f9d912376d57a2d81d661094d2a782a |
| vite.config.ts | 2673 | 22ff558b1636d251e076f74c1697c7166079861667af10922d6bc505cb8f8290 |
| worker/index.ts | 1303 | a0a10229cdda6f5fdb32234e3539007412233bb4938a671866c9295a44a3bdb6 |
