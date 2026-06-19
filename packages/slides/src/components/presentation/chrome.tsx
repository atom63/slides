import { Button } from '@atom63/ui'
import { Icons } from '@atom63/ui/icons'
import { AnimatePresence, motion } from 'motion/react'
import type React from 'react'
import { memo, useEffect, useState } from 'react'
import { cn } from '../../lib/cn'

interface PresentationSidebarProps {
  children: React.ReactNode
  className?: string
  isOverlay?: boolean
  isVisible: boolean
  maxWidth?: number
  minWidth?: number
  onClose?: () => void
  onWidthChange?: (width: number) => void
  overlayMaxWidth?: number
  side?: 'left' | 'right'
  width: number
}

export function PresentationSidebar({
  children,
  className,
  isOverlay = false,
  isVisible,
  maxWidth = 320,
  minWidth = 160,
  onClose,
  onWidthChange,
  overlayMaxWidth = 280,
  side = 'left',
  width,
}: PresentationSidebarProps) {
  const [isResizing, setIsResizing] = useState(false)
  const [startX, setStartX] = useState(0)
  const [startWidth, setStartWidth] = useState(0)

  const handleMouseDown = (event: React.MouseEvent) => {
    if (isOverlay) return
    event.preventDefault()
    setIsResizing(true)
    setStartX(event.clientX)
    setStartWidth(width)
  }

  useEffect(() => {
    if (!isResizing) return

    const handleMouseMove = (event: MouseEvent) => {
      const delta = event.clientX - startX
      const adjustedDelta = side === 'right' ? -delta : delta
      const nextWidth = Math.max(minWidth, Math.min(maxWidth, startWidth + adjustedDelta))
      onWidthChange?.(nextWidth)
    }

    const handleMouseUp = () => setIsResizing(false)

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing, maxWidth, minWidth, onWidthChange, side, startWidth, startX])

  const effectiveWidth = isOverlay ? Math.min(width, overlayMaxWidth) : width

  return (
    <>
      <AnimatePresence initial={false}>
        {isVisible && isOverlay && (
          <motion.div
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-40 bg-black/40"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={onClose}
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>

      <motion.div
        animate={{ width: isVisible ? effectiveWidth : 0 }}
        className={cn(
          'relative flex flex-shrink-0 flex-col overflow-hidden border-border/50 bg-background',
          side === 'right' ? 'border-l' : 'border-r',
          isOverlay && side === 'left' && 'absolute top-0 bottom-0 left-0 z-50 shadow-xl',
          isOverlay && side === 'right' && 'absolute top-0 right-0 bottom-0 z-50 shadow-xl',
          className
        )}
        initial={{ width: 0 }}
        style={{ pointerEvents: isVisible ? 'auto' : 'none' }}
        transition={isResizing ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 300 }}
      >
        <div className="flex flex-1 flex-col overflow-hidden" style={{ minWidth: effectiveWidth }}>
          {children}
        </div>

        {!isOverlay && (
          <button
            aria-label="Resize sidebar"
            className={cn(
              'absolute top-0 h-full w-0.5 cursor-col-resize transition-colors hover:bg-border',
              side === 'right' ? 'left-0' : 'right-0',
              isResizing && 'bg-ring'
            )}
            onMouseDown={handleMouseDown}
            type="button"
          />
        )}
      </motion.div>
    </>
  )
}

interface PresentationToolbarProps {
  className?: string
  left?: React.ReactNode
  middle?: React.ReactNode
  right?: React.ReactNode
}

export const PresentationToolbar = memo(
  ({ className, left, middle, right }: PresentationToolbarProps) => (
    <div
      className={cn(
        'flex h-11 items-center justify-between gap-2 border-border/50 border-b bg-background px-2 shadow-sm',
        className
      )}
    >
      {left && <div className="flex shrink-0 items-center gap-1">{left}</div>}
      {middle && <div className="min-w-0 flex-1 items-center">{middle}</div>}
      {right && <div className="flex shrink-0 items-center gap-1">{right}</div>}
    </div>
  )
)

PresentationToolbar.displayName = 'PresentationToolbar'

interface PresentationSidebarToggleProps {
  isVisible: boolean
  onToggle: () => void
}

export function PresentationSidebarToggle({ isVisible, onToggle }: PresentationSidebarToggleProps) {
  return (
    <Button
      onClick={onToggle}
      size="icon"
      title={isVisible ? 'Hide sidebar' : 'Show sidebar'}
      type="button"
      variant="ghost"
      withMotion={false}
    >
      <Icons.sidebarOutline aria-hidden />
    </Button>
  )
}

interface PresentationStatusBarProps {
  children: React.ReactNode
  className?: string
}

export function PresentationStatusBar({ children, className }: PresentationStatusBarProps) {
  return (
    <div
      className={cn(
        'flex items-center border-border/50 border-t bg-secondary/50 px-4 py-1.5',
        className
      )}
    >
      <span className="text-muted-foreground text-sm">{children}</span>
    </div>
  )
}
