---
'@atom63/create-deck': patch
---

New decks depend on `@atom63/slides@^0.7.0`. The template pinned `^0.4.4`, which under 0.x semver never
reaches 0.5 or later, so every scaffolded deck installed a 0.4 engine.
