# 模块面板真实数据适配层 / Module adapter

自主研发定时轮（2026-12-21 18:52 JST 触发）。V28 已发布、主线同日推进到
N08；清单剩余项之一是「模块面板接真实存档数据」。面板
`sites-v23/app/modules.tsx` 只在有真实 `data` prop 时渲染，但此前没有任何
代码把游戏真实记录映射成 `ModuleData`，直接接 `page.tsx` 只能靠猜字段。
本轮先把这一层做实、测透，接线只剩两行。

## 内容（独立分支 `muse/module-adapter`）

- `sites-v23/app/module-adapter.ts`（新增，纯只读函数）：
  - `moduleData(all, log, lastBackupAt?)`：`Task[] + EventRow[] -> ModuleData | undefined`。
  - 里程：`nowKm = bike(all).km`，`lastKm = bike(all).oil`，面板的
    `lastKm + 1500 - nowKm` 与 `bike().remain` 一致。
  - 支出：`section 10 / kind 7`（支出；kind 6 为收入，见 `life.tsx` 的
    `acct` 与 `funds().cashflow`）。归档行排除，仍关联的 `linked-` 行保留、
    `detached` 排除，与 `funds()` 口径一致；车库 section 7 费用不重复计入。
    非法日期与非有限金额忽略。
  - 完成日 `dates`：任务转入 `status 2` 的日子（section 0、kind ≠ 7），
    优先 `period`，否则事件 stamp 的东京日（与 `annualCompletions` 同口径）。
    已完成任务的后续编辑不延长连击；周期任务新周期再完成会再计一天。
  - `lastBackupAt`：存档没有备份时间字段，默认 `null`（面板显示「未记录」），
    只有调用方传入真实快照时间才显示；绝不用审计 sync-check 时间冒充。
  - `log` 为空（未加载/无真实事件）返回 `undefined`，面板保持隐藏，
    不显示仅种子数据算出的数字。
- `tools/test_module_adapter.mjs` + `tools/ts-resolve-hook.mjs`：
  虚构数据测试 5 项；hook 仅让纯 Node 能跑应用的无扩展名导入，构建不受影响。

## 验证（本地隔离、虚构数据，非正式环境）

```sh
node --import ./tools/ts-resolve-hook.mjs --test tools/test_module_adapter.mjs
# 5/5 通过：空 log 隐藏、里程/换油基线、支出口径、完成日东京日与周期、备份不造假
tsc --noEmit --strict（adapter + data.ts + 与两版 modules 一致的 ModuleData 类型桩）
# 通过
```

## 接线（下一步，需制作人批准合并后）

在 `page.tsx` 真实数据加载成功处：

```tsx
import { ModulePanel } from "./modules"
import { moduleData } from "./module-adapter"
// all / log 为加载成功后的真实记录；未加载时 moduleData 返回 undefined，面板不渲染
<ModulePanel data={moduleData(all, log)} />
```

与 `muse/n06-tokyo-panel`（Issue #56，东京月界面板逻辑）无文件重叠、
类型兼容，可任意顺序合并。未合并、未发布、未碰正式站点与真实存档
SAVE SLOT 001，费用 0。合并等制作人批准，发布由 Personal 执行。
完整树 tsc/eslint/build 与真机/读屏仍待冻结前复验。无界面变化，无截图。
