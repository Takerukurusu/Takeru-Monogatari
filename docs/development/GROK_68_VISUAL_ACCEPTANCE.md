# Grok 6.8 四方向全动作自动截图验收

本文说明如何在当前公开 `main` 与日后的 6.8 私有源树上，对主角与同行猫做离屏截图和自动缺陷检测。不改已批准美术，不新增 `sites-v23/public` 字节，不碰正式站、真实存档或生产库。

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

首次或美术合法更新后，才允许重写哈希基线：

```bash
node tools/visual-accept/run.mjs --write-baseline
```

阈值在 `tools/visual-accept/thresholds.json`，每项都有说明文字。禁止把阈值调成“永远通过”。

## 检测器

| 编号 | 内容 | 失败条件（摘要） |
|---|---|---|
| a | 异常接缝 / 白边 | 颈、肩、腰、踝带内 1–8 px 透明或近背景跑段；封闭内洞；轮廓边缘近白像素达到计数阈值 |
| b | 重复肢体 | 臂带/腿带连通域数量多于同服装同方向待机参考帧 |
| c | 原稿哈希 | 源图集或切帧 SHA-256 与基线不一致，报告具体文件或帧键 |
| d | 跨方向一致性 | 头大小/位置、面部与露腿肤色（hex + deltaE）、裤袜色、鞋跟高度 |
| e | 镜像 | 左向帧相对右向水平翻转的差异；错翻徽章会抬高分数供复核 |
| f | 骑行 | 骑手是否跟所选服装；主角被隐藏并改画烘焙骑手记为已知失败；能量到车把距离则报告 |
| g | 伙伴遮挡 | 按运行时 z 序计算猫与主角重叠像素，并标出谁在前 |

负例在 `tools/test_visual_accept.mjs` 里现场生成（1–3 px 接缝、重复手臂、改哈希、肤色偏移、错翻徽章），不提交为 public 素材。

## 限制

- 这是图集级离屏重绘，不是 iPhone 真机，也不是完整 Pixi 场景截图。
- 当前 `main` 的骑行本来就是烘焙通用骑手；报告会列出，不会为了让 main 通过而放宽阈值。
- 6.8 自由搭配衣柜只要仍走清单 + 图集，把 `--source` 指到该树即可；若运行时改成实时分层合成，需要再补一层合成器，但枚举仍应读清单。
- 全量渲染依赖 `ffmpeg` 解码 WebP；门禁单元测试不依赖它。
