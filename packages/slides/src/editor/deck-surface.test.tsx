/// <reference types="@testing-library/jest-dom" />
import { render, screen, waitFor } from '@testing-library/react'
import type { ComponentType } from 'react'
import { expect, test, vi } from 'vitest'
import { DeckSurface } from './deck-surface'

// SlidesPlayer relies on browser APIs (matchMedia, ResizeObserver, RAF) that
// jsdom does not implement. Stub it to render the compiled MDX content so the
// test can assert on rendered slide text without hitting missing browser APIs.
vi.mock('../player/slides-player', () => ({
  SlidesPlayer: ({ deck }: { deck: { content?: ComponentType } }) => {
    const Content = deck.content
    return <div data-testid="slides-player">{Content ? <Content /> : null}</div>
  },
}))

const SRC = `---
title: "T"
---

import { CoverSlide } from "@atom63/slides";

<CoverSlide eyebrow="2026" title="Hello" />
`

test('present-only when no onChange: renders preview, no edit chrome', async () => {
  render(<DeckSurface source={SRC} />)
  await waitFor(() => expect(screen.getByText('Hello')).toBeInTheDocument())
  expect(screen.queryByLabelText('Deck MDX source')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
})
