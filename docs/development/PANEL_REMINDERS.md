# 面板到期提醒（自主研发，2026-12-21）

清单「提醒系统」落到已接线的模块面板：真实任务的 `due`（有效时优先）
或 `date`（计划日）进入面板，显示已逾期 / 今天 / 7 天内到期的开放任务，
按到期日排序、最多 5 条，东京日界。

- `sites-v23/app/module-adapter.ts`：从真实记录提取 reminders
  （section 0、未归档、status !== 2、kind !== 7、有合法日期与标题）。
  无日期不造假；坏 due 回退到合法 date。
- `sites-v23/app/modules-logic.ts`：`panelView` 计算 daysLeft/level
  （overdue/today/soon），>7 天不进面板，坏日期/空标题过滤，上限 5。
- `sites-v23/app/modules.tsx`：中/日双语文案，隐私模式遮标题，
  无提醒时整块不渲染。只读，不写存档。

验证：`node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_reminders.mjs tools/test_panel_wire.mjs tools/test_module_adapter.mjs tools/test_tokyo_panel.mjs`
（虚构数据，本地隔离，非正式环境）。完整树 tsc/eslint/build 与真机截图待验。
