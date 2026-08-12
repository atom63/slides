const loadedImageSrcs = new Set<string>()
const listeners = new Set<() => void>()
const MEDIA_CACHE_NOTIFY_DELAY_MS = 240
let version = 0
let notifyTimer = 0

function flushImageMediaCache(): void {
  notifyTimer = 0
  version += 1
  for (const listener of listeners) {
    listener()
  }
}

function scheduleImageMediaCacheNotify(): void {
  if (notifyTimer !== 0) {
    return
  }
  if (typeof window === 'undefined') {
    flushImageMediaCache()
    return
  }
  notifyTimer = window.setTimeout(flushImageMediaCache, MEDIA_CACHE_NOTIFY_DELAY_MS)
}

export function markImageSrcLoaded(src: string | undefined): void {
  if (src && !loadedImageSrcs.has(src)) {
    loadedImageSrcs.add(src)
    scheduleImageMediaCacheNotify()
  }
}

export function hasImageSrcLoaded(src: string | undefined): boolean {
  return Boolean(src && loadedImageSrcs.has(src))
}

export function subscribeImageMediaCache(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getImageMediaCacheVersion(): number {
  return version
}
