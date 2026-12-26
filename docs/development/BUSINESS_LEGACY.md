# Business 研发交接 / Engineering handover / 開発引継ぎ

2026-12-26 JST. The Business workspace is retired. Git history, not chat access,
is the source of reproducible engineering evidence. Production acceptance and
deployment remain separate from main integration.

## Inventory / 资产清单

| Source | Fixed revision | Treatment |
| --- | --- | --- |
| PR #201–207, #213, #215, #218–220 | main `3a695e95676a9b2c5d065e9268122d473e0a3e61` | Already merged; no duplicate cherry-picks |
| business/five-game-integration (#217) | `a6e71e2b41cc8c460bbfae3a96f610b6e88a4834` | Reconcile with main; preserve newer dependency lock and MusicPlayer provider |
| business/isolated-tech-pilots | `f2305b3502beb26a91ad2f7f565a4dcbee7b2209` | Restore six standalone tech-lab files; retain newer browser-lab toolchain |
| business/qa-20261222 | `2f70dbea7cc32f5e28baf0aa550ab13f694b8caf` | Retained historical QA02–33 and 86-file evidence tree at original revision; four reusable oracles copied into labs/business/gate |
| business/room-dekiru-shochukyu | `617e473423ab531211ce144905760be2f1c14dcf` | Yellow textbook already in #216 |
| business/room-light-steam-led | `bf0e483d07d781fada720c75e920629ba6996956` | Window, steam, playback indicator already in #216 |
| business/room-motuan-light | `e2c8125745cf729a4cb47426c9a3de2b9990278f` | Cat grounding already in #216 |

The QA branch was based on an older tree. Merging it wholesale would remove
current documentation and restore outdated implementation; keep the exact
historical branch, do not delete or rewrite it. The four portable tests are
synthetic reference oracles, **not** shipped optimizations or an actual
service-worker publication protocol. Older QA instructions, fixtures and
historical release states must not be invoked against production. The two
accepted baseline branches remain protected. No real saves, credentials,
original personal photos, or private environment bindings are transferred.

## Reproduction / 复验 / 再検証

From repository root:

```sh
node --test labs/business/gate/cache-publication-oracle.test.mjs
PRACTICAL_LOGIC="$PWD/sites-v23/app/practical-logic.ts" node --test \
  labs/business/gate/prerequisite-memo-oracle.test.mjs \
  labs/business/gate/home-focus-prefix.test.mjs \
  labs/business/gate/prerequisite-scale.test.mjs
```

The three prerequisite/focus oracles pin the exact source blob;
a changed implementation requires a new reviewed oracle, not a bypass.
The standalone technology pilots are documented in
[tools/tech-lab](../../tools/tech-lab/README.md). They are not imported by
production. Integration testing is documented in
[MAP-INTEGRATION](../../tools/MAP-INTEGRATION.md).
Real-device audio interruption, frame pacing, memory, battery and cold offline
behavior remain release acceptance requirements.

拾音负责整合及私域出货验收，Muse 独立复核；制作人拥有最终发布权。
拾音が統合、Muse が独立レビューを担当。正式配信は制作者の承認後。
