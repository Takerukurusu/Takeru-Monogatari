# 模块面板接线 / Panel wiring / モジュールパネル接続

自主研发定时轮（2026-12-21 19:01 JST）。把已分别验证的两块合到一起并真正接进界面：

- #56 东京时区面板逻辑（`modules-logic.ts` + `modules.tsx`，原分支 `muse/n06-tokyo-panel`）
- #57 真实数据适配层（`module-adapter.ts`，原分支 `muse/module-adapter`，本分支基线）

## 本轮改动

- `sites-v23/app/page.tsx`（基线 `29c9836b`，仅三处）：
  - 导入 `ModulePanel` 与 `moduleData`；
  - `panelData=useMemo(()=>ready?moduleData(all,log):undefined,[all,log,ready])`——真实存档读取成功（ready）后才映射，未加载/离线/读取失败时为 undefined，面板不渲染、不显示种子数字；记录变化才重算；
  - 任务大厅（quests）顶部渲染 `<ModulePanel ja={ja} data={panelData}/>`，默认关闭，点开才看。
- `sites-v23/app/modules.tsx`：在 #56 版本上加 `ja` 属性，文案随应用语言中/日切换（与 G08 界面语言一致性对齐）；默认关闭、无数据不渲染、隐私掩码、aria-expanded 不变。
- `sites-v23/app/modules-logic.ts`、`tools/test_tokyo_panel.mjs`：自 #56 原样带入。
- `tools/test_panel_wire.mjs`（新增）：虚构记录 → adapter → panelView 端到端（东京月份支出、连击、保养 due-soon、备份 unknown 不造假）+ page.tsx 接线断言（ready 门控、useMemo、唯一渲染点、双语）。

## 验证（本地隔离、虚构数据，非正式环境）

```
node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_wire.mjs tools/test_module_adapter.mjs tools/test_tokyo_panel.mjs
```

## 未做 / 待验

- 未合并、未发布、未碰正式站点与真实存档 SAVE SLOT 001，费用 0。合并等制作人批准，发布由 Personal 执行。
- 完整树 tsc/eslint/build 需在完整工程副本复验（本轮隔离副本只有相关文件 + data.ts）。
- 界面变化为任务大厅顶部新增默认关闭的「模块 / Modules」按钮；无真实截图（隔离环境无完整站点可截，展示图不得用生成图冒充），待合并后真机确认。
- #54（tools/n04.mjs）与 #56 等价、#56/#57 内容已并入本分支，旧分支去留由制作人决定。
