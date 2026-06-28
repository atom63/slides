import { type ComponentType, useEffect, useMemo, useState } from 'react'
import { SlidesPlayer } from '../player/slides-player'
import type { SlideDeckItem } from '../types'
import { compileDeck } from './compile-deck'

export type DeckSurfaceMode = 'present' | 'edit'

export interface DeckSurfaceProps {
  source: string
  onChange?: (next: string) => void
  onSave?: (source: string) => void | Promise<void>
  initialMode?: DeckSurfaceMode
  debounceMs?: number
}

type Preview = { Content: ComponentType; meta: SlideDeckItem['meta'] } | null

export function DeckSurface({ source, debounceMs = 300 }: DeckSurfaceProps) {
  const [preview, setPreview] = useState<Preview>(null)
  const [error, setError] = useState<string | null>(null)

  // Debounced runtime compile. Keeps the last good preview on error.
  useEffect(() => {
    let cancelled = false
    const h = setTimeout(async () => {
      const r = await compileDeck(source)
      if (cancelled) return
      if (r.ok) {
        setPreview({ Content: r.Content, meta: r.meta })
        setError(null)
      } else {
        setError(r.error)
      }
    }, debounceMs)
    return () => {
      cancelled = true
      clearTimeout(h)
    }
  }, [source, debounceMs])

  const deck: SlideDeckItem | null = useMemo(
    () => (preview ? { slug: 'draft', meta: preview.meta, content: preview.Content } : null),
    [preview]
  )

  return (
    <div className="a63-surface">
      {deck ? (
        <SlidesPlayer deck={deck} onBack={() => {}} />
      ) : (
        <div className="a63-editor__preview-empty">
          {error ? 'Fix the MDX error to render a preview.' : 'Compiling preview…'}
        </div>
      )}
    </div>
  )
}
