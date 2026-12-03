import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SlidesUIProvider } from '../chrome-ui'
import { SlidePasswordGate } from '../components/config/password-gate'
import { MobilePresentationLayout } from '../components/mobile/mobile-layout'
import { DesktopPresentationLayout } from '../components/presentation/desktop-layout'
import { useDeckOutline } from '../hooks/use-deck-outline'
import { useFullscreen } from '../hooks/use-fullscreen'
import { useIsMobile } from '../hooks/use-is-mobile'
import { usePresenterPip } from '../hooks/use-presenter-pip'
import { useSlidesDom } from '../hooks/use-slides-dom'
import { useSyllabus } from '../hooks/use-syllabus'
import { useSyllabusToggle } from '../hooks/use-syllabus-toggle'
import { FRAME_PADDING_PX, TYPOGRAPHY_SCALE_VALUES, useSlideConfig } from '../stores/config-store'
import {
  isPlayerNavEnabled,
  isTypingTarget,
  PAGE_NAV_NEXT_KEYS,
  PAGE_NAV_PREV_KEYS,
  retainPlayerFocus,
  shouldHandlePlayerKeys,
} from './player-keyboard'
import type { SlidesPlayerProps } from './slides-player-types'

/**
 * Host-agnostic presentation player. Receives a fully-loaded deck and renders
 * the full presentation UI (stage, sidebar, toolbar, keyboard nav).
 *
 * The host is responsible for: page meta, content loading, gate persistence,
 * and routing. This component only handles presentation orchestration.
 */
export function SlidesPlayer({
  deck,
  initialSlide = 0,
  onBack,
  onSlideChange,
  onToggleSource,
  isSourceOpen,
  keyboardActive = true,
  showBackButton = true,
  showMobileTitleBar = true,
  ui,
  gateProvider,
  renderCodeGate,
}: SlidesPlayerProps) {
  const [deckUnlocked, setDeckUnlocked] = useState(() => {
    if (!gateProvider) return true
    const isLocked = deck.meta.locked ?? false
    if (!isLocked) return true
    return gateProvider.isUnlocked(deck.slug)
  })

  const isLocked = deck.meta.locked ?? false

  const body =
    isLocked && !deckUnlocked ? (
      <div className="bg-background flex h-full min-h-0 items-center justify-center px-4">
        <SlidePasswordGate
          deckTitle={deck.meta.title}
          gateProvider={gateProvider!}
          onBack={onBack}
          onUnlock={() => setDeckUnlocked(true)}
          renderCodeGate={renderCodeGate}
          slug={deck.slug}
        />
      </div>
    ) : (
      <SlidesPlayerMounted
        deck={deck}
        initialSlide={initialSlide}
        isSourceOpen={isSourceOpen}
        keyboardActive={keyboardActive}
        onBack={onBack}
        onSlideChange={onSlideChange}
        onToggleSource={onToggleSource}
        showBackButton={showBackButton}
        showMobileTitleBar={showMobileTitleBar}
      />
    )

  return <SlidesUIProvider components={ui ?? {}}>{body}</SlidesUIProvider>
}

function SlidesPlayerMounted({
  deck,
  initialSlide,
  onBack,
  onSlideChange,
  onToggleSource,
  isSourceOpen,
  keyboardActive,
  showBackButton,
  showMobileTitleBar,
}: {
  deck: SlidesPlayerProps['deck']
  initialSlide: number
  onBack: () => void
  onSlideChange?: (index: number) => void
  onToggleSource?: () => void
  isSourceOpen?: boolean
  keyboardActive: boolean
  showBackButton: boolean
  showMobileTitleBar: boolean
}) {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(initialSlide)
  const [showGrid, setShowGrid] = useState(false)
  const [showOverview, setShowOverview] = useState(false)
  const [isConfigOpen, setIsConfigOpen] = useState(false)
  const [isSidebarVisible, setIsSidebarVisible] = useState(true)
  const [sidebarWidth, setSidebarWidth] = useState(208)
  const [syllabusWidth, setSyllabusWidth] = useState(400)
  const [contentVersion, setContentVersion] = useState(0)
  const configButtonRef = useRef<HTMLButtonElement>(null)
  const contentAreaRef = useRef<HTMLDivElement>(null)

  const configPadding = useSlideConfig(state => state.padding)
  const showPagination = useSlideConfig(state => state.showPagination)
  const showInlineTalkTrack = useSlideConfig(state => state.showInlineTalkTrack)
  const typographyScale = useSlideConfig(state => state.typographyScale)
  const framePadding = FRAME_PADDING_PX[configPadding]
  const typographyScaleValue = TYPOGRAPHY_SCALE_VALUES[typographyScale]

  const { containerRef, isFullscreen, toggleFullscreen } = useFullscreen()
  const presenterPip = usePresenterPip()
  // Mobile has no fullscreen container — keep a dedicated focus root.
  const mobilePlayerRef = useRef<HTMLDivElement>(null)

  const isMobile = useIsMobile()

  // When the layout switches (mobile ↔ desktop), the div holding ref={contentRef}
  // remounts. useSlidesDom's effects don't see the new node because contentRef is
  // a plain ref — bumping contentVersion forces a re-scan before the browser paints.
  // isMobile is the change trigger, not a value consumed in the body
  useLayoutEffect(() => {
    setContentVersion(v => v + 1)
  }, [isMobile])

  const { contentRef, slideCount, currentTalkTrack, currentSection, domGeneration } = useSlidesDom(
    currentSlideIndex,
    contentVersion,
    true
  )
  const outline = useDeckOutline(contentRef, domGeneration)
  const { hasSyllabus } = useSyllabus(contentRef, domGeneration)
  const { isSyllabusActive, toggleSyllabus, closeSyllabus, shareUrl } = useSyllabusToggle({
    hasSyllabus,
    slug: deck.slug,
  })

  // Clamp to a valid index once slideCount resolves from MDX
  useEffect(() => {
    if (slideCount < 1) {
      return
    }
    setCurrentSlideIndex(prev => (prev >= slideCount ? slideCount - 1 : prev))
  }, [slideCount])

  // Notify host of slide changes without pushing history entries
  useEffect(() => {
    onSlideChange?.(currentSlideIndex)
  }, [currentSlideIndex, onSlideChange])

  const goNext = useCallback(() => {
    setCurrentSlideIndex(prev => Math.min(prev + 1, slideCount - 1))
  }, [slideCount])

  const goPrev = useCallback(() => {
    setCurrentSlideIndex(prev => Math.max(prev - 1, 0))
  }, [])

  const goFirst = useCallback(() => {
    setCurrentSlideIndex(0)
  }, [])

  const goLast = useCallback(() => {
    setCurrentSlideIndex(slideCount - 1)
  }, [slideCount])

  const handleOverviewSelect = useCallback((index: number) => {
    setCurrentSlideIndex(index)
    setShowOverview(false)
  }, [])

  // Keyboard navigation — document-level so keys keep working after focus
  // leaves the player (virtualized thumbnails unmount; OS window chrome focus).
  // Refs keep volatile values current so the listener is registered once.
  const goNextRef = useRef(goNext)
  const goPrevRef = useRef(goPrev)
  const goFirstRef = useRef(goFirst)
  const goLastRef = useRef(goLast)
  const showOverviewRef = useRef(showOverview)
  const isConfigOpenRef = useRef(isConfigOpen)
  const keyboardActiveRef = useRef(keyboardActive)
  const presenterOpenRef = useRef(presenterPip.isOpen)
  const toggleFullscreenRef = useRef(toggleFullscreen)
  const togglePresenterRef = useRef(presenterPip.toggle)
  const toggleOverviewRef = useRef(() => setShowOverview(prev => !prev))
  const toggleGridRef = useRef(() => setShowGrid(prev => !prev))
  const toggleConfigRef = useRef(() => setIsConfigOpen(prev => !prev))
  const closeConfigRef = useRef(() => setIsConfigOpen(false))
  goNextRef.current = goNext
  goPrevRef.current = goPrev
  goFirstRef.current = goFirst
  goLastRef.current = goLast
  showOverviewRef.current = showOverview
  isConfigOpenRef.current = isConfigOpen
  keyboardActiveRef.current = keyboardActive
  presenterOpenRef.current = presenterPip.isOpen
  toggleFullscreenRef.current = toggleFullscreen
  togglePresenterRef.current = presenterPip.toggle
  toggleOverviewRef.current = () => setShowOverview(prev => !prev)
  toggleGridRef.current = () => setShowGrid(prev => !prev)
  toggleConfigRef.current = () => setIsConfigOpen(prev => !prev)
  closeConfigRef.current = () => setIsConfigOpen(false)

  /** Desktop fullscreen root, or mobile focus root. */
  const getPlayerEl = useCallback(
    () => containerRef.current ?? mobilePlayerRef.current,
    [containerRef]
  )

  // Shared keydown logic for the main player and the PiP presenter window.
  // Returns true when the key was handled (and preventDefault was called).
  const handleNavKeyDown = useCallback(
    (e: KeyboardEvent): boolean => {
      const playerEl = getPlayerEl()
      // Live DOM checks — don't rely solely on React `isFullscreen` / host focus.
      if (
        !isPlayerNavEnabled({
          keyboardActive: keyboardActiveRef.current,
          playerEl,
          presenterOpen: presenterOpenRef.current,
          eventTarget: e.target,
        })
      ) {
        return false
      }
      if (isTypingTarget(e.target)) return false

      const key = e.key
      const inFullscreen = Boolean(document.fullscreenElement)

      if (key === 'Escape') {
        if (isConfigOpenRef.current) {
          e.preventDefault()
          closeConfigRef.current()
          return true
        }
        if (showOverviewRef.current) {
          e.preventDefault()
          setShowOverview(false)
          return true
        }
        // Let the browser exit fullscreen on Escape; close presenter PiP otherwise.
        return false
      }

      // Don't drive slide nav while the settings panel has focus trap active —
      // except Escape (handled above) and the C toggle.
      if (isConfigOpenRef.current && key !== 'c' && key !== 'C') {
        return false
      }

      let handled = true
      if (PAGE_NAV_NEXT_KEYS.has(key)) {
        goNextRef.current()
      } else if (PAGE_NAV_PREV_KEYS.has(key)) {
        goPrevRef.current()
      } else if (key === 'Home') {
        goFirstRef.current()
      } else if (key === 'End') {
        goLastRef.current()
      } else if (key === 'f' || key === 'F') {
        toggleFullscreenRef.current()
      } else if (key === 'p' || key === 'P') {
        void togglePresenterRef.current()
      } else if (key === 'o' || key === 'O') {
        toggleOverviewRef.current()
      } else if (key === 'g' || key === 'G') {
        toggleGridRef.current()
      } else if (key === 'c' || key === 'C') {
        // Settings chrome is hidden in fullscreen / presenter — skip.
        if (inFullscreen || presenterOpenRef.current) {
          return false
        }
        toggleConfigRef.current()
      } else {
        handled = false
      }

      if (handled) {
        e.preventDefault()
      }
      return handled
    },
    [getPlayerEl]
  )

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!shouldHandlePlayerKeys(e, getPlayerEl())) return
      if (handleNavKeyDown(e)) {
        retainPlayerFocus(getPlayerEl())
      }
    }
    // Capture so we see keys before OS window scroll / other bubbling handlers.
    window.addEventListener('keydown', handleKeyDown, true)
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [getPlayerEl, handleNavKeyDown])

  // Forward navigation keys typed while the presenter PiP window has focus.
  const pipWindow = presenterPip.pipWindow
  useEffect(() => {
    if (!pipWindow) return
    const handlePipKeyDown = (e: KeyboardEvent) => {
      handleNavKeyDown(e)
    }
    pipWindow.addEventListener('keydown', handlePipKeyDown)
    return () => {
      pipWindow.removeEventListener('keydown', handlePipKeyDown)
    }
  }, [pipWindow, handleNavKeyDown])

  useEffect(() => {
    retainPlayerFocus(getPlayerEl())
  }, [getPlayerEl])

  // After entering fullscreen, move focus onto the fullscreen element so
  // subsequent shortcuts aren't lost outside the FS subtree.
  useEffect(() => {
    if (!isFullscreen) return
    retainPlayerFocus(getPlayerEl())
  }, [getPlayerEl, isFullscreen])

  const handleRefreshDeck = useCallback(() => {
    setContentVersion(v => v + 1)
  }, [])

  if (isMobile) {
    return (
      <div
        className="flex h-full flex-col bg-transparent outline-none"
        ref={mobilePlayerRef}
        tabIndex={-1}
      >
        <div className="min-h-0 flex-1">
          <MobilePresentationLayout
            configButtonRef={configButtonRef}
            contentRef={contentRef}
            currentSlideIndex={currentSlideIndex}
            deck={deck}
            deckVersion={0}
            domGeneration={domGeneration}
            framePadding={framePadding}
            goNext={goNext}
            goPrev={goPrev}
            handleOverviewSelect={handleOverviewSelect}
            hasSyllabus={hasSyllabus}
            isConfigOpen={isConfigOpen}
            isSyllabusActive={isSyllabusActive}
            onBack={onBack}
            onCloseConfig={() => setIsConfigOpen(false)}
            onToggleConfig={() => setIsConfigOpen(prev => !prev)}
            onToggleOverview={() => setShowOverview(prev => !prev)}
            onToggleSyllabus={toggleSyllabus}
            outline={outline}
            shareUrl={shareUrl}
            showOverview={showOverview}
            showBackButton={showBackButton}
            showTitleBar={showMobileTitleBar}
            slideCount={slideCount}
            typographyScaleValue={typographyScaleValue}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-transparent">
      <DesktopPresentationLayout
        configButtonRef={configButtonRef}
        containerRef={containerRef}
        contentAreaRef={contentAreaRef}
        contentRef={contentRef}
        currentSection={currentSection}
        currentSlideIndex={currentSlideIndex}
        currentTalkTrack={currentTalkTrack}
        deck={deck}
        deckVersion={0}
        domGeneration={domGeneration}
        framePadding={framePadding}
        handleOverviewSelect={handleOverviewSelect}
        hasSyllabus={hasSyllabus}
        isConfigOpen={isConfigOpen}
        isFullscreen={isFullscreen}
        isOverlay={false}
        isSidebarVisible={isSidebarVisible}
        isSourceOpen={isSourceOpen}
        isSyllabusActive={isSyllabusActive}
        onBack={onBack}
        onCloseConfig={() => setIsConfigOpen(false)}
        onCloseSidebar={() => setIsSidebarVisible(false)}
        onCloseSyllabus={closeSyllabus}
        onRefreshDeck={handleRefreshDeck}
        onSyllabusWidthChange={setSyllabusWidth}
        onToggleConfig={() => setIsConfigOpen(prev => !prev)}
        onToggleFullscreen={toggleFullscreen}
        onToggleGrid={() => setShowGrid(prev => !prev)}
        onToggleOverview={() => setShowOverview(prev => !prev)}
        onTogglePresenter={() => {
          void presenterPip.toggle()
        }}
        onToggleSidebar={() => setIsSidebarVisible(prev => !prev)}
        onToggleSource={onToggleSource}
        onToggleSyllabus={toggleSyllabus}
        onWidthChange={setSidebarWidth}
        outline={outline}
        presenterPip={presenterPip}
        setCurrentSlideIndex={setCurrentSlideIndex}
        shareUrl={shareUrl}
        showGrid={showGrid}
        showBackButton={showBackButton}
        showInlineTalkTrack={showInlineTalkTrack}
        showOverview={showOverview}
        showPagination={showPagination}
        sidebarWidth={sidebarWidth}
        slideCount={slideCount}
        syllabusWidth={syllabusWidth}
        typographyScaleValue={typographyScaleValue}
      />
    </div>
  )
}
