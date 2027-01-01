# 6.8 character rig and modular wardrobe architecture audit

Baseline: public `main` `6e7f2a69058a9f50f9b720a916eae0bdb870e002`.  
Author: Grok. Isolated R&D only. No production runtime change, no new public art, no deploy.

This audit treats comments, private candidate notes, and the producer brief as inputs. Conclusions below come from public runtime source, public atlases, and pixel measurements on this baseline.

## 中文摘要

公开主线的角色不是骨骼分层，而是「整套服装 × 方向」的烘焙图集。步行 Pixi 用一张全身 Sprite，左向靠 `scale.x` 镜像；骑行时隐藏主角，改画已烘焙男骑手的车辆图。因此颈、肩、腰、重复手臂、裤腰、帽缝、丝袜/肤色、鞋型、骑行手部和镜像错误，都无法在关节层修复，只能改烘焙像素或改架构。推荐：保留现有 PixiJS，自研轻量插槽/锚点合成；不要引入需付费且订阅失效即不可用的 Spine/`pixi-spine`。DragonBones 运行为 MIT，可作对照，但像素锁定角色不宜网格变形。原型在 `labs/grok-68-rig/`，占位图形，不接入生产。预设 ID 0–9 与现有存档字段保持可映射。RELEASE HOLD。

## 1. How characters and outfits are composed today

Public 6.7/6.8-dev `main` has two actor pipelines. Neither has a skeleton, garment slots, or shared joint anchors.

### 1.1 Pixi walk scenes (primary outdoor path)

`sites-v23/app/page.tsx` computes `suit=outfit(opts.wear, month)` and passes it to `SceneWalker`.  
`walk-scene-runtime.ts` loads `walker-art-catalog.json` entry `heroes[suit]`, one flattened atlas per direction group `front|rear|side`.

Evidence:

- Catalog lookup: `walk-scene-runtime.ts` line 33, `heroArt=art.heroes[String(opt.suit)]`.
- Left/right share one side atlas: line 71, `direction=(f)=>f==="left"||f==="right"?"side":f`.
- One sprite, foot anchor from catalog: line 93, `sprite.anchor.set(state.anchor[0],state.anchor[1])`.
- Left facing is a negative X scale: line 93, `sprite.scale.set(f==="left"?-k:k,k)`.
- Riding hides the walker: line 99, `hero.visible=mode!=="ride"`.
- Side ride draws `vehicle-v66/side-v9-master.webp` via `drawSide`: lines 100–101.
- Front/rear ride uses `front-rear-v6-alpha-v2.png` frames: line 102.

The catalog stores whole-body cells, for example outfit 0 front `hero-outfit0-front-passing-v2-integrated.webp` cell 320×512, and outfit 9 side walk `original-walk-facefix.webp` cell 512×512, 6 frames (`walker-art-catalog.json` lines 1075–1210).

### 1.2 Street CSS sprites (legacy / public fixture path)

`Street.tsx` draws `dress()` / passing / helmet / emote atlases as CSS backgrounds. Left walk is pose 4 plus CSS mirror:

- `globals.css` line 150: `.streetStage .actors.pose4 .walker{transform:scaleX(-1)}`
- `globals.css` line 155: `.streetStage.reverseBay{transform:scaleX(-1)}`
- Riding hides actors: line 169 `.streetStage.boardReady:is(.trip2,.trip3) .actors{visibility:hidden}`

Companion ride art has distinct left and right files, then still sets `flip:side==="left"` (`companion-ride-art.ts` lines 5–11). CSS applies `.rideRigFlip{transform:scaleX(-1)}` (`globals.css` line 637). Pixel compare of the two ride files after resizing the mirrored right image against the left image differs on 53.7% of sampled pixels, so they are not a mirror pair. Flipping the already left-facing file is an independent direction bug.

### 1.3 Wardrobe and saves

`World.tsx` `outfit()` maps seasonal ID 8 onto presets 5/6/7/1. Riding forces `RIDING_OUTFIT=4` on the Street path. Open PR #266 (`muse/68-wardrobe-foundation`, head `7e618eb79a37abcdf1cf6ce35fee7b29a05ad1b7`) only locks IDs 0–9 and UI fallback. It does not add slots. This R&D does not edit that branch.

`page.tsx` line 247 loads `localStorage.mou5` with `{...def,...JSON.parse(...)}` and does not normalize `wear` before `outfit()`.

## 2. Root cause table for the 11 reported issues

Public `main` cannot express joints. Most of the 11 reports are therefore either (a) baked into flattened atlases, or (b) created by runtime mirroring / ride substitution. Private 6.8 mix candidates try to cut flattened art into layers; that path recreates the same class of seam errors. Pixel samples below are from public atlases on this baseline.

| # | Report | What public main actually does | Root cause | Evidence |
|---|---|---|---|---|
| 1 | Neck / head-body joint broken | One flattened sprite; neck is painted pixels, not a joint | No neck anchor; any later cut/composite of head vs body has no shared attach point | `walk-scene-runtime.ts:93` one sprite. Outfit 0/9 neck bands have no fully empty row, so current baked 6.7 walk art is continuous; the architecture still cannot keep a neck joint once layers split |
| 2 | Shoulder and waist joins unnatural | Same flattened cell | No shoulder/waist anchors; garments cannot follow the body | Catalog cells are whole-body; no slot offsets |
| 3 | Duplicated arms, overlapping layers | Public walk draws one body sprite, so duplicate arms are not a Pixi layer bug on main | Flattened art can still contain painted extra limbs; a future mix that keeps both body arms and garment arms will duplicate them | `Street.tsx:185` one `heroSprite`. Private mix notes already record a leftover hand in a lower layer; public main has no arm slot to prevent that class of error |
| 4 | Pants waist vs top mismatch | Top and pants are the same baked outfit | No shared waist line across independent garments | `World.tsx:87-91` `dress()` selects a whole outfit cell |
| 5 | Hat seams, white edge halos | Hats/helmets are baked or swapped as whole-outfit helmet walk pairs | No hat slot; cutout AA plus leftover RGB in transparent texels | `outfit-motion.ts:6-8` helmet pair is a full sprite. Outfit 9 side idle: 13 near-white fringe pixels next to transparency. Transparent texels still store non-zero RGB, e.g. `original-walk-facefix.webp` `(400,200)=(22,13,25,0)` |
| 6 | Black tights colour/material inconsistent | Tights are painted into each female frame | No shared tights palette | Outfit 9 front walk frames average RGB ≈ `(76.7,51.9,44.7)` / `(69.5,47.8,41.4)` / `(70.2,48.8,43.4)`. Rear idle ≈ `(81.9,59.0,53.0)`. Side walk oscillates ≈ `68` vs `61` red. These are brown-sheer values, not one black ramp |
| 7 | Bare-leg skin ≠ face skin | Public outfit 9 walk currently uses tights, not bare legs | Face, hands, and legs are independently painted; no palette index | Outfit 9 front idle face ≈ `(234.3,192.6,178.8)`, hands ≈ `(231.2,192.5,177.3)`. Close on this atlas. Bare-leg unification is still unenforceable without a shared ramp. Private hosiery notes keep bare vs sheer as separate unfinished materials |
| 8 | CL heels front/side/back inconsistent | Public outfit 9 walk/idle use loafers, not CL So Kate 120 | Public main has no CL heel slot. Direction-specific shoe shapes cannot be mirrored | Visual inspection of `hero-outfit9-front-passing-v3-integrated.webp` and `original-*-facefix.webp`: loafers. Private approval ledger records CL V7 stand poses locked and mirrored/regenerated ride poses rejected |
| 9 | Heel/instep/arch glitches while walking | Foot pixels are baked per frame | No heel/instep/arch anchors; walk frames can drift | `outfit-motion.ts:15-23` only stores per-outfit ground-gap percentages, not foot joints |
| 10 | Hands not on motorcycle handlebars | Walk ride hides the selected hero and shows a baked male rider already gripping the bars. Street ride uses a baked rider+bike image | There is no hand IK. Selected outfit, female body, and CL shoes are discarded while riding. Handlebar contact exists only inside baked ride art | `walk-scene-runtime.ts:99` hides hero. Side master and front/rear ride frames contain a male helmet rider with hands on the bars. `#257` asks to keep the selected outfit under a mandatory helmet; public ride does not |
| 11 | Mirroring flips clothing/vehicle/accessory direction | Left walk mirrors the right-facing atlas. Street left walk and reverse bays also `scaleX(-1)`. Companion ride flips an already left-facing asset | Runtime assumes symmetry. Outfit 0 side atlas has a chest badge at x≈299/512; mirroring moves it to the other chest. Vehicle side art is authored left and right separately because the yellow damper is one-sided; walkers do not get the same treatment | `walk-scene-runtime.ts:93`; `globals.css:150,155,637`; `companion-ride-art.ts:11`. Producer already rejected mechanical CL ride mirroring in the private ledger |

Public 6.7 baked walk art can look locally continuous at the neck. That does not make the flattened pipeline able to support modular clothes. The long-standing joint/seam reports match a compositor/cutout architecture sitting on flattened masters, which is what the private 6.8 candidate has been attempting.

## 3. Options compared

Constraints: zero new fee; no dependency that stops working when a subscription ends; keep Next+React+PixiJS; public asset ratchet 63,529,427 B; hard ceiling 200 MB; iPhone Safari/PWA; do not redraw approved proportions.

| Option | Licence / fee | Bundle | Memory / perf | Migration risk | Fit |
|---|---|---|---|---|---|
| Keep flattened outfit atlases | Already shipped | Combinatorial if mix-and-match is baked: slots × 4 dirs × frames | One texture per outfit/dir; current walker-art folder is 61 files, 155.78 MiB if all decoded as RGBA | Low for 6.7 looks; cannot meet modular wardrobe | Insufficient |
| Pre-bake every legal combo | Same | Explodes with tops × pants × shoes × hosiery × dirs × frames; will fight the 63.5 MB ratchet | Decode cost grows with combos | High asset churn | Reject |
| Spine + `pixi-spine` / `@esotericsoftware/spine-pixi-v8` | Spine Runtimes Licence; editor paid (Essential/Professional/Enterprise). Not MIT. Runtime use requires a Spine editor licence | Runtime JS plus skeleton data | Fine at this sprite count | Paid; licence terms can block redistribution | Reject |
| DragonBones Pixi runtime | MIT (`DragonBonesJS` LICENSE). Official Pixi 8 runtime exists | Extra runtime, roughly hundreds of KB class, not measured in this repo because it is not added | Mesh/FFD can warp pixel edges; 60 FPS still plausible for 1–2 actors | Authoring tool + new data format; private candidate already piloted rigid shoe use and still held leg layers | Optional later, not first |
| Hand-rolled Pixi slot/anchor compositor | Project code + existing MIT PixiJS 8.24.0 | Small; prototype source is local only | Layers = draw calls; 6 slots × 1 actor is cheap vs current full-atlas decode | Needs new layered masters from 拾音; can keep preset IDs as default slot maps | **Recommend** |
| Palette-indexed recolour / shader tint | WebGL in existing Pixi; no new lib | Tiny | One skin ramp + one tights ramp | Must not recolour approved garments without producer OK; use for skin/tights unification only | Include |
| Garment masks / region clipping | Pixi masks already used for scene occluders | Tiny | Extra mask pass | Useful at waist/hat/shoe overlaps | Include |
| Hand IK / handlebar anchors | Project code | Tiny | Two point snaps | Needs authored ride poses + bar points per direction; mirroring banned for asymmetric vehicles | Include |

DragonBones remains licence-safe. It is not the first runtime choice: approved pixel art is locked, and mesh deformation is the wrong default. A rigid slot compositor can later export from DragonBones if 拾音 wants that authoring tool.

## 4. Recommendation

Adopt a **hand-rolled Pixi slot compositor**:

1. One body master per direction, with named anchors: neck, shoulders, waist, hip, hands, ankles, heels, insteps, arches.
2. Garment slots: body, top, pants, hat, shoes, hosiery. Same clock and direction as the body.
3. Draw order + region masks at neck, waist, hat brim, shoe mouth.
4. Four authored directions. Mirror only if `asymmetric=false`. Badges, bags, vehicle dampers, CL shoes, and ride poses stay unmirrored.
5. Ride: keep the selected layered actor; snap `handL/handR` to authored handlebar points; do not hide the hero and swap in a baked male rider.
6. Skin and tights: shared palette ramps. Do not repaint approved cloth colours.
7. Saves: keep `wear` IDs 0–9. Map each preset to a default slot tuple. Add optional slot fields later; unknown/missing slots fall back to the preset map. Do not rewrite SAVE SLOT 001 in this R&D.

Do not add Spine. Do not bake slot × direction × frame atlases. Do not raise the public ratchet without reclaiming bytes.

## 5. Migration plan (preset IDs and saves)

1. Land this isolated prototype and audit. No production import.
2. 拾音 authors layered masters for two sample outfits only, matching locked proportions. Private handoff; public repo gets approved derivatives only after reclaiming equal bytes.
3. Add a runtime flag, default off, that draws the compositor beside the current flattened walker.
4. Preset map example: ID 0 → tunic/slacks/loafers; ID 9 → sailor top/skirt/tights/loafers. Riding helmet is a hat slot overlay, not a forced outfit 4 body swap.
5. `wear` remains the compatibility key. New slot keys are additive. Corrupt `wear` falls back to seasonal 8, matching #266 intent, on both UI and render paths.
6. Cross-review, WebKit, producer iPhone. RELEASE HOLD until then.

## 6. Isolated prototype

Path: `labs/grok-68-rig/`. Placeholder rectangles only.

Implemented: body master + anchors; slots body/top/pants/hat/shoes/hosiery; 4-frame walk in 4 directions; asymmetry-aware mirror; handlebar hand snap; skin/tights palette keys.

Tests: `tools/test_grok_68_rig.mjs` (also invoked from `labs/tests/grok-68-rig.test.mjs`).

The first prototype suite reported 16/16, but several of those checks were invalid: `shoulderErrorPx`, `waistErrorPx`, `duplicateArmPixels`, `heelSlipPx`, `instepSlipPx` and `archSlipPx` were hardcoded to 0; `pantsWaistY` and `topHemY` were both copied from the same joint; `snapHandsToHandlebars` wrote the hand joints onto the bars and then measured a guaranteed 0; `unifyPalette` ignored its input and returned the same skin twice; badge side was a pose flag, not a pixel sample.

The replacement suite renders layered RGBA buffers and measures seams, offsets, duplicate-arm mass, hand-to-bar distance and shoe-to-ground contact. Tolerances live in `labs/grok-68-rig/tolerances.json`. Negative fixtures (1 px neck gap, 3 px part shifts, duplicate arm, hand off grip, lifted shoe, white fringe, recoloured skin/tights, naive mirror) must fail the same detectors. Placeholder geometry only; real approved art is still required before any production claim.

Rear walking frames omit the chest badge. `visibleBadgePx` must be 0 for every rear top and walk frame; inserting one red badge pixel must fail that count.

Placeholder left and right shoes use separate geometry. Each direction is checked against its own recorded toe and heel landmarks in `SHOE_LANDMARKS`. A left frame drawn with right shoes, a right frame drawn with left shoes, and a shared side placeholder must fail those landmark checks. Signature inequality alone is not proof of shoe correctness.

Real-shoe acceptance must compare rendered left and right shoes against the original approved left and right assets. If those approved assets are missing, shoe acceptance stays HOLD. This public prototype does not include private shoe art.

Measured on this VM, Node 24.24.0, placeholder 64×96 compositor, 16 direction-frames:

| Metric | Value | Command |
|---|---|---|
| Prototype disk bytes (5 files, doc excluded) | 18,757 B | `stat` of prototype + tests |
| Compositor sourceBytes field | 1,481 B | `measurePrototype()` |
| Estimated texture bytes | 245,760 B | 64×96×4×(4 dirs + 6 slots) |
| Mean compose frame time | 0.473 ms | `measurePrototype()` over 16 frames |
| Public assets added | 0 B | ratchet stays 63,529,427 B |
| Current public total | 224 files, 63,529,427 B | `sites-v23/public` walk |
| Current walker-art decoded RGBA if all resident | 155.78 MiB | Pillow size×4 over 61 files |

These prototype timings are CPU buffer fills, not iPhone Pixi frame times.

WebKit Playwright screenshot of `labs/grok-68-rig/preview.html` (placeholder only): `/opt/cursor/artifacts/grok-68-rig-webkit.png`. Command: serve `python3 -m http.server 8768` in `labs/grok-68-rig`, then Playwright WebKit 390×844. `document.documentElement.dataset.ready === "true"`.

## 7. What still needs 拾音 or the producer

- Layered masters for any real outfit, including independent arms, waist, shoes, hosiery, hats.
- CL heel direction shapes and ride ankles: art HOLD; do not mirror.
- Real-shoe acceptance: compare against the original approved left and right assets. Missing approved left or right shoe assets stay HOLD. Placeholder landmark checks do not replace that comparison.
- Bare-leg vs sheer vs black tights ramps, producer-approved.
- Handlebar points per ride direction, including asymmetric vehicle details.
- Whether DragonBones is wanted as an authoring tool only.
- Decision to keep public flattened 6.7 art until layered samples reclaim budget.
- Independent review by Muse / 拾音 / ChatGPT.

## 8. Out of scope / not claimed

- No production fix of the 11 issues.
- No edit to Muse PRs #266, #267, #270.
- No private art copied into this public repo.
- No live Sites, SAVE SLOT 001, or production DB.
- Claim comment on #257: GitHub API returned 403 `Resource not accessible by integration` for this run; claim text is repeated in the draft PR body.

## 9. Gate results on this branch

Commands from CONTRIBUTING.md, run on `grok/68-rig-prototype` after staging the new files:

| Command | Exit | Result |
|---|---|---|
| `python3 -B tools/check.py` | 0 | tracked files 782; public 63,529,427 B; labs tests 19/19 including the rig gate |
| `python3 -B tools/test_check.py` | 0 | 43 tests OK |
| `npm run install:ci` in `sites-v23` | 0 | 557 packages |
| `npm run lint` | 0 | 0 errors, 3 existing warnings |
| `npm run typecheck` | 0 | pass |
| `npm test` | 0 | gate: 109/109 passed, 0 failed |
| `npm run build` | 0 | build + postbuild audit completed |
| `node --test tools/test_grok_68_rig.mjs` | 0 | 36/36, including rear-badge and left/right shoe landmark negatives |

No test was skipped or weakened. Asset budget stayed green.
