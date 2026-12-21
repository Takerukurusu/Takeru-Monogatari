# 猛物語 6.0 · 北岛行记 / North Island / 北島紀行

Offline lab · E01–E08 · GPT Business · 2026-12-21 · HOLD #14 · #23 base and rollback point `f1bd7791dae286ea358579e1e5acaa05ad98284e`.

## 本地运行 / Local run / ローカル実行

Node 24.24.0 · repository root · use a fresh output path.

```sh
node labs/expedition/play/build.mjs Takeru-North-Island.html
node --test labs/expedition/play/play.test.mjs labs/expedition/expedition.test.mjs
node labs/expedition/play/maintenance.mjs
python3 -B tools/check.py
python3 -B tools/test_check.py
bash tools/run_gate.sh
# Optional, requires existing Playwright + Chromium
python3 labs/expedition/play/smoke.py Takeru-North-Island.html
```

## 简体中文

在支持 JavaScript 的浏览器中打开生成的 HTML，用虚构昵称开始，接取并完成灯塔来信。每章七天，九项委托按前置关系解锁，换章重置委托。旅程页可写回忆、按年月查找。账本可记收支、骑行和保养。成长页显示截至当天的九维同比，可选目标追踪前置委托。四季、天气和昼夜随模拟进度变化。数值为试玩设定。

只用本机两个独立槽交替写入。请单窗口使用，移动文件、换浏览器或关闭内存模式前先导出 JSON。存档页先检查备份或预览上一版，对比后确认恢复。只支持本实验格式，不接受正式存档或 #23 的演示数据。备份为明文，校验仅检测意外损坏。最多 50,000 次操作，日期至 2099-12-31。旧版格式仅为合成迁移样例。

十年模拟使用内存，每约一年写入一次，另测 #23 的 120 个月。未测浏览器长期配额、真机、同时写入和实际下载。失败时保留导出文件，弃用本分支即可回退。无联网、部署、付费服务或正式数据接入。

## English

Open the generated HTML in a JavaScript-enabled browser. Start with a fictional name and accept and finish the lighthouse letter. Nine linked quests reset every seven days. Filter memories by month or year, record income, expenses, rides and maintenance, compare nine axes year to date and choose a goal to follow prerequisites. Seasons, weather and light follow simulated progress. Balance is experimental.

Two local slots alternate. Use one window. Export JSON before moving files, changing browsers or leaving memory mode. Check a backup or preview the previous revision under Saves, compare and confirm. Only lab backups are supported. Production and #23 demo data are incompatible. Plaintext checksums detect accidental damage only. Limit of 50,000 actions through 2099-12-31. The older format is a synthetic migration fixture.

The ten-year simulation writes roughly annually in memory and separately tests 120 months of #23. Browser quotas, devices, concurrent writes and downloads remain unverified. Keep exports and discard this branch to roll back. No network, deployment, paid service or production data access.

## 日本語

生成した HTML を JavaScript 対応ブラウザーで開き、架空の名前で灯台の手紙を受注して完了します。依頼は前提条件でつながり、全9件が7日ごとにリセットされます。思い出の年月検索、収支、走行、整備の記録、9項目の前年同期比較、目標に応じた前提依頼の案内を試せます。季節、天候、光はゲームの進行で変化します。数値は試作です。

端末内の2枠に交互に保存します。単一ウィンドウで使い、ファイル移動、ブラウザー変更、メモリー利用の終了前に JSON を書き出してください。セーブ画面でバックアップまたは前の版を確認し、差分を見て復元します。本実験専用で、本番や #23 のデモとは互換性がありません。平文の検査値は偶発的な破損のみを検出します。上限は5万操作、2099年12月31日までです。旧形式は移行テスト用です。

10年分の模擬試験はメモリー上で約1年ごとに保存し、別に #23 の120か月分を検証します。ブラウザーの長期容量、実機、同時書き込み、ダウンロードは未検証です。書き出したファイルを保管し、ブランチを破棄すれば元に戻せます。通信、配備、有料サービス、本番データへの接続はありません。
