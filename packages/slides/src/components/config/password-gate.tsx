import { Lock } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '../primitives'

export interface SlideGateProvider {
  fetchConfigured: (slug: string) => Promise<boolean>
  gateEnvVarName: (slug: string) => string
  isUnlocked: (slug: string) => boolean
  setUnlocked: (slug: string) => void
  verify: (slug: string, code: string) => Promise<boolean>
}

interface SlidePasswordGateProps {
  deckTitle: string
  gateProvider: SlideGateProvider
  onBack: () => void
  onUnlock: () => void
  slug: string
  renderCodeGate?: (props: {
    backLabel: string
    onBack: () => void
    onUnlock: () => void
    subtitle: string
    title: string
    verifyCode: (code: string) => Promise<boolean>
  }) => React.ReactNode
}

export function SlidePasswordGate({
  deckTitle,
  slug,
  onUnlock,
  onBack,
  gateProvider,
  renderCodeGate,
}: SlidePasswordGateProps) {
  const [configured, setConfigured] = useState<boolean | null>(null)

  useEffect(() => {
    let cancelled = false
    // Fail CLOSED: if the configured-check request rejects (offline, 5xx) we must
    // not leave `configured` at null forever ("Checking access…" hangs) nor assume
    // the deck is unlocked — false renders the locked state.
    gateProvider.fetchConfigured(slug).then(
      v => {
        if (!cancelled) setConfigured(v)
      },
      (error: unknown) => {
        console.error('Failed to check deck gate configuration:', error)
        if (!cancelled) setConfigured(false)
      }
    )
    return () => {
      cancelled = true
    }
  }, [slug, gateProvider])

  const handleUnlock = () => {
    gateProvider.setUnlocked(slug)
    onUnlock()
  }

  const verifyCode = useCallback(
    (code: string) => gateProvider.verify(slug, code),
    [slug, gateProvider]
  )

  const envName = gateProvider.gateEnvVarName(slug)

  if (configured === null) {
    return (
      <div className="flex size-full flex-col items-center justify-center px-8">
        <p className="text-muted-foreground text-sm">Checking access…</p>
      </div>
    )
  }

  if (!configured) {
    return (
      <div className="flex size-full flex-col items-center justify-center gap-6 px-8">
        <div className="bg-warning/15 text-warning flex size-16 items-center justify-center rounded-full">
          <Lock aria-hidden className="size-8" />
        </div>
        <div className="max-w-sm text-center">
          <h2 className="text-foreground mb-2 text-lg font-semibold">{deckTitle} is locked</h2>
          <p className="text-muted-foreground text-base">
            Set <code className="bg-muted rounded px-1.5 py-0.5 font-mono text-xs">{envName}</code>{' '}
            in your server environment to enable the passcode.
          </p>
        </div>
        <Button onClick={onBack} variant="outline">
          Back
        </Button>
      </div>
    )
  }

  if (renderCodeGate) {
    return (
      <>
        {renderCodeGate({
          backLabel: 'Back',
          onBack,
          onUnlock: handleUnlock,
          subtitle: 'Enter the 4-digit code to view this deck.',
          title: `${deckTitle} is locked`,
          verifyCode,
        })}
      </>
    )
  }

  // Fallback: simple locked message (no CodeGate dependency)
  return (
    <div className="flex size-full flex-col items-center justify-center gap-6 px-8">
      <div className="bg-warning/15 text-warning flex size-16 items-center justify-center rounded-full">
        <Lock aria-hidden className="size-8" />
      </div>
      <div className="text-center">
        <h2 className="text-foreground mb-2 text-lg font-semibold">{deckTitle} is locked</h2>
        <p className="text-muted-foreground text-sm">Enter the passcode to continue.</p>
      </div>
      <Button onClick={onBack} variant="outline">
        Back
      </Button>
    </div>
  )
}
