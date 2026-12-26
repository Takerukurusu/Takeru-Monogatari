# 仓库维护复核 · Repository maintenance · リポジトリ保守

2026-12-26 JST，固定已验收公开源码 `ce246676`（6.5.1 / Sites V40）。
这是仓库结构、依赖与文档核查，不是全面安全审计，不读取正式站或实际存档。

| Area | Verified current state | Next maintenance |
|---|---|---|
| Releases | v6.5.1 points to ce246676; RC 563 tracked files; SHA-256 recorded in release. V39 v6.5.0 retained. | Tag immutable. Keep subsequent docs-only commits separate from the accepted code anchor. |
| Documentation | At review start 99 Markdown files, older current-version references in COMMUNICATION/BASELINES/KNOWN_ISSUES and blank third-party/asset/font templates. | Sync current pointers, mark historical evidence, retain original dated records. |
| Third-party | 38 direct rows across three locked workspaces; four new app packages, one new type package; Tiled and browser tools development-only. | Recheck lock/notice drift on dependency PRs; no new paid API; audit actual compiled license notices before next release. |
| Build / CI | main source, two GitHub jobs green, Node 24, 88 application gate files, weekly app/actions Dependabot. | Consider a separately reviewed update to include browser-lab and tech-lab monitoring; do not broaden runtime dependencies automatically. |
| Assets | 92 public files, 25,501,975 B, no exact duplicated hashes. | Recheck dynamic/PWA references and rollback before any deletions; review large atlases rather than blind recompression. |
| Architecture | 169 tracked app paths, page.tsx 76,690 B, globals.css 87,678 B. | Split modules only after measured benefit; no big-bang refactor. Keep runtime unchanged in documentation PR. |
| Issues | Two open maintenance/acceptance threads #14 and #95; old titles referenced V32 or 12/22. | Keep these as continuity threads; add current release status and prioritized outstanding verification, not duplicate issues. |

## Branch inventory / 分支盘点

25 remote branches (including main, release anchor, and the release-docs candidate).
Comparison uses each branch's fixed merge-base to main, then file blob equality
on its changed paths. Squash merges and subsequent refinements **can** produce
different blobs; differences alone do not prove unmerged functionality.
No history rewrite or branch deletion in this review.

| Preserve / investigate | Branches and reason |
|---|---|
| Protected baselines | baseline/v26-c-accepted, baseline/v26-e-accepted |
| Historical intake | original/6.0-2026-12-21, handover/v27-unbound-20261221, muse/v62-history |
| Business | business/qa-20261222 retains original 86-file QA evidence; isolated-tech-pilots six lab files recovered; three room branches have later equivalent implementation in #216. See [handover matrix](../development/BUSINESS_LEGACY.md). Keep until restore evidence and approval. |
| Current coordination/release | main, coordination/live, release/v6.5.1-v40 (tag target), shion/v40-release-docs (active PR). |
| Older Muse candidates | 11 other muse branches (excluding muse/v62-history above); each differs from main due to later integration/squash. PR/head, unique content, source recovery and active-use checks are required before deletions. |

The next cleanup should start with branches whose tag or exact commit is
already preserved, then review old covered candidates with readback and no
unique material. Never merge an old tree merely to eliminate a branch.
