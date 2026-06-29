export const BUILTIN_THEMES = ['dark', 'terminal', 'editorial', 'neon', 'bold'] as const
export type BuiltinTheme = (typeof BUILTIN_THEMES)[number]
