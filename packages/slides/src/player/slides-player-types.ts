import type { SlideGateProvider } from '../components/config/password-gate'
import type { SlideDeckItem } from '../types'

export interface SlidesPlayerProps {
  deck: SlideDeckItem
  initialSlide?: number
  onBack: () => void
  onSlideChange?: (index: number) => void
  gateProvider?: SlideGateProvider
  renderCodeGate?: (props: {
    backLabel: string
    onBack: () => void
    onUnlock: () => void
    subtitle: string
    title: string
    verifyCode: (code: string) => Promise<boolean>
  }) => React.ReactNode
}
