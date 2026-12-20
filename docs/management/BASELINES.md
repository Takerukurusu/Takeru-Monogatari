# 《猛物語》6.0 · 版本与来源

|用途|版本|核对依据|
|---|---|---|
|原始交接|Sites v23|[caff7ad](https://github.com/Takerukurusu/Takeru-Monogatari/commit/caff7adb703654c73f1ec7bd62c082d438d516ac)，184 个源码文件，原分支保留|
|首次回传|英文名及新旧图标|[1c6c432](https://github.com/Takerukurusu/Takeru-Monogatari/commit/1c6c4321eb714a6d6309bf9324441176dad20040)，Personal 已接收|
|正式运行|Sites v24|Personal 回执，Sites 提交 `e1b2502bf451c3c301b21b3f1b4abbc0baab4bd0`。该提交不属于当前已核实的 GitHub 历史|
|开发中|[稳定性分支](https://github.com/Takerukurusu/Takeru-Monogatari/tree/integration/v24-stability)|以已验收的 GitHub 增量为起点，交付前与最新 Sites 树比对|

产品保持 6.0。GitHub 标签只追踪辅助研发。正式源文件目录沿用 sites-v23，不能用目录名判断线上版本。

## 辅助预发布
[查看全部预发布](https://github.com/Takerukurusu/Takeru-Monogatari/releases)

|标签名|对象|源码|
|---|---|---|
|lab-v0.1.0-alpha|M00|[3299633](https://github.com/Takerukurusu/Takeru-Monogatari/commit/3299633e0f85d7e4cda8c24a92e9dccae1540c62)|
|lab-v0.2.0-alpha|M01|[60a9ca9](https://github.com/Takerukurusu/Takeru-Monogatari/commit/60a9ca94c8e60ca3e120eb54cb251241c805434f)|
|lab-v0.2.1-alpha|M01.1 初版|[97d16a0](https://github.com/Takerukurusu/Takeru-Monogatari/commit/97d16a077eafb9f6f7ffbf98d9d23724d6103d63)|
|lab-v0.3.0-alpha|源码接收准备|[090585b](https://github.com/Takerukurusu/Takeru-Monogatari/commit/090585b0947c9bf0d4f7f1c120967874ad26c6b7)|

M01.1 初版早于五色校准。lab-v0.3.0-alpha 用于源码接收前的辅助工具与文档，提交以 GitHub 标签为准。此次变更前的回退基线为 7b6656a。

整合前主页 07c2a4f，辅助分支 0ea662b。回退先在独立分支复核差异，不重置共享历史。不涉及线上数据。
