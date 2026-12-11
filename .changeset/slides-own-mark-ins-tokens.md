---
'@atom63/slides': patch
---

`theme-defaults.css` no longer declares `--a63-category-*` design-system tokens. The `<mark>` fill and `<ins>` underline now read the deck's own `--theme-slide-mark-bg` and `--theme-slide-insert-color`, which a theme can override. Hosts on `@atom63/styles` that skip `theme-defaults` are unchanged.
