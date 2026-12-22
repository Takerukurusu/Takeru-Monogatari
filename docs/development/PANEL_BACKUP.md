# 模块面板真实备份日 / Panel backup day / パネルのバックアップ日

自主研发定时轮（2026-12-21 19:16 JST）。承接 #58 面板接线：面板的
「存档备份」此前永远显示「未记录」，因为存档本身没有备份时间字段、
适配层按设计不造假。但存档中心（`vault.tsx`）早已在用
`GET /api?backups=1` 取得真实备份日列表 `[{day, rev}]` 并显示
「最近备份」。本轮把同一份真实数据接进面板，不新增接口。

## 本轮改动（基线 `muse/panel-wire` @ `bd094db8`）

- `sites-v23/app/module-adapter.ts`：新增纯函数
  `latestBackupDay(days, today = tokyo())`。不信任返回顺序，取不晚于
  东京今天的最大合法日期；未来日期、不可能日期（如 2027-02-31）、
  坏行与非数组一律忽略，无可用值返回 `null`，绝不造假。
  `moduleData` 的 `lastBackupAt` 校验同步收紧为合法日历日。
- `sites-v23/app/page.tsx`（仅三处）：导入 `latestBackupDay`；
  `backupDay` 状态 + `useEffect` 在真实存档读取成功（ready）后
  `fetch("/api?backups=1", {cache:"no-store"})`，存档版本变化
  （`log.length`）时重取（与 vault.tsx 按 rev 重取一致），失败清为
  `null`（显示未记录）；`panelData` 把 `backupDay` 传给
  `moduleData(all, log, backupDay)`。
- `tools/test_panel_wire.mjs`：更新接线断言，新增 3 项备份专项
  （取最大合法日/坏行忽略、fresh/stale/unknown 端到端、页面只在
  ready 后取数且失败为 unknown）。

效果：面板展开后「存档备份」显示真实最近备份日与天数，超过 7 天
提示重新备份（逻辑自 #56）；取不到时仍显示「未记录」。

## 验证（本地隔离、虚构数据，非正式环境）

```
node --import ./tools/ts-resolve-hook.mjs --test \
  tools/test_panel_wire.mjs tools/test_module_adapter.mjs \
  tools/test_tokyo_panel.mjs
# 17/17 通过（基线 14/14 + 新增 3 项）
```

## 未做 / 待验

- 未合并、未发布、未碰正式站点与真实存档 SAVE SLOT 001，费用 0。
  合并等制作人批准，发布由 Personal 执行。
- 完整树 tsc/eslint/build 需在完整工程副本复验（隔离副本只有相关
  文件 + data.ts）；page.tsx 为 JSX，本轮以接线断言 + 小 diff 核对。
- 界面变化仅面板内备份一行由「未记录」变为真实日期/天数；无真实
  截图（隔离环境无完整站点可截，不用生成图冒充），待合并后真机确认。
- 与 #54/#56/#57 旧分支无新增重叠；本分支包含 #58 全部内容，
  合并时以本分支为准即可，旧分支去留由制作人决定。
