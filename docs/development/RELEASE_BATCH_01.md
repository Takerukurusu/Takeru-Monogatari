# Release batch 01 · 《猛物語》6.0 / Takeru Monogatari
2026-12-21 JST · Status: **HOLD** · No deployment or merge authorized by this document.

## 中文｜本批次交接
产品版本仍为 6.0；Sites v24 是 Personal 上次报告的正式版本，不代表本次已在线核实。此批次仅候选研发，目标是一次集中验收，节约 Personal 额度。

| 范围 | 锁定对象 | 状态 |
|---|---|---|
| 原始基线 | original/6.0-2026-12-21 @ caff7adb703654c73f1ec7bd62c082d438d516ac | 不改 |
| 集成基线 | integration/v24-stability @ a66bf969fa4f4af61a969a1985c3cc62aca17321 | 已含 #11/#13/#15/#16 |
| 恢复与车辆照片 | [PR #18](https://github.com/Takerukurusu/Takeru-Monogatari/pull/18) @ 36a0e7cca41258be0e80cf20b417e5635cd780f3 | 待独立复核 |
| 依赖锁与隔离测试 | [PR #19](https://github.com/Takerukurusu/Takeru-Monogatari/pull/19) @ f3c45b894a18a522945145fe2b930094a486a09b | 待独立复核 |

#18 与 #19 均以同一集成基线为父提交，尚未合并。#7/#8 不纳入此次代码批次。Personal 上次报告正式 v24 源码提交 e1b2502bf451c3c301b21b3f1b4abbc0baab4bd0，接收时须对实际导出源码核对，不假定同一 Git 历史。

### 架构决议
- 恢复：先写并回读独立保护快照，再允许恢复；保护快照 key 随恢复事件持久记录，可按版本定位。不覆盖原日备份。不因当天备份坏而阻断早期有效日备份；最近七条核验，其余在恢复时核验。当前有效快照损坏时不得误报或盲目回放事件。须复核失败、竞态、孤立对象、老数据兼容。
- 车辆照片：保留现有资源，独立对象存储；校验长度、流读取上限、JPEG 标记和存储回读。GET 404 时展示待上传状态，明确所有者确认。正式站点不进行上传/迁移；Personal 将在另行批准的发布后由所有者上传一次并验证 GET，无真实照片进入研发测试。
- MCP：保留初始化/通知握手，tools/list 与调用的 owner 门禁保持。实际处理器在虚构身份下通过测试，不等于证明平台注入身份可信。必须通过受控身份验证确认网关拒绝伪造头，禁止调用真实存档读写。
- M01.1：先统一已存在 HUD token 并做无视觉回归，再加入 skeleton/offline notice；只有存在已测性能瓶颈才虚拟化列表，检查键盘焦点、滚动、移动端。离线写队列仍只在 labs。本批不接入新功能。
- 依赖：根据指定 npm update 命令仅 lucide-react 1.31.0 → 1.94.0（其他五项精确锁定），package.json 不变。干净 npm ci 与全部现有 lucide 导入检查通过。未擅自扩大版本范围。完整组合构建仍待核验。

### 验收、集成与发布顺序
1. Muse 分别按 #18/#19 的完整 SHA 独立复核，报告实际结果到 PR；不得重复修改同一文件。先检查脚本是否仅使用虚构数据、无正式网络与凭据，再执行门禁、tsc/lint/build、浏览器测试。依赖测试见候选内 docs/development/DEPENDENCY_D1_QA.md。Business 单独验证本地 Miniflare D1/R2：16 请求竞争同一虚构日期，仅一条检查点，所有返回核验胜者；删除虚构对象后拒绝误报成功。不是正式 D1 测试。
2. 制作人分别批准合并后，集成负责人检查冲突、锁定组合提交 SHA，重跑门禁、真实资产隔离构建及输出审计（防止私密数据、源码映射进入客户端），浏览器回归、iPhone 验收及隔离备份回读延迟。占位资源构建不可替代真实资源核验。
3. Personal 核对正式源代码差异、身份绑定、MCP 网关握手；真实网关伪造身份验证只可使用已批准的非真实数据、受控只读身份检查；不得探测真实存档。真实并发只可在与正式库隔离的测试绑定上做，若平台没有合规零成本通道则保留 HOLD。Business 当前未获正式 Sites 访问权限，未实测网关。
4. [Issue #14](https://github.com/Takerukurusu/Takeru-Monogatari/issues/14) 是发布门禁。未完成的发布前验收不能关闭；车辆照片所有者上传属于发布后验证，须让制作人明确批准发布前/后两阶段方案，不能把未来测试写作 PASS。只有制作人批准后 Personal 才能更新原站；不得创建替代站点或改变绑定。随后验证照片 GET、安全行为及原地址。保留完整证据。
5. 用户明确批准前不合并、不部署，费用 0 日元。正式数据库、SAVE SLOT 001、真实存档接口不访问。

### 回滚
- 集成前保留上述基线、候选 SHA 与证据；合并后记录每个 PR 实际 merge SHA、组合 SHA。故障先停止发布，隔离分支中按依赖顺序反向 revert 新提交；merge commit 用 git revert -m 1 <实际 merge SHA>（先核对父提交），squash 则 revert 对应提交。复测并请制作人批准，不覆盖基线和历史。
- 发布后由 Personal 依据实际版本历史和接口兼容性审查，另行批准仅代码回退到上一已验收 Sites 版本；若旧代码不能解释新对象/事件，停止并提交兼容修复方案。不要恢复数据库快照、覆盖 SAVE SLOT 001、删除对象、改变绑定或回退真实人生数据。保留新写入的数据与备份对象。记录回滚原因与验证证据。

## English｜Release handoff
Product remains 6.0. Keep original and integration baselines intact. PR #18 (recovery/photo) and PR #19 (lockfile/local QA) are independent candidates on the pinned integration base above; neither is merged. The npm update changed only lucide-react; the other five exact pins are unchanged. Local D1/R2 race and synthetic MCP handshake tests passed; neither establishes production identity trust or production D1 behavior.
Muse independently tests exact candidate SHAs, then the combined revision only after producer-approved merges. Personal verifies the actual official-source delta, real-asset output, platform identity, iPhone behavior and isolated readback latency. The producer approves release separately. Issue #14 remains HOLD; photo upload/GET is an explicitly approved owner-only post-release check, never an accomplished test in advance. No live database, save slot, deployment, replacement site or new cost.
Rollback is code-only: review and revert the actual merge/squash commits on a separate branch, retest and seek approval. Personal checks backward compatibility before any separately approved original-site code rollback. Never overwrite saves, delete storage objects or alter bindings. M01.1 remains a later phased UI integration, with offline writes restricted to labs.

## 日本語｜リリース引継ぎ
製品版は 6.0 のまま。原本・統合ベースラインを保存し、PR #18（復元・車両写真）と PR #19（依存ロック・隔離テスト）は上記 SHA に固定した未マージの候補とする。依存更新は lucide-react のみ。他の5項目は完全固定のまま。ローカル D1/R2 競合と模擬 MCP の検証は合格したが、本番ゲートウェイの本人確認や本番 D1 の検証ではない。
Muse は各 SHA を独立検証し、制作責任者の承認後に統合版を再検証する。Personal は正式ソースとの差分、実素材のビルド、プラットフォーム認証、iPhone、隔離バックアップの読戻し遅延を確認する。公開は別途承認。Issue #14 は HOLD のまま。車両写真のアップロードと GET は別途承認された公開後の所有者確認であり、未実施のテストを合格にしない。本番 DB・実セーブ・デプロイ・代替サイト・追加費用は禁止。
ロールバックはコードのみ。別ブランチで実際のマージ／squash コミットを確認して revert、再検証し承認を求める。Personal は旧コードとの互換性を確認してから原サイトのコード復元を別途承認する。セーブ上書き、オブジェクト削除、バインド変更は禁止。M01.1 は段階的な UI 統合とし、オフライン書込みは labs に限定する。
