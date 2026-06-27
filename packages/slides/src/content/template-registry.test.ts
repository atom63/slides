import { describe, expect, it } from 'vitest'
import {
  getTemplate,
  listTemplates,
  templateNames,
  templateRegistry,
} from './template-registry'

const EXPECTED_TEMPLATE_NAMES = [
  'CoverSlide',
  'FullBleedSlide',
  'FullBleedCoverSlide',
  'QuoteSlide',
  'SectionSlide',
  'StatementSlide',
  'SplitHalf',
  'ClosingSlide',
  'HeroBento',
  'MediaTrio',
  'StatBento',
  'Collage',
  'QuoteWithMedia',
  'SplitWithStat',
  'TextLead',
  'TimelineBento',
  'FullBleedGallery',
  'ImageSlide',
  'ImageDuoSlide',
  'ImageTrioSlide',
] as const

describe('template registry coverage', () => {
  it('covers exactly the author-facing templates', () => {
    expect(Object.keys(templateRegistry).sort()).toEqual(
      [...EXPECTED_TEMPLATE_NAMES].sort(),
    )
  })

  it('every entry self-reports its own name as the key', () => {
    for (const [key, def] of Object.entries(templateRegistry)) {
      expect(def.name).toBe(key)
    }
  })
})

describe('template registry accessors', () => {
  it('getTemplate returns undefined for an unknown name', () => {
    expect(getTemplate('NopeSlide')).toBeUndefined()
  })

  it('getTemplate returns the entry for a known name', () => {
    const t = getTemplate('CoverSlide')
    expect(t).toBeDefined()
    expect(t?.name).toBe('CoverSlide')
  })

  it('listTemplates returns every registry entry', () => {
    expect(listTemplates()).toHaveLength(templateNames.length)
  })

  it('templateNames matches the registry keys', () => {
    expect([...templateNames].sort()).toEqual(Object.keys(templateRegistry).sort())
  })
})
