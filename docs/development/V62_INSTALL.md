# 《猛物語》6.2 实装包（给 Personal，制作人 2026-12-22 批准：先补资产、UI库可弃一次删、今天实装）

顺序：①补资产进 main → ②删 UI 脚手架 → ③全量门禁 → ④差异发布 → ⑤回执。不要整树覆盖正式工程，不动 SAVE SLOT 001，费用 0，回退 6.1。

基线：GitHub main @ 12303ae0（PR #111 已合并；171/171、tsc 0、eslint 0 errors/15 warnings、build PASS，本地隔离虚构数据）。交接入口 docs/development/V62_RELEASE_HANDOVER.md。

## ① 补 45 个二进制资产进 main（完整克隆执行）
main 的 sites-v23/public 只有 8 个文本文件，缺 45 个二进制（20,035,393 B；引用 29 个 11.03MiB，未引用 16 个 8.07MiB）。来源分支 muse/v62-history @ 960229f6（补完前勿删）。

```bash
git clone https://github.com/Takerukurusu/Takeru-Monogatari.git
cd Takeru-Monogatari
git fetch origin main muse/v62-history
git checkout main && git pull --ff-only origin main
git checkout 960229f6 -- sites-v23/public/action.webp sites-v23/public/board-l.webp sites-v23/public/board.webp sites-v23/public/cats.webp sites-v23/public/closet.webp sites-v23/public/crouch.webp sites-v23/public/dawn.webp sites-v23/public/day.webp sites-v23/public/dusk.webp sites-v23/public/gallery.webp sites-v23/public/kurusu.png sites-v23/public/left.webp sites-v23/public/midnight.webp sites-v23/public/motuan.webp sites-v23/public/mou192.png sites-v23/public/mou512.png sites-v23/public/narita.webp sites-v23/public/park.webp sites-v23/public/pet.webp sites-v23/public/ride.webp sites-v23/public/rider.webp sites-v23/public/rourou.webp sites-v23/public/seasons.webp sites-v23/public/stride.webp sites-v23/public/sun.webp sites-v23/public/sunset.webp sites-v23/public/takeru-1024.png sites-v23/public/takeru-180.png sites-v23/public/takeru-192.png sites-v23/public/takeru-512.png sites-v23/public/takeru-gatari-1024.png sites-v23/public/takeru-gatari-180.png sites-v23/public/takeru-gatari-192.png sites-v23/public/takeru-gatari-512.png sites-v23/public/takeru-monogatari-1024.png sites-v23/public/takeru-monogatari-180.png sites-v23/public/takeru-monogatari-192.png sites-v23/public/takeru-monogatari-512.png sites-v23/public/takeru-title.webp sites-v23/public/takeru.webp sites-v23/public/touch.png sites-v23/public/tunic-flap.webp sites-v23/public/tunic.webp sites-v23/public/v161s.jpg sites-v23/public/workshop.webp
git diff --cached --stat   # 应 45 files
ls sites-v23/public | wc -l  # 应 53
```
注意：v161s.jpg 待制作人复核公开范围，如制作人未确认先剔除该件；gatari 四件与 monogatari 四件同 blob 重复（2.35MB），可同批删 gatari 四件。base64 音乐两 txt 可同批换真 mp3/webp 并改 music-logic.ts 常量（净省约0.80MB），非必须。

## ② 删 UI 脚手架（制作人已确认可弃，一次 git rm）
删 64 文件：sites-v23/components/ui/ 61 个 + hooks/use-mobile.ts + lib/utils.ts + components.json；components/connector-error.tsx 的 ui Button 改原生 <a> 保留契约；package.json 删 19 依赖（@base-ui/react @shadcn/react class-variance-authority clsx cmdk embla-carousel-react input-otp next-themes radix-ui react-day-picker react-hook-form @hookform/resolvers react-resizable-panels recharts sonner tailwind-merge vaul date-fns tw-animate-css），deps 24→6，lock 504→385KB。本地已验 eslint 0/15、tsc、门禁36/36、build PASS。img→Image 转换版不合并（+46KB 无收益），保留15 warnings。
同批可选：tailwind/postcss 未使用可删（本地验 CSS 逐字节相同）；examples/d1 零引用可删；scripts/install-pnpm 待你确认平台契约后定。

## ③ 门禁（完整副本）
TZ=Asia/Tokyo node --import ./tools/ts-resolve-hook.mjs --test tools/test_*.mjs；tsc；eslint；build；核对图片无404、版本号6.2。CI 激活：git mv .github/ci-workflow.pending.yml .github/workflows/ci.yml。

## ④ 发布
只把 6.2 差异应用正式工程：十展望+夜行成田音乐+版本号6.2+lint修复。保留 URL/权限/D1/R2/MCP，不带 mock DB/BUCKET，不动 SAVE SLOT 001。Dependabot #108 框架跳版发布前不合。

## ⑤ 回执
版本、测试、资产45件核对、UI删除核对、回退6.1、SAVE SLOT 001未动。真机项（音乐循环/键盘/读屏/车辆照片）发布后制作人验，未验不标通过。
