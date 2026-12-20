# Takeru Monogatari 6.0 engineering

中文摘要见[工程架构](../architecture.md)。原始源码、正式运行状态和未发布候选须分别核对。

[Source snapshot](https://github.com/Takerukurusu/Takeru-Monogatari/tree/caff7adb703654c73f1ec7bd62c082d438d516ac/sites-v23) · [Development](https://github.com/Takerukurusu/Takeru-Monogatari/tree/integration/v24-stability)

React 19 and TypeScript use Next-compatible APIs through vinext and Vite on Workers. The browser API and MCP handlers share an owner-scoped append-only event log. D1 stores revisions and daily checkpoint references. R2 holds snapshots and images. A full read may trigger a checkpoint. Never run live requests for verification.

The first Personal release integrated the approved branding delta into Sites v24. Preserve both icon URL families. Compare the latest upstream tree before applying further deltas. Keep the empty project template, test tools and lab files out of production.

## Lab checks

Use [labs](../../labs/README.md) for code. Run `npm test` with Node.js 24 there. No service credentials are required. Browser checks are separate and require Playwright and Chromium.

- [Core](../../labs/modules/core/registry.mjs) validates module metadata and isolates each registry.
- [UI](../../labs/modules/ui/index.mjs) exposes DOM factories. Load tokens.css, components.css and rpg.css in order. Apply both tm6-scope and tm6-rpg to the container for the themed HUD.
- [Mock store](../../labs/adapters/mock/memory-store.mjs) accepts only synthetic records with a mock-prefixed id and a nonempty label. list and get return copies. put replaces or adds a record, remove reports success, and reset restores the starting fixtures.