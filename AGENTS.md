# Agent guide: atom63/slides

`@atom63/slides` turns MDX into presentation decks (templates, token theming, player and editor);
`@atom63/create-deck` scaffolds a deck project that uses it. Both publish to public npm from this
repository. See `README.md` for the layout and the product.

They moved here from [atom63-vite](https://github.com/atom63/atom63-vite) in December 2026.
atom63-vite (the OS63 desktop and atom63.io) now consumes `@atom63/slides` from npm like any other
app.

## Commands

- `pnpm build`: build the packages in dependency order. Run it before `typecheck` and `test`.
- `pnpm check`: lint, typecheck, test and build. CI also runs `pnpm format:check` and the
  create-deck smoke test.
- `pnpm changeset`: every change to `@atom63/slides` or `@atom63/create-deck` carries one.
- `pnpm --filter @atom63/slides-skill gen`: regenerate the skill's template catalog after a
  template changes.

## Rules

- **Design system:** the Atom63 design system (`atom63/atom63-design-system`, `@atom63/*` on npm)
  is the one source of truth for shared tokens and components. Decks are styled by their own
  `--theme-slide-*` tokens on purpose (a slides-only contract); never import app or portfolio code
  here, and never declare `--a63-*` tokens.
- **Releases:** merging to `main` opens or updates the "Version Packages" pull request; merging
  that publishes through npm trusted publishing in `.github/workflows/publish.yml`. Do not rename
  that file, and never publish by hand.
- **Lint budgets only go down:** `--max-warnings` in each package's `lint` script and the counts in
  `atom63-baseline.json`.
- Strict TypeScript: no `any`, non-null assertions, enums or namespaces; `import type` for types.
- Every library a package imports at runtime is declared in its own `package.json`
  (`autoInstallPeers` is off).
- `packages/create-deck/templates/` is copied verbatim into new projects: keep it free of
  workspace paths (the smoke test checks).
- English for code, docs, commits and pull requests. Conventional Commit titles.
