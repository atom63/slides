// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

/** Every `scrollbar-color` in a stylesheet, with the selector of its block. */
const bars = (css: string) =>
  [...css.matchAll(/([^{}]*)\{[^{}]*scrollbar-color:([^;]*);/g)].map(([, selector, value]) => ({
    selector: selector.replace(/\/\*[\s\S]*?\*\//g, '').trim(),
    value: value.trim(),
  }))

// Set on the root only: on a box that scrolls it would beat a host that draws its own bars.
test.each([
  ['the player', './slides.css', '[data-slide-app]'],
  ['the editor', '../editor/styles.css', '.a63-editor'],
])('%s draws its scrollbars without a track, from its root', (_, path, root) => {
  const found = bars(read(path))
  expect(found.map(({ selector }) => selector)).toEqual([root])
  expect(found[0]?.value).toMatch(/ transparent$/)
})
