# 资产清理包评估（本地备包，未推 GitHub、未删远端、未覆盖源树）

- 源树：`~/workspace/takeru-autonomous/final-tree-20261222/work/sites-v23/public`（52 件，文件字节合计 21,755,408 B）
- 压缩副本：`assets/`（20 件，7,274,421 B）；对照抽查图 `contact-sheet.jpg`；机器可读明细 `results.json`（含全量 SHA-256）
- 工具：Pillow 10.2.0（libwebp 1.3.2）；本机无 cwebp；ffmpeg 9.1 有 libwebp 但未用（Pillow 足够）。保持原尺寸、原格式、原文件名，可直接同名替换。

## 结论：可省总量（分档，勿重复计数）

| 档 | 内容 | 省 B | 前提 |
|---|---|---:|---|
| A 安全档 | 删重复 gatari 四件 2,350,214 + 压缩 12 件在用大 WebP 2,821,966 + 量化 3 件在用图标 426,574 | **5,598,754** | 同名替换；发布时 bump SW 缓存名/`?v=`（见风险） |
| B 待确认档 | 删无代码引用件：takeru-* 四件 2,159,276 + mou192/mou512/touch 75,966 + seasons/sun/narita/tunic 2,042,752 + monogatari-1024 1,837,602 + ride（仅 SW 清单引用，须同步改 SW）197,254 | **6,312,850** | 制作人确认无旧 PWA/外链/未来用途；与 B 档文件的压缩收益互斥，不叠加 |
| A+B | public 21,755,408 → 约 9,843,804 B（-54.7%） | **11,911,604** | 仅 A 档则 → 16,156,654 B |

注：mp3（2,269,485 B）未动；seasons/sun/narita/takeru-1024/monogatari-1024 的压缩副本已备，但若走 B 档删除则不用其副本。

## 1. 重复图标核查：takeru-gatari-* vs takeru-monogatari-*

四对逐字节相同（SHA-256 一致），删 gatari 一套省 **2,350,214 B**：

| 尺寸 | 每件 B | SHA-256（两套相同） |
|---|---:|---|
| 180 | 52,625 | `18fa75af2941ef9f3b5d4f4e74047baf73a4ad7bdae9d60e0273e7ae9cc155fe` |
| 192 | 59,267 | `7becea6ea1a972fc3be6345e71b5bb90c93edc77a233fac2daa9a83ea98bcba7` |
| 512 | 400,720 | `f2a704d79061f0689d06f6cbccba6784d59075897a813027e4ddff293ae52898` |
| 1024 | 1,837,602 | `bf740aa34df332cf5e08d854c90e349d67683345f03ee3cad3c91ca01eee145d` |

引用核查（全树文本 grep，排除 node_modules/.next/dist/.wrangler/.git 的构建产物与依赖；另查无扩展名动态引用 `artUrl(name)="/"+name+".webp?v=20"`）：

- `takeru-gatari-*`：**代码零引用**。仅出现在 `PUBLIC_MANIFEST.md` 清单、`docs/development/MAIN_SOURCE_MIGRATION.md`、`V62_RELEASE_HANDOVER.md`、`V62_INSTALL.md` 的资产清单/去重说明中。
- `takeru-monogatari-192/180`：`app/layout.tsx`（icon/apple）、`public/manifest.webmanifest`（192/512）、`public/mou-sw.js` 预缓存（180/192/512）、`app/page.tsx` 通知图标（180）。**保留这一套。**
- `takeru-monogatari-1024`：代码亦零引用（manifest 只用 192/512）→ 列 B 档；若要留作商店/源图，建议移出 public 或用 assets/ 中量化版（277,649 B）。
- 附带发现（B 档）：`takeru-{180,192,512,1024}.png`（与 monogatari 图不同，RGB 无 alpha）、`mou192/mou512/touch.png`、`seasons/sun/narita/tunic.webp` 全树代码零引用（仅清单文档）；`ride.webp` 仅在 `mou-sw.js` 预缓存清单、无 UI 引用，删须同步改 SW 清单。`crouch/stride/closet/board*` 经 `dress()/artUrl()` 动态引用，勿误删。

## 2. 大图压缩试验（≥400KB WebP 全部 15 件 + 图标 PNG）

参数选择依据（代表图 method=4 扫档）：motuan q92→834,772 / q90→783,086 / q85→680,940（PSNR 40.3/39.9/38.7）；gallery q90 PSNR 37.3、q85 35.2；day q88 PSNR 38.0、q85 36.3；board/takeru q90 PSNR >43。故定：RGBA 精灵图与 gallery/seasons 用 **q90**，RGB 场景图用 **q88**，均 method=6、`alpha_quality=100`。图标 PNG 用 256 色 FASTOCTREE 量化（无损重编码仅省约 2%，量化省 74–85%、PSNR 34.5–39.3），仍为 .png、同名同尺寸，不改任何引用格式。

关键：RGBA 精灵图主体 alpha 多在 192–254（半透明画风，motuan 透明 61.4%、半透明约 38%），**不可压平/丢 alpha**；`alpha_quality=100` 下全部 RGBA 副本 alpha 最大差 = 0（逐像素无损）。motuan 是 8×11 精灵表（CSS 800%×1100%、pixelated）、gallery 3×3、board/takeru/pet 等亦精灵表——同名同尺寸替换不影响 background-position 切格。

### WebP（15 件：9,702,588 → 6,509,040 B，省 3,193,548）

| 文件 | 方法 | 原 B | 新 B | 省 B | 省% | 尺寸(不变) | 模式 原→新 | PSNR dB | alpha最大差 |
|---|---|---:|---:|---:|---:|---|---|---:|---:|
| motuan.webp | webp q90 method6 alpha_q100 | 2,212,850 | 767,794 | 1,445,056 | 65.3 | 1536×2288 | RGBA→RGBA | 39.9 | 0 |
| gallery.webp | webp q90 method6 alpha_q100 | 810,602 | 650,178 | 160,424 | 19.8 | 1254×1254 | RGB→RGB | 37.27 | — |
| seasons.webp | webp q90 method6 alpha_q100 | 782,124 | 699,486 | 82,638 | 10.6 | 1254×1254 | RGB→RGB | 34.96 | — |
| sun.webp | webp q88 method6 alpha_q100 | 611,280 | 479,240 | 132,040 | 21.6 | 1536×1024 | RGB→RGB | 34.6 | — |
| day.webp | webp q88 method6 alpha_q100 | 551,838 | 456,278 | 95,560 | 17.3 | 941×1672 | RGB→RGB | 37.87 | — |
| narita.webp | webp q88 method6 alpha_q100 | 537,228 | 380,324 | 156,904 | 29.2 | 2172×724 | RGB→RGB | 35.22 | — |
| board.webp | webp q90 method6 alpha_q100 | 506,978 | 375,124 | 131,854 | 26.0 | 1536×1024 | RGBA→RGBA | 43.24 | 0 |
| board-l.webp | webp q90 method6 alpha_q100 | 503,150 | 373,566 | 129,584 | 25.8 | 1536×1024 | RGBA→RGBA | 43.35 | 0 |
| crouch.webp | webp q90 method6 alpha_q100 | 501,842 | 390,352 | 111,490 | 22.2 | 1774×887 | RGBA→RGBA | 43.13 | 0 |
| takeru.webp | webp q90 method6 alpha_q100 | 487,884 | 372,562 | 115,322 | 23.6 | 1374×1145 | RGBA→RGBA | 44.42 | 0 |
| sunset.webp | webp q88 method6 alpha_q100 | 485,388 | 300,336 | 185,052 | 38.1 | 941×1672 | RGB→RGB | 38.56 | — |
| left.webp | webp q90 method6 alpha_q100 | 447,040 | 305,884 | 141,156 | 31.6 | 1032×1560 | RGBA→RGBA | 43.62 | 0 |
| dawn.webp | webp q88 method6 alpha_q100 | 426,166 | 339,910 | 86,256 | 20.2 | 941×1672 | RGB→RGB | 40.38 | — |
| pet.webp | webp q90 method6 alpha_q100 | 419,278 | 297,636 | 121,642 | 29.0 | 1263×1245 | RGBA→RGBA | 43.69 | 0 |
| midnight.webp | webp q88 method6 alpha_q100 | 418,940 | 320,370 | 98,570 | 23.5 | 941×1672 | RGB→RGB | 39.94 | — |

### PNG 图标（5 件：3,916,186 → 765,381 B，省 3,150,805；其中在用 3 件省 426,574）

| 文件 | 方法 | 原 B | 新 B | 省 B | 省% | 尺寸(不变) | 模式 原→新 | PSNR dB | alpha最大差 |
|---|---|---:|---:|---:|---:|---|---|---:|---:|
| takeru-monogatari-180.png | png quant256 FASTOCTREE optimize | 52,625 | 10,426 | 42,199 | 80.2 | 180×180 | RGBA→P | 39.34 | 0 |
| takeru-monogatari-192.png | png quant256 FASTOCTREE optimize | 59,267 | 11,626 | 47,641 | 80.4 | 192×192 | RGBA→P | 39.3 | 0 |
| takeru-monogatari-512.png | png quant256 FASTOCTREE optimize | 400,720 | 63,986 | 336,734 | 84.0 | 512×512 | RGBA→P | 38.78 | 1 |
| takeru-monogatari-1024.png | png quant256 FASTOCTREE optimize | 1,837,602 | 277,649 | 1,559,953 | 84.9 | 1024×1024 | RGBA→P | 37.65 | 1 |
| takeru-1024.png | png quant256 FASTOCTREE optimize | 1,565,972 | 401,694 | 1,164,278 | 74.3 | 1024×1024 | RGB→P | 34.53 | — |

视觉抽查：`contact-sheet.jpg`（motuan 首格 2× 最近邻放大、gallery 首格、day 中心裁切、图标 512 中心裁切，原/新并排）肉眼无明显差异；全部副本尺寸与原图一致，WebP 模式不变（RGBA→RGBA、RGB→RGB），PNG 量化后模式 P（调色板，浏览器/PWA 正常解码，alpha 保留、最大差 ≤1）。

PSNR 说明：seasons 34.96 / sun 34.60 / narita 35.22 偏低（细节密），但三者均无代码引用、属 B 档删除候选；若决定保留作未来素材，建议改 q92 重压或保留原图。在用件最低 gallery 37.27、day 37.87，其余 ≥38.5，精灵图 ≥39.9。

## 3. 脚手架 71 / base64 / PR #113（仅说明，本包不执行）

- 脚手架 71 件删除与音乐去 base64 已在 PR #113 / Sunday candidate 清单内（`docs/development/V62_CANDIDATE_MANIFEST.md`：删 71 路径含 2 个 `.b64.txt`，前提是先补入真 mp3/webp；本源树 public 已是真 `yoru-narita-8bit.mp3` + `yoru-narita-cover.webp`、无 `.b64.txt`，`music-logic.ts` 已指向真文件）。本包不重复删、不重复计省（base64 净省约 0.80MB 已计在该 PR 语境，勿与上表叠加）。
- 本包资产与 PR #113 无文件重叠（PR #113 改 manifest/mou-sw/reader/music 等文本与删脚手架；本包只动 public 图片字节与 gatari 删除建议）。合并顺序上建议 PR #113 先行、本包随后同名替换图片，避免 mou-sw.js 两边同改冲突（本包发布需 bump 其缓存名，见下）。

## 风险与发布注意

1. **旧 PWA / 外链（B 档及 gatari 删除主风险）**：已安装的旧 PWA、旧 manifest、社交预览、README/外部页面可能直链 `/takeru-gatari-*.png`、`/takeru-*.png`、`/touch.png` 等。仓库删除不影响已部署站点，**发布后**这些 URL 将 404（旧 PWA 图标可能变空白、需重装刷新）。缓解：删前确认旧版 manifest 用的是哪套名；或保留一个发布周期的量化小桩（如 gatari-180/192 量化后约 22KB 合计）再删；monogatari 套名不变，当前 manifest/layout 引用不受影响。
2. **SW 缓存不更新**：`mou-sw.js` 对清单内图片 cache-first（缓存名 `mou-art-takeru-monogatari-v62`），同名替换图片后老用户仍吃旧缓存（不坏、只是不省流量）；CSS 中 `?v=20` 的图同理。发布时 bump 缓存名与 `?v=` 版本号。删 ride.webp 必须同步删 SW 清单项，否则预缓存 fetch 404（eligible 校验会挡下不缓存，但留噪音）。
3. **清单/文档同步**：删/换后须更新 `PUBLIC_MANIFEST.md`（件数/字节/blob SHA）与 `V62_INSTALL.md` 资产清单；`tools/` 测试仅断言音乐两件存在，不受本包影响（已 grep 核）。
4. **量化图标**：256 色对渐变/红日纹理有理论色带风险，512 抽查未见；1024 若作源图存档建议保留原图于仓库外/源图目录，public 只放量化版。
5. 本包为本地隔离试验（虚构/公开资产字节），未做真机 PWA 图标、离线缓存、通知图标验证；发布后真机验：主屏图标、通知图标、离线打开、精灵图切格无串格。

## 附录：逐文件 SHA-256（原 → 新）

- `motuan.webp` orig `6baef61b524581875824b0005f467e8fa1152ebb1bce1f0ed47f0988ae38b388` → new `5a91994d49f250485fe93fd520439b548e6c1818e38c12a0493e07240198312e`
- `gallery.webp` orig `e54f33b520f0493a835478977eac32f3cd8cb902ffbd8ab086c138c6c23a94ac` → new `c3664fab6fe6cd526fd9939bf09af400c3529a174b645aa057003d459bc21abf`
- `seasons.webp` orig `626f4a6332d47a31407c72d2553fd0cd04eb3d1af057fc531454967e69ac20be` → new `bd01e5dbdcbf20f0d1088658925c8b53cc6d9664ac4f4ae160e1c1ed1ba929c9`
- `sun.webp` orig `8ef219044c5b2a59ecc85aea94c6345eaea0b3dab7d31c90f6a393b1e54f9b35` → new `cd4562dac5b2393d1afa878b473e76e3a350d2138ec9d9e66cc559c068df2af0`
- `day.webp` orig `311954f2c34424ad1ba0edb6df8e681ee64b888f308b8fd9130121d88753f62e` → new `6768e284bc5a1f7f59ee2e3cea60ba123c25e4a17f1d1b80855d9ac0ae5cd97e`
- `narita.webp` orig `d5bb992ceda0bdb013bd2f301239d2e0f585bb8b49b65b7eeb96d42230f5f5d2` → new `4568b04f63e540635ed962d29fd77e9f5d7d43efd0141a551fe9da6912cc74a3`
- `board.webp` orig `e1ce404ee4376728496eba4b6933b959d11d1f7d322ed8100db65bbf05eac08f` → new `b70a3040138494e2383fd8b4ebd151ea0732c145343c664593bd7a6d5f18070e`
- `board-l.webp` orig `5f365df1bd78fb12b95d67fa506041386c7ea0419784a8d5162e57018cba6bef` → new `4532907bd8c5e933458e39d1c45bb96766cd44dab639fbb71f1a64e878d8f22a`
- `crouch.webp` orig `450c8d50ddb1458350c924d6eb8cb591eb05f3d6c4729e70caa7611c9ebbf52d` → new `ac235404cbc998d56ba14c9a4f511b1738a2b7add3ed9b7490c9ec2bab456d98`
- `takeru.webp` orig `1e4b9f0c4d4fd4c32a8baddc93c0965f5f32575196c35f4178117388f1ee9f1d` → new `ed341c755ec1f9fb86e1d51790f6ae0649c3e21d06b6191fe531cffaef55f2e7`
- `sunset.webp` orig `c037454fa0a85009abfa81a6e9347a56c45f82d7cad60b90361eaf0d899685fa` → new `4904b6090b45587947ea7c2338a9bddedf8032796c7b48a72adab70315002e93`
- `left.webp` orig `1bb89dca89e9f17b6a2888852a7f353137c4c3228d1db681cac6e3680fd4c601` → new `9fdf4207cc8412d4153c9d3740e873d339ec7c23420a169cfade2cc9ad547ee4`
- `dawn.webp` orig `0f32974804752e71a6a372ac2b5ff197e16152008ad953a18b5981c9a625dbb5` → new `1bee33471c77e90a72f596d52f2959679b38ea0cfa6275cdad01da101e9a3f02`
- `pet.webp` orig `99ada31dd6afed2c01f430a4346656789b88960b836dacabde4192d94ec0cb51` → new `bd6f3f3ed834353cc3d42169cb7dd04b419e875de1c634e5f25f97e5064e6844`
- `midnight.webp` orig `69f91183dd9d13c829290687a3caf2bf83221f0e86e28b9bafad629d9b20c71d` → new `9c8443625b87fbfebf588b866adc3363a9c794bb87f2f531a7e7c0bd0fb1bba6`
- `takeru-monogatari-180.png` orig `18fa75af2941ef9f3b5d4f4e74047baf73a4ad7bdae9d60e0273e7ae9cc155fe` → new `85c406e22e1e86c9f320661d5cebdbc95a9c136a2f99587d58491ea715466460`
- `takeru-monogatari-192.png` orig `7becea6ea1a972fc3be6345e71b5bb90c93edc77a233fac2daa9a83ea98bcba7` → new `08bba3f264301eb6660ef69d9410ff2ee489cca1a465a25877eada997c47c352`
- `takeru-monogatari-512.png` orig `f2a704d79061f0689d06f6cbccba6784d59075897a813027e4ddff293ae52898` → new `d1c175b4b64753e09a47c13d0f041203b2f1e103d19f2c6db9f8b6d26f703315`
- `takeru-monogatari-1024.png` orig `bf740aa34df332cf5e08d854c90e349d67683345f03ee3cad3c91ca01eee145d` → new `8d35b0cd8126e217980cf98775db879427853bfd630edb5f478e232e493c35da`
- `takeru-1024.png` orig `bad9c2dfd69bb6e55192df66249732908451b8d315dd29ea98316dd875e05a5d` → new `c4fb4de61e1f2719722f9c75d7fee74e089169808781b1c85390676b08e3b8f6`
