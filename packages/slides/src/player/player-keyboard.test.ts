import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  isPlayerNavEnabled,
  playerOwnsFullscreen,
  retainPlayerFocus,
  shouldHandlePlayerKeys,
} from './player-keyboard'

function stubFullscreenElement(el: Element | null) {
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => el,
  })
}

describe('playerOwnsFullscreen', () => {
  afterEach(() => {
    stubFullscreenElement(null)
  })

  it('is true when the player element itself is fullscreen', () => {
    const player = document.createElement('div')
    stubFullscreenElement(player)
    expect(playerOwnsFullscreen(player)).toBe(true)
  })

  it('is true when a descendant is fullscreen', () => {
    const player = document.createElement('div')
    const child = document.createElement('div')
    player.appendChild(child)
    stubFullscreenElement(child)
    expect(playerOwnsFullscreen(player)).toBe(true)
  })

  it('is false when fullscreen belongs to another tree', () => {
    const player = document.createElement('div')
    const other = document.createElement('div')
    stubFullscreenElement(other)
    expect(playerOwnsFullscreen(player)).toBe(false)
  })
})

describe('isPlayerNavEnabled', () => {
  afterEach(() => {
    stubFullscreenElement(null)
  })

  it('stays enabled in owned fullscreen even when the host marks keyboard inactive', () => {
    const player = document.createElement('div')
    stubFullscreenElement(player)
    expect(
      isPlayerNavEnabled({
        keyboardActive: false,
        playerEl: player,
        presenterOpen: false,
        eventTarget: document.body,
      })
    ).toBe(true)
  })

  it('stays enabled while the presenter PiP is open', () => {
    const player = document.createElement('div')
    expect(
      isPlayerNavEnabled({
        keyboardActive: false,
        playerEl: player,
        presenterOpen: true,
        eventTarget: document.body,
      })
    ).toBe(true)
  })

  it('stays enabled when focus is inside the player', () => {
    const player = document.createElement('div')
    const stage = document.createElement('div')
    player.appendChild(stage)
    document.body.appendChild(player)
    stage.tabIndex = -1
    stage.focus()
    expect(
      isPlayerNavEnabled({
        keyboardActive: false,
        playerEl: player,
        presenterOpen: false,
        eventTarget: document.body,
      })
    ).toBe(true)
    player.remove()
  })

  it('is disabled when unfocused, not fullscreen, and not presenting', () => {
    const player = document.createElement('div')
    expect(
      isPlayerNavEnabled({
        keyboardActive: false,
        playerEl: player,
        presenterOpen: false,
        eventTarget: document.body,
      })
    ).toBe(false)
  })
})

describe('shouldHandlePlayerKeys', () => {
  afterEach(() => {
    stubFullscreenElement(null)
  })

  it('accepts keys while the player owns fullscreen regardless of target', () => {
    const player = document.createElement('div')
    document.body.appendChild(player)
    stubFullscreenElement(player)
    let handled = false
    const onKey = (e: KeyboardEvent) => {
      handled = shouldHandlePlayerKeys(e, player)
    }
    window.addEventListener('keydown', onKey, true)
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    window.removeEventListener('keydown', onKey, true)
    player.remove()
    expect(handled).toBe(true)
  })
})

describe('retainPlayerFocus', () => {
  afterEach(() => {
    stubFullscreenElement(null)
  })

  it('focuses the fullscreen element, not a parent outside it', () => {
    const player = document.createElement('div')
    const stage = document.createElement('div')
    player.appendChild(stage)
    const focus = vi.fn()
    stage.focus = focus
    stage.tabIndex = -1
    stubFullscreenElement(stage)
    retainPlayerFocus(player)
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  })
})
