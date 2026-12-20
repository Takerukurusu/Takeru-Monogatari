# Independent acceptance · 独立验收

中文摘要：本轮核对同一份未发布补丁。先做只读接入验证，再做隔离验收。缺少环境就记录受阻，不得使用真实存档补测。

## Current candidate · HOLD

- Branch: integration/v24-stability
- Target: [dc27a9a72bdf076a3c7a72501d9063d14aa9a446](https://github.com/Takerukurusu/Takeru-Monogatari/commit/dc27a9a72bdf076a3c7a72501d9063d14aa9a446)
- Previous QA target: 1d1d841b67b97771603067828ed2e0cc26c37d68
- [Candidate notes](https://github.com/Takerukurusu/Takeru-Monogatari/blob/dc27a9a72bdf076a3c7a72501d9063d14aa9a446/docs/development/STABILITY_03.md) · [Commands](TESTING.md) · [Open risks](docs/management/KNOWN_ISSUES.md)

This is a pinned review target, not a claim about the latest head. Sites v24 remains the reported release. Platform identity mapping, full build output and physical iPhone behavior are unverified. The synthetic checks alone cannot clear the release hold.

## Test matrix

Use only fictional users A and B, in-memory events and disposable mock storage. Never send production requests, including reads. Inspect scripts before running. Use the reviewed candidate for every result.

| ID | Simulated condition | Required evidence |
|---|---|---|
| ID-01 | Owner A, user B, missing binding, missing web email, different MCP ID | Record each channel separately. Only verified A receives private content. Discovery alone does not prove tool access. |
| UI-01 | Switch identity or deny a refresh while a previous request is outstanding | Denied content disappears and a late response cannot restore it. Record reconnect behavior. |
| SY-01 | Retry a completed task at a stale revision after a lost response | Read back before retry. Verify one completion and one reward, unchanged on conflict. |
| BK-01 | Missing object, corrupt digest, old inline array, same-day second update | Report verification failures, usable recovery point and its actual revision. A daily checkpoint may lag. |
| BK-02 | Concurrent restore, interrupted write and Tokyo midnight rollover | Compare event count and revision before and after. Detect partial writes and require reconciliation before retry. |
| IM-01 | Import mismatched records, invalid photo bytes, stale revision | Reject invalid input without replacing valid state. Separately exercise a compatible old backup. |
| AS-01 | Inspect isolated client build, caches and image routes | Check for private data, public photo copies and source maps. Report only sanitized paths. |
| UI-02 | Narrow portrait, background/resume and slow network | Record viewport, runtime and observed behavior. Emulation does not count as device evidence. |

## Reporting

Use the [QA issue](.github/ISSUE_TEMPLATE/qa.md). One row per case. PASS requires observed evidence. FAIL means a reproduced deviation. BLOCKED means a missing prerequisite. NOT RUN means no execution. Keep static review separate. State which checks need retesting after each fix.

Hold handoff for unauthorized access, owner lockout, data loss, duplicate settlement or an unverified critical gate. Personal reconciles conflicting reports. Only the producer can approve a release after Personal verifies the original project.
