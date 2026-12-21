<h1 align="center"><img src="./assets/brand/monogatari.svg" width="100%" alt="猛物語 6.0 · Takeru Monogatari"></h1>

<p align="center"><a href="./README.md">简体中文</a>　 · 　<a href="./README.en.md">English</a>　 · 　<strong>◆ 日本語</strong></p>

<p align="center"><em>アルバムで過去を記録し、人生 RPG で今を管理し、成長システムで未来を描く。</em></p>

<p align="center"><a href="docs/ja/ORIGINS.md">制作背景</a> &nbsp;·&nbsp; <a href="CHANGELOG.ja.md">更新履歴</a> &nbsp;·&nbsp; <a href="docs/en/ENGINEERING.md">技術資料</a> &nbsp;·&nbsp; <a href="LANGUAGES.md">言語方針</a></p>

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

来栖猛の自伝的な同名アルバムから生まれた『猛物語』は、日々の行動を長期的な成長の記録につなげる、個人のための人生 RPG です。

## ◆ リポジトリ案内

**『猛物語』6.0 · Takeru Monogatari** は日々のタスク、キャラクターの成長、車両の整備、人生の記録を結びます。Web アプリと GPT は共通のイベント履歴で進捗を同期します。

| 状況 | 参照先 |
|---|---|
| 本番 | Personal が Sites V26 の公開を確認。製品バージョンは 6.0 のままです。 |
| ソース | [v23 の原本](https://github.com/Takerukurusu/Takeru-Monogatari/tree/caff7adb703654c73f1ec7bd62c082d438d516ac/sites-v23) · [技術レビュー](https://github.com/Takerukurusu/Takeru-Monogatari/blob/2137d6b6efcb25eaf5e3122cb6af68ba2c4c7cde/docs/development/V23_REVIEW.md) |
| 開発中 | [プライバシー保護とセーブの信頼性](https://github.com/Takerukurusu/Takeru-Monogatari/tree/integration/v24-stability) · 未公開 |
| 分担 | Business が開発と模擬テストを行い、Personal が差分を確認して元のサイトを更新します。 |

main には資料と独立した実験をまとめています。原本と開発中の変更は上記のブランチで管理します。実際のセーブデータは GitHub に保存しません。

| リンク | 内容 |
|---|---|
| [プロジェクト資料](docs/product) | 制作の背景、沿革、デザイン原則 |
| [開発モジュール](labs/README.md) | M00 基盤、M01 コンポーネント、M01.1 濃紺と金の HUD |
| [ソース受け入れ手順](docs/development/SOURCE_IMPORT.md) | 引き継ぎ、機密ファイルの確認、バックアップの検証 |

[引き継ぎ](START_HERE.md) · [安全指針](SECURITY.md) · [クレジット](COPYRIGHT.md) · [課題管理](docs/management/ISSUES.md)（中国語）

## ◆ 共同開発

Business は作業分割と統合、Muse は独立開発と検証を担当します。Personal は制作人の承認後に既存サイトへ反映します。

[役割分担](TEAM.md) · [開発手順](WORKFLOW.md) · [検証項目](QA.md) · [Muse](MUSE.md)

## ◆ 開発上の制約

テストには架空のデータのみを使い、成果物はこの非公開リポジトリに保存します。代替サイトの作成・公開、本番データベースへの接続・変更、唯一の本番セーブデータ SAVE SLOT 001 の読み書きは禁止です。技術構成、データベース構造、MCP インターフェースはソースコードで確認します。本番への統合には、許可の取得、ソースコードの入手、インターフェースの確認、人によるレビューが必要です。
