import type { RefObject } from 'react'
import { memo, useCallback, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { hasImageSrcLoaded, subscribeImageMediaCache } from '../../lib/media-cache'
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

/**
 * Captured-frame cache: gif/video frames are expensive to rasterize, so we draw
 * each once and reuse the data URL. Keyed by deck generation + media src so a
 * deck edit (new generation) invalidates stale frames. A `null` value means the
 * frame couldn't be captured (e.g. cross-origin taint) — fall back to a neutral
 * block. Bounded so long sessions don't grow it unbounded.
 */
const THUMB_FRAME_CACHE = new Map<string, Promise<string | null>>()
const THUMB_FRAME_CACHE_MAX = 200

const THUMB_FRAME_MAX_WIDTH = 480

function neutralPlaceholder(reference: HTMLElement): HTMLDivElement {
  const placeholder = document.createElement('div')
  placeholder.className = reference.className
  placeholder.style.backgroundColor = 'oklch(0.5 0 0 / 0.2)'
  return placeholder
}

function replaceThumbnailNode(node: HTMLElement, replacement: HTMLElement): void {
  const wrapper = node.parentElement
  if (wrapper?.querySelector(':scope > [data-slide-media-skeleton]')) {
    if (replacement instanceof HTMLImageElement) {
      replacement.className = node.className
      wrapper.replaceChildren(replacement)
      return
    }
    replacement.className = wrapper.className
    wrapper.replaceWith(replacement)
    return
  }
  node.replaceWith(replacement)
}

function removeThumbnailSkeleton(node: HTMLElement): void {
  const wrapper = node.parentElement
  wrapper?.querySelector(':scope > [data-slide-media-skeleton]')?.remove()
}

function staticImage(src: string, className: string): HTMLImageElement {
  const img = document.createElement('img')
  img.src = src
  img.className = className
  img.decoding = 'async'
  img.setAttribute('aria-hidden', 'true')
  return img
}

function blobToDataUrl(blob: Blob): Promise<string | null> {
  return new Promise(resolve => {
    const reader = new FileReader()
    reader.addEventListener(
      'load',
      () => resolve(typeof reader.result === 'string' ? reader.result : null),
      {
        once: true,
      }
    )
    reader.addEventListener('error', () => resolve(null), { once: true })
    reader.readAsDataURL(blob)
  })
}

/** Draw a single frame of a loaded <img>/<video> and encode it asynchronously.
 *  Canvas draw remains small and synchronous; JPEG encoding no longer blocks nav. */
function captureFrame(
  el: HTMLImageElement | HTMLVideoElement,
  naturalWidth: number,
  naturalHeight: number,
  cacheKey: string
): Promise<string | null> {
  const cached = THUMB_FRAME_CACHE.get(cacheKey)
  if (cached) return cached

  const capture = new Promise<string | null>(resolve => {
    try {
      const ratio = naturalWidth > 0 ? naturalHeight / naturalWidth : 0.5625
      const width = Math.min(naturalWidth || THUMB_FRAME_MAX_WIDTH, THUMB_FRAME_MAX_WIDTH)
      const height = Math.max(1, Math.round(width * ratio))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(null)
        return
      }
      ctx.drawImage(el, 0, 0, width, height)
      canvas.toBlob(
        blob => {
          if (!blob) {
            resolve(null)
            return
          }
          void blobToDataUrl(blob).then(resolve)
        },
        'image/jpeg',
        0.72
      )
    } catch {
      resolve(null)
    }
  })

  if (THUMB_FRAME_CACHE.size >= THUMB_FRAME_CACHE_MAX) {
    THUMB_FRAME_CACHE.clear()
  }
  THUMB_FRAME_CACHE.set(cacheKey, capture)
  return capture
}

/**
 * Live media isn't decoded yet (e.g. a still-downloading GIF): show a gently
 * pulsing neutral block now, then swap in the captured frame the moment the media
 * fires `load`. Returns a cleanup that stops the pulse and detaches the listeners
 * if the thumbnail is torn down (slide change / unmount) before the frame lands.
 */
function deferThumbnailFrame(
  live: HTMLImageElement | HTMLVideoElement,
  clone: HTMLElement,
  cacheKey: string
): () => void {
  const placeholder = neutralPlaceholder(clone)
  replaceThumbnailNode(clone, placeholder)
  let disposed = false

  const detach = () => {
    live.removeEventListener('load', settle)
    live.removeEventListener('loadeddata', settle)
    live.removeEventListener('error', fail)
  }

  const settle = () => {
    detach()
    const width = 'naturalWidth' in live ? live.naturalWidth : live.videoWidth
    const height = 'naturalWidth' in live ? live.naturalHeight : live.videoHeight
    if (width <= 0) return
    void captureFrame(live, width, height, cacheKey).then(url => {
      if (!disposed && url && placeholder.isConnected) {
        placeholder.replaceWith(staticImage(url, clone.className))
      }
    })
  }

  const fail = () => detach()

  live.addEventListener('load', settle)
  live.addEventListener('loadeddata', settle)
  live.addEventListener('error', fail)

  return () => {
    disposed = true
    detach()
  }
}

function captureLoadedThumbnailFrame(
  live: HTMLImageElement | HTMLVideoElement,
  clone: HTMLElement,
  width: number,
  height: number,
  cacheKey: string
): () => void {
  const placeholder = neutralPlaceholder(clone)
  replaceThumbnailNode(clone, placeholder)
  let disposed = false
  void captureFrame(live, width, height, cacheKey).then(url => {
    if (!disposed && url && placeholder.isConnected) {
      placeholder.replaceWith(staticImage(url, clone.className))
    }
  })
  return () => {
    disposed = true
  }
}

function getSlideLoadedImageCount(source: HTMLElement | null, targetSlide: number): number {
  if (!source) return 0
  const slide = extractSlideElement(source, targetSlide)
  if (!slide) return 0

  let loaded = 0
  for (const image of slide.querySelectorAll<HTMLImageElement>('img')) {
    const src = image.currentSrc || image.getAttribute('src') || image.dataset.deferredSrc
    if ((image.complete && image.naturalWidth > 0) || hasImageSrcLoaded(src)) {
      loaded++
    }
  }
  return loaded
}

/**
 * Replace a cloned media node with a STATIC representation so thumbnails are
 * accurate without autoplay:
 *  - static <img>: reuse the already-decoded live src; never start a new fetch
 *    from a hidden slide's deferred src
 *  - animated GIF: freeze to a captured first/current frame
 *  - <video>: poster if set, else a captured current frame, else neutral block
 * `live` is the on-stage element (which has loaded pixels); `clone` is the node
 * in the thumbnail subtree being rendered. Returns a cleanup when the frame had to
 * be deferred (media still loading), otherwise nothing.
 */
function replaceThumbnailMedia(
  live: HTMLElement | undefined,
  clone: HTMLElement,
  generation: number
): (() => void) | undefined {
  if (!live) {
    replaceThumbnailNode(clone, neutralPlaceholder(clone))
    return
  }

  if (clone.tagName === 'IMG') {
    const liveImg = live as HTMLImageElement
    const cloneImg = clone as HTMLImageElement
    const deferredSrc = cloneImg.dataset.deferredSrc
    const src =
      liveImg.currentSrc ||
      liveImg.src ||
      (hasImageSrcLoaded(deferredSrc) ? deferredSrc : undefined)
    if (!src) {
      replaceThumbnailNode(clone, neutralPlaceholder(clone))
      return
    }
    const isAnimated = /\.gif(\?|#|$)/i.test(src)
    if (isAnimated) {
      const cacheKey = `${generation}:gif:${src}`
      if (liveImg.complete && liveImg.naturalWidth > 0) {
        return captureLoadedThumbnailFrame(
          liveImg,
          clone,
          liveImg.naturalWidth,
          liveImg.naturalHeight,
          cacheKey
        )
      }
      // Still downloading: pulse now, capture the frame once it loads.
      return deferThumbnailFrame(liveImg, clone, cacheKey)
    }
    // Static image: only keep the clone when the source slide already decoded
    // the image. Hidden slides keep src in data-deferred-src, so their
    // thumbnails should not turn into an eager preload queue.
    if (liveImg.complete && liveImg.naturalWidth > 0) {
      cloneImg.src = src
      clone.removeAttribute('data-deferred-src')
      removeThumbnailSkeleton(clone)
      return
    }
    if (hasImageSrcLoaded(src)) {
      cloneImg.src = src
      clone.removeAttribute('data-deferred-src')
      removeThumbnailSkeleton(clone)
      return
    }
    replaceThumbnailNode(clone, neutralPlaceholder(clone))
    return
  }

  // <video>: never keep a live (autoplaying) video in a thumbnail.
  const liveVideo = live as HTMLVideoElement
  if (liveVideo.poster) {
    replaceThumbnailNode(clone, staticImage(liveVideo.poster, clone.className))
    return
  }
  const cacheKey = `${generation}:vid:${liveVideo.currentSrc || liveVideo.src}`
  if (liveVideo.readyState >= 2 && liveVideo.videoWidth > 0) {
    return captureLoadedThumbnailFrame(
      liveVideo,
      clone,
      liveVideo.videoWidth,
      liveVideo.videoHeight,
      cacheKey
    )
  }
  // Not buffered yet: pulse now, capture the frame once it has data.
  return deferThumbnailFrame(liveVideo, clone, cacheKey)
}

export const SlideThumbnail = memo(
  ({
    slideIndex,
    isCurrent,
    sourceRef,
    scale,
    onSelect,
    generation = 0,
    interactive = true,
  }: {
    slideIndex: number
    isCurrent: boolean
    sourceRef: RefObject<HTMLDivElement | null>
    scale: number
    onSelect: (index: number) => void
    generation?: number
    /** When false, render a static frame (e.g. presenter PiP) instead of a button. */
    interactive?: boolean
  }) => {
    const cloneRef = useRef<HTMLDivElement>(null)
    const getMediaSnapshot = useCallback(
      () => getSlideLoadedImageCount(sourceRef.current, slideIndex),
      [slideIndex, sourceRef]
    )
    const loadedImageCount = useSyncExternalStore(
      subscribeImageMediaCache,
      getMediaSnapshot,
      () => 0
    )

    // Clone only the target slide rather than the entire deck container.
    // Cloning the full container (all N slides) × visible thumbnail count creates
    // O(N×T) DOM nodes. For decks with Shiki-highlighted code blocks — which
    // generate hundreds of <span> tags each — this can exhaust browser memory.
    //
    // Strategy: shallow-clone the source container (copies its flex/layout classes
    // and inline CSS vars, no children), then deep-clone only the target slide into
    // it. Slide primitives use flex-1 / h-full which need a flex parent — without
    // the wrapper they collapse. This keeps layout correct at O(single_slide) cost.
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

      // Freeze media to static frames so thumbnails are accurate without
      // autoplay. Pair each cloned node with its live on-stage source (same DOM
      // order) so we can read already-decoded pixels — static <img> is kept,
      // gif/video collapse to a captured frame (cached) or a neutral block.
      const liveMedia = slideEl.querySelectorAll<HTMLElement>('img, video')
      const cloneMedia = slideClone.querySelectorAll<HTMLElement>('img, video')
      const mediaCleanups: Array<() => void> = []
      for (let i = 0; i < cloneMedia.length; i++) {
        const cleanup = replaceThumbnailMedia(liveMedia[i], cloneMedia[i], generation)
        if (cleanup) {
          mediaCleanups.push(cleanup)
        }
      }

      // Replace Shiki-highlighted code blocks with placeholder divs. A single
      // highlighted block generates hundreds of <span> tags; at thumbnail scale
      // the syntax colouring is unreadable anyway.
      for (const pre of slideClone.querySelectorAll<HTMLElement>('pre[data-theme]')) {
        const placeholder = document.createElement('div')
        placeholder.className = pre.className
        placeholder.style.borderRadius = 'var(--radius-sm, 0.25rem)'
        placeholder.style.backgroundColor = 'oklch(0.5 0 0 / 0.1)'
        pre.replaceWith(placeholder)
      }

      wrapper.appendChild(slideClone)
      container.replaceChildren(wrapper)

      // Detach any pending media-load listeners when the slide/generation changes
      // or the thumbnail unmounts, so a deferred capture can't fire into a stale
      // (already-replaced) clone.
      return () => {
        for (const cleanup of mediaCleanups) {
          cleanup()
        }
      }
    }, [slideIndex, sourceRef, generation, loadedImageCount])

    const frame = (
      <>
        <div
          className="bg-background pointer-events-none relative origin-top-left text-left"
          data-slide-thumbnail
          style={{
            contain: 'layout paint style',
            width: DESIGN_WIDTH,
            height: DESIGN_HEIGHT,
            transform: `scale(${String(scale)})`,
          }}
        >
          <div className="absolute inset-0 text-left" ref={cloneRef} />
        </div>

        <span className="bg-foreground/60 text-background/80 absolute right-2 bottom-1.5 z-10 rounded-sm px-1.5 py-0.5 font-mono text-[10px]">
          {slideIndex + 1}
        </span>
      </>
    )

    // Keep border width constant (1px) so active/hover never shift the scaled
    // clone under overflow-hidden. Color alone signals current vs idle.
    const shellClass = `group relative w-full overflow-hidden rounded-lg border text-left transition-colors ${
      isCurrent ? 'border-foreground/50' : 'border-border/40 hover:border-border'
    }`
    const shellStyle = { aspectRatio: '16 / 9' as const }

    if (!interactive) {
      return (
        <div
          aria-hidden="true"
          className={shellClass}
          data-current={isCurrent ? 'true' : undefined}
          style={shellStyle}
        >
          {frame}
        </div>
      )
    }

    return (
      <button
        aria-current={isCurrent ? 'true' : undefined}
        aria-label={`Go to slide ${String(slideIndex + 1)}`}
        className={`${shellClass} cursor-pointer`}
        onClick={() => onSelect(slideIndex)}
        style={shellStyle}
        type="button"
      >
        {frame}
      </button>
    )
  }
)
SlideThumbnail.displayName = 'SlideThumbnail'
