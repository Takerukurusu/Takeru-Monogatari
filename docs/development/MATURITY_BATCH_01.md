# Maturity batch 01 · 系统成熟度 · 成熟度改善

Base: `integration/v24-stability@5b4c9668b45dc1e7dbcbf4d85765a34c46fbb767` (#21 merged). Owner: GPT Business; independent QA: Muse. Rollback: revert candidate changes only on producer approval; no restoration of live data. Release HOLD (#14). Zero new paid services; no live site, database, real save, private profile or assets accessed. No schema, dependency, save-format version or identity mapping changes.

## 简体中文

| 项目 | 本批候选成果与限制 |
|---|---|
| 存档安全 | 增量空结果须有同一所有者的版本锚点；拒绝错误或缺失版本、损坏 JSON、非法字段与嵌套恢复快照。导入在保护点发布之前核对版本格式、记录 ID 集合及重复奖励。UI 预检在照片上传前做结构、重复奖励与数值核验；记录内容仍以日志为准（周期状态因日期变化，不能简单作逐字段相等）。不把摘要当作签名。 |
| 备份性能 | 新增可复现的合成 D1/R2 备份基准，保持先写、回读、验证、发布指针的顺序，不以降低验证换取速度。数据见下表；实际平台延迟仍待核实。 |
| GPT/App 同步 | 模拟并发、丢失响应、重复版本、批量失败；不重复奖励。写回及冲突核对响应均校验，断网使旧读取失效，下一次尝试完整读回。禁止自动重放写入。 |
| 性能 | 任务 ID 索引代替批量写入的重复线性查找；回放预索引种子已完成任务；最后奖励反向扫描不复制数组。50,000 条合成记录与参考实现等价。 |
| 本地化 | 31 个源码文件、390 静态中日文案对、12 动态调用；人工复核动态调用（配对表、导航索引、能力和都道府县词典）。自动检查词典 9/9、47/47；恢复未确认提示双语。英语随文档同步，未新增英语 UI。 |
| iPhone | 窄屏状态栏和分页控制静态优化（48px 触控目标、安全区），尚未运行浏览器或实机。 |
| 安全 | API 拒绝、异常、非法偏移一律 no-store；MCP 解析及无效请求分离，权限拒绝不泄露内容，存档中心失权清屏；离线快照启用前检查当前缓存 HTML/JS MIME 和可缓存性。源代码隐私扫描仅已知标记，不等于真实制品审计。 |
| 自动化 | 新增九项合成测试、MCP 握手与源代码隐私扫描接入现有门禁。动态文案检查支持 `--dynamic`，只输出位置和 AST 类型。 |
| 交接 | 固定基线、命令、边界、复测清单、三语 CHANGELOG。禁止自行合并、发布。 |

验证：Node 24.24.0。专项 9/9、原有合成门禁（labs 27/27、M07/M08 8/8、6012 历史比较）通过。使用本地部分源码副本；改动既有文件以固定 SHA/Blob 校验。指定 client/store/API/MCP 图的 strict tsc 使用虚构 profile、D1 schema、owner、auth 与 env 类型桩通过；不是完整项目类型或实际绑定验证，无全工程 lint/build。记录与测试均为合成数据。

剩余风险：完整真实资源构建产物、实际 gateway 头部信任、实际 D1/R2 并发与延迟、iPhone 真机、正式差异、所有者照片上传/回读仍在 #14。旧备份与真实来源格式兼容性由授权方隔离验证；含照片导入仍可能在后续恢复失败时留下未引用的对象，此批未更改照片写入协议。新导入检查更严格，需 Muse 验证合法旧格式及跨日周期记录。

## English

This candidate advances nine workstreams: save safety (anchor verification, malformed read and import rejection), backup benchmarking without weakening readback, synchronization (concurrent/lost-response/failed-batch fixtures, validation of write replies and full refresh after read failure), performance (indexed task lookup and seed replay, reverse scan), localization (390 literal pairs and 12 reviewed dynamic calls; dictionary size checks), narrow-screen CSS (48px targets, safe area), security (no-store API/MCP errors, fail-closed vault authorization, eligible offline reader pair), gate automation and trilingual handover. No English UI locale, new write queue or dependency changes.

Evidence: 9/9 synthetic tests, existing synthetic gate including labs 27/27, M07/M08 8/8 and 6012 history comparisons. 50k-row replay equivalence. AST 31 files; manual review of dynamic paired tables, nav indices and bilingual dictionaries. Scoped strict TypeScript check of client/store/API/MCP graphs with fictional type stubs for profile, D1 schema, owner, auth and env passed. Partial source copy, not a full clone, real binding or full project build; lint/browser/device not run. Existing changed blobs verified against pinned base. Benchmark below uses only in-memory mock storage, not platform results.

Hold #14: real gateway trust, D1/R2 concurrency/latency, client output with real assets, iPhone, original project delta, authorized vehicle photo upload/readback. Old backup compatibility requires independent tests: projected recurring task state can differ across days; import compares authoritative log and record ID set, not every projection field. Digest is not authentication. Photo import can still leave unreferenced objects if final restore fails; the photo write protocol was not changed.

## 日本語

九項目を進めました。セーブ保護（版のアンカー確認、不正な読込・導入の拒否）、バックアップ測定（回読検証を維持）、同期保護（競合・応答消失・一括失敗の模擬、書込応答の検証と完全再読込）、性能（ID 索引、完了済み種データの索引、逆走査）、ローカライズ（静的中日ペア390、動的12箇所と辞書サイズ）、狭画面（タップ48px、安全領域）、安全（API/MCP エラーの no-store、セーブ画面の権限喪失、閲覧キャッシュ条件）、自動検証、三言語引継ぎです。英語 UI や自動書込キュー、依存関係は追加しません。

検証：合成テスト9/9、既存ゲート（labs 27/27、M07/M08 8/8、履歴等価6012回）合格。架空の5万行で再現処理の等価性を確認。31ファイルを AST 検査、動的呼出12箇所を確認。架空の profile、D1 schema、owner、auth、env 型スタブで client/store/API/MCP 範囲の strict tsc 合格。部分コピーであり、本番バインドや全体ビルドの検証ではありません。lint、ブラウザー、実機は未実施。

HOLD #14：実ゲートウェイの認証、D1/R2実環境の競合・遅延、実素材を含む成果物、iPhone、原サイトとの差分、許可後の車両画像の確認は未検証。旧バックアップ・日付をまたぐ定期タスクの互換性は独立検証が必要です。ハッシュは署名ではありません。写真付き導入の後続復元失敗で未参照オブジェクトが残る可能性は未解決です。

## Synthetic benchmark · 合成性能 · 模擬性能

Node 24.24.0, three runs per size, median, in-memory mocks + actual SHA-256/JSON code. Heap delta is a GC-dependent observation, not peak memory or device memory. Checkpoint includes two readbacks, verify includes one. No platform API requests.

| Fixture rows | JSON bytes | Checkpoint median (ms) | Verify median (ms) | Observed heap delta median (bytes) |
|---:|---:|---:|---:|---:|
| 1,000 | 163,781 | 10.47 | 2.83 | 0 |
| 10,000 | 1,637,801 | 79.39 | 25.04 | 4,242,912 |
| 50,000 | 8,189,001 | 414.51 | 134.47 | 20,453,944 |

At larger sizes JSON parsing, serialization and hashing are material; consider streaming/incremental verification only with compatibility and readback guarantees. Do not skip validation or infer production targets from these figures.

## Reproduction and independent acceptance

```sh
env -i PATH="$PATH" node --test tools/test_maturity.mjs
env -i PATH="$PATH" node tools/bench_backup_mock.mjs
bash tools/run_gate.sh
node tools/check_ui.mjs --dynamic
env -i PATH="$PATH" node tools/check_owner.mjs # expected HOLD (2) without identity fixtures
```

Muse: lock final SHA, inspect changed paths and test isolation; rerun full gate (including tsc/lint/build with fictional fixtures), five viewports and keyboard flow, old valid JSON/photo backup compatibility, wrong-owner/empty delta, restore lost-response, offline reader cache eligibility, unauthorized vault and re-read; inspect measured overhead. Confirm status for each case and report exact SHA. Personal: do not deploy; compare candidate to authorized original and verify remaining HOLD items only after separate producer permission.
