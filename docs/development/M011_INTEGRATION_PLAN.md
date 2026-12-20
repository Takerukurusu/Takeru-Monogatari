# M01.1 Integration Plan

Status: proposal, pending producer + GPT review. No formal page changes yet.

## Current state
- labs M01.1 HUD: mobile adaptation (touch targets, narrow screens, reduced motion),
  skeleton/offline/virtual-list prototypes, focus-visible styles.
- Verified: labs 27/27, browser five viewports (emulation only).

## Proposed order
1. Extract shared tokens (colors/spacing) used by both labs CSS and app globals.css;
   verify no visual change via screenshot diff in isolation.
2. Port skeleton + offline notice into app behind existing loading states.
3. Virtual list only for history/journal views with >200 rows; keep current rendering otherwise.
4. Physical iPhone check (UI-02) before any release decision.

## Boundaries
- Keep existing visual system, data structure and rules unchanged.
- Each step: independent branch, gate PASS, producer approval to merge.
