# main 正式源码迁移（#95）

状态：独立分支尝试，未合并、未发布。未动 SAVE SLOT 001，费用 0。
更新（2026-12-22 08:31 JST 轮）：迁入基线由 `muse/v62-unify` 推进到候选头 `muse/v62-history` @ `4b57c01e`（含历史展望），并带入本地已完成、待推送的 #86 音乐竞态修复与 `test_panel_wire` 过期断言修复；本地迁移树共 254 个文件、4,637,527 字节，全量 `tools/test_*.mjs` 实测 **171/171 PASS**（虚构数据，本地隔离）。推送/建分支仍待批准卡，未落地前以远端分支头为准。

## 背景（实测 2026-12-22）
- `main` @ `b995c1da3284b664ba757860474020fe8fb89e4f`：85 个文件、390,075 字节，只有 docs/labs/assets/tools/integration 与根说明文件，无 `sites-v23/`。
- 候选 `muse/v62-unify` @ `06a5d81ed7c5e0884b45430eaebe0587eeea3243`：373 个文件、25,326,003 字节。
- 两棵树路径重叠仅 2 个：`assets/screens/garage.webp`、`assets/screens/street.webp`，且内容不同（候选版更大）。直接合并无共同历史的候选会以候选树替换 main，删掉 main 的 83 个独有文件（README 三语、CHANGELOG、治理/管理文档、.github 模板、labs 等），故禁止直接 merge。

## 本分支做法（非破坏）
1. 从 `main` 新建分支，main 全部 85 个文件原样保留（本分支不删除、不改写任何 main 文件）。
2. 从候选逐文件取文本源码加入：249 个文件、4,602,530 字节（`sites-v23/` 文本 176 个含 public 文本与 2 个 `.b64.txt`、`tools/` 48 个、`docs/development/` 23 个、根 `PUBLIC_MANIFEST.md`/`V27_HANDOVER.md` 2 个）。每个文件与候选 blob SHA 逐一核对一致（199 个经连接器抓取、50 个本地副本核对）。
3. 冲突的 2 个 `assets/screens/*.webp` 保留 main 版，候选版不覆盖，待制作人选版。
4. 本文件为迁移说明，是本分支唯一新增的非候选文件。

## 未迁入（卡点，需完整克隆或对象存储）
- `sites-v23/public/` 二进制 45 个、20,035,393 字节（webp/png/jpg）：连接器 snapshot push 只支持 UTF-8 文本，不能推二进制。迁入前本分支不可直接部署，图片会缺失。
- `packages/` 77 个、434,804 字节（v28/v29/v61-load/v61-lint-fix/v61-warning-fix 历史补丁包）：非正式源码，未迁入；建议归档说明后留在候选分支或单独 archive 分支，不进 main。
- 候选根只有 `PUBLIC_MANIFEST.md`/`V27_HANDOVER.md`，无 main 的协作文件；合并时以 main 版为准。

## 资产瘦身清单（public 共 53 个、23,233,061 字节）
1. 去重（同 blob SHA，立省 2,350,214 字节）：`takeru-gatari-1024.png`=`takeru-monogatari-1024.png`（各 1,837,602）、`-512`（各 400,720）、`-192`（各 59,267）、`-180`（各 52,625）四对只留一套，另一套改引用或删。
2. 去 base64：`yoru-narita-8bit.mp3.b64.txt` 3,065,796 字节（解码约 2.30MB）、`yoru-narita-cover.webp.b64.txt` 124,578 字节。改真 mp3/webp 懒加载或对象存储，并同步改 `music-logic.ts` 的 `MUSIC_AUDIO_SRC`/`MUSIC_COVER_SRC` 与音乐/集成测试。本次为保功能完整先原样迁入。
3. 大图压缩：public 中 >200KB 共 28 个、21,346,162 字节；`motuan.webp` 2,212,850、`takeru-1024.png` 1,565,972、`gallery.webp` 810,602、`seasons.webp` 782,124 等。单图预算 ≤200KB 可省约 12.75MB（按二进制图封顶估算）。
4. 私人照片复核：`v161s.jpg` 649,518 字节，公开仓库迁入前确认是否继续公开。
5. `package-lock.json` 504,152 字节保留锁定，不瘦身。

## 安全迁移步骤（正式合并时）
1. 冻结候选：确认 `muse/v62-unify` 不再新增提交，或记录新 head 并重跑本清单核对。
2. 在有完整克隆的环境执行二进制迁入：`git checkout muse/v62-unify -- sites-v23/public`（或等价操作），先完成上面去重/压缩再提交，避免把 20MB 原样进 main 历史。
3. 本分支与二进制提交合并为一个 PR 到 main；PR diff 应只显示新增 `sites-v23/`、`tools/` 新文件、`docs/development/` 新文件与 2 个 assets 选版，无 main 文件删除。
4. 门禁：`TZ=Asia/Tokyo node --import ./tools/ts-resolve-hook.mjs --test tools/test_*.mjs`（2026-12-22 08:31 本地隔离实测 171/171）、lint、tsc、build（虚构数据；lint/tsc/build 仍待完整副本）。
5. 制作人批准后合并；合并后删分支栈、关被取代 Issue。发布仍单独批准，不随合并自动发布。

## 已知既有失败（已修复，2026-12-22 08:31 JST）
`tools/test_panel_wire.mjs` 两条断言过期：期望旧 import 行 `import {moduleData,latestBackupDay} from "./module-adapter"`（6.2 已扩展该 import），且期望 quests() 中 ModulePanel 后直接跟 Calendar（6.2 本周回顾已插入其间）。已改为允许扩展 import（moduleData/latestBackupDay 仍须在首）与 Panel→WeeklyReview→Calendar 顺序，Panel 仍为任务大厅首个且只渲染一次的断言不变。修复后迁移树全量 171/171；同一修复待随音乐竞态修复推回候选分支。
