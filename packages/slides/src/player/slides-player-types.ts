import type { SlideGateProvider } from '../components/config/password-gate'
import type { SlidesChromeComponents } from '../chrome-ui'
import type { SlideDeckItem } from '../types'

export interface SlidesPlayerProps {
  deck: SlideDeckItem
  initialSlide?: number
  onBack: () => void
  onSlideChange?: (index: number) => void
  /** When provided, the toolbar shows a "</> MDX" toggle that calls this. */
  onToggleSource?: () => void
  isSourceOpen?: boolean
  /**
   * When false, arrow/space navigation is ignored (e.g. OS window unfocused).
   * Defaults to `true`.
   */
  keyboardActive?: boolean
  /** Hide the route-level back control when the host provides its own window chrome. */
  showBackButton?: boolean
  /** Hide the mobile title bar when the host provides its own drawer chrome. */
  showMobileTitleBar?: boolean
  /**
   * Optional chrome control overrides (Button, Switch, …). Omit for the
   * package-local OSS defaults; Atom63 hosts pass `@atom63/ui-react` mappings.
   */
  ui?: SlidesChromeComponents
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
