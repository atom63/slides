import { useCallback, useEffect, useRef, useState } from 'react'

function focusFullscreenRoot(el: HTMLElement) {
  el.tabIndex = -1
  el.focus({ preventScroll: true })
}

export function useFullscreen() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    const handleChange = () => {
      const el = containerRef.current
      const active = el !== null && document.fullscreenElement === el
      setIsFullscreen(active)
      // Chrome drops key delivery if focus lands outside the fullscreen
      // element (common when the toolbar unmounts on enter). Pull focus back
      // synchronously on the fullscreenchange tick — don't wait for React.
      if (active && el) {
        focusFullscreenRoot(el)
      }
    }

    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])

  // While fullscreen, if focus escapes the FS root (e.g. unmounted chrome),
  // immediately reclaim it so arrow/space keys keep reaching the page.
  useEffect(() => {
    if (!isFullscreen) return
    const el = containerRef.current
    if (!el) return

    const reclaim = () => {
      if (document.fullscreenElement !== el) return
      const active = document.activeElement
      if (active instanceof Node && el.contains(active)) return
      focusFullscreenRoot(el)
    }

    // focusout bubbles; use capture so we run before the browser settles.
    el.addEventListener('focusout', reclaim)
    // Also reclaim just before handling keys if something stole focus.
    window.addEventListener('keydown', reclaim, true)
    reclaim()

    return () => {
      el.removeEventListener('focusout', reclaim)
      window.removeEventListener('keydown', reclaim, true)
    }
  }, [isFullscreen])

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) {
      return
    }

    if (document.fullscreenElement) {
      // Can reject if exiting is blocked; the fullscreenchange listener keeps
      // isFullscreen authoritative either way.
      document.exitFullscreen().catch(error => {
        console.error('Failed to exit fullscreen:', error)
      })
    } else {
      const el = containerRef.current
      focusFullscreenRoot(el)
      // Rejects on user denial / locked fullscreen — swallow so it doesn't
      // surface as an unhandled rejection.
      el.requestFullscreen()
        .then(() => {
          focusFullscreenRoot(el)
        })
        .catch(error => {
          console.error('Failed to enter fullscreen:', error)
        })
    }
  }, [])

  return { containerRef, isFullscreen, toggleFullscreen }
}
