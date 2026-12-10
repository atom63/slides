---
'@atom63/slides': patch
---

The tooltip's edge shadow reads `--a63-shadow-color` and `--a63-on-media-foreground` (falling back to black and white) instead of Tailwind's `--color-black` / `--color-white`, so it keeps rendering under the locked `@atom63/styles` theme.
