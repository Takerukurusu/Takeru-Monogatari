# 构建与依赖

《猛物語》6.0 · Takeru Gatari  ·  Sites v23  ·  Git `8835fd04f94b3c52408b593b3cc01119467d6241`

package.json 的脚手架版本 0.1.0 与应用产品版本、Sites 发布序号分开。Node 要求 >=22.13.0。本次核验环境为 Node 24.24.0、npm 11.21.3。锁文件格式 3，除根外有 893 条安装路径记录，含嵌套和平台可选项，非去重数量。resolved 的主机为 registry.npmjs.org。ZIP 不含 node_modules、平台运行时或下载缓存。精确传递依赖及 integrity 见原锁文件。

## npm 脚本

| 脚本 | 命令 |
|---|---|
| install:ci | `node scripts/install-ci.mjs` |
| dev | `node scripts/run-framework.mjs dev` |
| build | `node scripts/run-framework.mjs build` |
| start | `node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js dev --config dist/server/wrangler.json --local --persist-to .wrangler/state --ip 127.0.0.1 --inspector-port 0` |
| lint | `eslint . --ignore-pattern dist --ignore-pattern .next` |
| db:generate | `drizzle-kit generate` |

## 直接依赖

| 分组 | 包 | 声明 | 锁定 |
|---|---|---|---|
| dependencies | @base-ui/react | ^1.7.0 | 1.7.0 |
| dependencies | @hookform/resolvers | ^5.7.1 | 5.7.1 |
| dependencies | @shadcn/react | ^0.3.0 | 0.3.0 |
| dependencies | class-variance-authority | 0.7.1 | 0.7.1 |
| dependencies | clsx | 2.1.1 | 2.1.1 |
| dependencies | cmdk | ^1.1.1 | 1.1.1 |
| dependencies | date-fns | ^4.4.0 | 4.4.0 |
| dependencies | drizzle-orm | 0.45.2 | 0.45.2 |
| dependencies | embla-carousel-react | ^8.6.0 | 8.6.0 |
| dependencies | input-otp | ^1.4.2 | 1.4.2 |
| dependencies | lucide-react | ^1.31.0 | 1.31.0 |
| dependencies | next | 16.3.4 | 16.3.4 |
| dependencies | next-themes | ^0.4.6 | 0.4.6 |
| dependencies | radix-ui | ^1.6.7 | 1.6.7 |
| dependencies | react | 19.2.6 | 19.2.6 |
| dependencies | react-day-picker | ^10.0.1 | 10.0.1 |
| dependencies | react-dom | 19.2.6 | 19.2.6 |
| dependencies | react-hook-form | ^7.85.0 | 7.85.0 |
| dependencies | react-resizable-panels | ^4.12.2 | 4.12.2 |
| dependencies | recharts | ^3.8.0 | 3.8.0 |
| dependencies | sonner | ^2.0.8 | 2.0.8 |
| dependencies | tailwind-merge | 3.6.0 | 3.6.0 |
| dependencies | vaul | ^1.1.2 | 1.1.2 |
| dependencies | zod | ^3.25.76 | 3.25.76 |
| devDependencies | @cloudflare/vite-plugin | 1.37.1 | 1.37.1 |
| devDependencies | @cloudflare/workers-types | 4.20260515.1 | 4.20260515.1 |
| devDependencies | @tailwindcss/postcss | 4.2.1 | 4.2.1 |
| devDependencies | @types/node | 22.19.19 | 22.19.19 |
| devDependencies | @types/react | 19.2.14 | 19.2.14 |
| devDependencies | @types/react-dom | 19.2.3 | 19.2.3 |
| devDependencies | @vitejs/plugin-react | 6.0.2 | 6.0.2 |
| devDependencies | @vitejs/plugin-rsc | 0.5.26 | 0.5.26 |
| devDependencies | drizzle-kit | 0.31.10 | 0.31.10 |
| devDependencies | eslint | 9.39.4 | 9.39.4 |
| devDependencies | eslint-config-next | 16.3.4 | 16.3.4 |
| devDependencies | json-rpc-2.0 | 1.7.1 | 1.7.1 |
| devDependencies | raw-body | 3.0.2 | 3.0.2 |
| devDependencies | react-server-dom-webpack | 19.2.6 | 19.2.6 |
| devDependencies | tailwindcss | 4.2.1 | 4.2.1 |
| devDependencies | tw-animate-css | ^1.4.0 | 1.4.0 |
| devDependencies | typescript | 5.9.3 | 5.9.3 |
| devDependencies | vinext | 1.0.0-beta.5 | 1.0.0-beta.5 |
| devDependencies | vite | 8.0.13 | 8.0.13 |
| devDependencies | wrangler | 4.92.0 | 4.92.0 |

## 构建边界

完整授权源树的准备顺序是 npm run install:ci、npm run build。npm run dev 走开发环境，npm start 使用 Wrangler 本地模式并持久化至 .wrangler/state。请先看交接报告中的隔离要求。缺文件的 Redacted 包不能直接执行完整流程，SQL 仅在临时空库验证。db:generate 用于生成迁移，导出时没有执行。仓库未见独立字体二进制，图标来自静态资源、React 组件和 lucide-react，书法图像不等于整套字体。
