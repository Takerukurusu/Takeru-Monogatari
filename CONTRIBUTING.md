# 贡献指南 · Contributing

《猛物語》是制作人来栖猛的个人原创作品，公开仓库用于展示与授权协作。
没有 LICENSE 是有意保留权利，见 [COPYRIGHT.md](COPYRIGHT.md)；提交贡献
不改变作品的权利归属。安全问题按 [SECURITY.md](SECURITY.md) 处理，
不要在公开 Issue 里贴私人资料或凭证。

合作规则（边界、认领、合并/发布授权、防臃肿、交接）唯一事实源为
[docs/governance/TEAM.md](docs/governance/TEAM.md)，本页只留入口与命令。

## 第三方依赖

新增或更新开源库请先记录用途、适用许可与免费边界；依赖锁更新后运行 `python3 -B tools/check_dependency_inventory.py --write` 刷新 [依赖清单](docs/assets/THIRD_PARTY_NOTICES.md) 并交叉复核。

## 本地验证

仓库层（任何分支都应能跑）：

```bash
python3 -B tools/check.py       # 已跟踪文件、本地链接、labs 测试
python3 -B tools/test_check.py  # 门禁本身的单元测试
```

应用层（分支上存在 `sites-v23/`、未来的 `app/` 或 `web/` 时，
在该目录内）：

```bash
npm run install:ci       # 主工程锁定安装方式，和 CI 一致
npm run lint
npm run typecheck
npm test
npm run build
```

Node 版本以根目录 `.nvmrc` 为唯一口径（CI 也读它）；`package.json`
的 `engines` 与 `@types/node` 若与之不一致，在同一改动里对齐并说明。
测试只能用虚构数据；跑不了的检查要在工单里写明未测项与原因，
不要把模拟 / 隔离结果写成正式环境实测。

正式候选的 AS-01 静态检查（仅在私有隔离环境执行）：

```bash
python3 -B tools/check.py --client sites-v23/dist/client /path/outside/repo/inventory.json  # 从仓库根执行
```

库存格式为 JSON 对象 `{"version":1,"text":[...],"sha256":[...]}`：列出已知
不得公开的字符串、原始资产 SHA-256（至少一项）。清单与实际值只保存在
制作人私有环境，禁止提交或发至公开 CI。命中、source map、压缩包、空目录或
空/格式无效的清单均阻断；输出仅计数。不保证发现分段/重新编码数据，不替代实际网关、
服务器数据隔离或发布人工核查；留在服务端且不进入 client 的数据不算命中。

AS-01 扫描需要完整可读的静态目录。任何读取失败都应停止并在本地复查。
文件名和正文额外匹配一层 URL 百分号编码。常见连续 Base64 data URL
解码后匹配清单中的原始资产摘要与文本。每个文件每类只计一次。
不追踪外链，不递归解包，不保证识别拼接、换行、嵌套或其他编码。
工具自测通过仍须在私有环境核对同一候选的实际产物，只回传脱敏计数。

EN · AS-01 blocks incomplete reads, checks one percent-encoding layer and
common contiguous Base64 data URLs, and counts each file once per category.
Run privately on the actual candidate. Split or nested content needs manual review.

JA · AS-01 は読み取り失敗時に停止します。1 回分のパーセント符号化と一般的な
連続 Base64 データ URL を確認し、各項目をファイル単位で集計します。
実際の候補を非公開環境で検査し、分割・多重符号化は手動で確認してください。

## CI 与依赖更新

- CI（[.github/workflows/ci.yml](.github/workflows/ci.yml)）
  在 push 到 `main` 与每个 PR 上运行：
  仓库门禁与应用的 lint / tsc / test / build 必须成功；
  应用源码或锁文件缺失会失败，不假装通过。
  CI 只读、无密钥、不连正式环境，不能合并、部署或发布。
- [Dependabot](.github/dependabot.yml) 每周分组开依赖 PR
  （GitHub Actions、应用 npm 依赖与开发工具 labs 的 npm 依赖）；不自动合并；常规 PR 测试通过且无阻塞可依制作人授权合并，正式发布单独批准。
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
run the checks above, let CI verify; independently reviewed,
unblocked code PRs may be merged, while publishing remains the
producer's decision. Rights are reserved; see
COPYRIGHT.md.
