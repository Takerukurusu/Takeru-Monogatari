# 6.2 Sunday Candidate Manifest (branch muse/v62-sunday-candidate-20261222)

Base: main 7bf385580703e99838188ff92293be0052e668da. This branch contains the 18 modified + 2 added text files pushed via connector.

## Remaining steps for a full-clone operator (拾音/Personal) before saving V30

1. Delete the 71 paths below in one commit (`git rm`), including the two `.b64.txt` files ONLY after step 2.
2. Add the two binary files from the deploy package (connector cannot push binary): `sites-v23/public/yoru-narita-8bit.mp3` (2,269,485 B) and `sites-v23/public/yoru-narita-cover.webp` (92,218 B). Until then the two `.b64.txt` files remain on this branch as the music source of truth; do not deploy without the real mp3/webp in place.
3. Rerun gate/tsc/eslint/build on the completed tree (local isolated result before push: gate 37/37, tsc PASS, eslint 0 errors/15 warnings, build PASS, fictional data, self-check not independent review).
4. Save as V30 on the original Sites only; keep URL/auth/DB/R2/SAVE SLOT 001; diff-only, no whole-tree overwrite, no mock bindings, no new site; rollback 6.1 V29. If quota blocks publishing, save V30 and stop.

## Modified (18, already on this branch)
- `docs/development/V62_MUSIC.md`
- `docs/management/KNOWN_ISSUES.md`
- `sites-v23/README.md`
- `sites-v23/app/collection.tsx`
- `sites-v23/app/garage.tsx`
- `sites-v23/app/music-logic.ts`
- `sites-v23/app/music-player.tsx`
- `sites-v23/app/vault.tsx`
- `sites-v23/components/connector-error.tsx`
- `sites-v23/package-lock.json`
- `sites-v23/package.json`
- `sites-v23/public/manifest.webmanifest`
- `sites-v23/public/mou-sw.js`
- `sites-v23/public/reader.html`
- `sites-v23/public/reader.js`
- `sites-v23/tsconfig.json`
- `tools/test_v62_integration.mjs`
- `tools/test_v62_music.mjs`

## Added (4: 2 text on branch, 2 binary pending)
- `docs/development/V62_SUNDAY_CANDIDATE.md`
- `sites-v23/public/yoru-narita-8bit.mp3`
- `sites-v23/public/yoru-narita-cover.webp`
- `tools/test_qa17_offline_race.mjs`

## Deleted (71, pending one `git rm` commit)
- `sites-v23/components.json`
- `sites-v23/components/ui/accordion.tsx`
- `sites-v23/components/ui/alert-dialog.tsx`
- `sites-v23/components/ui/alert.tsx`
- `sites-v23/components/ui/aspect-ratio.tsx`
- `sites-v23/components/ui/attachment.tsx`
- `sites-v23/components/ui/avatar.tsx`
- `sites-v23/components/ui/badge.tsx`
- `sites-v23/components/ui/breadcrumb.tsx`
- `sites-v23/components/ui/bubble.tsx`
- `sites-v23/components/ui/button-group.tsx`
- `sites-v23/components/ui/button.tsx`
- `sites-v23/components/ui/calendar.tsx`
- `sites-v23/components/ui/card.tsx`
- `sites-v23/components/ui/carousel.tsx`
- `sites-v23/components/ui/chart.tsx`
- `sites-v23/components/ui/checkbox.tsx`
- `sites-v23/components/ui/collapsible.tsx`
- `sites-v23/components/ui/combobox.tsx`
- `sites-v23/components/ui/command.tsx`
- `sites-v23/components/ui/context-menu.tsx`
- `sites-v23/components/ui/dialog.tsx`
- `sites-v23/components/ui/direction.tsx`
- `sites-v23/components/ui/drawer.tsx`
- `sites-v23/components/ui/dropdown-menu.tsx`
- `sites-v23/components/ui/empty.tsx`
- `sites-v23/components/ui/field.tsx`
- `sites-v23/components/ui/form.tsx`
- `sites-v23/components/ui/hover-card.tsx`
- `sites-v23/components/ui/input-group.tsx`
- `sites-v23/components/ui/input-otp.tsx`
- `sites-v23/components/ui/input.tsx`
- `sites-v23/components/ui/item.tsx`
- `sites-v23/components/ui/kbd.tsx`
- `sites-v23/components/ui/label.tsx`
- `sites-v23/components/ui/marker.tsx`
- `sites-v23/components/ui/menubar.tsx`
- `sites-v23/components/ui/message-scroller.tsx`
- `sites-v23/components/ui/message.tsx`
- `sites-v23/components/ui/native-select.tsx`
- `sites-v23/components/ui/navigation-menu.tsx`
- `sites-v23/components/ui/pagination.tsx`
- `sites-v23/components/ui/popover.tsx`
- `sites-v23/components/ui/progress.tsx`
- `sites-v23/components/ui/radio-group.tsx`
- `sites-v23/components/ui/resizable.tsx`
- `sites-v23/components/ui/scroll-area.tsx`
- `sites-v23/components/ui/select.tsx`
- `sites-v23/components/ui/separator.tsx`
- `sites-v23/components/ui/sheet.tsx`
- `sites-v23/components/ui/sidebar.tsx`
- `sites-v23/components/ui/skeleton.tsx`
- `sites-v23/components/ui/slider.tsx`
- `sites-v23/components/ui/sonner.tsx`
- `sites-v23/components/ui/spinner.tsx`
- `sites-v23/components/ui/switch.tsx`
- `sites-v23/components/ui/table.tsx`
- `sites-v23/components/ui/tabs.tsx`
- `sites-v23/components/ui/textarea.tsx`
- `sites-v23/components/ui/toggle-group.tsx`
- `sites-v23/components/ui/toggle.tsx`
- `sites-v23/components/ui/tooltip.tsx`
- `sites-v23/examples/d1/app/api/notes/route.ts`
- `sites-v23/examples/d1/db/schema.ts`
- `sites-v23/hooks/use-mobile.ts`
- `sites-v23/lib/utils.ts`
- `sites-v23/postcss.config.mjs`
- `sites-v23/public/yoru-narita-8bit.mp3.b64.txt`
- `sites-v23/public/yoru-narita-cover.webp.b64.txt`
- `sites-v23/vendor/shadcn-tailwind-4.13.0.LICENSE.md`
- `sites-v23/vendor/shadcn-tailwind-4.13.0.css`
