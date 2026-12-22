# Panel privacy mode masks exact figures

Autonomous round 2026-12-21 (JST). Base: `muse/panel-overflow`
(reminders + collapsed alert badge + overflow line, not yet merged).

## Gap

Privacy mode masked the month expense and reminder titles, but the
expanded panel still showed exact maintenance km, the backup day and
its age in days, and each reminder's date plus exact overdue/remaining
days. A screenshot or shoulder-surf with privacy on still leaked those
figures; masking the title while printing its exact due date is only
half a privacy mode.

## Change (read-only, no save writes)

`sites-v23/app/modules.tsx` only; logic and counts unchanged:

- Maintenance: exact km becomes `•••` in overdue / due-soon / ok
  wording (both languages); the status words stay, so urgency is
  still readable. Unrecorded stays 未记录 / 未記録.
- Backup: a recorded day masks to `存档备份 •••` /
  `セーブのバックアップ •••`, keeping the re-backup suggestion when
  stale. No recorded day still shows 未记录 / 未記録 — masking never
  invents a recorded backup.
- Reminders: title and date mask; exact days become the level
  category only — （已逾期）/（超過）, （今天）/（今日）,
  （7 天内）/（7 日以内）.
- Unchanged: month-expense mask, alert badge count, overflow counts
  (counts only, as before), streak days (a game stat, like level),
  and every non-privacy string.

`tools/test_panel_privacy.mjs`: 4 source-guard tests (km mask with no
unmasked interpolation left, backup mask + unrecorded honesty,
reminder date/days mask with no `daysLeft` in the privacy branch,
non-privacy rendering unchanged).

## Verification (local, invented data, not production)

```text
node --import ./tools/ts-resolve-hook.mjs --test \
  tools/test_panel_privacy.mjs tools/test_panel_overflow.mjs \
  tools/test_panel_alerts.mjs tools/test_panel_reminders.mjs \
  tools/test_panel_wire.mjs tools/test_module_adapter.mjs \
  tools/test_tokyo_panel.mjs
```

Full-tree tsc/eslint/build and real-device check remain for the
complete-tree freeze, as with the earlier panel rounds. No merge,
no publish, no real save touched; merge waits for the producer,
publish is Personal's. This branch contains #58/#59/#61/#62/#63;
merge from this branch, not the older panel branches.
