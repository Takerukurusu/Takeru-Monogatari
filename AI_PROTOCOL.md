# 猛物語 6.2 · AI 协作入口 / Collaboration

[当前看板](PROJECT_STATUS.md) · [任务](TASK_BOARD.md) · [登记表](TEAM_STATE.json) · [文件锁](FILE_LOCKS.md) · [发布检查](RELEASE_PLAN.md)

统一规则以 main 的 [AGENTS.md](https://github.com/Takerukurusu/Takeru-Monogatari/blob/main/AGENTS.md)、[TEAM.md](https://github.com/Takerukurusu/Takeru-Monogatari/blob/main/docs/governance/TEAM.md)、[WORKFLOW.md](https://github.com/Takerukurusu/Takeru-Monogatari/blob/main/docs/governance/WORKFLOW.md) 为准，不再重复维护分工与治理条文。

- 拾音负责原 Sites 发布与公开仓库维护，和 Muse 联合开发、独立交叉复验；Business 本周交接退出，Personal 不再发布。制作人分别批准合并和发布。
- 开工前核对 main 规则、目标 Issue、远端登记表、候选完整 SHA。一个工单一个写入人、另一位复核；先登记并回读，不抢占、不强推、不整树覆盖。旧交接证据保存在登记表指向的固定历史提交，不把关闭等同验收。
- `TEAM_STATE.json` 是本分支当前任务、发布状态及证据入口的唯一来源。修改后运行 `python3 -B tools/team.py render`，`python3 -B tools/team.py check`，`python3 -B tools/team_gate.py`；不手改七个生成视图。远端回读确认后才取得登记权。工具不自动推送、合并或部署。
- #14 HOLD 不因 V31 单次发布解除；#6 交接和 #95 维护分别跟踪。仅虚构测试，不动正式站、存档及 DB/R2；上线与回退需单独授权。
