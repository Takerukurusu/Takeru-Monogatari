# 回归门禁（#76）

`tools/run_v61_gate.mjs` 自动发现并逐个运行 `tools/test_*.mjs`，是 main 上 6.2（未发布）的统一回归入口。此前它只在 `muse/v62-regression-gate` 分支，main 的 `tools/` 没有统一运行方式，`V62_WEEKLY_REVIEW.md` 引用的命令在 main 上跑不起来。

## 用法

```sh
cd sites-v23 && npm test                             # 全部（脚本自动切回仓库根）
TZ=Asia/Tokyo node tools/run_v61_gate.mjs            # 全部（仓库根目录）
TZ=Asia/Tokyo node tools/run_v61_gate.mjs --list     # 只列出
TZ=Asia/Tokyo node tools/run_v61_gate.mjs --only panel
TZ=Asia/Tokyo node tools/run_v61_gate.mjs --json
```

- 多个测试以仓库根为 cwd 读取 `sites-v23/...` 相对路径，必须从仓库根运行；`sites-v23/package.json` 的 `test` 脚本已用 `cd ..` 处理，直接 `node ../tools/run_v61_gate.mjs` 会有 3 个文件因路径不存在失败（2026-12-22 实测）。
- 同目录有 `ts-resolve-hook.mjs` 时自动以 `node --import <hook> --test <file>` 运行（仓库既有约定）；普通脚本型测试在 `--test` 下同样可运行。
- 子进程继承 `TZ`，未设置时默认 `Asia/Tokyo`（多个套件断言东京日界）。
- 退出码：0 全过；1 有失败；2 未发现任何测试（配置错误，绝不当作通过）。
- 自测：`node tools/test_run_v61_gate.mjs`（11 项，含失败/空发现/JSON/TZ 默认值的诚实退出码），且自测本身也被门禁发现运行。
- 基线（2026-12-22，main @ `778d6231`）：既有 35 个测试文件 171 项；加上门禁自测后 36 个文件。
- 只用虚构数据、离线运行；不碰正式站点、正式数据库与 SAVE SLOT 001。门禁通过不等于发布，6.2 发布仍等制作人批准、由 Personal 执行。
