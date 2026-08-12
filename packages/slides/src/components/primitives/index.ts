/**
 * Chrome UI controls for the slide player.
 *
 * Defaults are package-local (OSS / theme-defaults). Hosts wrap the player in
 * `SlidesUIProvider` to swap these for `@atom63/ui-react` (or any other kit).
 */
export {
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  Kbd,
  Label,
  PortalContainerProvider,
  SegmentControl,
  Separator,
  Spinner,
  Switch,
  Tooltip,
  TooltipContent,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
  usePortalContainer,
} from './chrome-bindings'
