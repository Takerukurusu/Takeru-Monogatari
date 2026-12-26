# Fonts · 字体 · フォント

Current V40 public revision (2026-12-26): no tracked `.woff`, `.woff2`, `.ttf`, `.otf` or `.eot` binaries. The UI uses CSS system font stacks and does not add a hosted font subscription. Source artwork can contain vector outlines; this is distinct from shipping a font binary.

| Family / usage | Source evidence | Status |
|---|---|---|
| System serif, Hiragino Sans, Yu Gothic, monospace | CSS font-family stacks in app/globals.css | Existing OS fonts are referenced by name; no font file redistributed by this repo. |
| Noto Serif CJK JP / DejaVu | Historical logo provenance in [COPYRIGHT](../../COPYRIGHT.md), vector title outlines | No separate font files found. Exact upstream version/license provenance for the original vector conversion remains to be verified before reusing or redistributing font source. |

Do not add downloaded fonts without exact version, upstream license and required notices. See [third-party notices](THIRD_PARTY_NOTICES.md). Unverified historical artwork must not be represented as a new verified font license.
