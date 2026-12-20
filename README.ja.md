# 猛物語 6.0 · Takeru Monogatari

[简体中文](./README.md) · [English](./README.en.md) · **日本語**

[制作背景](docs/ja/ORIGINS.md) · [開発支援の更新履歴](CHANGELOG.ja.md) · [技術資料](docs/en/ENGINEERING.md) · [言語方針](LANGUAGES.md)

来栖猛の自伝的な同名アルバムから生まれた『猛物語』は、日々の行動を長期的な成長の記録につなげる、個人のための人生 RPG です。

> アルバムで過去を記録し、人生 RPG で今を管理し、成長システムで未来を描く。

## リポジトリ案内

この非公開リポジトリは Business ワークスペースでの開発支援に使います。本番の Web アプリは個人ワークスペースで管理しており、本番のソースコードはまだ取り込んでいません。

| リンク | 内容 |
|---|---|
| [プロジェクト資料](https://github.com/Takerukurusu/Takeru-Monogatari/tree/chore/handover-hud-intake/docs/product) | 制作の背景、沿革、デザイン原則 |
| [開発モジュール](https://github.com/Takerukurusu/Takeru-Monogatari/tree/chore/handover-hud-intake/modules) | M00 基盤、M01 コンポーネント、M01.1 濃紺と金の HUD |
| [ソースコードの受け入れ準備](https://github.com/Takerukurusu/Takeru-Monogatari/tree/chore/handover-hud-intake/docs/development) | 引き継ぎ、機密ファイルの確認、バックアップの検証 |

リンク先は開発ブランチです。現時点では詳細資料の多くが中国語で書かれています。

## 開発上の制約

テストには架空のデータのみを使い、成果物はこの非公開リポジトリに保存します。代替サイトの作成・公開、本番データベースへの接続・変更、唯一の本番セーブデータ SAVE SLOT 001 の読み書きは禁止です。技術構成、データベース構造、MCP インターフェースはソースコードで確認します。本番への統合には、許可の取得、ソースコードの入手、インターフェースの確認、人によるレビューが必要です。

