<h1 align="center"><img src="./assets/brand/monogatari.svg" width="100%" alt="猛物語 6.0 · Takeru Monogatari"></h1>

<p align="center"><a href="./README.md">简体中文</a>　 · 　<a href="./README.en.md">English</a>　 · 　<strong>◆ 日本語</strong></p>

<p align="center"><em>アルバムで過去を記録し、人生 RPG で今を管理し、成長システムで未来を描く。</em></p>

<p align="center"><a href="docs/ja/ORIGINS.md">制作背景</a> &nbsp;·&nbsp; <a href="CHANGELOG.ja.md">更新履歴</a> &nbsp;·&nbsp; <a href="docs/en/ENGINEERING.md">技術資料</a> &nbsp;·&nbsp; <a href="LANGUAGES.md">言語方針</a></p>

来栖猛の自伝的な同名アルバムから生まれた『猛物語』は、日々の行動を長期的な成長の記録につなげる、個人のための人生 RPG です。

## ◆ リポジトリ案内

この非公開リポジトリには受領済みの v23 ソースと未公開の変更が含まれます。本番 v24 は Personal が公開済みです。移行期間：Muse が独立開発・レビュー・検証、GPT が設計レビュー、Personal が本番運用と公開を担当し、制作人がマージと公開を承認します。追加費用はありません。

| リンク | 内容 |
|---|---|
| [プロジェクト資料](docs/product) | 制作の背景、沿革、デザイン原則 |
| [開発モジュール](labs/README.md) | M00 基盤、M01 コンポーネント、M01.1 濃紺と金の HUD |
| [ソースコードの受け入れ準備](docs/development/SOURCE_IMPORT.md) | 引き継ぎ、機密ファイルの確認、バックアップの検証 |

[引き継ぎ](START_HERE.md) · [安全指針](SECURITY.md) · [クレジット](COPYRIGHT.md) · [課題管理](docs/management/ISSUES.md)（中国語）

## ◆ 開発上の制約

テストには架空のデータのみを使い、成果物はこの非公開リポジトリに保存します。代替サイトの作成・公開、本番データベースへの接続・変更、唯一の本番セーブデータ SAVE SLOT 001 の読み書きは禁止です。技術構成、データベース構造、MCP インターフェースはソースコードで確認します。本番への統合には、許可の取得、ソースコードの入手、インターフェースの確認、人によるレビューが必要です。

[Team / 团队 / チーム](https://github.com/Takerukurusu/Takeru-Monogatari/blob/main/TEAM.md) · [QA / 验收 / 検証](https://github.com/Takerukurusu/Takeru-Monogatari/blob/main/QA.md)
