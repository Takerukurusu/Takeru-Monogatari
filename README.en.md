<h1 align="center"><img src="./assets/brand/monogatari.svg" width="100%" alt="猛物語 6.0 · Takeru Monogatari"></h1>

<p align="center"><a href="./README.md">简体中文</a>　 · 　<strong>◆ English</strong>　 · 　<a href="./README.ja.md">日本語</a></p>

<p align="center"><em>The album remembers the past. The RPG organizes the present. The progression system helps plan the future.</em></p>

<p align="center"><a href="docs/en/ORIGINS.md">Origins</a> &nbsp;·&nbsp; <a href="CHANGELOG.en.md">Changelog</a> &nbsp;·&nbsp; <a href="docs/en/ENGINEERING.md">Engineering</a> &nbsp;·&nbsp; <a href="LANGUAGES.md">Languages</a></p>

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

Based on 来栖猛’s autobiographical album of the same name, 猛物語 is a personal RPG that connects real-world actions with a lasting record of growth.

## ◆ Repository guide

**猛物語 6.0 · Takeru Monogatari** connects real tasks, character progression, vehicle care and a personal archive. The web app and GPT share an event history.

| Project status | Reference |
|---|---|
| Live | Personal confirmed Sites V26. The product remains at 6.0. |
| Source | [Original v23 snapshot](https://github.com/Takerukurusu/Takeru-Monogatari/tree/caff7adb703654c73f1ec7bd62c082d438d516ac/sites-v23) · [Technical review](https://github.com/Takerukurusu/Takeru-Monogatari/blob/2137d6b6efcb25eaf5e3122cb6af68ba2c4c7cde/docs/development/V23_REVIEW.md) |
| Development | [Privacy and save reliability](https://github.com/Takerukurusu/Takeru-Monogatari/tree/integration/v24-stability) · Unreleased |
| Workflow | Business develops and tests with fixtures. Personal reviews changes and releases to the original site. |

The main branch holds documentation and isolated experiments. Follow the branch links above for source and candidate changes. GitHub stores code history only. Never upload live saves.

| Destination | Contents |
|---|---|
| [Product archive](docs/product) | Creative origins, project history and design principles |
| [Development modules](labs/README.md) | M00 foundation, M01 components and the M01.1 navy-and-gold HUD |
| [Source intake](docs/development/SOURCE_IMPORT.md) | Handover, sensitive file review and backup verification |

[Start here](START_HERE.md) · [Security](SECURITY.md) · [Credits](COPYRIGHT.md) · [Issues](docs/management/ISSUES.md) (Chinese)

## ◆ Joint development

Business coordinates integration. Muse develops or verifies independently. Personal checks and publishes the original site with producer approval.

[Team](TEAM.md) · [Workflow](WORKFLOW.md) · [QA matrix](QA.md) · [Muse](MUSE.md)

## ◆ Development boundaries

Use fictional test data only. Keep deliverables in this private repository. Do not create or deploy a replacement site, connect to or modify the production database, or read or write SAVE SLOT 001, the sole live save. Verify the stack, schema and MCP interfaces against the source. Integration requires authorization, access to the source, interface verification and human review.
