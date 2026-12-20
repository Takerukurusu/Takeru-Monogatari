# Source comparison worksheet

中文摘要：净化源码通过接收审查后再填写。每项结论附路径与行号，缺少证据保留未知，不调用正式接口。

Record approved source SHA, lab SHA, review date and reviewer. Use sanitized references only. Compare statically before any synthetic test.

| Area | Lab reference | Source path and lines | Conflict or evidence | Decision | Verification |
|---|---|---|---|---|---|
| Runtime, entry and dependencies | labs/package.json | Unknown | Unknown | Pending | Pending |
| M00 registry and mock boundary | labs/modules/core | Unknown | Unknown | Pending | Pending |
| M01 DOM and tokens | labs/modules/ui/index.mjs | Unknown | Unknown | Pending | Pending |
| M01.1 HUD and assets | labs/modules/ui/rpg.css | Unknown | Unknown | Pending | Pending |
| Workspace access and identity | Unknown | Unknown | Unknown | Pending | Static only |
| Save, sync, duplicate settlement and recovery | Unknown | Unknown | Unknown | Pending | Static only |

Choose reuse unchanged, adapt with listed changes, reference only or drop from integration. Record rationale, remaining questions and owner approval separately. No decision authorizes merging or deletion.
