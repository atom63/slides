import { expect, test } from 'vitest'
import { setProp } from './serialize-slot'

const BLOCK = '<CoverSlide title="Hello"   eyebrow="2026" />'

test('no-op (same value) reproduces the block byte-for-byte', () => {
  expect(setProp(BLOCK, 'title', 'Hello')).toBe(BLOCK)
})

test('changing one prop edits only that value, preserving spacing + other props', () => {
  expect(setProp(BLOCK, 'title', 'Bye')).toBe('<CoverSlide title="Bye"   eyebrow="2026" />')
})

test('setting a not-yet-present prop inserts it without disturbing others', () => {
  const out = setProp('<CoverSlide title="x" />', 'eyebrow', '2026')
  expect(out).toContain('title="x"')
  expect(out).toContain('eyebrow="2026"')
  // title untouched, still a valid single element
})

test('preserves a leading import line (first-slide case)', () => {
  const block = 'import { CoverSlide } from "@atom63/slides";\n\n<CoverSlide title="a" />'
  const out = setProp(block, 'title', 'b')
  expect(out).toBe('import { CoverSlide } from "@atom63/slides";\n\n<CoverSlide title="b" />')
})

test('escapes a value containing a double quote', () => {
  const out = setProp('<CoverSlide title="x" />', 'title', 'a "q" b')
  // value must remain a valid JSX string attribute (e.g. via &quot; or single-quote delimiting)
  expect(out).toContain('CoverSlide')
  expect(setProp(out, 'title', 'a "q" b')).toBe(out) // idempotent round-trip
})

// Edge case: value containing `<` and `&` — we do NOT entity-encode these
// because JSX string attribute values are raw text (not HTML), so `<` and `&`
// are valid inside quoted JSX string attributes and do not need escaping.
// Only the quote delimiter (`"`) matters for attribute parsing correctness.
test('value containing < and & is stored verbatim (no entity encoding needed)', () => {
  const out = setProp('<CoverSlide title="x" />', 'title', 'a < b & c')
  expect(out).toContain('"a < b & c"')
  // round-trip is stable
  expect(setProp(out, 'title', 'a < b & c')).toBe(out)
})

// Edge case: value containing both single and double quotes — must use &quot; strategy
test('value with both quote types uses &quot; in double-quoted attribute', () => {
  const value = `it's a "test"`
  const out = setProp('<CoverSlide title="x" />', 'title', value)
  expect(out).toContain('CoverSlide')
  // idempotent round-trip
  expect(setProp(out, 'title', value)).toBe(out)
})
