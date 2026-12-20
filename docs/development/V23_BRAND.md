# 《猛物語》6.0 · Takeru Monogatari

## 简体中文

片头英文署名、辅助朗读、网页标题与描述、安装清单、MCP 服务显示名及新导出文件名前缀统一为 Takeru Monogatari。四种图标只改文件名，更新美术缓存名称。保留中文书法、印章、版本号、旧备份格式和游戏规则。

## English

Standardized the opening signature and accessible label, page title and description, install manifest, MCP server name and new export filenames on Takeru Monogatari. Renamed four icons and refreshed the art cache key. Original artwork, version, backup formats and game rules are unchanged.

## 日本語

オープニングの英字表記と読み上げ、ページのタイトルと説明、インストール情報、MCP サーバー名、書き出しファイル名を Takeru Monogatari に統一しました。アイコン4点のファイル名と画像キャッシュ名を更新しました。原画、バージョン、バックアップ形式、ゲームルールは変更していません。

## Personal workspace handoff · 个人端交接

Base GitHub caff7adb703654c73f1ec7bd62c082d438d516ac / Sites v23 (reported upstream 8835fd04f94b3c52408b593b3cc01119467d6241). Apply only the sites-v23/ delta with that prefix stripped. No deployment from GitHub.

- app/World.tsx, app/layout.tsx, app/mcp/route.ts, app/vault.tsx
- public/manifest.webmanifest, public/mou-sw.js
- public/takeru-gatari-{180,192,512,1024}.png → public/takeru-monogatari-{180,192,512,1024}.png (same bytes)

Run node tools/test_brand_v23.mjs from the private review checkout. Offline assertions passed with synthetic REV 42, simulated cache keys and four PNG headers. All referenced cache paths resolved. Estimated signature widths with a fallback bold font fit 320, 353, 390, 430 and 768 px. No live browser, platform build or device claim.

个人端先核对原站最新提交，漂移时逐文件三方比较。只应用上列增量，排除项目 ID 模板、绑定、报告和测试。保留原地址、访问权限、数据库、对象存储与 MCP 工具名。客户端旧安装图标可能继续缓存，核对旧路径兼容性。服务名变更须确认平台未依赖旧名。旧备份按内容识别，不批量重命名。禁止清空站点数据。

先在断开正式服务的环境构建，以虚构数据验收片头、跳过、窄屏、图标、离线阅读、旧备份识别与工具发现。不要为验收打开真实游戏或调用存档工具。全部通过后由本人决定是否发布到原站。失败时还原本次文件和图标路径，重新核对缓存，不回滚数据库或存档。
