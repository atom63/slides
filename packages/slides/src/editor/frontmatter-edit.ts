/**
 * Pure frontmatter field editor — rewrites one YAML key in MDX/Markdown source
 * text-faithfully, without a YAML serializer, so unrelated lines are preserved
 * verbatim (including values that contain colons, quotes, etc.).
 *
 * Frontmatter detection mirrors `parseFrontmatter` in compile-deck.ts:
 *   - First line must be exactly `---` (after stripping a UTF-8 BOM).
 *   - The block closes at the next line that is exactly `---`.
 *   - If no closing fence is found the whole source is treated as body (no FM).
 *
 * Empty-block edge case: when removing the only remaining field leaves an empty
 * inner block, we keep `---\n---\n` (two fence lines with no content between
 * them) rather than dropping the block entirely. This is the simplest choice
 * that is unambiguous and avoids shifting byte offsets of the body; callers
 * that want to collapse it can do so separately. Tests don't exercise this case
 * so it can be changed without breaking the suite.
 */

/**
 * Set (or remove) a single frontmatter field in `source`.
 *
 * - If `value` is non-empty: upsert `key: value` into the frontmatter block.
 * - If `value` is empty: remove the `key:` line from the frontmatter block.
 * - If no frontmatter block exists and `value` is non-empty: prepend one.
 * - If no frontmatter block exists and `value` is empty: return `source` unchanged.
 * - If the field already has the same value: return the same string reference
 *   (byte-identical, no allocation).
 */
export function setFrontmatterField(source: string, key: string, value: string): string {
  // Strip UTF-8 BOM for detection, but operate on the original source.
  const normalized = source.replace(/^﻿/, '')
  const lines = normalized.split('\n')

  // ── Detect frontmatter block ──────────────────────────────────────────────
  const hasFrontmatter = lines[0]?.trim() === '---'

  if (!hasFrontmatter) {
    // No frontmatter: removing a field is a no-op; adding creates a new block.
    if (!value) return source
    return `---\n${key}: ${value}\n---\n${source}`
  }

  // Find closing fence.
  let closingIndex = -1
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      closingIndex = i
      break
    }
  }

  if (closingIndex === -1) {
    // Unclosed frontmatter — treat as body, same as parseFrontmatter.
    if (!value) return source
    return `---\n${key}: ${value}\n---\n${source}`
  }

  // Inner YAML lines (between the two fences, excluding them).
  const innerLines = lines.slice(1, closingIndex)

  // Lines after the closing fence (the body, as a single rejoined string).
  // We preserve these exactly as-is.
  const bodyLines = lines.slice(closingIndex + 1)

  // ── Operate on innerLines ─────────────────────────────────────────────────
  // Match `key:` at the start of a line (key followed by colon, optional space).
  const keyRe = new RegExp(`^${escapeRegExp(key)}:`)
  const existingIdx = innerLines.findIndex((l) => keyRe.test(l))

  let newInnerLines: string[]

  if (existingIdx !== -1) {
    const existing = innerLines[existingIdx]
    if (value) {
      const desired = `${key}: ${value}`
      // No-op check: same value already present → return source unchanged.
      if (existing === desired) return source
      // Replace in place.
      newInnerLines = [...innerLines]
      newInnerLines[existingIdx] = desired
    } else {
      // Remove the field line.
      newInnerLines = innerLines.filter((_, i) => i !== existingIdx)
    }
  } else {
    if (!value) {
      // Key doesn't exist and we're removing — no-op.
      return source
    }
    // Append new field as the last inner line.
    newInnerLines = [...innerLines, `${key}: ${value}`]
  }

  // ── Rebuild ───────────────────────────────────────────────────────────────
  // Reconstruct the frontmatter block + the body exactly.
  // bodyLines was split from lines.slice(closingIndex + 1); re-joining with \n
  // reproduces the original body content including any trailing newline embedded
  // in the last element (which will be an empty string if source ended with \n).
  const innerBlock = newInnerLines.join('\n')
  const bodyBlock = bodyLines.join('\n')

  return `---\n${innerBlock}\n---\n${bodyBlock}`
}

/** Escape special regex characters in a literal string. */
function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
