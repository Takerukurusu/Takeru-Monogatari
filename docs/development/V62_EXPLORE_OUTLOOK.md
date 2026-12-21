# 6.2 探索展望 / Explore outlook / 探索見通し

## 中文

- 探索页顶部新增只读「探索展望」：日本已点亮都道府县数与百分比、还差个数、八大地区各自的点亮数（北海道 / 东北 / 关东 / 中部 / 近畿 / 中国 / 四国 / 九州和冲绳）、已开始 / 全部点亮 / 尚未点亮的地区数、离全区点亮最近的地区、离下一个节点（10 / 20 / 30 / 40 / 47 个）还差几个。默认折叠，折叠行显示已点亮数与还差个数；未保存时折叠行即标注「预置起始点亮（未保存）」，与已保存记录的折叠行文案不同，不必展开才分辨。
- 口径与探索页本身一致：点亮列表取探索记录（r2-8）的 `next` 字段，解析方式与 `widgets.tsx` 的 Explore 组件相同，地区分组也与该组件相同，因此数字与下方「日本探索 x / 47」卡片一致。适配器只输出都道府县序号，不输出备注文字。
- 足迹尚未保存时，页面显示的是预置起始点亮（千叶、东京、神奈川）；展望会明确标注这还不是保存过的记录，不把预置值当事实。列表出现重复或越界序号（不可能来自真实记录）时不渲染。
- 未加载真实存档时不渲染（与模块面板、本周回顾、升级展望、财务展望、车库展望、年度展望、存档展望同一契约）；不写存档、不点亮任何都道府县、不推荐行程、不改规则、不结算 EXP。

## English

- The explore page gains a read-only explore outlook at the top: visited prefecture count and percent, how many remain, per-region counts for the eight regions (Hokkaido / Tohoku / Kanto / Chubu / Kinki / Chugoku / Shikoku / Kyushu & Okinawa), started / complete / untouched region counts, the region closest to fully lit, and the distance to the next milestone (10 / 20 / 30 / 40 / 47). It starts collapsed showing the visited and remaining counts; when unsaved, the collapsed row itself is labelled as the built-in starting set (unsaved), so it reads differently from a saved record without expanding.
- Same figures as the explore page itself: the visited list comes from the explore record's (r2-8) `next` field, parsed exactly as the Explore component in `widgets.tsx` parses it, with the same region grouping, so the numbers agree with the 日本探索 x / 47 card below. The adapter emits only prefecture indices, never note text.
- When no footprint has been saved yet, the page shows its built-in starting set (Chiba, Tokyo, Kanagawa); the outlook labels that as not yet a saved record instead of presenting the default as fact. A list with duplicate or out-of-range indices, which cannot come from the real record, renders nothing.
- Renders nothing until the real save has loaded, same contract as the module panel, weekly review, level outlook, finance outlook, garage outlook, annual outlook and save outlook; never writes the save, marks a prefecture visited, suggests a trip, changes rules, or awards EXP.

## 日本語

- 探索画面の上部に読み取り専用の「探索見通し」を追加：点灯した都道府県数と割合、残りの数、8地域（北海道／東北／関東／中部／近畿／中国／四国／九州・沖縄）ごとの点灯数、開始済み／全点灯／未点灯の地域数、全点灯に最も近い地域、次の節目（10／20／30／40／47）までの残り。初期状態は折りたたみで点灯数と残りを表示し、未保存の場合は折りたたみ行自体に「初期表示（未保存）」と明示するため、展開しなくても保存済み記録と見分けられます。
- 数値は探索画面自体と同一：点灯リストは探索記録（r2-8）の `next` フィールドから、`widgets.tsx` の Explore コンポーネントと同じ解析・同じ地域分けで取得するため、下の「日本探索 x / 47」カードと一致します。アダプターが出力するのは都道府県の番号のみで、メモ本文は出しません。
- 足跡が未保存の場合、画面には初期表示（千葉・東京・神奈川）が出ます。見通しではそれが保存済みの記録ではないことを明示し、初期値を事実として扱いません。重複や範囲外の番号を含むリスト（実記録からは生じ得ません）は表示しません。
- 実セーブ読込前は何も表示しません（モジュールパネル・今週の振り返り・レベルアップ見通し・家計見通し・ガレージ見通し・年間見通し・セーブ見通しと同じ契約）。セーブ書き込み、都道府県の点灯、旅行の提案、ルール変更、EXP 精算は行いません。
