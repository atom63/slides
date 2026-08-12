import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { hasImageSrcLoaded, markImageSrcLoaded } from '../lib/media-cache'

// Tracks the currently-running entrance animation per slide element so we
// can cancel it before starting a new one when navigating rapidly. WeakMap
// lets the element (and animation) be GC'd once the slide is removed from DOM.
const slideEntranceAnims = new WeakMap<HTMLElement, Animation>()
const hiddenMediaCleanupTimers = new WeakMap<HTMLElement, number>()
const autoplayVideoRestoreTimers = new WeakMap<HTMLElement, number>()
const imageRestoreFrames = new WeakMap<HTMLElement, number[]>()
const warmedImageSrcs = new Set<string>()
const NEXT_IMAGE_WARM_LIMIT = 4
const NEXT_IMAGE_WARM_DELAY_MS = 600
const HIDDEN_MEDIA_CLEANUP_DELAY_MS = 180
const AUTOPLAY_VIDEO_RESTORE_DELAY_MS = 140
const IMMEDIATE_IMAGE_RESTORE_LIMIT = 8
const IMAGE_RESTORE_BATCH_SIZE = 8

function isBreak(el: HTMLElement): boolean {
  return el.hasAttribute('data-slide-break')
}

function isTalkTrack(el: HTMLElement): boolean {
  return el.hasAttribute('data-slide-talktrack')
}

/** Join block-level children with double newlines so paragraphs stay separate when rendered as plain text. Falls back to textContent for leaf nodes. */
function extractBlockText(el: HTMLElement): string {
  if (el.children.length === 0) return el.textContent ?? ''
  const parts: string[] = []
  for (const child of el.children) {
    const text = (child as HTMLElement).textContent?.trim()
    if (text) {
      parts.push(text)
    }
  }
  return parts.join('\n\n')
}

function isSection(el: HTMLElement): boolean {
  return el.hasAttribute('data-slide-section')
}

function isSyllabus(el: HTMLElement): boolean {
  return el.hasAttribute('data-slide-syllabus')
}

function hideElement(el: HTMLElement) {
  if (el.style.display === 'none') {
    return
  }
  const restoreFrames = imageRestoreFrames.get(el)
  if (restoreFrames) {
    for (const frame of restoreFrames) {
      window.cancelAnimationFrame(frame)
    }
    imageRestoreFrames.delete(el)
  }
  const videoRestoreTimer = autoplayVideoRestoreTimers.get(el)
  if (videoRestoreTimer !== undefined) {
    window.clearTimeout(videoRestoreTimer)
    autoplayVideoRestoreTimers.delete(el)
  }
  el.style.display = 'none'
  // Cancel any in-flight entrance animation so it doesn't run as a ghost on a
  // display:none element. Animation.cancel() fires oncancel (not onfinish), so
  // we also delete the WeakMap entry here — onfinish won't do it.
  const anim = slideEntranceAnims.get(el)
  if (anim) {
    anim.cancel()
    slideEntranceAnims.delete(el)
  }
  for (const video of el.querySelectorAll<HTMLVideoElement>('video')) {
    video.pause()
  }
  for (const reveal of el.querySelectorAll<HTMLElement>('.reveal')) {
    for (const animation of reveal.getAnimations()) animation.cancel()
  }

  const previousTimer = hiddenMediaCleanupTimers.get(el)
  if (previousTimer !== undefined) {
    window.clearTimeout(previousTimer)
  }
  const timer = window.setTimeout(() => {
    hiddenMediaCleanupTimers.delete(el)
    if (el.style.display !== 'none') {
      return
    }
    for (const image of el.querySelectorAll<HTMLImageElement>('img')) {
      const src = image.getAttribute('src')
      if (src !== null) {
        if (image.complete && image.naturalWidth > 0) {
          markImageSrcLoaded(src)
        }
        image.dataset.deferredSrc = src
        image.removeAttribute('src')
      }
    }
    for (const video of el.querySelectorAll<HTMLVideoElement>('video')) {
      // Remove <source> srcs to release the WebMediaPlayer. Chrome creates one
      // WebMediaPlayer per <video> element in the document; with many slides in
      // the tree the count exceeds Chrome's limit (~75) and floods the console
      // with "too many WebMediaPlayers" warnings. Storing the src in a data
      // attribute lets showElement restore it without a React re-render.
      for (const source of video.querySelectorAll<HTMLSourceElement>('source')) {
        const src = source.getAttribute('src')
        if (src !== null) {
          source.dataset.deferredSrc = src
          source.removeAttribute('src')
        }
      }
      video.load()
    }
  }, HIDDEN_MEDIA_CLEANUP_DELAY_MS)
  hiddenMediaCleanupTimers.set(el, timer)
}

function restoreDeferredImage(image: HTMLImageElement, deferred: string, priority: 'high' | 'low') {
  const markLoaded = () => {
    markImageSrcLoaded(deferred)
    image.dataset.loaded = 'true'
    image.parentElement?.setAttribute('data-slide-media-loaded', 'true')
  }
  if (image.complete && image.naturalWidth > 0) {
    markLoaded()
  } else {
    image.addEventListener('load', markLoaded, { once: true })
  }
  image.setAttribute('fetchpriority', priority)
  image.setAttribute('src', deferred)
  image.removeAttribute('data-deferred-src')
}

function restoreVisibleImages(el: HTMLElement) {
  const images = Array.from(el.querySelectorAll<HTMLImageElement>('img[data-deferred-src]'))
  if (images.length === 0) {
    return
  }

  const restoreBatch = (start: number, batchSize: number) => {
    if (el.style.display === 'none') {
      return
    }
    const end = Math.min(start + batchSize, images.length)
    for (let i = start; i < end; i++) {
      const image = images[i]
      const deferred = image?.dataset.deferredSrc
      if (image && deferred !== undefined) {
        restoreDeferredImage(image, deferred, start === 0 ? 'high' : 'low')
      }
    }
    if (end < images.length) {
      const frame = window.requestAnimationFrame(() => restoreBatch(end, IMAGE_RESTORE_BATCH_SIZE))
      const frames = imageRestoreFrames.get(el) ?? []
      frames.push(frame)
      imageRestoreFrames.set(el, frames)
    }
  }

  restoreBatch(0, IMMEDIATE_IMAGE_RESTORE_LIMIT)
}

function restoreVideoSources(video: HTMLVideoElement): void {
  let restored = false
  for (const source of video.querySelectorAll<HTMLSourceElement>('source')) {
    const deferred = source.dataset.deferredSrc
    if (deferred !== undefined) {
      source.setAttribute('src', deferred)
      source.removeAttribute('data-deferred-src')
      restored = true
    }
  }
  if (restored) video.load()
}

function showElement(el: HTMLElement, animate: boolean) {
  const pendingCleanup = hiddenMediaCleanupTimers.get(el)
  if (pendingCleanup !== undefined) {
    window.clearTimeout(pendingCleanup)
    hiddenMediaCleanupTimers.delete(el)
  }
  el.style.display = ''

  // Restore image srcs only for the visible slide. Dense slides restore in
  // small batches so one arrow-key navigation does not set dozens of `src`s
  // in the same layout pass.
  restoreVisibleImages(el)

  // Manual videos need their source immediately. Autoplay media waits until
  // after the slide's first paint so decoder setup cannot delay navigation.
  for (const video of el.querySelectorAll<HTMLVideoElement>('video:not([autoplay])')) {
    restoreVideoSources(video)
  }
  if (el.querySelector('video[autoplay]')) {
    const timer = window.setTimeout(() => {
      autoplayVideoRestoreTimers.delete(el)
      if (el.style.display === 'none') return
      for (const video of el.querySelectorAll<HTMLVideoElement>('video[autoplay]')) {
        restoreVideoSources(video)
        video.play().catch(() => {
          // autoplay blocked by browser policy — ignore
        })
      }
    }, AUTOPLAY_VIDEO_RESTORE_DELAY_MS)
    autoplayVideoRestoreTimers.set(el, timer)
  }

  // Replay reveals through WAAPI so navigation never forces a synchronous
  // layout read just to reset CSS animations.
  const reveals = el.querySelectorAll<HTMLElement>('.reveal')
  if (reveals.length > 0) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    for (let index = 0; index < reveals.length; index++) {
      const reveal = reveals[index]
      if (!reveal) continue
      for (const animation of reveal.getAnimations()) animation.cancel()
      if (prefersReducedMotion) continue
      const stagger = Number.parseFloat(reveal.style.getPropertyValue('--stagger-index'))
      reveal.animate(
        [
          { opacity: 0, transform: 'translate3d(0, 18px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ],
        {
          delay: (Number.isFinite(stagger) ? stagger : index) * 80,
          duration: 420,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'both',
        }
      )
    }
  }

  if (animate) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!prefersReducedMotion) {
      // Cancel any still-running entrance animation so rapid navigation doesn't
      // stack multiple Animation objects on the same element.
      slideEntranceAnims.get(el)?.cancel()
      const anim = el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 180,
        easing: 'ease-out',
      })
      slideEntranceAnims.set(el, anim)
      anim.onfinish = () => {
        slideEntranceAnims.delete(el)
      }
    }
  }
}

interface NetworkInformationLike {
  effectiveType?: string
  saveData?: boolean
}

function shouldWarmImages(): boolean {
  const connection = (navigator as Navigator & { connection?: NetworkInformationLike }).connection
  if (connection?.saveData) return false
  return connection?.effectiveType !== 'slow-2g' && connection?.effectiveType !== '2g'
}

function warmNextImages(slides: HTMLElement[][], currentSlide: number): () => void {
  const timeout = window.setTimeout(() => {
    if (!shouldWarmImages()) return

    const urls: string[] = []
    for (const el of slides[currentSlide + 1] ?? []) {
      for (const image of el.querySelectorAll<HTMLImageElement>('img[data-deferred-src]')) {
        const src = image.dataset.deferredSrc
        if (src && !hasImageSrcLoaded(src) && !warmedImageSrcs.has(src)) {
          urls.push(src)
        }
        if (urls.length >= NEXT_IMAGE_WARM_LIMIT) {
          break
        }
      }
      if (urls.length >= NEXT_IMAGE_WARM_LIMIT) {
        break
      }
    }

    for (const src of urls) {
      warmedImageSrcs.add(src)
      const image = new Image()
      image.onload = () => {
        markImageSrcLoaded(src)
        void image.decode().catch(() => {
          // Some animated or cross-origin formats do not support decode().
        })
      }
      image.onerror = () => warmedImageSrcs.delete(src)
      image.decoding = 'async'
      image.setAttribute('fetchpriority', 'low')
      image.src = src
    }
  }, NEXT_IMAGE_WARM_DELAY_MS)

  return () => window.clearTimeout(timeout)
}

interface DeckDomIndex {
  metadata: HTMLElement[]
  sections: Array<string | null>
  slides: HTMLElement[][]
  talkTracks: Array<string | null>
}

function buildDeckDomIndex(children: HTMLCollection): DeckDomIndex {
  const metadata: HTMLElement[] = []
  const slides: HTMLElement[][] = [[]]
  const talkTracks: Array<string | null> = [null]
  const sections: Array<string | null> = [null]
  let slideIdx = 0
  let currentSection: string | null = null

  for (const child of children) {
    const el = child as HTMLElement
    if (isBreak(el)) {
      metadata.push(el)
      slideIdx++
      slides[slideIdx] = []
      talkTracks[slideIdx] = null
      sections[slideIdx] = currentSection
      continue
    }
    if (isSection(el)) {
      metadata.push(el)
      currentSection = el.textContent?.trim() || null
      sections[slideIdx] = currentSection
      continue
    }
    if (isTalkTrack(el)) {
      metadata.push(el)
      talkTracks[slideIdx] = extractBlockText(el)
      continue
    }
    if (isSyllabus(el)) {
      metadata.push(el)
      continue
    }
    slides[slideIdx]?.push(el)
  }

  return { metadata, sections, slides, talkTracks }
}

function initializeDeckVisibility(
  index: DeckDomIndex,
  currentSlide: number,
  shouldAnimate: boolean
): void {
  for (const el of index.metadata) hideElement(el)
  for (let slideIdx = 0; slideIdx < index.slides.length; slideIdx++) {
    for (const el of index.slides[slideIdx] ?? []) {
      if (slideIdx === currentSlide) showElement(el, shouldAnimate)
      else hideElement(el)
    }
  }
}

function switchVisibleSlide(
  index: DeckDomIndex,
  previousSlide: number,
  currentSlide: number
): void {
  for (const el of index.slides[previousSlide] ?? []) hideElement(el)
  for (const el of index.slides[currentSlide] ?? []) showElement(el, true)
}

/**
 * @param currentSlide - Index of the currently visible slide.
 * @param contentGeneration - Bumped when the deck MDX is manually refreshed.
 * @param isActive - Whether the content container is mounted in the DOM.
 *   Pass `false` while the deck is gated (e.g. password lock) so the hook
 *   can attach its observer / rescan as soon as the container appears.
 *   Without this signal, both effects would early-return on the initial
 *   render (when `contentRef.current` is null) and never re-run after the
 *   gate clears, leaving every slide visible at once.
 */
export function useSlidesDom(currentSlide: number, contentGeneration = 0, isActive = true) {
  const contentRef = useRef<HTMLDivElement>(null)
  const [slideCount, setSlideCount] = useState(0)
  const [currentTalkTrack, setCurrentTalkTrack] = useState<string | null>(null)
  const [currentSection, setCurrentSection] = useState<string | null>(null)
  const [domGeneration, setDomGeneration] = useState(0)
  const prevSlideRef = useRef(-1)
  const prevIsActiveRef = useRef(false)
  const domIndexRef = useRef<{
    container: HTMLElement
    contentGeneration: number
    domGeneration: number
    index: DeckDomIndex
  } | null>(null)

  // When content transitions from inactive → active (e.g. password gate
  // dismissed), bump domGeneration so useSyllabus / useDeckOutline re-scan
  // the newly mounted content. The MutationObserver can't cover this case
  // because it is set up in a useEffect (after paint) while the content is
  // already committed to the DOM by then.
  useLayoutEffect(() => {
    if (isActive && !prevIsActiveRef.current) {
      setDomGeneration(g => g + 1)
    }
    prevIsActiveRef.current = isActive
  }, [isActive])

  // Watch for structural changes inside the content container (HMR module
  // swaps add/remove slide nodes) and bump domGeneration so the rescan effect
  // and downstream thumbnail clones invalidate. Observed scope is intentionally
  // narrow:
  //   - childList + subtree → catches added/removed slides (HMR, dynamic content)
  //   - NO attributes → showElement/hideElement set inline styles; observing
  //     them would create an infinite loop with the rescan effect below.
  //   - NO characterData → runtime stateful slides updating text would
  //     constantly bust thumbnail clones.
  // Mutations are coalesced via rAF so a burst of HMR updates triggers one bump.
  useEffect(() => {
    if (!isActive) {
      return
    }
    const container = contentRef.current
    if (!container) {
      return
    }

    let raf = 0
    const bump = () => {
      if (raf !== 0) {
        return
      }
      raf = requestAnimationFrame(() => {
        raf = 0
        setDomGeneration(g => g + 1)
      })
    }

    const observer = new MutationObserver(bump)
    observer.observe(container, { childList: true, subtree: true })
    return () => {
      if (raf !== 0) {
        cancelAnimationFrame(raf)
      }
      observer.disconnect()
    }
  }, [isActive])

  // After a print cycle the browser briefly applies @media print layout,
  // which causes the SlideStage ResizeObserver to fire and can clear the
  // manually-set display:none inline styles during React reconciliation.
  // No tracked dependency changes after afterprint, so processChildren
  // would never re-run without this listener. The rAF defers the bump
  // until the browser has removed print CSS and restored screen layout.
  useEffect(() => {
    const handleAfterPrint = () => {
      requestAnimationFrame(() => {
        setDomGeneration(g => g + 1)
      })
    }
    window.addEventListener('afterprint', handleAfterPrint)
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint)
    }
  }, [])

  // contentGeneration bumps when MDX is manually refreshed (deckVersion).
  // domGeneration bumps when the DOM mutates (HMR, dynamic structural changes).
  // isActive flips when a gate (e.g. password lock) clears and the container
  // mounts. Any of these should trigger a rescan.
  // intentional invalidation when deck DOM is replaced
  useLayoutEffect(() => {
    if (!isActive) {
      return
    }
    const container = contentRef.current
    if (!container) {
      return
    }

    const cached = domIndexRef.current
    const shouldRebuildIndex =
      !cached ||
      cached.container !== container ||
      cached.contentGeneration !== contentGeneration ||
      cached.domGeneration !== domGeneration
    const index = shouldRebuildIndex ? buildDeckDomIndex(container.children) : cached.index
    if (shouldRebuildIndex) {
      domIndexRef.current = { container, contentGeneration, domGeneration, index }
    }

    const previousSlide = prevSlideRef.current
    const isFirstRender = previousSlide === -1
    const slideChanged = prevSlideRef.current !== currentSlide
    const shouldAnimate = slideChanged && !isFirstRender

    if (shouldRebuildIndex) initializeDeckVisibility(index, currentSlide, shouldAnimate)
    else if (slideChanged) switchVisibleSlide(index, previousSlide, currentSlide)

    const cancelWarmNextImages = slideChanged
      ? warmNextImages(index.slides, currentSlide)
      : undefined

    prevSlideRef.current = currentSlide
    setSlideCount(c => (c === index.slides.length ? c : index.slides.length))
    const talkTrack = index.talkTracks[currentSlide] ?? null
    const section = index.sections[currentSlide] ?? null
    setCurrentTalkTrack(t => (t === talkTrack ? t : talkTrack))
    setCurrentSection(s => (s === section ? s : section))

    return cancelWarmNextImages
  }, [currentSlide, contentGeneration, domGeneration, isActive])

  return useMemo(
    () => ({ contentRef, slideCount, currentTalkTrack, currentSection, domGeneration }),
    [slideCount, currentTalkTrack, currentSection, domGeneration]
  )
}
