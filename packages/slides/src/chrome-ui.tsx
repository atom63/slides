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
/**
 * One overridable slot.
 *
 * Typed by what the PLAYER passes, not by the full surface of the package-local
 * default. The defaults are base-ui primitives whose `className` may also be a
 * callback (`(state) => string`); the player only ever passes a plain string,
 * but typing the slot as `ComponentType<ComponentProps<typeof Default>>` made
 * that callback form part of the contract, so any host component with a plain
 * `className?: string` — every @atom63/ui-react control — was rejected.
 * Narrowing it here widens what a host may supply, so no existing host breaks.
 */
/**
 * CVA's `VariantProps` admit `null` as "no variant". The player never passes it,
 * and host controls type their variants as plain optional unions, so `null` is
 * dropped from the contract rather than forced onto every override.
 */
type WithoutNullVariants<TProps> = {
  // Only string-union props (the CVA variants) lose `null`. `children` and `ref`
  // legitimately accept null and must keep it.
  [K in keyof TProps]: NonNullable<TProps[K]> extends string ? Exclude<TProps[K], null> : TProps[K]
}

export type SlidesChromeProps<TDefault extends ComponentType<any>> = WithoutNullVariants<
  Omit<ComponentProps<TDefault>, 'className'>
> & { className?: string }

type SlidesChromeSlot<TDefault extends ComponentType<any>> = ComponentType<
  SlidesChromeProps<TDefault>
>

export interface SlidesChromeComponents {
  Button?: SlidesChromeSlot<typeof DefaultButton>
  ButtonGroup?: SlidesChromeSlot<typeof DefaultButtonGroup>
  ButtonGroupSeparator?: SlidesChromeSlot<typeof DefaultButtonGroupSeparator>
  ButtonGroupText?: SlidesChromeSlot<typeof DefaultButtonGroupText>
  Kbd?: SlidesChromeSlot<typeof DefaultKbd>
  Label?: SlidesChromeSlot<typeof DefaultLabel>
  PortalContainerProvider?: SlidesChromeSlot<typeof DefaultPortalContainerProvider>
  SegmentControl?: SlidesChromeSlot<typeof DefaultSegmentControl>
  Separator?: SlidesChromeSlot<typeof DefaultSeparator>
  Spinner?: SlidesChromeSlot<typeof DefaultSpinner>
  Switch?: SlidesChromeSlot<typeof DefaultSwitch>
  Tooltip?: SlidesChromeSlot<typeof DefaultTooltip>
  TooltipContent?: SlidesChromeSlot<typeof DefaultTooltipContent>
  TooltipProvider?: SlidesChromeSlot<typeof DefaultTooltipProvider>
  TooltipTrigger?: SlidesChromeSlot<typeof DefaultTooltipTrigger>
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
