---
'@atom63/slides': minor
---

Renames the default Button and ButtonGroup size from `default` to `md`, matching `@atom63/ui-react`, so a host passing ui-react controls to `SlidesUIProvider` type-checks. Breaking: replace `size="default"` with `size="md"` (or omit it; `md` is the default).
