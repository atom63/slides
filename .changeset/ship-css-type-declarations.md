---
'@atom63/slides': patch
---

Publish the type declarations for `@atom63/slides/styles`, `/theme-defaults` and `/themes`. 0.7.0 left them out of the
package, so a TypeScript consumer could not import those stylesheets.
