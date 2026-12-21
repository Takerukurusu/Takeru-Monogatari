# 猛物語 6.1 · #74 · HOLD

Base muse/v61-achievements cf18a20d09ba0609e3a96aa3298d60eea3d5d5d7 · input/ = #73 packages/v61-compact at 8fc4997c9ec45e2e7275f86f03c615fbab7955a5. Single checkout, no install for standard verification. Python 3.12 + Node 24.24.

```sh
python3 -B packages/v61-load/verify.py --inventory ../candidate-74
node packages/v61-load/bundle-probe.mjs
# Optional with existing Playwright babelBundle and @napi-rs/canvas
python3 -B packages/v61-load/verify.py --render --profile
```

| #73 → #74 | #73 | #74 |
|---|---:|---:|
| 本地模块 / local modules / ローカルモジュール | 51 | 45 |
| 源码 B / source / ソース | 262916 | 240227 |
| gzip B | 103780 | 93642 |
| Node V8 median B (9 × per variant) | 342400 | 304360 |

174/174 (126 + 17 + 10 + 21) · TSX mock + PNG + loader mock + synthetic chunk graph PASS.
Output manifest SHA-256: 360dcb5a67033042ed3cc371bfa229841d0f7c660d4661132685f2eee7d0e061

### 中文

- 只在未绑定副本用虚构数据。输出到仓库外新目录，省略目录仅验证。按清单覆盖相同基线，勿把研发包放进站点。回退时从干净基线重建 #73（运行 input/verify.py 时先把 input 复制到干净基线的 packages/v61-compact），避免残留三个新文件。保留 #71 存档保护。
- 人生记录、车库、年度报告首次挂载时加载。共享请求和已加载组件，失败可手动重试。首次打开需网络可用，离线缓存未保证。街景动画、恢复入口维持原样。
- 24 个直接运行依赖。没有发现 @hookform/resolvers 和 date-fns 的直接字面引用，日历仍间接使用后者。锁中 68 个包名含多版本，含工具链。React、React DOM、lucide-react（1.31.0）各一份。保留所有依赖和锁。用 --inventory 查引用和多版本列表。
- 表格按 page/layout 静态引用排序拼接，排除样式、外部包、资源。V8 只编译未链接模块。离线缓存缺包且没有 Chromium，未完成 tsc、lint、构建或浏览器实测。复验时在两份隔离副本临时将 bundle-probe.mjs 默认导出的工厂调用结果加到 Vite plugins，比较所有客户端入口的静态 JS、逐块 gzip 和重复模块 ID。仅测过合成图，多版本不等于重复下载。浏览器冷启动分别检查首页传输与堆、三个入口首次及再次打开、断网重试。合并发布待批准。

### English

- Use fictional data in an unbound checkout. Omit the new external destination for verification only. Apply listed files to the same base, excluding development packages. Roll back by copying input to packages/v61-compact on a fresh base and running its verify.py for #73. This retains #71 and avoids stale files.
- Chronicle, garage and annual report load on first mount with shared requests, success caching and manual retry. First use may need connectivity. Street and recovery stay eager.
- Of 24 direct runtime dependencies, @hookform/resolvers and date-fns have no literal direct reference. The calendar still depends on date-fns. The lock has 68 multi-version names including tooling, with one entry each for React, React DOM and lucide-react 1.31.0. Keep all pins. See --inventory for details.
- Sorted page/layout static source concatenation excludes CSS, vendors and assets. V8 compiles unlinked modules only. Missing offline packages and Chromium leave tsc, lint, build and browser checks open. Temporarily add the result of the default bundle-probe.mjs factory to Vite plugins in both isolated builds. Compare combined client entries, per-chunk gzip and repeated rendered IDs. Synthetic graph tested only. Version counts cannot establish duplicate downloads. Compare cold browser transfer and heap, first and repeat opens and offline retry. Merge and release require approval.

### 日本語

- 未接続のコピーと架空データのみ使用。リポジトリ外の新規出力先を省くと検証のみ。同じ基準に一覧のファイルだけを適用。戻す場合は新しい基準コピーの packages/v61-compact に input をコピーし、verify.py で #73 を再生成。#71 を維持し新規ファイルの残留を防ぎます。
- 人生記録、ガレージ、年間レポートを初回表示時に読み込み、通信を共有。成功時は再利用し、失敗時は手動再試行。初回は通信が必要な場合があります。街並みと復元は従来通りです。
- 実行時の直接依存 24 件。@hookform/resolvers と date-fns の直接参照は未検出。後者はカレンダーが間接利用。ツールを含む 68 パッケージ名に複数バージョン。React、React DOM、lucide-react 1.31.0 は各 1 件。依存とロックを維持。詳細は --inventory。
- page/layout の静的参照順をパスで整列して連結。CSS、外部依存、素材は除外。V8 はリンク前のコンパイルのみ。オフラインキャッシュ不足と Chromium 未導入のため tsc、lint、ビルド、ブラウザー実測は保留。両方の隔離ビルドで bundle-probe.mjs の既定関数の戻り値を Vite plugins に一時追加。全クライアント入口、チャンク別 gzip、重複 ID を比較。合成テストのみ実施。複数バージョンだけでは重複配信を断定できません。初回転送量とヒープ、各画面の初回と再表示、通信復帰後の再試行を確認。マージと公開は承認待ち。
