import { describe, expect, it } from 'vitest'
import {
  getTemplate,
  listTemplates,
  templateNames,
  templateRegistry,
} from './template-registry'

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
