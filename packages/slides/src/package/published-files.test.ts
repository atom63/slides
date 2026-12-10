import { readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

interface PackageJson {
  files: string[]
  exports: Record<string, Record<string, string>>
}

const root = path.resolve(__dirname, '../..')
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as PackageJson

// `typescript` points at source for consumers inside this repository; it is
// not published, and TypeScript moves on to `types` when the file is absent.
const WORKSPACE_ONLY_CONDITIONS = new Set(['typescript'])

function isPublished(target: string): boolean {
  const file = target.replace(/^\.\//, '')
  return pkg.files.some(entry => file === entry || file.startsWith(`${entry}/`))
}

describe('published files', () => {
  it('ship every file the exports map points at', () => {
    const missing = Object.entries(pkg.exports).flatMap(([subpath, conditions]) =>
      Object.entries(conditions)
        .filter(
          ([condition, target]) => !WORKSPACE_ONLY_CONDITIONS.has(condition) && !isPublished(target)
        )
        .map(([condition, target]) => `${subpath} (${condition}): ${target}`)
    )
    expect(missing).toEqual([])
  })
})
