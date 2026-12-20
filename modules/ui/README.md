# M01 独立 UI 组件库 v0.2.0-alpha

此库只包含可复用组件，不是站点、游戏主界面或部署产物。原生 DOM + CSS，无第三方依赖。所有数据、事件处理由调用方注入。

## 使用

宿主自行加载 tokens.css 和 components.css（按顺序），将组件挂载至 class="tm6-scope" 容器。

```js
import { createUI } from './modules/ui/index.mjs';
const ui = createUI(document);
const panel = ui.panel({ title: '模拟信息', content: '完全虚构的数据' });
panel.append(ui.button({ label: '确认', onClick: () => {} }));
// 宿主自行挂载 panel，不访问真实数据。
```

| 接口 | 作用 |
|---|---|
| button({label,variant,disabled,onClick}) | 原生按钮；primary / secondary / danger |
| panel({title,content}) | 面板；内容为文字或调用方的 DOM 节点 |
| card({title,value,description}) | 信息卡；值以字符串传入 |
| status({label,tone}) | 状态标签；neutral / success / warning / danger，必须提供文本 |
| navigation({label,items,selected,onSelect}) | 返回 element、setSelected(id)、getSelected()；选择状态只存在内存 |
| dialog({title,message,confirmLabel,cancelLabel,onConfirm,onCancel}) | 返回 element、open()、close()；挂载后调用；原生 modal、Escape 取消、关闭后恢复焦点 |

- 不使用 innerHTML、模板插值注入 HTML、远程字体、网络、存储或业务数据。
- 所有样式限定于 .tm6-scope；调用方处理业务行为。
- 组件自带可访问标签、按钮语义、可见焦点、文本状态与小屏换行。
- 正式技术栈未知，后续以授权源码决定最终 React/Vue/原生适配方式。
- 用户提供的正式入口加载时提示存档不可读，立即停止检查；不点击重新连接、不操作存档。实际站点的视觉样式未验证，使用 M00 暂定设计变量。待脱敏截图再校准。
