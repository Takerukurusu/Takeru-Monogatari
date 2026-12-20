# Phase 1 · Backup reporting · 存档可靠性 · バックアップ確認

Base: 1d1d841b67b97771603067828ed2e0cc26c37d68. [QA-001](https://github.com/Takerukurusu/Takeru-Monogatari/issues/5). Release remains HOLD.

中文：每日备份存在记录并不证明对象可读。本次让 checkpoint 返回已通过回读校验的日期。缺失、损坏或格式无效时 MCP 的 backup 返回 null，存档读取仍可返回正常数据。保留每日首次备份和旧数组格式，不覆盖损坏记录，不自动修复正式存档。

English: A daily pointer is verified before its date is reported. The actual row after a concurrent insert is checked, without replacing existing checkpoints. The read tool reports null on failure while preserving its normal read response. Recovery uses the same verified checkpoint.

日本語：日次バックアップを読み戻して検証した場合だけ日付を返します。欠損・破損時は null を返し、既存のバックアップは上書きしません。

Tests: Node 24.24.0, synthetic VM handlers and mock storage. The new regression fails with the previous implementation and passes with the fix. Covers healthy, missing, corrupt, malformed and legacy inline backup, plus a simulated concurrent insert winner. Existing privacy and stability scripts pass. This is not a full database concurrency test or compiled build. No production access or deployment. Extra fees: JPY 0.

The additional checks entail object readback when a daily pointer already exists. Measure actual isolated latency and verify storage failure behavior before release. The date reflects the verified checkpoint, not the latest event revision.

Rollback: revert only this delta on a separate branch based on the candidate. Never restore live data to test.
