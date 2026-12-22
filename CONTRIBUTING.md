# 贡献指南 · Contributing

《猛物語》是制作人来栖猛的个人原创作品，公开仓库用于展示与授权协作。
没有 LICENSE 是有意保留权利，见 [COPYRIGHT.md](COPYRIGHT.md)；提交贡献
不改变作品的权利归属。安全问题按 [SECURITY.md](SECURITY.md) 处理，
不要在公开 Issue 里贴私人资料或凭证。

## 边界（先读）

- 只用虚构 / 夹具数据。不接触正式站、正式数据库与真实存档，
  尤其不读取、不修改 SAVE SLOT 001。
- 不提交密钥、凭证、会话、私人照片或私人常量；仓库门禁会拦截
  这类路径与内容（见下）。
- 一项工单一位写入人，独立分支、小步验证。合并与发布是制作人
  分别批准的两件事，CI 通过不等于可以合并或发布。
- 新增费用必须为 0 日元，不开通付费服务。

## 开工前

1. 读 [协作索引](docs/governance/README.md) 与最新工单，确认认领、
   基线与写入范围，避免与他人重复开发同一功能。
2. 文档改动先查 [文档单一事实源](docs/governance/DOCUMENTATION.md)：
   只改事实源文件，其他地方用链接指向它，不复制正文。
3. 从 `main` 切独立分支（命名如 `muse/<工单>-<主题>`），不要直接
   在 `main` 上提交。

## 本地验证

仓库层（任何分支都应能跑）：

```bash
python3 -B tools/check.py       # 已跟踪文件、本地链接、labs 测试
python3 -B tools/test_check.py  # 门禁本身的单元测试
```

应用层（分支上存在 `sites-v23/`、未来的 `app/` 或 `web/` 时，
在该目录内）：

```bash
npm ci                  # 有 package-lock.json 时；否则 npm install
npm run lint
npx tsc --noEmit        # 或 npm run typecheck（若已定义）
npm test --if-present
npm run build
```

Node 版本以根目录 `.nvmrc` 为唯一口径（CI 也读它）；`package.json`
的 `engines` 与 `@types/node` 若与之不一致，在同一改动里对齐并说明。
测试只能用虚构数据；跑不了的检查要在工单里写明未测项与原因，
不要把模拟 / 隔离结果写成正式环境实测。

## CI 与依赖更新

- CI（暂存于 [.github/ci-workflow.pending.yml](.github/ci-workflow.pending.yml)，
  待制作人给 GitHub App 授予 workflows 权限后原样移至 `.github/workflows/ci.yml`）
  在 push 到 `main` 与每个 PR 上运行：
  仓库门禁恒跑；应用的 lint / tsc / test / build 在源码目录存在时
  自动启用，源码不在分支上时会明确标注跳过而不是假装通过。
  CI 只读、无密钥、不连正式环境，不能合并、部署或发布。
- [Dependabot](.github/dependabot.yml) 每周分组开依赖 PR
  （GitHub Actions 与应用 npm 依赖）；不自动合并，仍走 CI 与制作人批准。
- [CODEOWNERS](.github/CODEOWNERS) 让制作人成为默认评审人。

## 提交与交接

- 一个提交只做一件事，提交信息写清工单号与范围。
- 完成后在工单里回写证据：分支、提交、改了什么、跑了哪些检查
  及结果、未验证项与回退方式。界面变化附真实截图，不用生成图
  冒充实机画面。
- 完成即关工单、删分支（合并后）；被取代的工单关单并链接到
  取代它的工单，不长期挂着。

English summary: fictional data only, never touch the live site,
production database, or SAVE SLOT 001. Work on an isolated branch,
run the checks above, let CI verify, and leave merging and publishing
to the producer's separate approvals. Rights are reserved; see
COPYRIGHT.md.
