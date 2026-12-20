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
- 正式界面采用 React。此处原生 DOM 实验只供行为与视觉比对，不直接接管正式界面。

## M01.1 · v0.2.1-alpha
依次加载 tokens.css、components.css、rpg.css，在同一容器添加 tm6-scope 和 tm6-rpg。保留旧接口。
- panel、card、button 自动使用主题。tm6-grid 容器放置 tile({icon,label,onClick})。
- icon(name) 支持 home/swords/bike/person/book/flag/calendar/star。
- dock({label,items,onSelect}) 要求五个 {id,label,icon}。置于滚动容器末尾，使用 sticky。tabs 同 navigation，允许水平滚动。
- experience({value,max}) 返回 element 与 update(value,max?)。profile({name,level,value,max,avatar}) 可传本地头像节点，默认像素人像。
- group({title,count,content}) 使用原生 details，content 传文字或可信节点。header({title,onBack,onAdd}) 缺少回调时按钮禁用。
- npm test 运行模拟 DOM 测试。另可在有 Playwright 和 Chromium 的环境运行 node tests/rpg-browser.cjs，CHROMIUM_PATH 可指定浏览器。
