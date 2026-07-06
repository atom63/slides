# @atom63/slides

## 0.4.6

### Patch Changes

- [#253](https://github.com/atom63/atom63-vite/pull/253) [`5f3a502`](https://github.com/atom63/atom63-vite/commit/5f3a5026f3b3b11b6d17587d3c25f5352dc28321) Thanks [@atom63](https://github.com/atom63)! - Move bundled runtime libraries from `peerDependencies` to `dependencies` so the
  packages self-contain what their components import (e.g. `@atom63/ui`'s
  `react-day-picker`, `embla-carousel-react`, `vaul`, `sonner`, `react-hook-form`,
  `zod`, `date-fns`, `input-otp`, `react-resizable-panels`, `@hookform/resolvers`;
  `motion` for agent/widgets; `sonner` for slides). `react` and `react-dom` remain
  peers. Consumers no longer need to install these transitive UI libraries
  themselves. This also let the monorepo disable `auto-install-peers`, which was
  silently pulling an unused `next` (and vue/svelte/nuxt) subtree via
  `@vercel/analytics`.
