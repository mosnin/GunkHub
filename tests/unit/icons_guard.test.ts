// The icon rule, checked over every file in the repository:
//   1. No icon library but Jiggicons: jiggicons-react, or the components that
//      scripts/sync-jiggicons.mjs builds into apps/web/src/components/jiggicons.
//      Not lucide, tabler, phosphor, react-icons, heroicons, hugeicons, radix
//      icons, expo vector icons, keyline or remix icons.
//   2. No sparkle or lightning icon, by id or name, in the manifest or an import.
//   3. None of the banned emoji in source files.
// The generated folder is gitignored: the paid drawings are licensed to the key
// holder and may never be committed to this public repository.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const SELF = 'tests/unit/icons_guard.test.ts' // holds the fixtures below

const LIBRARIES =
  /^(lucide(-react(-native)?)?|lucide-static|@tabler\/icons(-[a-z]+)?|@phosphor-icons\/[a-z-]+|react-icons(\/.*)?|@heroicons\/.+|@hugeicons\/.+|hugeicons-react|@radix-ui\/react-icons|@expo\/vector-icons(\/.*)?|@keyline-icons\/.+|@remixicon\/.+|remixicon)$/
const BANNED_NAME = /sparkle|magic|wand|lightning|zap|flash|thunder|bolt/i
// Built from code points so this file does not trip its own rule.
const EMOJI = [0x2728, 0x26a1, 0x1fa84, 0x1f31f, 0x1f4ab].map((c) => String.fromCodePoint(c))

const SOURCE = /\.(m?[jt]sx?|cjs|html|css|json|svg)$/
const SKIP = /(^|\/)(node_modules|\.next|dist|\.turbo)\/|(^|\/)pnpm-lock\.yaml$/

export function violations(file: string, text: string): string[] {
  const found: string[] = []
  const specifiers = [...text.matchAll(/(?:from\s*|import\s*\(\s*|require\s*\(\s*|^\s*import\s+)["']([^"']+)["']/gm)].map((m) => m[1]!)
  for (const s of specifiers) {
    if (LIBRARIES.test(s)) found.push(`${file}: imports ${s}; icons are Jiggicons`)
    if (/jiggicons/.test(s) && BANNED_NAME.test(s)) found.push(`${file}: imports ${s}; sparkle and lightning icons are banned`)
  }
  if (file.endsWith('package.json')) {
    const pkg = JSON.parse(text) as Record<string, Record<string, string> | undefined>
    for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
      for (const name of Object.keys(pkg[field] ?? {})) {
        if (LIBRARIES.test(name)) found.push(`${file}: depends on ${name}; icons are Jiggicons`)
      }
    }
  }
  for (const m of text.matchAll(/(?:import|export)\s*(?:type\s*)?\{([^}]*)\}\s*from\s*["']([^"']*jiggicons[^"']*)["']/g)) {
    for (const name of m[1]!.split(/[\s,]+/).filter((n) => n && n !== 'as' && n !== 'type')) {
      if (BANNED_NAME.test(name)) found.push(`${file}: names ${name}; sparkle and lightning icons are banned`)
    }
  }
  if (file.endsWith('jiggicons.icons.json')) {
    for (const id of (JSON.parse(text) as { icons: string[] }).icons) {
      if (BANNED_NAME.test(id)) found.push(`${file}: lists ${id}; sparkle and lightning icons are banned`)
    }
  }
  for (const e of EMOJI) if (text.includes(e)) found.push(`${file}: contains ${e}; sparkle and lightning emoji are banned`)
  return found
}

function files(): string[] {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' })
  return out.split('\n').filter((f) => f && f !== SELF && SOURCE.test(f) && !SKIP.test(f) && existsSync(join(ROOT, f)))
}

describe('icons', () => {
  it('uses Jiggicons only, and no sparkle or lightning, anywhere in the repository', () => {
    const found = files().flatMap((f) => violations(f, readFileSync(join(ROOT, f), 'utf8')))
    expect(found).toEqual([])
  })

  it('keeps the generated Jiggicons out of git', () => {
    const tracked = execFileSync('git', ['ls-files', 'apps/web/src/components/jiggicons'], { cwd: ROOT, encoding: 'utf8' })
    expect(tracked).toBe('')
  })

  it('catches a lucide import, a Sparkles icon and a sparkle emoji', () => {
    expect(violations('a.tsx', `import { Check } from "lucide-react";`)).toHaveLength(1)
    expect(violations('b.tsx', `import { Sparkles } from "@/components/jiggicons";`)).toHaveLength(1)
    expect(violations('c.ts', `const label = "New ${EMOJI[0]}";`)).toHaveLength(1)
    expect(violations('jiggicons.icons.json', JSON.stringify({ icons: ['bolt'] }))).toHaveLength(1)
    expect(violations('package.json', JSON.stringify({ dependencies: { '@tabler/icons-react': '1' } }))).toHaveLength(1)
    expect(violations('e.tsx', `import { Checkmark, Dismiss } from '@/components/jiggicons'`)).toEqual([])
  })
})
