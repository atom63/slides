# @atom63/slides

## 0.7.3

### Patch Changes

- [#10](https://github.com/atom63/slides/pull/10) [`9f278a2`](https://github.com/atom63/slides/commit/9f278a23db16c4e2e5984c12edb003588eedbac8) Thanks [@atom63](https://github.com/atom63)! - `theme-defaults.css` no longer declares `--a63-category-*` design-system tokens. The `<mark>` fill and `<ins>` underline now read the deck's own `--theme-slide-mark-bg` and `--theme-slide-insert-color`, which a theme can override. Hosts on `@atom63/styles` that skip `theme-defaults` are unchanged.

- [#12](https://github.com/atom63/slides/pull/12) [`666d57a`](https://github.com/atom63/slides/commit/666d57ab61f652eee41307180f98908de87210f6) Thanks [@atom63](https://github.com/atom63)! - The player and the editor draw their scrollbars without a track, so Windows no longer shows a pale strip beside the slide list, the notes or the panes. A host that styles its own scrollbars, such as one on `@atom63/styles`, is unchanged.

## 0.7.2

### Patch Changes

- [#8](https://github.com/atom63/slides/pull/8) [`a8ec5f8`](https://github.com/atom63/slides/commit/a8ec5f85fd6ce3eb41c6317231b05fadf770af55) Thanks [@atom63](https://github.com/atom63)! - `<mark>` and `<ins>` in slide MDX now use the `category-yellow-subtle` and `category-green` roles, and `theme-defaults.css` defines both roles for standalone hosts. The unused `layout.callout` styles and the `CalloutType` type are removed.

- [#8](https://github.com/atom63/slides/pull/8) [`a8ec5f8`](https://github.com/atom63/slides/commit/a8ec5f85fd6ce3eb41c6317231b05fadf770af55) Thanks [@atom63](https://github.com/atom63)! - The tooltip's edge shadow reads `--a63-shadow-color` and `--a63-on-media-foreground` (falling back to black and white) instead of Tailwind's `--color-black` / `--color-white`, so it keeps rendering under the locked `@atom63/styles` theme.

## 0.7.1

### Patch Changes

- [#6](https://github.com/atom63/slides/pull/6) [`286fd26`](https://github.com/atom63/slides/commit/286fd26260be7e31e7efbb686e96506a6633ace8) Thanks [@atom63](https://github.com/atom63)! - Publish the type declarations for `@atom63/slides/styles`, `/theme-defaults` and `/themes`. 0.7.0 left them out of the
  package, so a TypeScript consumer could not import those stylesheets.

## 0.7.0

### Minor Changes

- [#1](https://github.com/atom63/slides/pull/1) [`ee741a2`](https://github.com/atom63/slides/commit/ee741a2467b8930a7d7eb56d14a0ffed0a49580c) Thanks [@atom63](https://github.com/atom63)! - Renames the default Button and ButtonGroup size from `default` to `md`, matching `@atom63/ui-react`, so a host passing ui-react controls to `SlidesUIProvider` type-checks. Breaking: replace `size="default"` with `size="md"` (or omit it; `md` is the default).

### Patch Changes

- [#1](https://github.com/atom63/slides/pull/1) [`ee741a2`](https://github.com/atom63/slides/commit/ee741a2467b8930a7d7eb56d14a0ffed0a49580c) Thanks [@atom63](https://github.com/atom63)! - Bump minor and patch dependencies from the open Dependabot groups (lint-format, motion-media,
  npm-minor-patch, electron, forms-state, icons-fonts, tanstack, storybook, build, react) in one change.

- [#1](https://github.com/atom63/slides/pull/1) [`ee741a2`](https://github.com/atom63/slides/commit/ee741a2467b8930a7d7eb56d14a0ffed0a49580c) Thanks [@atom63](https://github.com/atom63)! - Depend on `lucide-react@^1.88.0`, the version the Atom63 design system packages use, so an
  install resolves a single copy of `lucide-react`.

- [#1](https://github.com/atom63/slides/pull/1) [`ee741a2`](https://github.com/atom63/slides/commit/ee741a2467b8930a7d7eb56d14a0ffed0a49580c) Thanks [@atom63](https://github.com/atom63)! - Upgrade `motion` from ^13.1.1 to ^15.0.1. Motion 15 loads `layout` and `drag` on demand, writes SVG values such as
  `fill` and `strokeWidth` as inline styles, and marks children that `AnimatePresence` is removing as `inert`, so they
  can't be focused or clicked while they animate out.

## 0.6.1

### Patch Changes

- [#458](https://github.com/atom63/atom63-vite/pull/458) [`edbeaa3`](https://github.com/atom63/atom63-vite/commit/edbeaa33b9c73483b776a995b5a6b0d6571589d2) Thanks [@atom63](https://github.com/atom63)! - Accept Vite 8 in the optional `vite` peer range (`^5 || ^6 || ^7 || ^8`). Projects on Vite 8 no longer get an
  unmet-peer warning when they install these packages.

## 0.6.0

### Minor Changes

- [#338](https://github.com/atom63/atom63-vite/pull/338) [`e5a00f6`](https://github.com/atom63/atom63-vite/commit/e5a00f65e6b53dbe9e265916ecfa40c83b062807) Thanks [@atom63](https://github.com/atom63)! - Lay the player's mobile bar out as a single toolbar.
  
  It previously stacked two rows: secondary actions right-aligned above,
  navigation below with the page counter floated between edge-pinned arrows. That
  reads as two strips rather than one control surface, and it spends twice the
  height on the viewport with the least to give.
  
  Position now sits on the left as a status label, actions cluster on the right,
  and navigation stays its own paired group. Previous and next gain the tooltips
  their neighbours already had. No props change; hosts that restyle the bar
  through `SlidesChromeComponents` keep the same substitution points.

## 0.5.0

### Minor Changes

- [#308](https://github.com/atom63/atom63-vite/pull/308) [`b0f4a28`](https://github.com/atom63/atom63-vite/commit/b0f4a285854a92799673d0518799e49998d36fa0) Thanks [@atom63](https://github.com/atom63)! - Restore package-local chrome primitives and add `SlidesUIProvider` / `ui` prop so hosts can inject `@atom63/ui-react` without a hard dependency. Standalone/create-deck keeps working with `theme-defaults` alone.

### Patch Changes

- [#308](https://github.com/atom63/atom63-vite/pull/308) [`b0f4a28`](https://github.com/atom63/atom63-vite/commit/b0f4a285854a92799673d0518799e49998d36fa0) Thanks [@atom63](https://github.com/atom63)! - Polish slide canvas type and media: add `MastheadTitle`, solid bento figure plates, square code blocks, relaxed body leading, antialiased/`font-synthesis: none` on `[data-slide-app]`, route QuoteSlide/captions/timeline through the type scale, and tighten Body/Quote measure.

- [#277](https://github.com/atom63/atom63-vite/pull/277) [`28dc06b`](https://github.com/atom63/atom63-vite/commit/28dc06ba57916dd8a3f18d7a44bc0c638445549c) Thanks [@atom63](https://github.com/atom63)! - Fall back to the host semantic border color for presentation chrome when slide-specific border tokens are not provided.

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
