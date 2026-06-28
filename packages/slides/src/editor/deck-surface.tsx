import { type ComponentType, useEffect, useMemo, useState } from 'react'
import { SlidesPlayer } from '../player/slides-player'
import type { SlideDeckItem } from '../types'
import { compileDeck } from './compile-deck'
import { EditPane } from './edit-pane'

export type DeckSurfaceMode = 'present' | 'edit'

export interface DeckSurfaceProps {
  source: string
  onChange?: (next: string) => void
  onSave?: (source: string) => void | Promise<void>
  initialMode?: DeckSurfaceMode
  debounceMs?: number
}

type Preview = { Content: ComponentType; meta: SlideDeckItem['meta'] } | null

export function DeckSurface({
  source: sourceProp,
  onChange,
  onSave,
  initialMode = 'present',
  debounceMs = 300,
}: DeckSurfaceProps) {
  const editable = onChange !== undefined

  // Controlled when onChange provided; uncontrolled otherwise.
  const [internalSource, setInternalSource] = useState(sourceProp)
  const source = editable ? sourceProp : internalSource

  const setSource = (next: string) => {
    if (editable) onChange(next)
    else setInternalSource(next)
  }

  const [mode, setMode] = useState<DeckSurfaceMode>(editable ? initialMode : 'present')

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

  // Keyboard shortcuts (only when editable).
  useEffect(() => {
    if (!editable) return
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.tagName === 'TEXTAREA'
      if (e.key === 'e' && !typing && mode === 'present') setMode('edit')
      if (e.key === 'Escape' && mode === 'edit') setMode('present')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editable, mode])

  if (editable && mode === 'edit') {
    return (
      <EditPane
        source={source}
        onChange={setSource}
        onSave={onSave}
        deck={deck}
        error={error}
        onPresent={() => setMode('present')}
      />
    )
  }

  return (
    <div className="a63-surface">
      {editable && (
        <button type="button" className="a63-surface__edit" onClick={() => setMode('edit')}>
          Edit
        </button>
      )}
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
