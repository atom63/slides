/** The kind of fillable content a slot accepts. Layout enums are out of scope. */
export type SlotKind = 'text' | 'richtext' | 'media' | 'list' | 'stat'

/** A single fillable field — a direct template prop or a compound-slot prop. */
export interface SlotDef {
  /** Prop name as written in MDX/JSX. */
  key: string
  kind: SlotKind
  required: boolean
  /** Human-readable label for editor UIs. */
  label: string
  /** True when the prop is a repeated value that is NOT a compound child. */
  array?: boolean
}

/** A compound child slot, e.g. `HeroBento.Card`, with cardinality + its own props. */
export interface SlotGroupDef {
  /** Sub-component name as written after the dot, e.g. "Card" for HeroBento.Card. */
  name: string
  min: number
  max: number
  props: SlotDef[]
}

export type TemplateCategory =
  | 'cover'
  | 'statement'
  | 'quote'
  | 'media'
  | 'gallery'
  | 'data'
  | 'split'
  | 'closing'

/** Full machine-readable description of one author-facing template. */
export interface TemplateDef {
  /** Component name as written in MDX, e.g. "HeroBento". */
  name: string
  label: string
  category: TemplateCategory
  /** Direct props on the template component. */
  props: SlotDef[]
  /** Compound child slots; empty for simple templates. */
  slots: SlotGroupDef[]
}

/** Registry of every author-facing template, keyed by component name. */
export const templateRegistry: Record<string, TemplateDef> = {}

/** All registered template names. */
export const templateNames: readonly string[] = Object.keys(templateRegistry)

/** Look up one template definition by component name. */
export function getTemplate(name: string): TemplateDef | undefined {
  return templateRegistry[name]
}

/** Every template definition, insertion order. */
export function listTemplates(): TemplateDef[] {
  return Object.values(templateRegistry)
}
