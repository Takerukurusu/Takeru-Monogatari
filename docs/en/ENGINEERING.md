# Auxiliary architecture

[简体中文](../../README.md) · [English](../../README.en.md) · [日本語](../../README.ja.md)

中文摘要：辅助分支采用 JavaScript 模块、原生 DOM 和作用域 CSS。测试只使用内存中的虚构记录。正式技术栈、数据库与 MCP 实现仍待源码核实。

## Local checks

Use the [development branch](https://github.com/Takerukurusu/Takeru-Monogatari/tree/chore/handover-hud-intake) for code. Run `npm test` with Node.js 24 there. No service credentials are required. Browser checks are separate and require Playwright and Chromium.

- [Core](https://github.com/Takerukurusu/Takeru-Monogatari/blob/chore/handover-hud-intake/modules/core/registry.mjs) validates module metadata and isolates each registry.
- [UI](https://github.com/Takerukurusu/Takeru-Monogatari/blob/chore/handover-hud-intake/modules/ui/index.mjs) exposes DOM factories. Load tokens.css, components.css and rpg.css in order. Apply both tm6-scope and tm6-rpg to the container for the themed HUD.
- [Mock store](https://github.com/Takerukurusu/Takeru-Monogatari/blob/chore/handover-hud-intake/adapters/mock/memory-store.mjs) accepts only synthetic records with a mock-prefixed id and a nonempty label. list and get return copies. put replaces or adds a record, remove reports success, and reset restores the starting fixtures.

These contracts apply only to local tests. Production storage, authentication and MCP behavior remain unverified. Never access SAVE SLOT 001, use production credentials or deploy a replacement site.
