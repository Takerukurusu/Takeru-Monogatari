# 猛物語 · Art views · 画面比較

独立的本地开发工具。请先按仓库说明准备 sites-v23 的依赖。以下命令在仓库根目录执行，仅在工具目录安装开发依赖。默认不运行云端截图任务。浏览器和依赖首次安装需要网络，截图时只允许本地虚构页面、地图和封面。

Local visual checks, separate from the app. Prepare the sites-v23 dependencies first. From the repository root run the commands below. Initial installation requires network access. The fixture intercepts every page request and uses only local files. Set CHROME_BIN to an existing Chromium executable to skip the browser download.

アプリとは別の開発用ツールです。sites-v23 の依存関係を準備し、リポジトリのルートで以下を実行します。既存の Chromium は CHROME_BIN で指定できます。撮影には架空データとローカルの地図、ジャケットだけを使用します。

```sh
npm --prefix tools/browser-lab ci --ignore-scripts
tools/browser-lab/node_modules/.bin/playwright install chromium webkit
BROWSER=webkit node tools/art-views/capture.cjs /tmp/takeru-webkit
node tools/art-views/capture.cjs /tmp/takeru-before
node tools/art-views/capture.cjs /tmp/takeru-after /tmp/takeru-before
```

每次生成 42 张图片。对比时保持相同的浏览器版本、操作系统和中日文字体。预期的美术变更需要人工确认。模拟时钟、天气、伙伴、导航及 Next 图片封装，不读取正式存档，不发起播放。第七张检查地图缩放。

42 PNGs per run. Compare on the same OS, browser and fonts. Exact byte differences fail the second command. Review intentional changes by eye. The clock, sky, companions, navigation and Next image wrapper are fixtures. No production saves or audio are accessed.

毎回42枚の PNG を出力します。同じ OS・ブラウザ・フォントで比較してください。意図した変更は目視で確認してください。実際のセーブや音源にはアクセスしません。

WebKit 在移动视口先用 elementFromPoint 核对地点中心，再以真实触摸事件点按。请在含地图触屏修复的隔离候选上跑联合验证。旧基线可能出现触摸命中、后续 click 丢失，保留失败记录，禁止强制点击。

For WebKit integration use a candidate with the map tap fix. Verify the center hit before sending a touchscreen tap. Older builds may lose the compatibility click. Do not force it.

WebKit は地図タップ修正を含む隔離候補で確認します。中心のヒット判定後にタッチ操作を行います。旧版でクリックが失われた場合は強制せず、失敗として記録します。
