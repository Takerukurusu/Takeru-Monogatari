# 《猛物語》6.2 发布交接包（2026-12-22，未发布）

制作人 2026-12-22 确认：今天先做能做的，**不发布正式站**。本文件是给
Personal（正式发布）/ Business（验收）/ 有完整克隆者的单一交接入口，
避免在聊天里转述。证据细节仍在各 Issue，本文件只汇总状态与顺序。

## 当前状态（2026-12-22 12:22 JST 核对）

- 正式站仍为 **6.1**（站内版本号仍显示 6.0，6.2 候选已改 6.2，随发布一起生效，
  不单独发）。回退点：6.1 / V28。
- `main` @ `bd38df62` 已含 6.2 文本源码：十展望（本周/升级/财务/车库/年度/
  存档/探索/成就/回忆/历史）+ 《夜行成田》8bit 音乐播放器（右下角按钮、
  封面小卡、默认关、循环、只记 localStorage）+ 音乐竞态修复（#86 代码已入，
  待 Business 复验）+ lint errors 19→0。
- 本地隔离自检（虚构数据，非独立验收、非正式环境实测）：全量测试
  **171/171 PASS**、tsc 0 errors、eslint 0 errors / 58 warnings、build PASS。
- 开放 Issue 6 个：#6、#14（发布 HOLD 清单）、#76（门禁）、#86（复验）、
  #92（大清理）、#95（仓库审查）。开放 PR 见下 Dependabot 一节。
- 未动 SAVE SLOT 001、未连正式数据库、费用 0。无真实截图（本地无完整副本，
  不用生成图冒充），待完整副本/真机补。

## 今天不能发布的三个原因（按顺序解）

1. **二进制资产缺失**：`main` 的 `sites-v23/public` 缺 45 个二进制
   （约 20MB，其中代码引用 29 个），连接器只支持 UTF-8 推不了。
   唯一来源分支 `muse/v62-history` @ `960229f6`，**补完前勿删**。
   有完整克隆者按 Issue #95 资产清单执行 `git checkout 960229f6 -- <45 路径>`
   补入；`v161s.jpg` 待制作人复核后再决定是否随批进入公开仓库；
   未引用重复件（takeru-gatari 四件，约 2.35MB）与 base64 音频换真文件
   （净省约 0.8MB）是瘦身决策，与补完整性分开、需制作人确认。
   资产缺失不阻断 build，但运行时图片/icon 会 404，所以不能发。
2. **真机验收未做**：iPhone 键盘/旋转（原 #35）、读屏（原 #37）已承接进
   #14 HOLD，未冒充通过；音乐真机播放/循环/安全区、车辆照片重新上传后
   GET 验证，同样待真机。模拟/隔离结果不等于真机。
3. **Personal 无 token**：正式发布由 Personal 执行（差异应用到正式工程，
   禁止整树覆盖、禁止带入 mock DB/BUCKET 绑定、保留 URL/权限/D1/R2/MCP），
   等 Personal 恢复且制作人明确批准发布后才动正式站。

## CI 激活（准备已完成，只差一步）

- `.github/ci-workflow.pending.yml` 已修正（测试步补 TZ + ts-resolve-hook，
  PR #105 合并），内容为只读权限、虚构数据、不读 secrets、不连正式库、
  公开仓库标准 runner 零费用；含仓库门禁（tools/check.py）与 app
  lint/tsc/test/build 两 job。
- Muse GitHub App 无 workflows 权限，推送 `.github/workflows/ci.yml` 实测
  403，**CI 未首跑，不冒充通过**。
- 激活方式（二选一）：制作人给 App 授 workflows 权限后由 Muse 推送；或
  有完整克隆者执行
  `git mv .github/ci-workflow.pending.yml .github/workflows/ci.yml`
  后提交推送。激活后先看首跑结果，红了修红再谈合并门禁。

## Dependabot 决策（2026-12-22）

- 大版本 PR 不合：#101 eslint 9→10、#102 raw-body 3→4 已留言
  `@dependabot ignore this major version`（#103 zod、#104 typescript
  已自动关闭）；本次把 semver-major ignore 写进 `.github/dependabot.yml`
  从源头挡住，含 github-actions。将来做大版本迁移时移除对应 ignore 单独立项。
- #100 minor/patch 组（28 更新）**今天不合**：虽名为小版本，含 next
  16.3.4→16.5.3、react 19.2.6→19.3.1、vinext 1.0.0-beta.5→1.4.9、
  wrangler 4.92→4.176 等框架跳版，与 6.2 发布收尾混杂风险高。
  本地隔离已验：npm ci 成功、171/171、tsc 0 errors；eslint/build 与真机
  未验完。建议 6.2 发布后单独立项评估，合并前补齐 lint/build/真机冒烟。

## 分支删除（已核对，连接器无删分支工具）

以下 5 个已合并入 main、分支头 2026-12-22 核对未变，可直接在 GitHub
分支页删除（或完整克隆者 `git push origin --delete <branch>`）：

- `muse/main-source-migration-20261222` @ e7abce92（PR #97）
- `muse/fix95-ci-docs` @ 8ee5c48b（PR #98）
- `muse/cleanup-20261222` @ 5597baf2（PR #99）
- `muse/ci-activate-20261222` @ 7740a991（PR #105）
- `muse/lint-fix-20261222` @ f19765dc（PR #106）

保留勿删：main、coordination/live、handover/v27-unbound-20261221、
original/6.0-2026-12-21、release/v25-ui-batch1-20261221、
muse/v62-history（资产唯一来源）、business/qa-20261222、
integration/v24-stability（回退基线，待 Business 确认）。
其余 B 类（内容已含于 main 文本源码，资产补完后删）与 C 类（旧实验，
待 Business 确认）清单见 Issue #92。删前逐个核对分支头 SHA 未变；
拿不准不删。合并后自动删分支为永久法则（#92）。

## 发布顺序（Personal 恢复 + 制作人批准后）

1. 补资产（上文 1）→ 隔离环境 build + 图片 404 清零核对。
2. 完整副本跑全量门禁：`TZ=Asia/Tokyo node --import ./tools/ts-resolve-hook.mjs --test tools/test_*.mjs`、tsc、eslint、build；CI 已激活则以 CI 首跑为准。
3. Business 复验 #86 音乐竞态 + #76 门禁入主链确认。
4. 真机清单（#14）：iPhone 键盘/旋转/读屏、音乐播放循环与安全区、
   十展望折叠行 zh/ja、车辆照片上传后显示；真实截图留证。
5. Personal 差异发布（不整树覆盖、不带 mock 绑定、SAVE SLOT 001 不动），
   回执含版本、测试、回退点（6.1）；站内版本号应显示 6.2。
6. 发布后：关对应 Issue、删已合并分支、更新 README/CHANGELOG/Release
   标题到 6.2、社交发布帖（制作人确认文案后）。

## 边界重申

不创建另一套系统；不读/改 SAVE SLOT 001；不连正式数据库；测试只用
虚构数据；不擅自部署发布；新增费用 0 日元；展示图只用真实截图；
日语学习与专辑联动模块不做（音乐播放器是制作人当场要求的单曲接入，
非专辑联动模块）。
