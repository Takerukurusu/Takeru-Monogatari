# V27 unbound QA handover

Actual Sites V27 source: `8a4b456ad84192e646cffe44dd46c1c96fcf0b18` (I01, deployed 2026-12-21 JST). Parent release candidate: b23a7db8e3aafcd64a514582d1522e629f955b74. This branch is an isolated handoff, NOT a release candidate or an instruction to deploy.

- `sites-v23/`: 191 tracked files from the actual V27 tree, with 190 byte-identical Git blobs. Only `.openai/hosting.json` is replaced: project_id removed, local mock bindings DB/BUCKET, no capabilities. Never attach it to a real Site or database. Existing source-embedded fixtures and static art already present in this private GitHub repository remain unchanged; no real SAVE SLOT, credentials, logs, local storage, uploaded runtime objects or .git copied. Do not publish this branch or merge whole tree.
- Original package-lock.json (lucide-react 1.31.0), exact source, and full public/ are included. Install locally with npm run install:ci; run npm run lint and npx tsc --noEmit; compare the A patch against V27 baseline rather than V26. V27 preflight 20 historical lint errors and 55 warnings; no new failures versus V26. This is a source-only QA baseline, not a proof of A-package acceptance.
- `assets/screens/street.webp` and `assets/screens/garage.webp`: user-supplied genuine device screenshots, cropped to screen UI and artwork with sensitive progress, tasks and vehicle costs removed. Not verified as V27 captures. Paths match the two existing README links. Muse should copy both into the release documentation branch, not change app behavior.
- `PUBLIC_MANIFEST.md`: all 51 files from V27 public/ with Git blob SHA and bytes.

Original Sites remains V27. Do not call live save APIs or access the production database; use synthetic data. No deployment, no merge authorization.
