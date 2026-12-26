# V40 后的文件收敛候选 / Repository file retirement candidate

Fixed released parent: ce246676 (v6.5.1 / Sites V40). Candidate only;
the current live Site and RC are not modified. No history rewrite or deletion
of release tags.

## 五项过时资源 / Five superseded public assets

No current app literal paths, dynamic outfit/scene URL enumerators or PWA
precache refer to these five files. Old documentation and historical tags are
retained, not rewritten. Each candidate file's exact bytes were verified
against the v6.5.1 release tag before removal.

| Path under sites-v23/public | Bytes | Git blob (recoverable) | Current replacement |
|---|---:|---|---|
| narita.webp | 537228 | d16f5ddf85d5717133dc0977cc0819a12773930c | map-art/narita-scene-map.webp |
| sun.webp | 611280 | 94b996ecff91e43f8be54e46836a30eed787e947 | existing time-of-day scene set |
| touch.png | 13892 | 325111a7de40a18a96c621db1b9145b8ad3570fb | current touch/manifest icons |
| tunic.webp | 112120 | 9449dbfd8431dd3a9995b98f19a6666077fad1a1 | tunic-flap.webp (active, kept) |
| outfit9/outfit9-v5-sheet.webp | 573248 | c1e1dee5a78a17e78bddd974d74a433509bcd728 | v13 poses, walk6 and current emotes (kept) |

Total current public directory reduction: 1,847,768 bytes, five of 92
files. Not a Git history storage reduction and not yet a production reduction.

## 地图单一母版 / One map master

The only exact duplicate blob in the released 563-file tree was
`tools/tech-lab/narita.tmj` and `sites-v23/scripts/map/narita.tmj`. Keep the
latter as canonical source and point the independent lab reader/editor round
trip to it. The validator still independently checks five anchors, dimensions
and malformed inputs; independent historical fixture remains in the release tag.

## Restore / 恢复

If needed use `git show v6.5.1:sites-v23/public/narita.webp` to retrieve the
exact old file, or restore the relevant path from the accepted tag in an
isolated branch. The old tagged RC is untouched. No real save or personal
data is involved. Do not remove companion master sprites or dynamic outfit
assets based only on static filename matches. Further historical documents
are indexed, not blindly deleted; older branches need separate unique-content
and recovery verification before removal.
