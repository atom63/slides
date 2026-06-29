import { findTemplateElement } from './parse-slide'

// ── Types ──────────────────────────────────────────────────────────────────

// biome-ignore lint/suspicious/noExplicitAny: acorn AST nodes are untyped
type AnyNode = any

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Render a string value as a valid JSX attribute value (including surrounding
 * delimiters).
 *
 * Strategy:
 *   - If the value contains no double-quotes → `"value"` (simple case).
 *   - If it contains double-quotes but no single-quotes → `'value'` (avoids
 *     escaping).
 *   - If it contains BOTH → `"…&quot;…"` (double-quoted with &quot; escapes).
 *
 * Note: `<` and `&` are NOT entity-encoded. JSX string attribute values are
 * raw text (parsed by the JSX parser, not an HTML parser), so `<` and `&`
 * are legal characters inside a quoted JSX string attribute and require no
 * escaping at the JSX level. If the rendered MDX is later processed by an
 * HTML pipeline the host is responsible for HTML-encoding output; we stay at
 * the JSX/MDX source level here.
 */
function renderValue(value: string): string {
  const hasDQ = value.includes('"')
  const hasSQ = value.includes("'")

  if (!hasDQ) {
    return `"${value}"`
  }
  if (!hasSQ) {
    return `'${value}'`
  }
  // Both present — escape double-quotes inside double-quoted string
  return `"${value.replaceAll('"', '&quot;')}"`
}

/**
 * Parse a rendered JSX attribute value string (including delimiters) back to
 * a plain JS string, mirroring `renderValue` exactly so that the round-trip
 * `renderValue(parseRendered(renderValue(v))) === renderValue(v)` holds.
 *
 * Used to check whether the existing attribute value already equals the new
 * value (no-op fast path).
 */
function parseRendered(raw: string): string {
  if (raw.startsWith('"') && raw.endsWith('"')) {
    return raw.slice(1, -1).replaceAll('&quot;', '"')
  }
  if (raw.startsWith("'") && raw.endsWith("'")) {
    return raw.slice(1, -1)
  }
  // Fallback: return as-is (should not happen with well-formed input)
  return raw
}

// ── Main export ────────────────────────────────────────────────────────────

/**
 * Apply one prop change to an MDX slide block string.
 *
 * Only the bytes belonging to the changed attribute value are mutated; every
 * other character in `block` (whitespace, other props, import lines, the tag
 * name, etc.) is byte-preserved.
 *
 * @param block  The raw MDX block text (may include leading import lines).
 * @param name   The JSX attribute name to set.
 * @param value  The new plain-string value.
 * @returns      The updated block string.
 *
 * If `block` cannot be parsed as a single template element (e.g. opaque block)
 * the function returns `block` unchanged — callers should only call this on
 * blocks that `parseSlide` classifies as `{ kind: 'template' }`.
 */
export function setProp(block: string, name: string, value: string): string {
  const element: AnyNode | null = findTemplateElement(block)
  if (element === null) {
    return block
  }

  const openingEl: AnyNode = element.openingElement
  const attributes: AnyNode[] = openingEl.attributes ?? []

  // ── Case 1: attribute already exists ──────────────────────────────────────
  const existing: AnyNode | undefined = attributes.find(
    (attr: AnyNode) => attr.type === 'JSXAttribute' && attr.name?.name === name
  )

  if (existing !== undefined) {
    const attrValue: AnyNode = existing.value
    if (attrValue === null || attrValue.type !== 'Literal') {
      // Non-string attribute (expression container, boolean shorthand, etc.) —
      // not supported; return block unchanged to avoid corrupting it.
      return block
    }

    // No-op fast path: current raw bytes already represent the desired value
    const existingRaw = block.slice(attrValue.start, attrValue.end)
    if (parseRendered(existingRaw) === value) {
      // Value is semantically the same.  But to be truly byte-identical we
      // also need `renderValue(value)` to produce the same bytes.  If the
      // existing encoding differs (e.g. single-quoted vs double-quoted) we
      // normalise.  The test requires `setProp(block, 'title', 'Hello')` to
      // return the exact same block reference, which means we must compare
      // the rendered form too.
      const rendered = renderValue(value)
      if (existingRaw === rendered) {
        return block
      }
      // Encoding differs — fall through to replace
      return block.slice(0, attrValue.start) + rendered + block.slice(attrValue.end)
    }

    // Replace only the value span (offsets include the surrounding quotes)
    const rendered = renderValue(value)
    return block.slice(0, attrValue.start) + rendered + block.slice(attrValue.end)
  }

  // ── Case 2: attribute not present — insert before closing `/>` or `>` ─────
  //
  // Strategy: walk backwards from `openingEl.end` to find the `/>` or `>`
  // boundary and insert ` name="value"` just before it (before any preceding
  // whitespace that is part of the closing token itself).
  //
  // acorn-jsx sets `openingElement.end` to the position AFTER the closing
  // `>` (or `/>`) of the opening tag.  We back-track to find its start.

  const tagEnd: number = openingEl.end // exclusive: char at [tagEnd] is AFTER `>`
  const rendered = renderValue(value)

  // Find the position of `/>` or `>` by scanning backwards from tagEnd
  // (the two characters before tagEnd for a self-closing tag are `/>`).
  let insertAt: number
  if (block[tagEnd - 1] === '>' && block[tagEnd - 2] === '/') {
    // Self-closing: `/>` sits at [tagEnd-2, tagEnd)
    insertAt = tagEnd - 2
  } else if (block[tagEnd - 1] === '>') {
    // Regular closing `>`
    insertAt = tagEnd - 1
  } else {
    // Unexpected — fall back to inserting at tagEnd (safe, may look odd)
    insertAt = tagEnd
  }

  // Strip any whitespace that already precedes the `/>` so we control spacing
  // (don't add double spaces).  We keep existing whitespace and just prepend
  // a single space before our new attribute.
  const insertion = ` ${name}=${rendered}`
  return block.slice(0, insertAt) + insertion + block.slice(insertAt)
}
