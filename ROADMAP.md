# 猛物語 6.0 · 路线 / Roadmap / 計画

[总览 / Hub / 一覧](PROJECT_STATUS.md) · [协议 / Rules / 手順](AI_PROTOCOL.md) · [工单 / Tasks / 作業](TASK_BOARD.md)

| P | Issue | 下一步 / Next / 次 | 依赖 / Depends / 依存 |
|---|---|---|---|
| P0 | [V26-A · #25](https://github.com/Takerukurusu/Takeru-Monogatari/issues/25) | [Personal 补验请求](https://github.com/Takerukurusu/Takeru-Monogatari/issues/25#issuecomment-7902230140) · 在未绑定 V26 867cc67a 副本按 V26_A.md 应用 UI 补丁，保留 MCP 诊断，回填校验、逆向检查、ESLint 零警告、tsc、构建与动效结果，再交 Muse 复核。 | — |
| P0 | [V26-C · #27](https://github.com/Takerukurusu/Takeru-Monogatari/issues/27) | 仅隔离包通过。保留 #14，等待制作人批准。与 A 的存储层改动联合复核，禁止整树覆盖。 | — |
| P0 | [F01 · #30](https://github.com/Takerukurusu/Takeru-Monogatari/issues/30) | Muse · 核对真实 refs、评论、提案及竞争写入，禁止自验。 docs/development/F01.md | — |
| P1 | [V26-B · #26](https://github.com/Takerukurusu/Takeru-Monogatari/issues/26) | 只复验模拟握手及旧工具清单，确认无存档调用。缺独立平台凭证时保留 HOLD。 | — |
| P1 | [V26-D · #28](https://github.com/Takerukurusu/Takeru-Monogatari/issues/28) | 等待制作人单独批准。不得自动迁移真实照片，获准后仅由 Personal 执行。 | — |
| P1 | [F02 · #31](https://github.com/Takerukurusu/Takeru-Monogatari/issues/31) | Muse · 复验依赖、旧修复保护和反向恢复。 docs/development/F02.md | — |
| P1 | [F03 · #32](https://github.com/Takerukurusu/Takeru-Monogatari/issues/32) | Muse · 复验断线、保护恢复及五万条虚构历史。 docs/development/F03.md | — |
| P1 | [F04 · #33](https://github.com/Takerukurusu/Takeru-Monogatari/issues/33) | Muse · 复验 E 接口，运行 smoke.py 验证三语及键盘。 docs/development/F04.md | — |
| P1 | [G01 · #34](https://github.com/Takerukurusu/Takeru-Monogatari/issues/34) | Muse · 仅切换关联后关闭、下滑、离开、核对与撤销。 docs/development/G01.md | — |
| P1 | [G02 · #35](https://github.com/Takerukurusu/Takeru-Monogatari/issues/35) | Muse · 在隔离 iPhone 上检查软键盘、旋转、缩放与关闭重开。模拟视口已测，真机待验。 docs/development/G02.md | — |
| P1 | [G07 · #36](https://github.com/Takerukurusu/Takeru-Monogatari/issues/36) | Muse · 原基线用 ui.patch，A 后仅用 after-a.patch。核对相邻加满与缺失升数。 docs/development/G07.md | — |
| P1 | [G08 · #37](https://github.com/Takerukurusu/Takeru-Monogatari/issues/37) | Muse · 复核 23 字段与三种显示模式，实测读屏及冲突选择。 docs/development/G08.md | — |
| P2 | [V26-E · #29](https://github.com/Takerukurusu/Takeru-Monogatari/issues/29) | 仅实验室包通过。保留隔离，接入正式页面须另行取得制作人批准。 | — |

*自动生成 / Generated / 自動生成 — TEAM_STATE.json · tools/team.py render*
