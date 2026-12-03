import type { ComponentType, ReactNode } from 'react'

import type { BuiltinTheme } from './content/themes'

export type SlideLayout = 'cover' | 'title' | 'content' | 'split' | 'media-full' | 'quote'

/** Site light/dark force for the 1920×1080 canvas (SlideStage className). */
export type SlideCanvasTheme = 'auto' | 'dark' | 'light'

export interface SlideDeckMeta {
  date: string
  description?: string
  /**
   * When `true`, deck requires a password (server env `SLIDE_PASSWORD_<SLUG>`).
   * Defaults to `false`.
   */
  locked?: boolean
  preset?: string
  /**
   * Deck theme from frontmatter.
   * - `'auto'` (default): inherit the host site theme on the canvas
   * - `'light'` / `'dark'`: force canvas light/dark classes
   * - Builtin names (`terminal`, `neon`, …): activate `[data-slides-theme]` CSS
   */
  theme?: SlideCanvasTheme | BuiltinTheme
  title: string
}

/** Resolve the canvas class theme; builtin skins fall back to site inheritance. */
export function resolveCanvasTheme(theme: SlideDeckMeta['theme']): SlideCanvasTheme {
  if (theme === 'light' || theme === 'dark' || theme === 'auto') return theme
  return 'auto'
}

export interface SlideDeckItem {
  content?: ComponentType
  meta: SlideDeckMeta
  slideCount?: number
  slug: string
}

export interface ParsedSlide {
  content: ReactNode[]
  layout: SlideLayout
  notes: ReactNode | null
}
