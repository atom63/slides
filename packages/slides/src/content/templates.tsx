/**
 * Slide Templates
 *
 * Higher-level patterns that compose primitives for common slide layouts.
 * Use these for quick, consistent slides. Use primitives for custom layouts.
 *
 * Template aesthetic: Swiss / International Typographic Style. Flush-left
 * by default, hairline rules as structural chrome, solid color blocks
 * instead of frosted glass, tabular numerals across stats.
 */

import {
  Children,
  type ElementType,
  isValidElement,
  memo,
  type ReactElement,
  type ReactNode,
} from 'react'
import { useSlideRenderMode } from '../stores/render-mode'
import { DeferredImage } from './deferred-image'
import {
  Body,
  Cell,
  Center,
  Display,
  FigureMark,
  Grid,
  Headline,
  Item,
  Label,
  List,
  MastheadTitle,
  Quote,
  SectionMarker,
  Spacer,
  Split,
  Stack,
  Subtitle,
  Title,
} from './primitives'

// =============================================================================
// BENTO HELPERS
// =============================================================================

/**
 * Find children whose `type` matches a specific component (slot identity check).
 * Used by compound bento templates to discover their named slots.
 */
function findSlots(children: ReactNode, slotType: ElementType): ReactElement[] {
  return Children.toArray(children).filter(
    (child): child is ReactElement => isValidElement(child) && child.type === slotType
  )
}

/**
 * Detect whether a media src points to a video file.
 */
const VIDEO_RE = /\.(webm|mp4|mov|ogg)(\?|$)/i
function isVideo(src: string): boolean {
  return VIDEO_RE.test(src)
}

/**
 * Single caption treatment shared by every media surface (bento media and the
 * full-bleed Image* family) so captions read as one system: an inset plate with
 * a hairline above mono-uppercase text.
 */
function MediaCaptionBar({ children }: { children: ReactNode }) {
  return (
    <div className="absolute right-4 bottom-4 left-4 border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_28%,transparent))] bg-[color-mix(in_oklch,var(--theme-slide-surface,var(--card))_92%,transparent)] px-4 pt-3 pb-2">
      <Label color="muted">{children}</Label>
    </div>
  )
}

/**
 * Renders an image or video that completely fills its parent cell.
 *
 * Bento templates need media to stretch into the full cell bounds (cropping
 * via object-cover) — the standard `<Image>`/`<Video>` primitives use
 * `max-h-full max-w-full` which leaves gaps when content is smaller than
 * the cell. This helper bypasses that with explicit `size-full object-cover`.
 *
 * Optional `figure` renders a mono form-stamp in the top-left corner, and
 * `caption` renders a flush-bottom-left caption block with a hairline
 * above it — both editorial treatments that make media feel "published"
 * instead of decorative.
 */
const BentoMedia = memo(
  ({
    src,
    alt = '',
    figure,
    caption,
  }: {
    src: string
    alt?: string
    figure?: { register: number | string; total?: number | string; prefix?: string }
    caption?: string
  }) => {
    return (
      <div className="bg-muted/20 relative min-h-0 flex-1 self-stretch overflow-hidden">
        {isVideo(src) ? (
          <video
            autoPlay
            className="absolute inset-0 size-full object-cover"
            loop
            muted
            playsInline
            preload="none"
          >
            <source data-deferred-src={src} />
            <track kind="captions" label={alt || 'Slide media'} />
          </video>
        ) : (
          <DeferredImage
            alt={alt}
            className="absolute inset-0 size-full object-cover"
            height={1080}
            src={src}
            width={1920}
          />
        )}
        {figure && (
          <div className="bg-background absolute top-4 left-4 px-2 py-1">
            <FigureMark prefix={figure.prefix} register={figure.register} total={figure.total} />
          </div>
        )}
        {caption && <MediaCaptionBar>{caption}</MediaCaptionBar>}
      </div>
    )
  }
)
BentoMedia.displayName = 'BentoMedia'

/**
 * Gallery-style media for Collage — fills the cell so the template reads as a
 * true bento collage instead of framed specimens floating in deadspace.
 */
const CollageMedia = memo(({ src, alt = '' }: { src: string; alt?: string }) => {
  if (isVideo(src)) {
    return (
      <video autoPlay className="size-full object-cover" loop muted playsInline preload="none">
        <source data-deferred-src={src} />
        <track kind="captions" label={alt || 'Slide media'} />
      </video>
    )
  }
  return (
    <DeferredImage
      alt={alt}
      className="size-full object-cover"
      height={1080}
      src={src}
      width={1920}
    />
  )
})
CollageMedia.displayName = 'CollageMedia'

// =============================================================================
// COVER TEMPLATES
// =============================================================================

/**
 * Editorial cover slide — massive wrapping title top-left, optional eyebrow
 * (typically a year or date) top-right, optional credit bottom-left.
 * No subtitle, no badges, no image. Designed to feel like a magazine cover.
 *
 * Title uses `MastheadTitle` (160px semibold) — between `Headline` (128) and
 * decorative `Display lg` (180 light). Authored bookend type, not a numeral.
 *
 * A full-width hairline above the title turns the cover into a masthead.
 */
export function CoverSlide({
  title,
  subtitle,
  eyebrow,
  credit,
  logo,
}: {
  title: string
  /** Optional deck hook — one line under the main title (editorial cover). */
  subtitle?: string
  /** Small text anchored to the top-right corner — typically a year or date. */
  eyebrow?: string
  /** Small text anchored to the bottom-left corner — typically an author credit. */
  credit?: string
  /** Optional brand mark rendered inline just above the title. */
  logo?: ReactNode
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="flex items-baseline justify-between gap-8 border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-6">
        <Label>▲ Cover</Label>
        {eyebrow && <Label>{eyebrow}</Label>}
      </div>

      <div className="flex-1" />

      {logo && (
        <>
          {logo}
          <Spacer size="lg" />
        </>
      )}

      <MastheadTitle className="max-w-3/4">{title}</MastheadTitle>

      {subtitle && (
        <>
          <Spacer size="md" />
          <Body color="muted" size="lg">
            {subtitle}
          </Body>
        </>
      )}

      {credit && (
        <>
          <Spacer size="lg" />
          <div className="border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-4">
            <Label color="muted">{credit}</Label>
          </div>
        </>
      )}
    </div>
  )
}

// =============================================================================
// FULL BLEED TEMPLATE
// =============================================================================

/** Full-bleed media slide — image/video fills the entire canvas.
 *  Optional label+title render in a solid bottom-left block.
 *
 *  The overlay uses the deck surface token instead of app-specific chrome, so
 *  the slide package stays independent while inheriting host themes. */
export function FullBleedSlide({
  mediaSrc,
  mediaAlt = 'Visual',
  mediaType,
  label,
  title,
}: {
  mediaSrc: string
  mediaAlt?: string
  mediaType?: 'image' | 'video'
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const showVideo = mediaType ? mediaType === 'video' : isVideo(mediaSrc)

  return (
    <div className="absolute inset-0">
      {showVideo ? (
        <video autoPlay className="size-full object-cover" loop muted playsInline preload="none">
          <source data-deferred-src={mediaSrc} />
          <track kind="captions" label={mediaAlt} />
        </video>
      ) : (
        <DeferredImage
          alt={mediaAlt}
          className="size-full object-cover"
          height={800}
          src={mediaSrc}
          width={1200}
        />
      )}
      {(label ?? title) && (
        <div className="absolute bottom-12 left-12 max-w-[70%] border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_28%,transparent))] bg-[color-mix(in_oklch,var(--theme-slide-surface,var(--card))_92%,transparent)] px-10 py-8">
          <Stack gap="xs">
            {label && <Label color="muted">{label}</Label>}
            {title && <Title>{title}</Title>}
          </Stack>
        </div>
      )}
    </div>
  )
}

/**
 * Full-bleed image or video with **cover-style** typography — top masthead band
 * + bottom title plate, both driven by the slide surface token. Use for
 * workshop openers, chapter covers, and hero beats where
 * `CoverSlide` (type-only) is too empty but `FullBleedSlide` (small bottom-left
 * caption only) is too little structure.
 *
 * The photo shows in the middle band; keep contrast on the plates only.
 */
export function FullBleedCoverSlide({
  title,
  subtitle,
  eyebrow,
  credit,
  mediaSrc,
  mediaAlt = 'Cover',
  mediaType,
  mastheadLabel = '▲ Cover',
}: {
  title: string
  /** Hook under the main title — muted, like `CoverSlide` subtitle. */
  subtitle?: string
  /** Small text on the top-right of the masthead band (e.g. year, “Workshop”). */
  eyebrow?: string
  /** Credit line in the bottom plate, above a hairline — like `CoverSlide`. */
  credit?: string
  mediaSrc: string
  mediaAlt?: string
  mediaType?: 'image' | 'video'
  /** Left label in the top band; defaults to the deck’s cover glyph. */
  mastheadLabel?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const showVideo = mediaType ? mediaType === 'video' : isVideo(mediaSrc)

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col">
      <div aria-hidden className="absolute inset-0 z-0">
        {showVideo ? (
          <video autoPlay className="size-full object-cover" loop muted playsInline preload="none">
            <source data-deferred-src={mediaSrc} />
            <track kind="captions" label={mediaAlt} />
          </video>
        ) : (
          <DeferredImage
            alt={mediaAlt}
            className="size-full object-cover"
            height={1080}
            src={mediaSrc}
            width={1920}
          />
        )}
      </div>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 items-baseline justify-between gap-6 border-b-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] bg-[color-mix(in_oklch,var(--theme-slide-surface,var(--card))_94%,transparent)] px-12 py-5">
          <Label>{mastheadLabel}</Label>
          {eyebrow ? <Label color="muted">{eyebrow}</Label> : <span className="min-w-0" />}
        </div>

        <div className="min-h-0 flex-1" />

        <div className="shrink-0 border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] bg-[color-mix(in_oklch,var(--theme-slide-surface,var(--card))_94%,transparent)] px-12 pt-10 pb-8">
          <MastheadTitle className="max-w-[95%]">{title}</MastheadTitle>
          {subtitle && (
            <div className="mt-6 max-w-[65ch]">
              <Body color="muted" size="lg">
                {subtitle}
              </Body>
            </div>
          )}
          {credit && (
            <div className="mt-8 border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-6">
              <Label color="muted">{credit}</Label>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// =============================================================================
// QUOTE TEMPLATE
// =============================================================================

/**
 * Editorial quote slide — flush-left pull quote, attribution on its own
 * line under a hairline. Previously centered; now composed on the 12-col
 * grid so the quote sits on the same left edge as every other slide.
 */
export function QuoteSlide({ quote, attribution }: { quote: string; attribution?: string }) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  return (
    <div className="flex h-full min-h-0 flex-1 items-center">
      <div className="w-full max-w-[1560px]">
        <Stack gap="xl">
          <div className="border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-6">
            <Label font="mono">◆ Quote</Label>
          </div>
          <Quote attribution={attribution} decorated={false} size="lg">
            {quote}
          </Quote>
        </Stack>
      </div>
    </div>
  )
}

// =============================================================================
// SECTION TEMPLATE
// =============================================================================

type SectionAxis = 'editorial' | 'flush-left' | 'centered'

/**
 * Section title slide.
 *
 *   axis="editorial"  (default when `number` is set) — huge margin numeral
 *                     on the left, headline flush-left in the content area.
 *                     The Müller-Brockmann section marker treatment.
 *   axis="flush-left" — simple flush-left heading, no margin numeral.
 *   axis="centered"   — legacy axial layout.
 *
 * With `imageSrc` the layout always falls into a text-left / media-right
 * split regardless of axis so the rhythm matches `Split` slides.
 */
export function SectionSlide({
  number,
  title,
  subtitle,
  imageSrc,
  imageAlt = 'Section',
  axis,
}: {
  number?: string
  title: string
  subtitle?: string
  imageSrc?: string
  imageAlt?: string
  axis?: SectionAxis
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const resolvedAxis: SectionAxis = axis ?? (number ? 'editorial' : 'flush-left')

  if (imageSrc) {
    return (
      <Split gap="xl" ratio="1/1">
        <div className="flex items-center">
          <Stack gap="none" justify="center">
            {number && (
              <>
                <Label font="mono">■ {number}</Label>
                <Spacer size="md" />
              </>
            )}
            <Headline>{title}</Headline>
            {subtitle && (
              <>
                <Spacer size="md" />
                <Body color="muted" size="lg">
                  {subtitle}
                </Body>
              </>
            )}
          </Stack>
        </div>
        <div className="min-h-0 overflow-hidden">
          <DeferredImage
            alt={imageAlt}
            className="size-full object-cover"
            height={600}
            src={imageSrc}
            width={800}
          />
        </div>
      </Split>
    )
  }

  if (resolvedAxis === 'editorial' && number) {
    return (
      <Grid cols={12} rows={1} ruled={false}>
        <Cell colSpan={3} colStart={1} padding="none" rowSpan={1} rowStart={1}>
          <SectionMarker caption="Section" number={number} />
        </Cell>
        <Cell colSpan={8} colStart={5} padding="none" rowSpan={1} rowStart={1}>
          <div className="flex h-full flex-col justify-end">
            <div className="border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-6">
              <Stack gap="md">
                <Label font="mono">{`Chapter · ${number}`}</Label>
                <Headline>{title}</Headline>
                {subtitle && (
                  <Body color="muted" size="lg">
                    {subtitle}
                  </Body>
                )}
              </Stack>
            </div>
          </div>
        </Cell>
      </Grid>
    )
  }

  if (resolvedAxis === 'centered') {
    return (
      <Center>
        <Stack align="center" className="max-w-[1200px]" gap="none">
          {number && (
            <>
              <Display align="center" color="secondary" size="md">
                {number}
              </Display>
              <Spacer size="md" />
            </>
          )}
          <Headline align="center">{title}</Headline>
          {subtitle && (
            <>
              <Spacer size="md" />
              <Body align="center" color="muted" size="lg">
                {subtitle}
              </Body>
            </>
          )}
        </Stack>
      </Center>
    )
  }

  return (
    <div className="flex h-full flex-col justify-end">
      <div className="border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-6">
        <Stack gap="md">
          {number && <Label font="mono">■ {number}</Label>}
          <Headline>{title}</Headline>
          {subtitle && (
            <Body color="muted" size="lg">
              {subtitle}
            </Body>
          )}
        </Stack>
      </div>
    </div>
  )
}

// =============================================================================
// STATEMENT + SPLIT HALF (keynote-style rhythm)
// =============================================================================

/**
 * Thesis slide — one headline, optional kicker and subcopy.
 *
 *   axis="flush-left" (default) — Swiss editorial: kicker + headline
 *                     flush to the left, subtitle underneath capped at
 *                     a readable measure. A hairline rule above the
 *                     kicker ties the slide into the deck's frame.
 *   axis="centered"   — legacy axial layout (opt-in only).
 */
export function StatementSlide({
  kicker,
  title,
  subtitle,
  axis = 'flush-left',
}: {
  kicker?: string
  title: string
  subtitle?: string
  axis?: 'flush-left' | 'centered'
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  if (axis === 'centered') {
    return (
      <Center>
        <Stack align="center" className="mx-auto max-w-[1100px] px-2" gap="xl" justify="center">
          {kicker && (
            <Label align="center" color="muted" font="sans">
              {kicker}
            </Label>
          )}
          <Headline align="center">{title}</Headline>
          {subtitle && (
            <Body align="center" color="muted" size="lg">
              {subtitle}
            </Body>
          )}
        </Stack>
      </Center>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-1 items-center">
      <div className="w-full max-w-[1600px] border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-8">
        <Stack gap="xl">
          {kicker && <Label font="mono">{kicker}</Label>}
          <Headline>{title}</Headline>
          {subtitle && (
            <Body color="muted" size="lg">
              {subtitle}
            </Body>
          )}
        </Stack>
      </div>
    </div>
  )
}

const splitHalfGaps = {
  md: 'gap-6',
  lg: 'gap-10',
  xl: 'gap-16',
} as const

function SplitHalfPanel({
  children,
  justify = 'center',
}: {
  children: ReactNode
  justify?: 'start' | 'center' | 'end'
}) {
  const justifyClass = { start: 'justify-start', center: 'justify-center', end: 'justify-end' }[
    justify
  ]
  return <div className={`flex min-h-0 flex-1 flex-col ${justifyClass}`}>{children}</div>
}

/**
 * Fifty-fifty deck split — vertical (columns) or horizontal (rows).
 * Use two `SplitHalf.Panel` children: narrative vs media, thesis vs proof, etc.
 */
export function SplitHalf({
  children,
  axis = 'vertical',
  gap = 'xl',
  label,
  title,
}: {
  children: ReactNode
  axis?: 'horizontal' | 'vertical'
  gap?: keyof typeof splitHalfGaps
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const panels = findSlots(children, SplitHalfPanel).slice(0, 2)
  const gapClass = splitHalfGaps[gap]
  const gridClass =
    axis === 'vertical'
      ? `grid-cols-2 grid-rows-1 ${gapClass}`
      : `grid-cols-1 grid-rows-2 ${gapClass}`

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-10">
      {(label ?? title) && (
        <div className="shrink-0 border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-4">
          <Stack gap="xs">
            {label && <Label>{label}</Label>}
            {title && <Title>{title}</Title>}
          </Stack>
        </div>
      )}
      <div className={`grid min-h-0 flex-1 ${gridClass} [&>*]:min-h-0`}>{panels}</div>
    </div>
  )
}
SplitHalf.Panel = SplitHalfPanel

// =============================================================================
// CLOSING TEMPLATE
// =============================================================================

interface ClosingContact {
  /** Optional URL. When set, the value renders as an anchor — external
   *  http(s) links open in a new tab; mailto: and tel: open natively. */
  href?: string
  label: string
  value: string
}

const FULLY_QUALIFIED_URL = /^(https?:|mailto:|tel:)/i
const EXTERNAL_URL = /^https?:\/\//i

/** Resolve a bare hostname like "atom63.com" into a full https URL.
 *  Leaves fully-qualified URLs (http/https/mailto/tel) untouched. */
function resolveContactHref(value: string): string {
  if (FULLY_QUALIFIED_URL.test(value)) {
    return value
  }
  return `https://${value}`
}

const isExternalHref = (href: string) => EXTERNAL_URL.test(href)

/** Single colophon entry: small label above, value below. When `href`
 *  is present the value is rendered as a focusable, hover-able anchor
 *  that picks up the deck's signal color. Each entry occupies the same
 *  3-col footprint so the footer reads as a uniform editorial row. */
function ColophonItem({ label, value, href }: { label: string; value: string; href?: string }) {
  const valueClasses =
    'text-pretty break-words font-normal text-[calc(28px*var(--slide-type-scale,1))] leading-[1.5] tabular-nums'
  return (
    <div className="col-span-3 flex flex-col gap-2">
      <Label color="muted" font="sans">
        {label}
      </Label>
      {href ? (
        <a
          className={`${valueClasses} text-foreground self-start decoration-1 underline-offset-[6px] transition-colors outline-none hover:text-[var(--theme-slide-accent,var(--primary))] hover:underline focus-visible:text-[var(--theme-slide-accent,var(--primary))] focus-visible:underline`}
          href={href}
          rel={isExternalHref(href) ? 'noopener' : undefined}
          target={isExternalHref(href) ? '_blank' : undefined}
        >
          {value}
        </a>
      ) : (
        <p className={`${valueClasses} text-foreground`}>{value}</p>
      )}
    </div>
  )
}

/**
 * Editorial closing slide — a deliberate bookend rather than a reversed
 * cover. Title vertically centered so it reads as the final statement,
 * flanked by a giant ▼ glyph acting as a typographic full-stop — part of
 * the deck's primitive-shape vocabulary (▲ cover / ■ section / ◆ quote /
 * ▼ closing). The footer is a tabular colophon — Web / Email / Also —
 * each column labelled and aligned on the 12-col rhythm, so the last
 * page of the deck reads like the colophon of a book.
 */
export function ClosingSlide({
  title,
  eyebrow,
  website,
  email,
  handles,
}: {
  title: string
  /** Small text anchored to the top-right corner (e.g. "2026", "Q&A"). */
  eyebrow?: string
  /** Primary website URL rendered on its own line. */
  website?: string
  /** Contact email rendered below the website. */
  email?: string
  /** Supplementary contacts (handles, sites, tools). Each entry takes
   *  its own labelled column on the colophon row. Pass an `href` to
   *  make the value clickable — `website` and `email` are auto-linked. */
  handles?: ClosingContact[]
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const handleItems = handles ?? []
  const hasContact = Boolean(website || email || handleItems.length > 0)

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Masthead band */}
      <div className="flex items-baseline justify-between gap-8 border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-6">
        <Label>▼</Label>
        {eyebrow && <Label>{eyebrow}</Label>}
      </div>

      {/* Body: title on the left, end-mark glyph on the right, vertically centered.
          The giant ▼ visually rhymes with the "▼ Fin" masthead so the page
          reads as unambiguously terminal — the primitive-shape tombstone
          of the deck. */}
      <div className="flex min-h-0 flex-1 items-center gap-12">
        <MastheadTitle className="flex-1">{title}</MastheadTitle>
        <span
          aria-hidden="true"
          className="text-foreground/15 shrink-0 self-end pb-10 text-[calc(260px*var(--slide-type-scale,1))] leading-[0.8] font-light"
        >
          ▼
        </span>
      </div>

      {/* Colophon footer — every contact (Web, Email, supplementary handles)
          is rendered as a uniform 3-col entry so the footer reads as a
          single editorial row instead of "two columns plus a tag list."
          Hierarchy comes from order (primary first), not weight. */}
      {hasContact && (
        <div className="border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_25%,transparent))] pt-6">
          <div className="grid grid-cols-12 gap-x-6 gap-y-6">
            {website && (
              <ColophonItem href={resolveContactHref(website)} label="Web" value={website} />
            )}
            {email && <ColophonItem href={`mailto:${email}`} label="Email" value={email} />}
            {handleItems.map(h => (
              <ColophonItem href={h.href} key={h.label} label={h.label} value={h.value} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// =============================================================================
// BENTO TEMPLATES
// =============================================================================

// ── HeroBento ──────────────────────────────────────────────────────────────
// 1 hero media (left 2/3) + 3 stacked supporting cards (right 1/3).
// Supporting cards use the `rule` variant (top hairline, no backplate) so
// the slide reads as aligned editorial columns rather than a filled
// dashboard grid. Uses the standard 12 × 8 master grid; the supporting
// cards occupy three deliberate bands with breathing rows between them.

function HeroBentoHero({
  src,
  alt = '',
  children,
}: {
  src?: string
  alt?: string
  children?: ReactNode
}) {
  if (children) return <>{children}</>
  if (!src) return null
  return <BentoMedia alt={alt} src={src} />
}

function HeroBentoCard({ title, body }: { title: string; body?: ReactNode }) {
  return (
    <Stack gap="xs" justify="start">
      <Subtitle color="default">{title}</Subtitle>
      {body && <Body size="sm">{body}</Body>}
    </Stack>
  )
}

export function HeroBento({
  children,
  label,
  title,
}: {
  children: ReactNode
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const heroSlot = findSlots(children, HeroBentoHero).at(0)
  const cardSlots = findSlots(children, HeroBentoCard).slice(0, 3)

  return (
    <Grid cols={12} label={label} rows={8} title={title}>
      <Cell colSpan={8} colStart={1} overflow="hidden" padding="none" rowSpan={8} rowStart={1}>
        {heroSlot}
      </Cell>
      {cardSlots.map((card, i) => (
        <Cell
          colSpan={4}
          colStart={9}
          key={`hero-bento-card-${String(i)}`}
          padding="sm"
          rowSpan={2}
          rowStart={i * 3 + 1}
          variant="rule"
        >
          {card}
        </Cell>
      ))}
    </Grid>
  )
}
HeroBento.Hero = HeroBentoHero
HeroBento.Card = HeroBentoCard

// ── MediaTrio ──────────────────────────────────────────────────────────────
// 1 hero media + 2 stacked supporting media. For showcasing variants.
// Grid: 12 cols × 8 rows. Hero = col 1-7 full height. Media = col 8-12,
// two equal 4-row bands.

function MediaTrioHero({ src, alt = '' }: { src: string; alt?: string }) {
  return <BentoMedia alt={alt} src={src} />
}

function MediaTrioMedia({ src, alt = '' }: { src: string; alt?: string }) {
  return <BentoMedia alt={alt} src={src} />
}

export function MediaTrio({
  children,
  label,
  title,
}: {
  children: ReactNode
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const heroSlot = findSlots(children, MediaTrioHero).at(0)
  const mediaSlots = findSlots(children, MediaTrioMedia).slice(0, 2)

  return (
    <Grid cols={12} label={label} rows={8} title={title}>
      <Cell colSpan={7} colStart={1} overflow="hidden" padding="none" rowSpan={8} rowStart={1}>
        {heroSlot}
      </Cell>
      {mediaSlots.map((media, i) => (
        <Cell
          colSpan={5}
          colStart={8}
          key={`media-trio-${String(i)}`}
          overflow="hidden"
          padding="none"
          rowSpan={4}
          rowStart={i * 4 + 1}
        >
          {media}
        </Cell>
      ))}
    </Grid>
  )
}
MediaTrio.Hero = MediaTrioHero
MediaTrio.Media = MediaTrioMedia

// ── StatBento ──────────────────────────────────────────────────────────────
// Narrative body (optional) + up to 6 stats. Stats keep their own cells, with
// value + label vertically centered so the data feels placed, not floating.

function StatBentoBody({ children }: { children: ReactNode }) {
  return (
    <Stack className="max-w-[900px]" gap="md" justify="center">
      <Body color="default" size="lg">
        {children}
      </Body>
    </Stack>
  )
}

function StatBentoStat({ value, label }: { value: string; label: string }) {
  return (
    <Stack align="start" className="min-h-0 flex-1" gap="xs" justify="center">
      <Display color="default" size="md" weight="light">
        {value}
      </Display>
      <Label>{label}</Label>
    </Stack>
  )
}

const DEFAULT_STATS_PER_ROW = 3
const MAX_STATS = 6

export function StatBento({
  children,
  label,
  title,
}: {
  children: ReactNode
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const bodySlot = findSlots(children, StatBentoBody).at(0)
  const statSlots = findSlots(children, StatBentoStat).slice(0, MAX_STATS)

  const count = statSlots.length
  const columns = count === 4 ? 2 : count <= 2 ? count || 1 : DEFAULT_STATS_PER_ROW
  const colSpanPer = 12 / columns

  if (!bodySlot) {
    const rows = count <= 4 ? 4 : 8
    const rowSpan = count <= 4 ? 2 : 3
    const rowStart = count <= 4 ? 1 : 2
    return (
      <Grid cols={12} label={label} rows={rows} title={title}>
        {statSlots.map((stat, i) => {
          const row = Math.floor(i / columns)
          const col = i % columns
          return (
            <Cell
              colSpan={colSpanPer}
              colStart={col * colSpanPer + 1}
              key={`stat-bento-${String(i)}`}
              padding="lg"
              rowSpan={rowSpan}
              rowStart={rowStart + row * rowSpan}
              variant="muted"
            >
              {stat}
            </Cell>
          )
        })}
      </Grid>
    )
  }

  const rows = 8
  const statColumns = count === 4 ? 2 : DEFAULT_STATS_PER_ROW
  const statColSpan = 12 / statColumns
  const statRowSpan = count <= statColumns ? 3 : 2
  const statRowStart = count <= statColumns ? 6 : 5

  return (
    <Grid cols={12} label={label} rows={rows} title={title}>
      <Cell colSpan={8} colStart={1} padding="none" rowSpan={3} rowStart={1}>
        {bodySlot}
      </Cell>
      {statSlots.map((stat, i) => {
        const row = Math.floor(i / statColumns)
        const col = i % statColumns
        return (
          <Cell
            colSpan={statColSpan}
            colStart={col * statColSpan + 1}
            key={`stat-bento-${String(i)}`}
            padding="md"
            rowSpan={statRowSpan}
            rowStart={statRowStart + row * statRowSpan}
            variant="muted"
          >
            {stat}
          </Cell>
        )
      })}
    </Grid>
  )
}
StatBento.Body = StatBentoBody
StatBento.Stat = StatBentoStat

// ── Collage ────────────────────────────────────────────────────────────────
// 1 featured image + 2–4 supporting images. For brand sheets, identity systems,
// and mixed-aspect galleries. The composition is intentionally asymmetric: one
// large specimen, then a stacked strip of supporting crops. This reads as an
// art-directed contact sheet instead of a grid of thumbnails.

function CollageFeatured({ src, alt = '' }: { src: string; alt?: string }) {
  return <CollageMedia alt={alt} src={src} />
}

function CollageImage({ src, alt = '' }: { src: string; alt?: string }) {
  return <CollageMedia alt={alt} src={src} />
}

export function Collage({
  children,
  label,
  title,
}: {
  children: ReactNode
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const featuredSlot = findSlots(children, CollageFeatured).at(0)
  const imageSlots = findSlots(children, CollageImage).slice(0, 4)
  const count = imageSlots.length

  if (count >= 4) {
    const positions: {
      col: number
      span: number
      row: number
      rowSpan: number
      variant: 'none' | 'frame' | 'muted'
    }[] = [
      { col: 8, span: 5, row: 1, rowSpan: 3, variant: 'none' },
      { col: 8, span: 3, row: 4, rowSpan: 2, variant: 'none' },
      { col: 11, span: 2, row: 4, rowSpan: 2, variant: 'none' },
      { col: 8, span: 5, row: 6, rowSpan: 3, variant: 'none' },
    ]
    return (
      <Grid cols={12} label={label} rows={8} title={title}>
        <Cell colSpan={7} colStart={1} overflow="hidden" padding="none" rowSpan={8} rowStart={1}>
          {featuredSlot}
        </Cell>
        {imageSlots.map((image, i) => {
          const pos = positions[i]
          if (!pos) return null
          return (
            <Cell
              colSpan={pos.span}
              colStart={pos.col}
              key={`collage-4-${String(i)}`}
              overflow="hidden"
              padding="none"
              rowSpan={pos.rowSpan}
              rowStart={pos.row}
              variant={pos.variant}
            >
              {image}
            </Cell>
          )
        })}
      </Grid>
    )
  }

  if (count === 3) {
    const stacks = [
      { row: 1, span: 3 },
      { row: 4, span: 2 },
      { row: 6, span: 3 },
    ]
    return (
      <Grid cols={12} label={label} rows={8} title={title}>
        <Cell colSpan={8} colStart={1} overflow="hidden" padding="none" rowSpan={8} rowStart={1}>
          {featuredSlot}
        </Cell>
        {imageSlots.map((image, i) => {
          const pos = stacks[i]
          if (!pos) return null
          return (
            <Cell
              colSpan={4}
              colStart={9}
              key={`collage-3-${String(i)}`}
              overflow="hidden"
              padding="none"
              rowSpan={pos.span}
              rowStart={pos.row}
              variant="none"
            >
              {image}
            </Cell>
          )
        })}
      </Grid>
    )
  }

  if (count === 2) {
    return (
      <Grid cols={12} label={label} rows={8} title={title}>
        <Cell colSpan={8} colStart={1} overflow="hidden" padding="none" rowSpan={8} rowStart={1}>
          {featuredSlot}
        </Cell>
        {imageSlots.map((image, i) => (
          <Cell
            colSpan={4}
            colStart={9}
            key={`collage-2-${String(i)}`}
            overflow="hidden"
            padding="none"
            rowSpan={4}
            rowStart={i * 4 + 1}
            variant="none"
          >
            {image}
          </Cell>
        ))}
      </Grid>
    )
  }

  return (
    <Grid cols={12} label={label} rows={8} title={title}>
      <Cell colSpan={12} colStart={1} overflow="hidden" padding="none" rowSpan={8} rowStart={1}>
        {featuredSlot}
      </Cell>
      {imageSlots.map((image, i) => (
        <Cell
          colSpan={12}
          colStart={1}
          key={`collage-1-${String(i)}`}
          overflow="hidden"
          rowSpan={8}
          rowStart={1}
          variant="frame"
        >
          {image}
        </Cell>
      ))}
    </Grid>
  )
}
Collage.Featured = CollageFeatured
Collage.Image = CollageImage

// ── QuoteWithMedia ─────────────────────────────────────────────────────────
// Large quote on the left + supporting media on the right.

function QuoteWithMediaQuote({ text, attribution }: { text: string; attribution?: string }) {
  return (
    // Quote sits in the left column with `overflow: hidden`, so the decorative
    // open-quote glyph (negative-left offset) would clip. Use the undecorated
    // Swiss editorial treatment — rules + attribution carry the "quote" signal.
    <div className="flex h-full items-center">
      <Quote attribution={attribution} decorated={false} size="lg">
        {text}
      </Quote>
    </div>
  )
}

function QuoteWithMediaMedia({ src, alt = '' }: { src: string; alt?: string }) {
  return <BentoMedia alt={alt} src={src} />
}

export function QuoteWithMedia({
  children,
  label,
  title,
}: {
  children: ReactNode
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const quoteSlot = findSlots(children, QuoteWithMediaQuote).at(0)
  const mediaSlot = findSlots(children, QuoteWithMediaMedia).at(0)

  return (
    <Grid cols={12} label={label} rows={8} title={title}>
      <Cell colSpan={7} colStart={1} rowSpan={8} rowStart={1}>
        {quoteSlot}
      </Cell>
      <Cell colSpan={5} colStart={8} overflow="hidden" padding="none" rowSpan={8} rowStart={1}>
        {mediaSlot}
      </Cell>
    </Grid>
  )
}
QuoteWithMedia.Quote = QuoteWithMediaQuote
QuoteWithMedia.Media = QuoteWithMediaMedia

// ── SplitWithStat ──────────────────────────────────────────────────────────
// Text + media side-by-side (top 3/4) with a stat strip below (bottom 1/4).
// Stats use the `rule` variant so the strip reads as a form row, not a
// row of cards.

function SplitWithStatText({
  title: cellTitle,
  body,
  bullets,
}: {
  title: string
  body?: ReactNode
  bullets?: string[]
}) {
  return (
    <Stack gap="md" justify="center">
      <Subtitle color="default">{cellTitle}</Subtitle>
      {body && <Body size="lg">{body}</Body>}
      {bullets && bullets.length > 0 && (
        <List marker="dash">
          {bullets.map(item => (
            <Item key={item}>{item}</Item>
          ))}
        </List>
      )}
    </Stack>
  )
}

function SplitWithStatMedia({ src, alt = '' }: { src: string; alt?: string }) {
  return <BentoMedia alt={alt} src={src} />
}

function SplitWithStatStat({ value, label }: { value: string; label: string }) {
  return (
    <Stack align="start" gap="xs" justify="start">
      <Display color="default" size="md" weight="light">
        {value}
      </Display>
      <Label>{label}</Label>
    </Stack>
  )
}

export function SplitWithStat({
  children,
  label,
  title,
}: {
  children: ReactNode
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const textSlot = findSlots(children, SplitWithStatText).at(0)
  const mediaSlot = findSlots(children, SplitWithStatMedia).at(0)
  const statSlots = findSlots(children, SplitWithStatStat).slice(0, 4)

  return (
    <Grid cols={12} label={label} rows={8} title={title}>
      <Cell colSpan={6} colStart={1} padding="none" rowSpan={6} rowStart={1}>
        {textSlot}
      </Cell>
      <Cell colSpan={6} colStart={7} overflow="hidden" padding="none" rowSpan={6} rowStart={1}>
        {mediaSlot}
      </Cell>
      {statSlots.map((stat, i) => (
        <Cell
          colSpan={3}
          colStart={i * 3 + 1}
          key={`split-stat-${String(i)}`}
          padding="sm"
          rowSpan={2}
          rowStart={7}
          variant="rule"
        >
          {stat}
        </Cell>
      ))}
    </Grid>
  )
}
SplitWithStat.Text = SplitWithStatText
SplitWithStat.Media = SplitWithStatMedia
SplitWithStat.Stat = SplitWithStatStat

// ── TextLead ───────────────────────────────────────────────────────────────
// Single big text block with an optional supporting media row.

function TextLeadText({
  title: cellTitle,
  body,
  bullets,
}: {
  title?: string
  body?: ReactNode
  bullets?: string[]
}) {
  return (
    <Stack className="min-h-0 max-w-[1120px] flex-1" gap="lg" justify="center">
      {cellTitle && (
        <Subtitle color="default" weight="medium">
          {cellTitle}
        </Subtitle>
      )}
      {body && <Body size="lg">{body}</Body>}
      {bullets && bullets.length > 0 && (
        <List marker="dash">
          {bullets.map(item => (
            <Item key={item}>{item}</Item>
          ))}
        </List>
      )}
    </Stack>
  )
}

function TextLeadMedia({ src, alt = '' }: { src: string; alt?: string }) {
  return <BentoMedia alt={alt} src={src} />
}

export function TextLead({
  children,
  label,
  title,
}: {
  children: ReactNode
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const textSlot = findSlots(children, TextLeadText).at(0)
  const mediaSlots = findSlots(children, TextLeadMedia).slice(0, 3)
  const mediaCount = mediaSlots.length

  if (mediaCount === 0) {
    return (
      <Grid cols={12} label={label} rows={8} title={title}>
        <Cell colSpan={12} colStart={1} overflow="visible" padding="none" rowSpan={8} rowStart={1}>
          <div className="flex min-h-0 flex-1 flex-col justify-center py-14 [--slide-type-scale:1.14]">
            {textSlot}
          </div>
        </Cell>
      </Grid>
    )
  }

  if (mediaCount === 1) {
    return (
      <Grid cols={12} label={label} rows={8} title={title}>
        <Cell colSpan={7} colStart={1} padding="none" rowSpan={8} rowStart={1}>
          {textSlot}
        </Cell>
        <Cell colSpan={5} colStart={8} overflow="hidden" padding="none" rowSpan={8} rowStart={1}>
          {mediaSlots[0]}
        </Cell>
      </Grid>
    )
  }

  const mediaColSpan = mediaCount === 2 ? 6 : 4
  return (
    <Grid cols={12} label={label} rows={8} title={title}>
      <Cell colSpan={12} colStart={1} padding="none" rowSpan={5} rowStart={1}>
        {textSlot}
      </Cell>
      {mediaSlots.map((media, i) => (
        <Cell
          colSpan={mediaColSpan}
          colStart={i * mediaColSpan + 1}
          key={`text-lead-media-${String(i)}`}
          overflow="hidden"
          padding="none"
          rowSpan={3}
          rowStart={6}
        >
          {media}
        </Cell>
      ))}
    </Grid>
  )
}
TextLead.Text = TextLeadText
TextLead.Media = TextLeadMedia

// ── TimelineBento ──────────────────────────────────────────────────────────
// Intro + chronological steps. Optimized for real talk-track section maps:
// a compact intro row, then equal panels with enough vertical room for
// numeral/title/body content without clipping.

function TimelineBentoIntro({ title: cellTitle, body }: { title: string; body?: ReactNode }) {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,0.36fr)_minmax(0,0.64fr)] items-end gap-8">
      <Stack gap="xs" justify="end">
        <Label color="accent">Throughline</Label>
        <Subtitle color="default" weight="regular">
          {cellTitle}
        </Subtitle>
      </Stack>
      {body && (
        <div className="max-w-[880px]">
          <Body color="secondary" size="sm">
            {body}
          </Body>
        </div>
      )}
    </div>
  )
}

function TimelineBentoStep({
  step,
  title: cellTitle,
  body,
}: {
  step?: string
  title: string
  body?: ReactNode
}) {
  return (
    <div className="flex min-h-0 flex-1 items-end">
      <Stack className="min-h-0" gap="sm" justify="end">
        {step && (
          <span className="font-mono text-[calc(36px*var(--slide-type-scale,1))] leading-none font-light tracking-[0.04em] text-[var(--theme-slide-accent,var(--primary))] uppercase tabular-nums">
            {step}
          </span>
        )}
        <Subtitle weight="regular">{cellTitle}</Subtitle>
        {body && (
          <Body color="secondary" size="sm">
            {body}
          </Body>
        )}
      </Stack>
    </div>
  )
}

export function TimelineBento({
  children,
  label,
  title,
}: {
  children: ReactNode
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const introSlot = findSlots(children, TimelineBentoIntro).at(0)
  const stepSlots = findSlots(children, TimelineBentoStep).slice(0, 3)

  return (
    <Grid cols={12} label={label} rows={8} title={title}>
      <Cell colSpan={12} colStart={1} overflow="visible" padding="none" rowSpan={2} rowStart={1}>
        {introSlot}
      </Cell>
      {stepSlots.map((step, i) => (
        <Cell
          colSpan={4}
          colStart={i * 4 + 1}
          key={`timeline-step-${String(i)}`}
          padding="lg"
          rowSpan={6}
          rowStart={3}
          variant="rule"
        >
          {step}
        </Cell>
      ))}
    </Grid>
  )
}
TimelineBento.Intro = TimelineBentoIntro
TimelineBento.Step = TimelineBentoStep

// ── FullBleedGallery ───────────────────────────────────────────────────────
// Edge-to-edge image grid that bypasses the slide content padding.
// Each cell fills with object-cover. Optional label/title text renders as a
// tokenized plate in the top-left.

function FullBleedGalleryImage({ src, alt = '' }: { src: string; alt?: string }) {
  if (isVideo(src)) {
    return (
      <video autoPlay className="size-full object-cover" loop muted playsInline preload="none">
        <source data-deferred-src={src} />
        <track kind="captions" label={alt || 'Slide media'} />
      </video>
    )
  }
  return (
    <DeferredImage
      alt={alt}
      className="size-full object-cover"
      height={1080}
      src={src}
      width={1920}
    />
  )
}

export function FullBleedGallery({
  children,
  label,
  title,
}: {
  children: ReactNode
  label?: string
  title?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const imageSlots = findSlots(children, FullBleedGalleryImage).slice(0, 24)
  const count = imageSlots.length
  const isDenseCollage = count > 12
  const denseRows = [
    { basis: '30%', weights: [1.6, 1, 2.1, 1.2, 1.7, 1.1] },
    { basis: '22%', weights: [1.1, 1.5, 1, 2.3, 1.4] },
    { basis: '31%', weights: [2, 1.2, 1.4, 2.1, 1, 1.3] },
    { basis: '25%', weights: [1.4, 2.2, 1.1, 1.8, 1.3, 1.5, 1] },
  ]

  const gridStyle =
    count > 6
      ? {
          gridTemplateColumns: 'repeat(4, 1fr)',
          gridTemplateRows: 'repeat(3, 1fr)',
        }
      : count === 2
        ? {
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: '1fr',
          }
        : count === 3
          ? {
              gridTemplateColumns: 'repeat(3, 1fr)',
              gridTemplateRows: '1fr',
            }
          : count === 4
            ? {
                gridTemplateColumns: '1fr 1fr',
                gridTemplateRows: '1fr 1fr',
              }
            : {
                gridTemplateColumns: 'repeat(3, 1fr)',
                gridTemplateRows: '1fr 1fr',
              }

  const hasOverlay = Boolean(label || title)

  return (
    <div className="absolute inset-0">
      {isDenseCollage ? (
        <div className="absolute -inset-x-10 -inset-y-8 flex flex-col gap-2">
          {denseRows.map((row, rowIndex) => {
            const previousCount = denseRows
              .slice(0, rowIndex)
              .reduce((sum, previousRow) => sum + previousRow.weights.length, 0)
            const rowImages = imageSlots.slice(previousCount, previousCount + row.weights.length)
            if (rowImages.length === 0) return null

            return (
              <div
                className="flex min-h-0 gap-2"
                key={`full-bleed-gallery-row-${String(rowIndex)}`}
                style={{ flexBasis: row.basis }}
              >
                {rowImages.map((image, imageIndex) => (
                  <div
                    className="bg-muted/20 relative min-w-0 overflow-hidden"
                    key={`full-bleed-gallery-${String(rowIndex)}-${String(imageIndex)}`}
                    style={{ flex: `${String(row.weights[imageIndex] ?? 1)} 1 0` }}
                  >
                    {image}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="grid size-full gap-1 p-1" style={gridStyle}>
          {imageSlots.map((image, i) => (
            <div
              className="bg-muted/20 relative overflow-hidden"
              key={`full-bleed-gallery-${String(i)}`}
            >
              {image}
            </div>
          ))}
        </div>
      )}

      {hasOverlay && (
        <div
          className={
            isDenseCollage
              ? 'absolute top-10 left-10 max-w-[46%] border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_28%,transparent))] bg-[color-mix(in_oklch,var(--theme-slide-surface,var(--card))_92%,transparent)] px-6 py-5'
              : 'absolute top-8 left-8 max-w-[56%] border-t-[length:var(--theme-slide-rule-width,1px)] border-[color:var(--theme-slide-rule-color,color-mix(in_oklch,var(--foreground)_28%,transparent))] bg-[color-mix(in_oklch,var(--theme-slide-surface,var(--card))_92%,transparent)] px-8 py-6'
          }
        >
          <Stack gap="xs">
            {label && <Label color="muted">{label}</Label>}
            {title && (isDenseCollage ? <Subtitle>{title}</Subtitle> : <Title>{title}</Title>)}
          </Stack>
        </div>
      )}
    </div>
  )
}
FullBleedGallery.Image = FullBleedGalleryImage

// =============================================================================
// IMAGE-ONLY TEMPLATES
// =============================================================================

function ImageCaption({ text }: { text: string }) {
  return <MediaCaptionBar>{text}</MediaCaptionBar>
}

function ImageCell({ src, alt }: { src: string; alt: string }) {
  if (isVideo(src)) {
    return (
      <video autoPlay className="size-full object-cover" loop muted playsInline preload="none">
        <source data-deferred-src={src} />
        <track kind="captions" label={alt || 'Slide media'} />
      </video>
    )
  }
  return (
    <DeferredImage
      alt={alt}
      className="size-full object-cover"
      height={1080}
      src={src}
      width={1920}
    />
  )
}

/**
 * Single full-bleed image. Use when the visual is the entire message.
 * Optional caption renders as a translucent bottom bar.
 */
export function ImageSlide({
  src,
  alt = '',
  caption,
}: {
  src: string
  alt?: string
  /** Short descriptor — renders as a translucent bottom bar. */
  caption?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  return (
    <div className="absolute inset-0 overflow-hidden">
      <ImageCell alt={alt} src={src} />
      {caption && <ImageCaption text={caption} />}
    </div>
  )
}

/**
 * Two images side by side, equal width, full bleed.
 * A hairline gap separates the panels — editorial column rule.
 */
export function ImageDuoSlide({
  left,
  right,
  caption,
}: {
  left: { src: string; alt?: string }
  right: { src: string; alt?: string }
  /** Short descriptor — renders as an inset caption plate over the images. */
  caption?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="grid size-full grid-cols-2 gap-0.5">
        <div className="overflow-hidden">
          <ImageCell alt={left.alt ?? ''} src={left.src} />
        </div>
        <div className="overflow-hidden">
          <ImageCell alt={right.alt ?? ''} src={right.src} />
        </div>
      </div>
      {caption && <ImageCaption text={caption} />}
    </div>
  )
}

/**
 * Three images in equal columns, full bleed.
 * Accepts 2–3 images; fewer than 3 leaves remaining columns as a muted placeholder.
 */
export function ImageTrioSlide({
  images,
  caption,
}: {
  images: { src: string; alt?: string }[]
  /** Short descriptor — renders as a translucent bottom bar spanning all columns. */
  caption?: string
}) {
  const mode = useSlideRenderMode()
  if (mode === 'web-syllabus') return null
  const slots = images.slice(0, 3)
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="grid size-full grid-cols-3 gap-0.5">
        {slots.map((img, i) => (
          <div className="overflow-hidden" key={`trio-${String(i)}`}>
            <ImageCell alt={img.alt ?? ''} src={img.src} />
          </div>
        ))}
        {slots.length < 3 &&
          Array.from({ length: 3 - slots.length }).map((_, i) => (
            <div className="bg-muted/20" key={`trio-empty-${String(i)}`} />
          ))}
      </div>
      {caption && <ImageCaption text={caption} />}
    </div>
  )
}
