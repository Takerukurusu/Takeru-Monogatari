# Grok 6.8 四方向全动作自动截图验收

**当前公开工具是 legacy public-runtime only，not valid for 6.8 acceptance。** 真正的 6.8 检查要走私有 adapter（`compileNativeMix` / `prepareNativeWalk` / `prepareNativeRide`，Chromium+WebKit），不在本公开仓实现，也不写入私有素材名。

本文说明如何在当前公开 `main` 做 legacy 离屏检查，以及私有 adapter 必须遵守的合同。不改已批准美术，不新增 `sites-v23/public` 字节，不碰正式站、真实存档或生产库。

合作规则见 [TEAM.md](../governance/TEAM.md)。本工具是验收夹具，不是发布批准。

## 做什么

运行时按 `sites-v23/app/walk-scene-runtime.ts` 的同一套规则离屏重绘：

- 服装、方向、待机/走路帧全部从 `walker-art-catalog.json`（以及源树里其它带 `heroes` / `outfits` / `slots` 的清单）枚举，不写死编号。
- 左向按运行时 `sprite.scale.set(f==="left"?-k:k, k)` 做水平镜像。
- 骑行帧取车辆图集：左右向用 `side-v9-master` 半幅，上下向用 `front-rear-v6-alpha-v2` 中带骑手的格子。`walk-scene-runtime` 在 `mode==="ride"` 时隐藏步行主角，这一点会记为已知失败，不藏。
- 伙伴猫按目录绘制；遮挡按运行时 `groups[at].zIndex = point.y`（更大的 y 在前）。

输出写到 gitignore 目录 `tools/visual-accept/out/`：每组合一张 PNG、每套服装一张 contact sheet、`report.json`、`summary.md`。仓库只提交哈希基线 `tools/visual-accept/hash-baseline.json`（只有 SHA-256，没有图）。

## 怎么跑

检测器单元测试（含合成负例）已经进 `npm test` 门禁，不跑全量截图，避免把门禁变成易碎的浏览器作业。

全量渲染是单独的可选命令。需要本机 `ffmpeg`（解码 WebP）以及仓库根目录这份源码：

```bash
cd sites-v23
npm run visual:accept
```

对另一棵源树（例如 6.8 私有快照）按路径传入，不要把私有素材拷进公开仓：

```bash
cd sites-v23
npm run visual:accept -- --source /path/to/68-private-snapshot --out /tmp/visual-accept-68
```

`--source` 可以指向仓库根（含 `sites-v23/app/walker-art-catalog.json`），也可以指向已经是应用根的目录（含 `app/walker-art-catalog.json`）。

若 `--source` 树里出现 native-mix 运行时符号（`compileNativeMix`、`prepareNativeWalk`、`prepareNativeRide`）却没有 `--adapter`，命令必须大声失败，不得静默改走 legacy 清单。

私有 adapter 合同（`tools/visual-accept/adapter-contract.mjs`）：

- `contractVersion`: `1`
- `enumerateCombos(sourceRoot)`：返回 heroes / companions / riding / sources；left 与 right 各自独立，不得强制镜像
- `captureCombo(sourceRoot, combo)`：返回 `image`、分层 ownership `masks`、`rider.{identity,visible,pieces,look}`、`displayedLayers`、确认过的 `look`（各 slot 的 ID 与 version、可见图层、renderer 绑定）以及 `phase`（`walk` / `ride` / `trial` / `after-trial` / `after-ride`）
- adapter 枚举必须给出 `requiredActions` 与 `confirmedLooks`。覆盖校验按唯一 look ID 核对 **109** 组合 × 四方向 × 每个规定动作/帧，每张截图有唯一 canonical key；缺帧、缺图、重复 key 都记缺失并非零退出。禁止在缺图时回退到 legacy 重绘。

```bash
node tools/visual-accept/run.mjs --source /path/to/68-private-snapshot --adapter /path/to/private-adapter.mjs --out /tmp/visual-accept-68
```

哈希检查列表是已提交基线、可选 `--approved-manifest`、以及本次声明源文件的并集。缺文件或哈希变化会列出受影响组合并以非零退出。本轮禁止用 `--write-baseline` 重写基线来掩盖失败。

私有源使用另一份 `path → SHA-256` 映射：`--private-hashes` 或 approved manifest 的 `hashes` 字段。校验实际文件内容；未批准新增、缺失或内容变化都非零退出。不得改写旧的公开哈希基线来掩盖私有源变更。

adapter 的严重缺陷（槽位/图层/renderer 与确认 look 不符、缺捕获）或未 resolve 的必需层不能以 0 退出。报告诊断与发布门禁分开，始终保留 HOLD。

阈值在 `tools/visual-accept/thresholds.json`，每项都有说明文字。禁止把阈值调成“永远通过”。

## 检测器

| 编号 | 内容 | 失败条件（摘要） |
|---|---|---|
| a | 异常接缝 / 白边 | 颈、肩、腰、踝带内 1–8 px 透明或近背景跑段；封闭内洞；轮廓边缘近白像素达到计数阈值 |
| b | 重复肢体 | 臂带/腿带连通域数量多于同服装同方向待机参考帧 |
| c | 原稿哈希 | 源图集或切帧 SHA-256 与基线不一致，报告具体文件或帧键 |
| d | 跨方向一致性 | 含 left。头大小/位置、面部与露腿肤色（hex + deltaE）、裤袜色、触地 bottom position；有 heel mask 时量每只脚的真实跟高，否则记 unresolved |
| e | 镜像 | 仅 legacy：左向帧相对右向水平翻转的差异。adapter 模式左右独立，不做强制镜像 |
| f | 骑行 | legacy 保持通用骑手已知失败。adapter 按确认 look 核对每个 slot 的 ID、version、可见图层和 renderer 绑定；错鞋、错衣、缺 slot、试用退出或骑行退出后状态未恢复都失败 |
| g | 伙伴遮挡 | 按运行时 z 序计算猫与主角重叠像素，并标出谁在前 |

负例在 `tools/test_visual_accept.mjs` 里现场生成（1–3 px 接缝、重复手臂、改哈希、肤色偏移、错翻徽章），不提交为 public 素材。

## 限制

- 公开仓这条路径是 legacy public-runtime only，not valid for 6.8 acceptance。CI 绿不等于 109 组合覆盖，也不等于美术通过。
- 这是图集级离屏重绘，不是 iPhone 真机，也不是完整 Pixi 场景截图。
- 当前 `main` 的骑行本来就是烘焙通用骑手；报告会列出，不会为了让 main 通过而放宽阈值。
- 6.8 自由搭配必须走 private adapter；没有 adapter 时不得把 native-mix 树当成 legacy 清单来扫。
- 全量渲染依赖 `ffmpeg` 解码 WebP；门禁单元测试不依赖它。
