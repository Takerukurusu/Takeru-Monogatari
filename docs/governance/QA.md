# 独立验收 / Independent verification / 独立検証

[协作索引 / Collaboration / 共同作業](README.md) · [已知事项](../management/KNOWN_ISSUES.md)

当前发布版为 6.3（V32）。逐项记录通过、失败、未验证或受阻。缺少设备或权限时，不能用真实数据补测。真机和读屏需独立验证，见 [#14](https://github.com/Takerukurusu/Takeru-Monogatari/issues/14)。

Current release 6.3 (V32). Record evidence and gaps separately. Mobile device and screen reader checks are pending.

公開版は 6.3（V32）。実機と読み上げの確認は別途必要です。

## 历史用例 / Historical cases / 過去の検証例

The following v24 review matrix is historical. Reconfirm scope before reuse.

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
