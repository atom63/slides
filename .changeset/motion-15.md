---
'@atom63/slides': patch
---

Upgrade `motion` from ^13.1.1 to ^15.0.1. Motion 15 loads `layout` and `drag` on demand, writes SVG values such as
`fill` and `strokeWidth` as inline styles, and marks children that `AnimatePresence` is removing as `inert`, so they
can't be focused or clicked while they animate out.
