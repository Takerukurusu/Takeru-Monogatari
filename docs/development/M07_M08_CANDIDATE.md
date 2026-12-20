# M07 / M08 — Candidate handoff · 候选交接 · 候補引継ぎ

Base: `integration/v24-stability@4c116361b7e7a1b8c09c753f388ffc7f453ce0d3`. Main instructions: `ec5ef21df27945d0a7c61b531b2fbcf517cc7506`. Owner: GPT Business; independent QA: Muse. Release: HOLD (#14). Rollback reference: base commit; revert this candidate only after approval. No deployment, new paid service, production database, actual save, private asset or credential access.

## 简体中文

范围沿用 COMMUNICATION.md 最新 M07/M08 分工（与早期 docs/roadmap.md 的同号候选模块不同）：

- M07：授权与初次读取等待时仅显示静态骨架，不展示未核实数据；离线提示明确标记上次读取时间，重连触发既有读取流程。不创建离线写入队列、不修改存档协议。
- M08：按历史原始索引保持筛选、倒序、恢复前后语义。筛选后超过 200 条时每页最多 30 条，上一页/下一页保留键盘焦点；200 条及以下保留原「查看更多」。不引入虚拟列表依赖。页码随筛选重置，随数据缩短夹紧。
- 美术缓存：同源精确路径白名单，不缓存带查询的请求、API、身份或私有媒体；拒绝错误、重定向、私有、不允许存储的响应和不匹配的 MIME。缓存打开、读取、写入失败均不阻挡网络响应。根导航仅网络异常时使用完整的离线阅读器；若缓存 HTML/JS 不齐，返回无私密信息的 503 提示。不改变原加密快照及口令逻辑。
- 现有页面仍为中日语，英文同步研发文档，不新增英语 UI 模式。

验证：Node 24.24.0，新增 8/8 合成测试；五种历史筛选与 50,000 条虚构记录的分页全量对比；缓存 VM 模拟覆盖故障、白名单、响应类型、离线回退和 403。已有合成门禁通过（labs 27/27、历史等价 6012 次），使用本地部分源码副本而非完整 clone；变更既有文件按指定 SHA 获取。UI AST 检查 31 文件、389 静态中日对、12 动态调用；新历史辅助函数 strict tsc 通过。全工程 tsc/lint/build、浏览器、真实资源及 iPhone 未运行。Muse 复核同一候选 SHA，重点为 200/201 边界、筛选/分页键盘操作、恢复前后、断线/重连、旧缓存/受限存储、阅读器资源 HTTP 头以及窄屏提示遮挡。真实平台仍 HOLD。

## English

Scope follows the latest M07/M08 assignment in COMMUNICATION.md, not the earlier roadmap's same-numbered proposed modules.

- M07: static, data-free loading placeholders; explicit offline/last-read status and reconnect through the existing read flow. No offline write queue or save protocol changes.
- M08: original history indices preserve filtering, reverse order and restoration semantics. Above 200 filtered entries, show at most 30 per page; previous/next controls retain keyboard focus. At 200 or fewer, retain existing show-more behavior. Reset on filter change; clamp when results shrink. No virtualization dependency.
- Art cache: exact same-origin allowlist, no query, API, identity or private-media caching. Reject errors, redirects, private/no-store and incompatible MIME; cache open/read/write failures do not block network responses. Root navigation falls back only on network failure, requires both reader files, otherwise returns a non-private 503 message. Existing encrypted snapshot and passphrase logic unchanged.
- Existing UI remains Chinese/Japanese; English documentation is synchronized, not a new UI locale.

Evidence: Node 24.24.0; 8/8 new synthetic tests, all five history filters and 50,000 fictional entries compared end-to-end, VM cache tests including 403. Existing synthetic gate passed (labs 27/27, 6012 history comparisons) on a partial local source copy, not a complete clone; edited existing files fetched from the pinned SHA. UI AST 31 files / 389 literal zh-ja pairs / 12 dynamic calls; standalone new helper strict tsc passed. Full-project tsc/lint/build, browser, real assets and physical iPhone not run. Muse: independently retest the same SHA, particularly 200/201 boundaries, keyboard/focus navigation, restoration history, offline/reconnect, old/cache quota failures, reader response headers and narrow-screen notice overlap. HOLD unchanged.

## 日本語

COMMUNICATION.md の最新 M07/M08 分担に従います。初期ロードマップの同番号の候補機能とは異なります。

- M07：認証と初回読込中は実データを含まない静的スケルトンを表示。オフラインと前回読込時刻を明示し、再接続時は既存の読込処理を使用。オフライン書込キューや保存プロトコルは変更しません。
- M08：履歴の元のインデックスを維持し、絞り込み、逆順、復元前後の意味を保ちます。絞り込み後 200 件超は 1 ページ最大 30 件、前後ボタンのキーボードフォーカスを維持。200 件以下は従来の追加表示。絞り込み時にページをリセットし、件数減少時は有効範囲に調整。仮想化依存の追加なし。
- 美術キャッシュ：同一オリジンの厳密な許可パスのみ。クエリ付き要求、API、認証情報、非公開画像をキャッシュしません。エラー、リダイレクト、private/no-store、異なる MIME を拒否し、キャッシュの開閉・読込・保存失敗時も通信応答を妨げません。ルート遷移の通信障害時は閲覧用 HTML/JS が揃う場合のみオフラインリーダーを使用し、それ以外は非公開情報を含まない 503 を返します。既存の暗号化スナップショットと合言葉の処理は変更しません。
- UI は従来の中国語・日本語。英語は開発文書を同期し、新規 UI 言語ではありません。

検証：Node 24.24.0、新規合成テスト 8/8、架空の履歴 50,000 件と全 5 フィルターの全ページ比較、VM でキャッシュ障害・403 を確認。既存の合成ゲートも通過（labs 27/27、履歴比較 6012 回）。完全な clone ではなくローカル部分コピーを使用し、変更対象既存ファイルは指定 SHA から取得。UI AST 31 ファイル、静的中日ペア 389、動的呼出 12、新規補助関数 strict tsc 合格。全体の型検査、lint、ビルド、ブラウザー、実素材、iPhone 実機は未実施。Muse は同一 SHA で 200/201 件境界、絞り込み・ページ遷移とフォーカス、復元履歴、切断・再接続、旧キャッシュ・容量制限、リーダー HTTP ヘッダー、狭い画面の通知重なりを独立検証してください。公開 HOLD 継続。

## Reproduction

```sh
env -i PATH="$PATH" node --test tools/test_m07_m08.mjs
bash tools/run_gate.sh
```

Allowed changes: `sites-v23/app/{page.tsx,history-page.ts,globals.css}`, `sites-v23/public/mou-sw.js`, `tools/{test_m07_m08.mjs,run_gate.sh}`, three changelogs and this document. No server, routes, DB, data, binding, dependency or user records changed.
