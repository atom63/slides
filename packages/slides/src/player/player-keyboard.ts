/**
 * Pure helpers for slides player keyboard navigation.
 * Kept free of React so gating rules can be unit-tested.
 */

export const PAGE_NAV_NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown', 'PageDown', ' '])
export const PAGE_NAV_PREV_KEYS = new Set(['ArrowLeft', 'ArrowUp', 'PageUp'])

export function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

/** True when `playerEl` owns the current document fullscreen element. */
export function playerOwnsFullscreen(playerEl: HTMLElement | null): boolean {
  if (!playerEl) return false
  const fullscreenEl = document.fullscreenElement
  if (!(fullscreenEl instanceof HTMLElement)) return false
  return fullscreenEl === playerEl || playerEl.contains(fullscreenEl)
}

/**
 * Whether slide nav should run for this key event.
 *
 * Prefer live DOM signals over host `keyboardActive`: fullscreen and
 * in-player focus must keep working even when the OS window-focus flag lags
 * (common after chrome unmounts on entering fullscreen / presenter mode).
 */
export function isPlayerNavEnabled(options: {
  keyboardActive: boolean
  playerEl: HTMLElement | null
  presenterOpen: boolean
  eventTarget: EventTarget | null
}): boolean {
  const { keyboardActive, playerEl, presenterOpen, eventTarget } = options
  if (keyboardActive || presenterOpen) return true
  if (playerOwnsFullscreen(playerEl)) return true
  if (playerEl && eventTarget instanceof Node && playerEl.contains(eventTarget)) return true
  const active = document.activeElement
  if (playerEl && active instanceof Node && playerEl.contains(active)) return true
  return false
}

/**
 * Decide whether a keydown should drive slide navigation on the main window.
 */
export function shouldHandlePlayerKeys(e: KeyboardEvent, playerEl: HTMLElement | null): boolean {
  if (!playerEl) return false
  if (isTypingTarget(e.target)) return false

  const target = e.target
  if (!(target instanceof Node)) return false

  if (playerOwnsFullscreen(playerEl)) return true
  if (playerEl.contains(target)) return true
  if (target === document.body || target === document.documentElement) return true

  const windowFrame = playerEl.closest('[data-window-frame]')
  if (windowFrame?.contains(target)) return true

  return false
}

/**
 * Keep focus inside the fullscreen subtree — focusing a parent of the
 * fullscreen element breaks subsequent presentation keys in some browsers.
 */
export function retainPlayerFocus(playerEl: HTMLElement | null) {
  const fullscreenEl = document.fullscreenElement
  if (fullscreenEl instanceof HTMLElement && playerEl) {
    if (fullscreenEl === playerEl || playerEl.contains(fullscreenEl)) {
      if (!fullscreenEl.hasAttribute('tabindex')) {
        fullscreenEl.tabIndex = -1
      }
      fullscreenEl.focus({ preventScroll: true })
      return
    }
  }
  if (playerEl && !playerEl.hasAttribute('tabindex')) {
    playerEl.tabIndex = -1
  }
  playerEl?.focus({ preventScroll: true })
}
