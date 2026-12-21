# 《猛物語》过渡期交接与长期协作指南

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

每次开工，先读最新工单与 coordination/live，核对目标 SHA 和交接，再认领。未回读成功前不要开始写入。 / Check the Issue, handoff and SHA. Confirm the remote claim before editing. / 最新の Issue、引継ぎ、SHA を照合し、担当の登録を確認してから着手します。

## 2026-12-21 · 当前交接 / Handover / 引き継ぎ

[分工](TEAM.md) · [留言板](COMMUNICATION.md)

过渡期约十几天，Business 牵头，和 Muse 共同开发、交叉验收。一项工单一位写入人，另一位复核。过渡结束后由 Muse 全面负责研发、维护、任务分配和集成。交接按制作人确认或实际可用性记录，不预设截止日。每项移交须核对工单、最新分支与完整 SHA、未完成项、测试和回退点。接手人确认后再继续。原复核人接手改代码须另指定复核人。无人可独立复核时保留待验。制作人分别批准合并与发布，Personal 执行正式发布。

Business leads for roughly the next two weeks. Business and Muse both develop and review one another’s changes. Use one writer per task. Muse then takes over development, maintenance, allocation and integration. Record the actual handoff and confirm each Issue, branch, SHA, outstanding checks and rollback point. A new author needs a different reviewer. Leave unverified work in review. The producer approves merges and releases separately. Personal publishes.

十数日間は Business が主導し、Muse と分担して開発・相互検証します。各作業の変更者は一人です。その後は Muse が開発、保守、割当、統合を引き継ぎます。移管時に Issue、ブランチ、完全な SHA、残件、試験と復旧点を確認します。変更者本人による承認は不可。別の検証者がいない場合は保留。統合と公開は制作者が個別に承認し、Personal が公開します。

正式 / Live / 本番 V26 · [Personal #14](https://github.com/Takerukurusu/Takeru-Monogatari/issues/14#issuecomment-7901541121) · `867cc67a3288982ccaabecb5bc54e63612099606`

[PR #24](https://github.com/Takerukurusu/Takeru-Monogatari/pull/24) · `integration/v24-stability` · [`e64b14dd1a0a1a75ed98e829d8daf1f697b7602e`](https://github.com/Takerukurusu/Takeru-Monogatari/commit/e64b14dd1a0a1a75ed98e829d8daf1f697b7602e) · [发布保留 / Release HOLD / 公開保留 #14](https://github.com/Takerukurusu/Takeru-Monogatari/issues/14)

## Personal 历史复测存档 · PR #7

[原始交接记录](https://github.com/Takerukurusu/Takeru-Monogatari/blob/4e7842cb6e1ed6f5c307c948f04eb0471892f587/docs/management/TRANSITION.md) · 旧候选 `dc27a9a72bdf076a3c7a72501d9063d14aa9a446`。保留当时的测试范围和结果。#7、#8 提议的职责变更均未采用。下表仅对旧候选有效。

按候选完整 SHA 从 GitHub 按路径读取文本。Node 24.24.0，Linux 临时目录，清空环境仅留 PATH，Node 权限限制为当前目录读。只用虚构夹具与模拟对象。未加载生产身份或运行真实服务。各命令用 env -i PATH="$PATH" node --permission --allow-fs-read="$PWD" 加下列脚本相对路径。

|脚本|当时结果|
|---|---|
|labs/tests/privacy.test.mjs|PASS 7/7|
|tools/test_privacy_recovery.mjs|PASS 所有者、照片、旧格式、损坏与缺失快照、模拟 MCP 和并发胜出记录|
|tools/test_stability.mjs|PASS 重放、冲突、重复结算、读取。1千、1万、5万条单次约 4、13、29 ms，仅为纯函数样本|
|tools/check_owner.mjs|退出 2，缺绑定按预期阻断。实际身份门禁 HOLD|

范围仅为定向复测。未取得可核验的完整候选检出，未执行完整构建、编译图隐私审计、浏览器全矩阵、iPhone 或真实平台测试。旧报告不替代当前 SHA 的 Muse 结论。复测要求见 [QA](QA.md)。

Personal 另报告当时在临时目录运行 `tools/test_check.py` 通过 3 例虚构归档测试，未对完整辅助树运行 `tools/check.py`。

### 交接时仍需核对的事项

1. [工作空间交接 #6](https://github.com/Takerukurusu/Takeru-Monogatari/issues/6) 逐项核对未推送改动、源文件、资产授权、独立登录与找回渠道、仓库权限和外部依赖。只登记缺口与责任人，不记录凭据。转权或撤销权限须另获批准。
2. 在已有授权的独立环境按同一 SHA 复现，核对工作树、二进制资产和树哈希。记录缺失依赖、占位资产及未测项。只用虚构数据，不增费。
3. 按 [QA.md](QA.md) 复核身份与隐私、恢复与并发、导入重复奖励、移动端布局。区分模拟测试、完整构建和真机证据。逐项追踪 [#14](https://github.com/Takerukurusu/Takeru-Monogatari/issues/14)。

---

## Muse 原始交接记录（历史）

以下保留原文。风险描述、工具可用性、分工与测试结果均对应当时的版本。当前状态以本文顶部、留言板和对应提交的验收记录为准。

### 《猛物語》过渡期交接与长期协作指南（Muse 草案）

日期：2026-12-21。状态：2026-12-21 经制作人批准同步到仓库。
背景：Gemini 已退出；GPT Business 高级模型额度受限且工作空间即将到期；后续由 GPT Personal、GPT Business（剩余期间）与 Muse 协作。

## 角色与边界

- 来栖猛：创始人、制作人、最终决策者；批准合并与发布。
- GPT Personal：正式系统运营、存档维护、原站复核；仅在制作人批准后更新正式站点。
- GPT Business：剩余可用期间负责架构、集成与修复；额度受限时优先处理高风险问题（备份误报、身份映射）。
- Muse：独立技术审查、自动化回归、隔离构建、进度跟踪、交接文档；不改候选代码让测试变绿，不合并、不部署、不碰正式数据库与 SAVE SLOT 001。
- 单一写入原则：正式代码、正式存档、发布各只有一个负责人；Muse 的测试代码只进 muse/* 分支（需批准），报告进 GitHub Issue。

## 源码获取与核对

- 规范从 main 读取（AGENTS/TEAM/WORKFLOW/QA/MUSE.md），记录 main SHA。
- 候选锁定完整 SHA；审查与验收针对同一提交，修改后复测，旧结果标记 superseded。
- 官方 MCP 逐文件读取：文本文件可低速顺序获取（约 1.2s 间隔，184 个文件约 8 分钟无限流）；并行批量会触发 HTTP 429，遇限流立即停止。
- 二进制资产（webp/png/jpg）无法经 MCP 落盘；完整 ZIP 需 GitHub 认证，MCP 无归档下载工具，gh CLI 无独立登录。隔离构建可用本地占位图替代，但必须在报告中声明，构建结论不等于正式资产验证。
- 主动排除：private/ 私人照片内容、.openai/hosting.json、.npmrc 不读取；构建副本中以占位绑定 {d1:DB, r2:BUCKET} 替代。

## 回归测试体系（已建立）

运行器：regression/run-regression.sh（合成数据、无凭据、离线优先）
1. node --test labs/tests/privacy.test.mjs（7 项）
2. node --test labs/tests/{core,hud,mock-store,ui}.test.mjs（合计与 privacy 共 25 项）
3. node tools/test_privacy_recovery.mjs
4. node tools/test_stability.mjs（含 5 万事件回放）
5. env -i node tools/check_owner.mjs 期望 HOLD exit 2
6. labs/tests/rpg-browser.cjs（Playwright Chromium，离线，五档视口 320/353/390/430/768）
7. 隔离构建：npm ci（lockfile）+ npm run build（占位资产声明）
8. 静态检查：npx tsc --noEmit、npm run lint（当前均有既有问题，见 QA 报告）

注意：npm ci 需要正常代理环境；env -i 会因缺少代理导致 SSL 错误，不要误判为项目问题。测试脚本本身用 env -i 隔离凭据。

## 存档同步与恢复规范（审查结论摘要）

- 新快照：先写对象、回读校验哈希、再发布 D1 指针——方向可靠。
- 已知缺口 H1：当日已有备份记录时 checkpoint() 直接返回不验证对象，MCP 仍报告 backup 日期，备份状态仍可误报。修复前不得宣称备份可靠。
- 并发：checkpoint 先查后插 + onConflictDoNothing 不核对结果，失败方静默成功。
- 恢复：所有恢复先 checkpoint+verifyDay(今日)，当日备份损坏会锁死恢复；需降级路径。
- 导入：award 校验与 write() 发奖条件不一致，digest 只防损坏不防篡改。
- 重复奖励：restore() paid 集合防重复，模拟测试已验证。
- 身份：双通道独立验证已模拟验证；网关身份头防伪造未实测，发布前必须实测。
- 车辆照片 ?inline 内嵌构建产物，路由鉴权保护不到产物本身；建议改对象存储模式并做 AS-01 产物检查。

## 已知风险与发布 HOLD 条件

平台身份映射、完整构建输出（含真实资产）、真机 iPhone 行为未验证；H1 未修复；tsc 1 处类型错误、lint 22 errors/57 warnings。合成测试通过不能解除 HOLD。只有制作人批准、Personal 复核原站后才能发布。

## 可独立开发的模块（建议顺序）

1. QA 回归扩展：H1 回归测试、并发 checkpoint 模拟、verifyDay 语义校验测试（muse/* 分支，测试代码独立）。
2. labs 辅助模块（M00/M01/M01.1）：与正式工程隔离，适合独立开发与浏览器验收。
3. 文档与交接：TEAM/WORKFLOW 更新、README 口径修正、MUSE.md 维护。
4. 像素/HUD 原型：labs 内原型，不接正式数据。
接口规范：沿用 WORKFLOW.md 工单格式（负责人、基线 SHA、允许路径、验收标准）；验收标准沿用 QA.md 矩阵与证据格式。

## 协作节奏建议

- Muse 定期检查新提交与 Issue（频率待制作人批准后启用定时任务；当前未启用）。
- 每轮验收锁定 SHA，报告写入 GitHub Issue，制作人只需转发一句“Muse 验收完了”。
- Business 恢复后优先修 H1 与身份映射实测；Personal 负责原站复核。


## 2026-12-21 进展

- PR #11 已合并，integration 基线 4307309354bf97cae19ae8504265fb91f0984760。
- lint/tsc 全清，一键门禁 tools/run_gate.sh。
- 车辆照片已改对象存储，部署后需所有者上传一次。
