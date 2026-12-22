# 面板收起提醒徽标（自主研发，2026-12-21）

到期提醒（PANEL_REMINDERS.md）藏在默认关闭的模块面板里，不点开就看不到，
提醒等于没提醒。本轮让收起状态的「模块 / Modules」按钮直接带计数徽标。

- `sites-v23/app/modules-logic.ts`：`panelView` 新增
  `alerts {overdue, today, total}`。逾期/今天在 5 条显示上限**之前**计数
  （8 条逾期徽标显示 8 不是 5）；1–7 天内的 soon 不进徽标，避免天天挂数字；
  保养已超期、备份过期（>7 天）各 +1；备份未记录不计数、不造假。
- `sites-v23/app/modules.tsx`：`panelView` 提前到收起分支之前计算；
  按钮文案追加「· 提醒 N / · リマインダー N」，并带双语 `aria-label`
  （读屏能听到待处理件数）；N=0 时与原来完全一致。只读，不写存档。

验证：`node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_alerts.mjs tools/test_panel_reminders.mjs tools/test_panel_wire.mjs tools/test_module_adapter.mjs tools/test_tokyo_panel.mjs`
（虚构数据，本地隔离，非正式环境）。完整树 tsc/eslint/build 与真机截图待验。
