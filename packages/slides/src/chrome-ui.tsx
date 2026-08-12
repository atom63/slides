import type { ComponentProps, ComponentType, ReactNode } from 'react'
import { createContext, useContext, useMemo } from 'react'
import {
  Button as DefaultButton,
  ButtonGroup as DefaultButtonGroup,
  ButtonGroupSeparator as DefaultButtonGroupSeparator,
  ButtonGroupText as DefaultButtonGroupText,
  Kbd as DefaultKbd,
  Label as DefaultLabel,
  PortalContainerProvider as DefaultPortalContainerProvider,
  SegmentControl as DefaultSegmentControl,
  Separator as DefaultSeparator,
  Spinner as DefaultSpinner,
  Switch as DefaultSwitch,
  Tooltip as DefaultTooltip,
  TooltipContent as DefaultTooltipContent,
  TooltipProvider as DefaultTooltipProvider,
  TooltipTrigger as DefaultTooltipTrigger,
} from './components/primitives/defaults'

/**
 * Host-overridable chrome controls for the slide player.
 *
 * Defaults (no provider) are the package-local primitives — self-contained for
 * OSS / create-deck via `@atom63/slides/theme-defaults`. Atom63 hosts pass
 * `@atom63/ui-react` mappings so OS skins (aqua/retro/terminal) apply.
 */
export interface SlidesChromeComponents {
  Button?: ComponentType<ComponentProps<typeof DefaultButton>>
  ButtonGroup?: ComponentType<ComponentProps<typeof DefaultButtonGroup>>
  ButtonGroupSeparator?: ComponentType<ComponentProps<typeof DefaultButtonGroupSeparator>>
  ButtonGroupText?: ComponentType<ComponentProps<typeof DefaultButtonGroupText>>
  Kbd?: ComponentType<ComponentProps<typeof DefaultKbd>>
  Label?: ComponentType<ComponentProps<typeof DefaultLabel>>
  PortalContainerProvider?: ComponentType<ComponentProps<typeof DefaultPortalContainerProvider>>
  SegmentControl?: ComponentType<ComponentProps<typeof DefaultSegmentControl>>
  Separator?: ComponentType<ComponentProps<typeof DefaultSeparator>>
  Spinner?: ComponentType<ComponentProps<typeof DefaultSpinner>>
  Switch?: ComponentType<ComponentProps<typeof DefaultSwitch>>
  Tooltip?: ComponentType<ComponentProps<typeof DefaultTooltip>>
  TooltipContent?: ComponentType<ComponentProps<typeof DefaultTooltipContent>>
  TooltipProvider?: ComponentType<ComponentProps<typeof DefaultTooltipProvider>>
  TooltipTrigger?: ComponentType<ComponentProps<typeof DefaultTooltipTrigger>>
}

const SlidesChromeContext = createContext<SlidesChromeComponents>({})

export function SlidesUIProvider({
  children,
  components,
}: {
  children: ReactNode
  components: SlidesChromeComponents
}) {
  const value = useMemo(() => components, [components])
  return <SlidesChromeContext.Provider value={value}>{children}</SlidesChromeContext.Provider>
}

export function useSlidesChrome(): SlidesChromeComponents {
  return useContext(SlidesChromeContext)
}
