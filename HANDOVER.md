# 《猛物語》过渡期交接与长期协作指南（Muse 草案）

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
