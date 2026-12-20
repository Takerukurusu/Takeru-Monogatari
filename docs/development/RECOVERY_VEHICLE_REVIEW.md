# Recovery and vehicle photo · 恢复与车辆照片 · 復元と車両写真

Base: a66bf969fa4f4af61a969a1985c3cc62aca17321. Related: [QA-002](https://github.com/Takerukurusu/Takeru-Monogatari/issues/9), [release HOLD](https://github.com/Takerukurusu/Takeru-Monogatari/issues/14).

## 中文

恢复操作在追加恢复事件前保存并回读当前有效日志，把保护点引用写入同一个恢复事件。通过恢复事件的版本选择保护点，服务端按所有者及版本读取引用，不向客户端暴露对象键。每日备份列表即使近期备份损坏也可展示其他日期；核验最近七条，未核验的较早日期在执行恢复时核验。无法核验的日期标为不可用，不覆盖原备份。保留现有数据库表、经验与每日首次备份语义。

车库实车页显示加载、未上传及读取失败状态，并提供选图、明确确认、重新读取。无 Content-Length 的 JPEG 上传在实际流式大小范围内可处理，异常头、超限、错误类型、缺失 JPEG 标记及回读不一致会拒绝或返回失败。浏览器解码后才上传；服务端标记检查不等于完整 JPEG 解码。对象存储仍按所有者隔离。旧照片不删除，不迁移正式数据。

## English

A verified pre-restore snapshot reference is persisted atomically with the restoration event. The owner can select that recovery point by revision without exposing object keys. The daily list reports unavailable and unchecked dates separately and verifies at most seven recent entries; the selected backup is always verified during recovery. Schema and reward rules are unchanged.

Vehicle photo loading, missing-state UI, explicit upload and readback were added. Absent content length is accepted subject to the stream cap; malformed length, mismatches, excess bytes, incorrect type and bad JPEG markers are rejected. Exact readback is required for success. No production migration.

## 日本語

復元前のスナップショットを読み戻して確認し、復元イベントに参照を保存します。日次バックアップの一部が壊れていても別の復元先を選択できます。直近七件を検証し、それ以前は復元時に検証します。既存の DB 構造と報酬ルールは変更しません。

車両写真の未登録表示、選択・確認・再読込を追加しました。Content-Length がない場合も実データの上限を検証します。保存後に読み戻して確認します。本番移行は行っていません。

## Verification and limitations

Node 24.24.0, synthetic-only selective checkout. `bash tools/run_gate.sh` passed all executed checks: labs 27/27, privacy recovery, stability, Muse guards, store mock, new recovery/vehicle/API behavior and Python 3/3. TS/TSX syntax parsed. Missing owner check returned HOLD (exit 2).

No full typecheck, lint, real-asset build, physical device, real DB concurrency or gateway check. Muse owns independent acceptance. A failed event insert can leave an unreferenced object; it does not create a selectable protection point. If readback fails after an object write, the UI reports unconfirmed status and asks the owner to reread; it cannot guarantee rollback of a replacement. Existing historical restores without a protection reference remain selectable by existing revision recovery. A corrupted active event snapshot can still block log replay; scope here is damaged daily backup and pre-restore protection. No live access, deployment, database migration or extra spending. Release remains HOLD.
