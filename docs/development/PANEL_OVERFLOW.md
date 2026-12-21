# Panel reminder overflow line

Autonomous round 2026-12-21 (JST). Base: `muse/panel-alerts`
(reminders + collapsed alert badge, not yet merged).

## Gap

The collapsed badge counts urgent reminders before the display cap
(8 overdue badge as 8), but the expanded list silently truncates at
5. Opening the panel showed 5 items with no hint that 3 more were
hidden, so badge and list appeared to disagree.

## Change (read-only, no save writes)

- `sites-v23/app/modules-logic.ts`: `panelView` now also returns
  `remindersTotal` (all in-window reminders: overdue / today /
  within 7 Tokyo days) and `remindersHidden`
  (`max(0, total - 5)`). Sorting, window, cap and badge semantics
  are unchanged.
- `sites-v23/app/modules.tsx`: under the reminder list, when
  `remindersHidden > 0`, one bilingual line:
  `还有 N 条未显示（共 M 条）` / `他 N 件は未表示（全 M 件）`.
  Counts only, no titles, so privacy mode needs no extra masking.
  At or under the cap nothing extra renders.
- `tools/test_panel_overflow.mjs`: 4 tests (overflow math and
  badge/list agreement, at/under cap, soon counts but far-future
  does not, bilingual render guard).

## Verification (local, invented data, not production)

```text
node --import ./tools/ts-resolve-hook.mjs --test \
  tools/test_panel_overflow.mjs tools/test_panel_alerts.mjs \
  tools/test_panel_reminders.mjs tools/test_panel_wire.mjs \
  tools/test_module_adapter.mjs tools/test_tokyo_panel.mjs
```

Full-tree tsc/eslint/build and real-device check remain for the
complete-tree freeze, as with the earlier panel rounds. No merge,
no publish, no real save touched; merge waits for the producer,
publish is Personal's.
