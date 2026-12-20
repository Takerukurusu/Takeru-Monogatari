# 正式提交的文件目录

《猛物語》6.0 · Takeru Gatari  ·  Sites v23  ·  Git `8835fd04f94b3c52408b593b3cc01119467d6241`

路径相对于仓库根。下表列出全部 184 个受控文件，未纳入 Git 内部目录、依赖安装或运行时目录。完整私有包包含全部原路径，仅 .openai/hosting.json 清空项目 ID。下表最后一列仅描述脱敏包。分段文件只在 ZIP 的 `_handover/excerpts/原路径/L起-L止.txt` 下提供，行号从 1 起且包含两端。完整 ZIP 路径和散列见 EXPORT_MANIFEST.md。

## 目录职责

根目录包含包管理、TypeScript、Vite、Next、Drizzle、PostCSS、ESLint 和 UI 生成配置。README.md 是脚手架说明。隐藏目录 .openai 保存绑定声明。app 放置业务、布局和四组路由，components/ui 是组件库，components 下还有连接器错误组件。hooks 提供通用 Hook，lib 放置工具、连接器协议和请求上下文。worker 是边缘入口。db 是运行时 ORM 和表定义，drizzle 是 SQL 及迁移元数据。examples/d1 是示例，不能当正式表。scripts 负责安装、运行、环境和 Vite 插件，connector-preview 仅用于预览支持。vendor 内是样式和许可。public 提供图集、图标、背景、离线阅读器和 Web App Manifest。

| 原路径 | Git 模式 | 脱敏包交付 |
|---|---|---|
| `.gitignore` | 100644 | 原件 |
| `.npmrc` | 100644 | 原件 |
| `.openai/hosting.json` | 100644 | 正式项目绑定，提供空 ID 模板 |
| `README.md` | 100644 | 原件 |
| `app/Chronicle.tsx` | 100644 | 原文分段，排除原行 16 27-28 |
| `app/Emblem.tsx` | 100644 | 原件 |
| `app/Street.tsx` | 100644 | 原件 |
| `app/World.tsx` | 100644 | 原件 |
| `app/api/route.ts` | 100644 | 原件 |
| `app/chatgpt-auth.ts` | 100644 | 原件 |
| `app/collection.tsx` | 100644 | 原文分段，排除原行 29 32 34 38-39 42 48-49 55-57 |
| `app/data.ts` | 100644 | 原文分段，排除原行 6-27 32-43 45-91 94-99 110-112 117 152-153 156-157 169-171 185 192-193 197 |
| `app/garage.tsx` | 100644 | 原文分段，排除原行 6-18 25 36 38-41 |
| `app/globals.css` | 100644 | 原件 |
| `app/ja.ts` | 100644 | 日文历史任务及备注原文 |
| `app/language.ts` | 100644 | 原文分段，排除原行 8 |
| `app/layout.tsx` | 100644 | 原件 |
| `app/life.tsx` | 100644 | 原文分段，排除原行 21 45 52 63 79 |
| `app/mcp/route.ts` | 100644 | 原件 |
| `app/media/route.ts` | 100644 | 原件 |
| `app/page.tsx` | 100644 | 原文分段，排除原行 54 74 207-211 223 |
| `app/portable.ts` | 100644 | 原件 |
| `app/reconcile.ts` | 100644 | 原件 |
| `app/showcase.tsx` | 100644 | 原件 |
| `app/sky/route.ts` | 100644 | 原件 |
| `app/store.ts` | 100644 | 原件 |
| `app/vault.tsx` | 100644 | 原件 |
| `app/widgets.tsx` | 100644 | 原文分段，排除原行 25 |
| `cloudflare-env.d.ts` | 100644 | 原件 |
| `components.json` | 100644 | 原件 |
| `components/connector-error.tsx` | 100644 | 原件 |
| `components/ui/accordion.tsx` | 100644 | 原件 |
| `components/ui/alert-dialog.tsx` | 100644 | 原件 |
| `components/ui/alert.tsx` | 100644 | 原件 |
| `components/ui/aspect-ratio.tsx` | 100644 | 原件 |
| `components/ui/attachment.tsx` | 100644 | 原件 |
| `components/ui/avatar.tsx` | 100644 | 原件 |
| `components/ui/badge.tsx` | 100644 | 原件 |
| `components/ui/breadcrumb.tsx` | 100644 | 原件 |
| `components/ui/bubble.tsx` | 100644 | 原件 |
| `components/ui/button-group.tsx` | 100644 | 原件 |
| `components/ui/button.tsx` | 100644 | 原件 |
| `components/ui/calendar.tsx` | 100644 | 原件 |
| `components/ui/card.tsx` | 100644 | 原件 |
| `components/ui/carousel.tsx` | 100644 | 原件 |
| `components/ui/chart.tsx` | 100644 | 原件 |
| `components/ui/checkbox.tsx` | 100644 | 原件 |
| `components/ui/collapsible.tsx` | 100644 | 原件 |
| `components/ui/combobox.tsx` | 100644 | 原件 |
| `components/ui/command.tsx` | 100644 | 原件 |
| `components/ui/context-menu.tsx` | 100644 | 原件 |
| `components/ui/dialog.tsx` | 100644 | 原件 |
| `components/ui/direction.tsx` | 100644 | 原件 |
| `components/ui/drawer.tsx` | 100644 | 原件 |
| `components/ui/dropdown-menu.tsx` | 100644 | 原件 |
| `components/ui/empty.tsx` | 100644 | 原件 |
| `components/ui/field.tsx` | 100644 | 原件 |
| `components/ui/form.tsx` | 100644 | 原件 |
| `components/ui/hover-card.tsx` | 100644 | 原件 |
| `components/ui/input-group.tsx` | 100644 | 原件 |
| `components/ui/input-otp.tsx` | 100644 | 原件 |
| `components/ui/input.tsx` | 100644 | 原件 |
| `components/ui/item.tsx` | 100644 | 原件 |
| `components/ui/kbd.tsx` | 100644 | 原件 |
| `components/ui/label.tsx` | 100644 | 原件 |
| `components/ui/marker.tsx` | 100644 | 原件 |
| `components/ui/menubar.tsx` | 100644 | 原件 |
| `components/ui/message-scroller.tsx` | 100644 | 原件 |
| `components/ui/message.tsx` | 100644 | 原件 |
| `components/ui/native-select.tsx` | 100644 | 原件 |
| `components/ui/navigation-menu.tsx` | 100644 | 原件 |
| `components/ui/pagination.tsx` | 100644 | 原件 |
| `components/ui/popover.tsx` | 100644 | 原件 |
| `components/ui/progress.tsx` | 100644 | 原件 |
| `components/ui/radio-group.tsx` | 100644 | 原件 |
| `components/ui/resizable.tsx` | 100644 | 原件 |
| `components/ui/scroll-area.tsx` | 100644 | 原件 |
| `components/ui/select.tsx` | 100644 | 原件 |
| `components/ui/separator.tsx` | 100644 | 原件 |
| `components/ui/sheet.tsx` | 100644 | 原件 |
| `components/ui/sidebar.tsx` | 100644 | 原件 |
| `components/ui/skeleton.tsx` | 100644 | 原件 |
| `components/ui/slider.tsx` | 100644 | 原件 |
| `components/ui/sonner.tsx` | 100644 | 原件 |
| `components/ui/spinner.tsx` | 100644 | 原件 |
| `components/ui/switch.tsx` | 100644 | 原件 |
| `components/ui/table.tsx` | 100644 | 原件 |
| `components/ui/tabs.tsx` | 100644 | 原件 |
| `components/ui/textarea.tsx` | 100644 | 原件 |
| `components/ui/toggle-group.tsx` | 100644 | 原件 |
| `components/ui/toggle.tsx` | 100644 | 原件 |
| `components/ui/tooltip.tsx` | 100644 | 原件 |
| `db/index.ts` | 100644 | 原件 |
| `db/schema.ts` | 100644 | 原件 |
| `drizzle.config.ts` | 100644 | 原件 |
| `drizzle/0000_sparkling_amphibian.sql` | 100644 | 原件 |
| `drizzle/0001_thick_sumo.sql` | 100644 | 原件 |
| `drizzle/meta/0000_snapshot.json` | 100644 | 原件 |
| `drizzle/meta/0001_snapshot.json` | 100644 | 原件 |
| `drizzle/meta/_journal.json` | 100644 | 原件 |
| `eslint.config.mjs` | 100644 | 原件 |
| `examples/d1/app/api/notes/route.ts` | 100644 | 原件 |
| `examples/d1/db/schema.ts` | 100644 | 原件 |
| `hooks/use-mobile.ts` | 100644 | 原件 |
| `lib/connector-context.ts` | 100644 | 原件 |
| `lib/connector-contract.mts` | 100644 | 原件 |
| `lib/connector-errors.mts` | 100644 | 原件 |
| `lib/connector-preview.d.ts` | 100644 | 原件 |
| `lib/connectors.ts` | 100644 | 原件 |
| `lib/utils.ts` | 100644 | 原件 |
| `next.config.ts` | 100644 | 原件 |
| `package-lock.json` | 100644 | 原件 |
| `package.json` | 100644 | 原件 |
| `postcss.config.mjs` | 100644 | 原件 |
| `public/action.webp` | 100644 | 原件 |
| `public/asanoha.svg` | 100644 | 原件 |
| `public/board-l.webp` | 100644 | 原件 |
| `public/board.webp` | 100644 | 原件 |
| `public/cats.webp` | 100644 | 原件 |
| `public/closet.webp` | 100644 | 原件 |
| `public/crest.svg` | 100644 | 原件 |
| `public/crouch.webp` | 100644 | 原件 |
| `public/dawn.webp` | 100644 | 原件 |
| `public/day.webp` | 100644 | 原件 |
| `public/dusk.webp` | 100644 | 原件 |
| `public/gallery.webp` | 100644 | 原件 |
| `public/kurusu.png` | 100644 | 原件 |
| `public/left.webp` | 100644 | 原件 |
| `public/manifest.webmanifest` | 100644 | 原件 |
| `public/midnight.webp` | 100644 | 原件 |
| `public/motuan.webp` | 100644 | 原件 |
| `public/mou-sw.js` | 100644 | 原件 |
| `public/mou192.png` | 100644 | 原件 |
| `public/mou512.png` | 100644 | 原件 |
| `public/narita.webp` | 100644 | 原件 |
| `public/park.webp` | 100644 | 原件 |
| `public/pet.webp` | 100644 | 原件 |
| `public/reader.html` | 100644 | 原件 |
| `public/reader.js` | 100644 | 原件 |
| `public/ride.webp` | 100644 | 原件 |
| `public/rider.webp` | 100644 | 原件 |
| `public/rourou.webp` | 100644 | 原件 |
| `public/seasons.webp` | 100644 | 原件 |
| `public/stride.webp` | 100644 | 原件 |
| `public/sun.webp` | 100644 | 原件 |
| `public/sunset.webp` | 100644 | 原件 |
| `public/takeru-1024.png` | 100644 | 原件 |
| `public/takeru-180.png` | 100644 | 原件 |
| `public/takeru-192.png` | 100644 | 原件 |
| `public/takeru-512.png` | 100644 | 原件 |
| `public/takeru-gatari-1024.png` | 100644 | 原件 |
| `public/takeru-gatari-180.png` | 100644 | 原件 |
| `public/takeru-gatari-192.png` | 100644 | 原件 |
| `public/takeru-gatari-512.png` | 100644 | 原件 |
| `public/takeru-title.webp` | 100644 | 原件 |
| `public/takeru.webp` | 100644 | 原件 |
| `public/touch.png` | 100644 | 原件 |
| `public/tunic-flap.webp` | 100644 | 原件 |
| `public/tunic.webp` | 100644 | 原件 |
| `public/v161s.jpg` | 100644 | 实车照片，按私人原片处理 |
| `public/workshop.webp` | 100644 | 原件 |
| `scripts/build-verified.sh` | 100755 | 原件 |
| `scripts/connector-preview/connector-preview-session.mjs` | 100644 | 原件 |
| `scripts/connector-preview/host-binding.mjs` | 100644 | 原件 |
| `scripts/connector-preview/protocol.mjs` | 100644 | 原件 |
| `scripts/connector-preview/worker.mjs` | 100644 | 原件 |
| `scripts/execution-profile.mjs` | 100644 | 原件 |
| `scripts/install-ci.mjs` | 100644 | 原件 |
| `scripts/install-ci.sh` | 100755 | 原件 |
| `scripts/install-pnpm.sh` | 100755 | 原件 |
| `scripts/npm-install.mjs` | 100644 | 原件 |
| `scripts/pnpm-install.mjs` | 100644 | 原件 |
| `scripts/run-framework.mjs` | 100644 | 原件 |
| `scripts/sites-env.mjs` | 100644 | 原件 |
| `scripts/sites-env.sh` | 100755 | 原件 |
| `scripts/tool-environment.mjs` | 100644 | 原件 |
| `scripts/vite/connector-preview-plugin.mjs` | 100644 | 原件 |
| `scripts/vite/sites-vite-plugin.LICENSE` | 100644 | 原件 |
| `scripts/vite/sites-vite-plugin.ts` | 100644 | 原件 |
| `tsconfig.json` | 100644 | 原件 |
| `vendor/shadcn-tailwind-4.13.0.LICENSE.md` | 100644 | 原件 |
| `vendor/shadcn-tailwind-4.13.0.css` | 100644 | 原件 |
| `vite.config.ts` | 100644 | 原件 |
| `worker/index.ts` | 100644 | 原件 |
