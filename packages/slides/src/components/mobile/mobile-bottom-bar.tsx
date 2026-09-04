import { BookOpen, ChevronLeft, ChevronRight, LayoutGrid, SlidersHorizontal } from 'lucide-react'
import type { Ref } from 'react'
import {
  Button,
  ButtonGroup,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../primitives'

interface MobileBottomBarProps {
  configButtonRef: Ref<HTMLButtonElement>
  currentSlide: number
  hasSyllabus: boolean
  isConfigOpen: boolean
  isSyllabusActive: boolean
  onNext: () => void
  onPrev: () => void
  onToggleConfig: () => void
  onToggleOverview: () => void
  onToggleSyllabus: () => void
  showOverview: boolean
  slideCount: number
}

/**
 * One row: position on the left, actions clustered on the right.
 *
 * This used to stack two rows — secondary actions right-aligned above, then
 * navigation with the counter floated between edge-pinned arrows. That reads as
 * two separate strips rather than a toolbar, and it cost twice the height on
 * the surface with the least of it. Grouping the actions and letting the
 * counter sit as a status label puts the deck on the same shape as the resume
 * viewer's toolbar, which is the pattern the rest of the app already follows.
 */
export function MobileBottomBar({
  configButtonRef,
  currentSlide,
  hasSyllabus,
  isConfigOpen,
  isSyllabusActive,
  onNext,
  onPrev,
  onToggleConfig,
  onToggleOverview,
  onToggleSyllabus,
  showOverview,
  slideCount,
}: MobileBottomBarProps) {
  return (
    <div className="border-border/40 bg-background shrink-0 border-t">
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="text-muted-foreground min-w-0 truncate font-mono text-xs tabular-nums">
          {currentSlide + 1} / {slideCount}
        </span>

        <TooltipProvider>
          <div className="ms-auto flex items-center gap-1.5">
            <ButtonGroup size="icon-sm">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label={showOverview ? 'Hide overview' : 'Slide overview'}
                      onClick={onToggleOverview}
                      size="icon-sm"
                      type="button"
                      variant={showOverview ? 'secondary' : 'ghost'}
                    >
                      <LayoutGrid aria-hidden />
                    </Button>
                  }
                />
                <TooltipContent side="top">
                  {showOverview ? 'Hide overview' : 'Slide overview'}
                </TooltipContent>
              </Tooltip>

              {hasSyllabus && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        aria-label={isSyllabusActive ? 'Back to slides' : 'View syllabus'}
                        onClick={onToggleSyllabus}
                        size="icon-sm"
                        type="button"
                        variant={isSyllabusActive ? 'secondary' : 'ghost'}
                      >
                        <BookOpen aria-hidden />
                      </Button>
                    }
                  />
                  <TooltipContent side="top">
                    {isSyllabusActive ? 'Back to slides' : 'View syllabus'}
                  </TooltipContent>
                </Tooltip>
              )}

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label={isConfigOpen ? 'Close settings' : 'Slide settings'}
                      onClick={onToggleConfig}
                      ref={configButtonRef}
                      size="icon-sm"
                      type="button"
                      variant={isConfigOpen ? 'secondary' : 'ghost'}
                    >
                      <SlidersHorizontal aria-hidden />
                    </Button>
                  }
                />
                <TooltipContent side="top">
                  {isConfigOpen ? 'Close settings' : 'Slide settings'}
                </TooltipContent>
              </Tooltip>
            </ButtonGroup>

            {/* Navigation stays its own group — a paired stepper, the way the
                resume viewer groups its zoom controls. */}
            <ButtonGroup size="icon-sm">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label="Previous slide"
                      onClick={onPrev}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <ChevronLeft aria-hidden />
                    </Button>
                  }
                />
                <TooltipContent side="top">Previous slide</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label="Next slide"
                      onClick={onNext}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <ChevronRight aria-hidden />
                    </Button>
                  }
                />
                <TooltipContent side="top">Next slide</TooltipContent>
              </Tooltip>
            </ButtonGroup>
          </div>
        </TooltipProvider>
      </div>
    </div>
  )
}
