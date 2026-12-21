# 面板连击待续预警（streak at risk）

## 缺口

模块面板的任务连击锚定「今天或昨天」：昨天完成、今天还没完成时，
连击照样显示天数（例如「任务连击 5 天」），看起来很安全，
但东京午夜一过、今天没有完成记录，连击就断了。面板从不提示
「今天还没续上」，收起徽标也不计，用户晚上才发现已经来不及。

## 改动

- `sites-v23/app/modules-logic.ts`
  - `PanelView` 新增 `streakAtRisk: boolean`：连击 > 0 且今天
    （Asia/Tokyo）尚无完成日时为 true。未来/无效日期不算今天完成。
  - 收起徽标 `alerts.total` 新增一项：连击待续且东京时间 ≥ 18:00
    时 +1。早上不计——否则每天上午徽标必亮，变成噪音；傍晚是
    午夜断连击前的最后提醒窗口。`alerts` 形状（overdue/today/total）
    不变，与保养超期、备份过期的计数方式一致。
- `sites-v23/app/modules.tsx`
  - 连击行双语标注状态：待续「（今天还没续上）/（今日はまだ）」，
    已续「（今天已续上）/（今日達成済み）」；连击为 0 时不标注。
  - 隐私模式不变：连击天数本就保留显示，状态词不含精确数字。

只读，不写存档；不改连击计算口径、不改提醒窗口与上限。

## 验证

虚构数据、本地隔离（非正式环境）：

```text
node --import ./tools/ts-resolve-hook.mjs --test \
  tools/test_panel_streak.mjs tools/test_panel_privacy.mjs \
  tools/test_panel_overflow.mjs tools/test_panel_alerts.mjs \
  tools/test_panel_reminders.mjs tools/test_panel_wire.mjs \
  tools/test_module_adapter.mjs tools/test_tokyo_panel.mjs
```

新增 6 项：今天已续不预警、锚定昨天待续且 17:59/18:00 JST
徽标界线、无连击不误报、未来/坏日期不造假、与逾期提醒叠加、
双语文案。完整树 eslint/build 与真机截图待完整工程副本复验；
不用生成图冒充实机画面。
