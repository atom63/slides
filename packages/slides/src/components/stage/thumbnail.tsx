import type { RefObject } from 'react'
import { memo, useLayoutEffect, useRef } from 'react'
import { DESIGN_HEIGHT, DESIGN_WIDTH } from './dimensions'

/** Extract the target slide's root element from the source container. */
function extractSlideElement(source: HTMLElement, targetSlide: number): HTMLElement | null {
  let slideIdx = 0
  for (const child of source.children) {
    const el = child as HTMLElement
    if (el.hasAttribute('data-slide-break')) {
      slideIdx++
      continue
    }
    if (
      el.hasAttribute('data-slide-talktrack') ||
      el.hasAttribute('data-slide-section') ||
      el.hasAttribute('data-slide-syllabus')
    ) {
      continue
    }
    if (slideIdx === targetSlide) {
      return el
    }
  }
  return null
}

export const SlideThumbnail = memo(
  ({
    slideIndex,
    isCurrent,
    sourceRef,
    scale,
    onSelect,
    generation = 0,
  }: {
    slideIndex: number
    isCurrent: boolean
    sourceRef: RefObject<HTMLDivElement | null>
    scale: number
    onSelect: (index: number) => void
    generation?: number
  }) => {
    const cloneRef = useRef<HTMLDivElement>(null)

    // Clone only the target slide rather than the entire deck container.
    // Cloning the full container (all N slides) × visible thumbnail count creates
    // O(N×T) DOM nodes. For decks with Shiki-highlighted code blocks — which
    // generate hundreds of <span> tags each — this can exhaust browser memory.
    //
    // Strategy: shallow-clone the source container (copies its flex/layout classes
    // and inline CSS vars, no children), then deep-clone only the target slide into
    // it. Slide primitives use flex-1 / h-full which need a flex parent — without
    // the wrapper they collapse. This keeps layout correct at O(single_slide) cost.
    // biome-ignore lint/correctness/useExhaustiveDependencies: generation is a prop, not an outer-scope binding; it must stay in deps to re-clone on deck DOM mutations
    useLayoutEffect(() => {
      const source = sourceRef.current
      const container = cloneRef.current
      if (!(source && container)) {
        return
      }

      const slideEl = extractSlideElement(source, slideIndex)
      if (!slideEl) {
        container.replaceChildren()
        return
      }

      // Shallow clone preserves all CSS classes and inline styles (padding,
      // --slide-type-scale, etc.) without copying any sibling slide nodes.
      const wrapper = source.cloneNode(false) as HTMLElement
      const slideClone = slideEl.cloneNode(true) as HTMLElement
      // Non-current slides have display:none set by hideElement. Clear it so
      // the clone is always visible regardless of the slide's live visibility.
      slideClone.style.display = ''

      // Replace media with placeholder divs — no image decode, no cross-origin fetch.
      for (const media of slideClone.querySelectorAll<HTMLElement>('img, video')) {
        const placeholder = document.createElement('div')
        placeholder.className = media.className
        placeholder.style.backgroundColor = 'oklch(0.5 0 0 / 0.2)'
        media.replaceWith(placeholder)
      }

      // Replace Shiki-highlighted code blocks with placeholder divs. A single
      // highlighted block generates hundreds of <span> tags; at thumbnail scale
      // the syntax colouring is unreadable anyway.
      for (const pre of slideClone.querySelectorAll<HTMLElement>('pre[data-theme]')) {
        const placeholder = document.createElement('div')
        placeholder.className = pre.className
        placeholder.style.borderRadius = '0.25rem'
        placeholder.style.backgroundColor = 'oklch(0.5 0 0 / 0.1)'
        pre.replaceWith(placeholder)
      }

      wrapper.appendChild(slideClone)
      container.replaceChildren(wrapper)
    }, [slideIndex, sourceRef, generation])

    return (
      <button
        className={`group relative w-full cursor-pointer overflow-hidden rounded-lg text-left transition-colors ${
          isCurrent ? 'border-foreground/50' : 'border-border/40 hover:border-border'
        }`}
        onClick={() => onSelect(slideIndex)}
        style={{ aspectRatio: '16 / 9', borderWidth: isCurrent ? 2 : 1, borderStyle: 'solid' }}
        type="button"
      >
        <div
          className="pointer-events-none relative origin-top-left bg-background text-left"
          style={{
            width: DESIGN_WIDTH,
            height: DESIGN_HEIGHT,
            transform: `scale(${String(scale)})`,
          }}
        >
          <div className="absolute inset-0 text-left" ref={cloneRef} />
        </div>

        <span className="absolute right-2 bottom-1.5 z-10 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-white/70">
          {slideIndex + 1}
        </span>
      </button>
    )
  }
)
SlideThumbnail.displayName = 'SlideThumbnail'
