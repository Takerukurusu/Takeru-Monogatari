# 文档单一事实源 · Documentation single source of truth

Issue #95 第 10 项：文档多头重复、过期。本页只定规则与索引，
不搬运正文；过期文档的归档 / 删除另行逐项判定，不在本页擅自执行。

## 规则

1. 每类事实只有一个事实源文件。其他文档需要时用链接指向它，
   不复制正文；复制出去的段落迟早与源头不一致。
2. 改事实只改事实源。发现两处说法冲突时，以事实源为准，
   并在同一改动里把冲突处改成链接或删除。
3. 三语只保留 README（[简体中文](../../README.md) ·
   [English](../../README.en.md) · [日本語](../../README.ja.md)）。
   其余文档以中文为源，英文 / 日文只留摘要与链接；
   [CHANGELOG.md](../../CHANGELOG.md) 现有三语三份是过渡状态，
   收敛时以中文版为源，另两份改为摘要链接，不静默删除历史。
4. 版本口径对外只用产品版本（如 6.1）；内部构建号只进发布回执。
   当前公开版本以 [README.md](../../README.md) 与
   [CHANGELOG.md](../../CHANGELOG.md) 为准，其他文档不另写版本号，
   写了就链接过来。
5. 历史文档（旧实验、旧版本说明）保留时在文首标明「历史」与
   对应版本，不与现行文档混排；确认无引用后再归档或删除。

## 事实源索引

| 事实 | 唯一事实源 | 其他地方怎么做 |
|---|---|---|
| 产品介绍与当前公开版本 | [README.md](../../README.md)（三语） | 链接，不复述版本 |
| 版本变更记录 | [CHANGELOG.md](../../CHANGELOG.md) | 链接 |
| 贡献边界与本地验证 | [CONTRIBUTING.md](../../CONTRIBUTING.md) | 链接 |
| 协作入口与分工 | [协作索引](README.md) 及其下 TEAM / WORKFLOW | 根目录 AGENTS / CLAUDE / COMMUNICATION 只留入口链接与当期摘要 |
| 安全与隐私边界 | [SECURITY.md](../../SECURITY.md) | 链接，不另写一套 |
| 权利与素材授权 | [COPYRIGHT.md](../../COPYRIGHT.md) | 链接 |
| 路线图 | [docs/management/ROADMAP.md](../management/ROADMAP.md) | [docs/roadmap.md](../roadmap.md) 为早期实验路线，标历史或归档，不再双写 |
| 已知问题 | [docs/management/KNOWN_ISSUES.md](../management/KNOWN_ISSUES.md) | 发布后复核更新，过期条目注明已解决版本 |
| 决策记录 | [docs/management/DECISIONS.md](../management/DECISIONS.md) | 工单结论沉淀到这里，工单本身不是长期事实源 |
| CI / 依赖 / 评审规则 | [ci-workflow.pending.yml](../../.github/ci-workflow.pending.yml)（移至 .github/workflows/ci.yml 后更新此链接）、[dependabot.yml](../../.github/dependabot.yml)、[CODEOWNERS](../../.github/CODEOWNERS) | CONTRIBUTING 只写用法与边界，细节以配置文件为准 |
| Node 版本 | 根目录 `.nvmrc` | CI 与本地都读它；engines / @types/node 与之对齐 |

## 已知重复（待逐项收敛，不在本分支删除）

- 根目录 AGENTS / CLAUDE / GEMINI / COMMUNICATION 与
  docs/governance 多份协作文件：按上表收敛为「索引 + 分工」，
  GEMINI 为历史指引。
- 两份 roadmap、docs 下 zh-CN / en / ja 的旧版本文档、
  每功能一份的开发文档：逐项判定合并、标历史或归档，
  每项在工单里留证据，完成即关。
