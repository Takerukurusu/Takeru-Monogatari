# 6.2 统一候选 · Unified candidate · 統一候補

## 中文
分支 `muse/v62-unify` 叠加在 `muse/v62-integrate`（1d411a71）之上，把三条分叉收成一条候选链：集成链（八展望＋音乐）、回忆展望（#91，`muse/v62-memoir` c6405d98）、探索预置标注修复（#89，`muse/v62-explore-fix` 274a989c）。回忆与探索修复的文件与原分支逐字一致（SHA-256 核对）；`page.tsx` 仅比回忆分支多音乐两行。合并顺序简化为：#77→#79→#80→#81→#82→#83→#85→#87→#90→本分支，#88/#89/#91 不再单独合并。合并后按制作人规矩删除已合并分支、关闭对应 Issue。未合并、未发布、不动正式站点与 SAVE SLOT 001；tsc/build/全量门禁与真实截图仍待完整副本/真机。

## English
Branch `muse/v62-unify` stacks on `muse/v62-integrate` (1d411a71) and folds the three divergent lines into one candidate chain: the integrated chain (eight outlooks + music), the memoir outlook (#91, `muse/v62-memoir` c6405d98), and the explore preset-label fix (#89, `muse/v62-explore-fix` 274a989c). Memoir and explore-fix files are byte-identical to their source branches (SHA-256 checked); `page.tsx` differs from the memoir branch only by the two music lines. Merge order simplifies to #77→#79→#80→#81→#82→#83→#85→#87→#90→this branch; #88/#89/#91 no longer merge separately. After merging, delete merged branches and close their issues per the producer's rule. Not merged, not released; live site and SAVE SLOT 001 untouched; tsc/build/full gate and real screenshots still await a full checkout/device.

## 日本語
ブランチ `muse/v62-unify` は `muse/v62-integrate`（1d411a71）の上に積み、三つの分岐を一本の候補チェーンに統合します：統合チェーン（八つの展望＋音楽）、回想展望（#91、`muse/v62-memoir` c6405d98）、探索の初期表示ラベル修正（#89、`muse/v62-explore-fix` 274a989c）。回想と探索修正のファイルは元ブランチと完全一致（SHA-256 確認済み）、`page.tsx` は回想ブランチとの差が音楽の二行のみ。マージ順は #77→#79→#80→#81→#82→#83→#85→#87→#90→本ブランチに簡略化され、#88/#89/#91 は個別マージ不要。マージ後は制作人のルール通りマージ済みブランチを削除し Issue を閉じます。未マージ・未公開、本番サイトと SAVE SLOT 001 には触れていません。tsc/build/全体ゲートと実機スクリーンショットは完全なチェックアウト／実機待ちです。
