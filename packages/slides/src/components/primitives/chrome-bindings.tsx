/**
 * Context-aware chrome bindings. Import these from `./primitives` so call sites
 * automatically pick host overrides from `SlidesUIProvider`.
 */
import type { ComponentProps } from 'react'
import { useSlidesChrome } from '../../chrome-ui'
import { Button as DefaultButton } from './button'
import {
  ButtonGroup as DefaultButtonGroup,
  ButtonGroupSeparator as DefaultButtonGroupSeparator,
  ButtonGroupText as DefaultButtonGroupText,
} from './button-group'
import { Kbd as DefaultKbd } from './kbd'
import { Label as DefaultLabel } from './label'
import {
  PortalContainerProvider as DefaultPortalContainerProvider,
  usePortalContainer,
} from './portal-container'
import { SegmentControl as DefaultSegmentControl } from './segment-control'
import { Separator as DefaultSeparator } from './separator'
import { Spinner as DefaultSpinner } from './spinner'
import { Switch as DefaultSwitch } from './switch'
import {
  Tooltip as DefaultTooltip,
  TooltipContent as DefaultTooltipContent,
  TooltipPopup as DefaultTooltipPopup,
  TooltipProvider as DefaultTooltipProvider,
  TooltipTrigger as DefaultTooltipTrigger,
} from './tooltip'

export function Button(props: ComponentProps<typeof DefaultButton>) {
  const { Button: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultButton
  return <Comp {...props} />
}

export function ButtonGroup(props: ComponentProps<typeof DefaultButtonGroup>) {
  const { ButtonGroup: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultButtonGroup
  return <Comp {...props} />
}

export function ButtonGroupSeparator(props: ComponentProps<typeof DefaultButtonGroupSeparator>) {
  const { ButtonGroupSeparator: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultButtonGroupSeparator
  return <Comp {...props} />
}

export function ButtonGroupText(props: ComponentProps<typeof DefaultButtonGroupText>) {
  const { ButtonGroupText: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultButtonGroupText
  return <Comp {...props} />
}

export function Kbd(props: ComponentProps<typeof DefaultKbd>) {
  const { Kbd: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultKbd
  return <Comp {...props} />
}

export function Label(props: ComponentProps<typeof DefaultLabel>) {
  const { Label: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultLabel
  return <Comp {...props} />
}

export function PortalContainerProvider(
  props: ComponentProps<typeof DefaultPortalContainerProvider>
) {
  const { PortalContainerProvider: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultPortalContainerProvider
  return <Comp {...props} />
}

export function SegmentControl(props: ComponentProps<typeof DefaultSegmentControl>) {
  const { SegmentControl: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultSegmentControl
  return <Comp {...props} />
}

export function Separator(props: ComponentProps<typeof DefaultSeparator>) {
  const { Separator: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultSeparator
  return <Comp {...props} />
}

export function Spinner(props: ComponentProps<typeof DefaultSpinner>) {
  const { Spinner: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultSpinner
  return <Comp {...props} />
}

export function Switch(props: ComponentProps<typeof DefaultSwitch>) {
  const { Switch: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultSwitch
  return <Comp {...props} />
}

export function Tooltip(props: ComponentProps<typeof DefaultTooltip>) {
  const { Tooltip: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultTooltip
  return <Comp {...props} />
}

export function TooltipContent(props: ComponentProps<typeof DefaultTooltipContent>) {
  const { TooltipContent: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultTooltipContent
  return <Comp {...props} />
}

export function TooltipPopup(props: ComponentProps<typeof DefaultTooltipPopup>) {
  const { TooltipContent: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultTooltipPopup
  return <Comp {...props} />
}

export function TooltipProvider(props: ComponentProps<typeof DefaultTooltipProvider>) {
  const { TooltipProvider: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultTooltipProvider
  return <Comp {...props} />
}

export function TooltipTrigger(props: ComponentProps<typeof DefaultTooltipTrigger>) {
  const { TooltipTrigger: Override } = useSlidesChrome()
  const Comp = Override ?? DefaultTooltipTrigger
  return <Comp {...props} />
}

export { usePortalContainer }
