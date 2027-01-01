<h1 align="center"><img src="./assets/brand/monogatari.svg" width="100%" alt="猛物語 · Takeru Monogatari"></h1>

**公開版は 6.7.0（ゲーム 6.7 · Sites V44、制作者の実機確認・公開承認済み）です。**

<p align="center"><a href="./README.md">简体中文</a>　 · 　<a href="./README.en.md">English</a>　 · 　<strong>◆ 日本語</strong></p>

<p align="center"><strong>今日やったことが、あとで読み返せる冒険になる。</strong></p>

<p align="center"><a href="CHANGELOG.ja.md"><strong>6.7.0 公開済み</strong></a>　◆　<a href="docs/ja/ORIGINS.md">制作の背景</a>　◆　<a href="CHANGELOG.ja.md">更新履歴</a></p>

自伝的な同名アルバムから生まれた、日々の暮らしを記録する個人用 RPG です。依頼を終えた日も、給油した場所での出来事も、思い出と一緒に振り返れます。

## 街から出発

<p align="center"><a href="./assets/screens/street.webp"><img width="49%" src="./assets/screens/street.webp" alt="夜の街灯の下に立つ主人公と墨団"></a> <a href="./assets/screens/garage.webp"><img width="49%" src="./assets/screens/garage.webp" alt="バイクの点検箇所を示すピクセルガレージ"></a></p>

**ホーム**　成田のパノラマから各機能へ。地面をタップして歩き、出口から接続シーンへ移動できます。走行可能区域ではバイクに近づいて乗車または車庫を選びます。

**ガレージ**　走行距離、給油量、金額を記録。連続して満タンにすると燃費を確認できます。オイル交換の目安は走行距離から計算します。

## 予定を立て、記録を残す

<p align="center"><a href="./assets/screens/tasks.webp"><img width="32%" src="./assets/screens/tasks.webp" alt="クエスト"></a> <a href="./assets/screens/archive.webp"><img width="32%" src="./assets/screens/archive.webp" alt="アーカイブ"></a> <a href="./assets/screens/settings.svg"><img width="32%" src="./assets/screens/settings.svg" alt="設定"></a></p>

**クエスト**　メイン、サブ、発生待ちの依頼をツリーで整理。日程を決め、完了後に報酬を精算します。

**アーカイブ**　名前、番号、メモ、日付で検索。変更履歴をたどったり、年ごとに記録を振り返ったりできます。

**設定**　中国語、日本語、日中併記を選択。環境音とエンジン音を調整し、天気の連動も切り替えられます。

<sub>撮影時の版が不明な過去の画面例です。設定画面は個人情報を含まない模式図です。</sub>

## 週末のツーリングなら

出発前に「タイヤの点検」を登録。給油したら、ガレージで走行距離と給油量を入力し、費用を支出に連携します。帰宅後に依頼を完了し、道中の出来事を回想録に書き留めます。

- **キャラクターの成長**　対象の依頼を完了すると経験値を獲得。現在のレベル、次のレベルまでの経験値、成長ルートごとの進捗を確認できます。
- **収支と残高**　毎月の収入と支出を確認。車両費は支出に連携でき、口座残高は明細と照合できるよう別に記録します。
- **履歴と思い出**　変更内容は履歴に、その日の気持ちは回想録に。ウェブと GPT は同じイベント履歴を使います。

## 6.7 の公開機能

- 男性衣装7組の歩行中間フレームを追加し、従来の顔と頭部寸法を維持。女性衣装の正面・背面と黒い制服の側面を改善。
- 3匹の同行動作 V2、ホーム背面グラフィック、夜間照明を改善。既存のオリジナル8-bit BGM 17曲、CD優先を維持。新規実行時依存関係なし。
- 制作者が実機確認し公開を承認。追加の動作、部屋、衣装、記念画、読み込み改善は6.8の予定であり、本版で修正済みとはしない。
- [素材](docs/assets/ASSET_INVENTORY.md) · [ライセンス](docs/assets/THIRD_PARTY_NOTICES.md)

## 6.6 の公開機能

- 成田パノラマ拠点、紺と金のHUD、17シーン（新規12）、七組の双方向歩行接続、無料の京成駅間移動。
- 九衣装の四方向歩行、遠近・足音・前景遮蔽、三匹の仲間の固有動作。二区域で乗降、停車、車輪回転。
- 17曲のオリジナル8-bit BGM、CD優先、時刻・季節・天候・交通演出。図鑑、年間画像カード、日次確認差分。
- PixiJS の歩行時描画目標60 FPS、NavMesh 経路探索、Howler 音響、Playwright 開発検査。[素材と制作者](docs/assets/ASSET_INVENTORY.md) · [第三者ライセンス](docs/assets/THIRD_PARTY_NOTICES.md)。

## 6.5 で公開した機能

- [x] 3匹の仲間、自室と思い出の場所：交流、同行切替、天使猫の飛行、電子猫の演出、仲間図鑑。
- [x] スマート提案、無料GPT日次確認ブリッジ、音声・文字のクエスト分解と章の下書き。登録・完了は本人確認。
- [x] 遠征・返事待ち、夜の振り返り、省エネモード。自室のカレンダー・音楽・休息。
- [x] 成田ピクセルマップ、ランドマークのレコード、四季と天気。プライバシー設定と手動再生を維持。
- [x] 音楽コレクションウォール、年間・進捗共有カードのプレビューとダウンロード、第9衣装。

- [x] V39 安定化：9衣装、3匹の仲間、5地点の遷移、年間カードの選択とカレンダー。人物・車両の表示消失、出発停止、キャッシュ、音声入力の不具合を修正。


- [x] V40 / 6.5.1：衣装と仲間の改善、地点別のピクセル地図、公開地図のオフライン縮小表示、件名のあいまい検索、車庫の移動費見積り、レコード棚、勲章、四季の共有カード。Tiled、Fuse.js、Dexie、PixiJS、Howler を段階導入。

### 6.5.1 / V40 新画面（隔離環境）

<p align="center"><a href="./assets/screens/v40-map.jpg"><img width="32%" src="./assets/screens/v40-map.jpg" alt="成田の地図と地点"></a> <a href="./assets/screens/v40-vinyl.jpg"><img width="32%" src="./assets/screens/v40-vinyl.jpg" alt="レコードコレクション"></a> <a href="./assets/screens/v40-seasons.jpg"><img width="32%" src="./assets/screens/v40-seasons.jpg" alt="四季の共有カード"></a></p>

<sub>V40 の公開コンポーネントを架空データだけで WebKit の隔離環境に実行した画面です。iPhone 実機撮影ではありません。</sub>

### 6.5 の実際の画面（隔離環境）

<p align="center"><a href="./assets/screens/v65-home.jpg"><img width="49%" src="./assets/screens/v65-home.jpg" alt="6.5 Home"></a> <a href="./assets/screens/v65-map.jpg"><img width="49%" src="./assets/screens/v65-map.jpg" alt="6.5 Narita map"></a></p>

<sub>V39 公開版の自室コンポーネントと地図を隔離ブラウザで実際に動作させた画面です。架空データのみで個人資料・本物のセーブを含みません。iPhone実機撮影ではありません。</sub>

## 第三者オープンソース技術

V40 は無料で利用できるオープンソースのローカル機能を採用し、新規の有料 API・購読・外部分析送信は導入していません。

- **地図・検索：** [Tiled](https://github.com/mapeditor/tiled)（開発用エディター）、[Fuse.js](https://github.com/krisk/Fuse) 7.5.0（件名のあいまい検索）、[Dexie.js](https://github.com/dexie/Dexie.js) 4.4.7（公開地図のオフライン縮小表示）、[PixiJS](https://github.com/pixijs/pixijs) 8.24.0（地図の天気）、[Howler.js](https://github.com/goldfire/howler.js) 2.2.4（地図操作音）。
- **開発専用：** [Playwright](https://github.com/microsoft/playwright) 1.66.1、[Pixelmatch](https://github.com/mapbox/pixelmatch)、[PNGJS](https://github.com/pngjs/pngjs)、[Web Vitals](https://github.com/GoogleChrome/web-vitals)、[esbuild](https://github.com/evanw/esbuild) はローカル試験・画面比較・診断用です。

[依存関係・ライセンス・利用範囲の一覧](docs/assets/THIRD_PARTY_NOTICES.md)。本作独自の著作権は留保されます。

## 6.4 で公開した機能

- [x] レコードに現在のカバー画像を表示、再生中に回転・一時停止で停止。曲の選択と拡張可能な曲リスト
- [x] 保存・確認・同期待ち・お祝いに応じて墨団が変化。オフライン通知を覆わない表示
- [x] ガレージ写真の本人限定アップロード・閲覧・交換。読込確認と失敗時の写真保持
- [x] 個人コンテンツの分離、セキュリティ回帰試験の強化、キャッシュとオフライン復元の検証、未使用素材の整理

### 6.4 実際の画面（隔離環境）

<p align="center"><a href="./assets/screens/v64-music.jpg"><img width="32%" src="./assets/screens/v64-music.jpg" alt="レコードプレーヤー・曲選択"></a> <a href="./assets/screens/v64-motuan.jpg"><img width="32%" src="./assets/screens/v64-motuan.jpg" alt="墨団の状態別アニメーション"></a> <a href="./assets/screens/v64-vehicle.jpg"><img width="32%" src="./assets/screens/v64-vehicle.jpg" alt="本人専用の車庫写真管理"></a></p>

<sub>6.4 の実際のコンポーネントを隔離ブラウザで動作させた画面です。架空データのみを使用し、実際の保存データ・個人写真を含みません。iPhone 実機の撮影ではありません。</sub>

## 6.3 で公開した機能

- [x] 実際のタスクの前提条件と毎日の行動案内。完了は本人が確認
- [x] 財務・ガレージの数値入力、概要のプライバシー設定、月間予算
- [x] MOU-001/2 のバックアップ互換性保護と写真の保存・復元の改善
- [x] 墨団の共通素材、画像容量削減、依存関係の更新、自動チェック

## 6.2 で公開した機能

- [x] 今週・成長・家計・ガレージ・年間・セーブ・探索・実績・回想・履歴の10種類の見通し
- [x] 「夜行成田」8-bit REMIX の BGM。濃紺と金色のレコード HUD、初期状態は無音、手動再生、折りたたみ時もループ継続
- [x] オフライン副本の削除と古いスナップショットによる上書きの競合対策
- [x] 6.1 の既存機能とセーブ保護を維持

## 6.1 で公開した機能

- [x] モジュールパネルと期限リマインダー
- [x] 検索、カレンダー、支出のクイック入力
- [x] 画面遷移、実績、表示改善と遅延読み込み

### 今後の確認

- [ ] パネルは記録と連携済み。本番環境でのデータ表示は確認待ち
- [ ] 実機とスクリーンリーダーでの確認

## バージョンと開発

既存 Sites で 6.7（V44）公開済み。V43以前は切り戻し点です。GitHub 6.7.0 公開ソースには実際のセーブ、個人資料、本番設定を含みません。公開アーカイブで本番を上書きしないでください。

[過去の記録 · 6.0 · V26](docs/ja/V26.md) · [GitHub Releases](https://github.com/Takerukurusu/Takeru-Monogatari/releases) · [製品資料](docs/product) · [実験](labs/README.md)

[個人の創作物です。展示と許可された共同作業に限り、すべての権利を留保します。](COPYRIGHT.md) · [共同作業ガイド](docs/governance/README.md)

## チームと貢献者

- **制作者 来栖猛**　製品判断、最終確認、公開承認
- **拾音（GPT）**　美術とオリジナル音源の主導、共同開発、テスト、既存 Sites の保存と公開資料
- **Muse（Meta Muse AI）**　共同開発、機能統合、独立レビューと再試験
- **ChatGPT（制作者アカウント Personal、Business）**　共同開発、技術課題、品質保証。Business は退出済み、貢献クレジットは残す
- **Grok（Grok Bot）**　独立研究開発、アーキテクチャ審査、技術課題と世界観考証（コードレビューと QA を含む）。2027-01-01 から 14 日間、任期後もクレジットを残す
- **Gemini**　2026-12-21 に退出。過去の審査貢献のクレジットは残す

参加期間の長短を問わず貢献者を記載します。役割と権限は [TEAM.md](docs/governance/TEAM.md) を参照。

<details>
<summary>開発者向け</summary>

検証は隔離コピーと架空データのみ。現行の分担と権限は [TEAM.md](docs/governance/TEAM.md) を参照。

[引き継ぎ](docs/governance/HANDOVER.md) · [役割分担](docs/governance/TEAM.md) · [検証](docs/governance/QA.md) · [セキュリティ](SECURITY.md) · [クレジット](COPYRIGHT.md) · [作業一覧](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md)

[START HERE](docs/governance/START_HERE.md) · [Workflow](docs/governance/WORKFLOW.md) · [Muse](MUSE.md) · [Engineering](docs/en/ENGINEERING.md) · [Languages](docs/governance/LANGUAGES.md) · [Source intake](docs/development/SOURCE_IMPORT.md)

</details>
