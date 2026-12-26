# Automated review / 自动复核（6.6 候选）
制作人批准 GitHub CodeQL、既有 Playwright + Pixelmatch 正式CI、actionlint、GitHub Dependency Review、GitHub Rulesets。公共标准 runner 与免费公共仓库功能，不新增收费服务，不读取生产数据或私人素材。
- 原 CI 两个 job 不删，保留锁定安装、lint、typecheck、虚构 fixture tests、build 和隐私检查。
- `Automated quality review` 是新并行 workflow：actionlint 固定1.7.12，GitHub CodeQL JavaScript/TypeScript 固定 v4.39.7、GitHub dependency-review-action v5.0.1（高危依赖及 GPL/AGPL-only 引入交审），Playwright + Pixelmatch 复用已锁 browser-lab，不加生产依赖。所有第三方 Actions 使用已核实完整 commit SHA；no production credentials。安全事件写权限仅限 CodeQL job。
- 首次 workflow 只启用自动检查，不能声称规则已经配置或全部成功。先跑 PR 和 main，确认各真实 job 稳定绿；再由有管理权限者设置 main ruleset 必须通过上述检查与原 CI。先检查已有分支保护/规则，禁止绕过保护、禁止自动发布或放松隐私/人工发布审批。
- 新的角色锚点、17场景路径、三猫互斥、车辆交互等接入主 App 后，将对应实际浏览器回归和素材 manifest 的检查接入这个门禁。Pixelmatch 不能凭空判断艺术美感，需以制作人认可的视觉基线进行比较。所有真实个人资料、原图、存档、密钥留私有并禁止输出到公共CI。
- 自动复核低风险客观问题，开发者只处理失败/例外；重大架构、存档、隐私、授权、主观美术保持独立复核。正式发布始终制作人实机验收及明确批准。无自动合并行为、无外部上传。
