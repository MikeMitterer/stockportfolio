// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { gunzipSync } from 'node:zlib'
import {
  BUNDLED_LICENSES,
  createBundledLicenses,
  createLegalAssets,
  SOURCE_ARCHIVE,
} from '../scripts/licenseAssets'

const projectRoot = fileURLToPath(new URL('../..', import.meta.url))
const documents = ['LICENSE', 'LICENSING.md', 'SOURCE.md', 'THIRD_PARTY_NOTICES.md']

const temporaryDirectories: string[] = []

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('Lizenzartefakte', () => {
  it('liefert die eigene Konto-API samt Lockfile und Migrationen im Projektarchiv mit', () => {
    const archive = createLegalAssets(projectRoot).find(
      (asset) => asset.fileName === SOURCE_ARCHIVE,
    )!.source
    const directory = mkdtempSync(join(tmpdir(), 'stockportfolio-license-api-'))
    temporaryDirectories.push(directory)
    const path = join(directory, 'source.tgz')
    writeFileSync(path, archive)
    const listing = execFileSync('tar', ['-tzf', path], { encoding: 'utf8' })
    for (const name of [
      'api/src/index.ts',
      'api/package-lock.json',
      'api/drizzle/0000_majestic_shooting_star.sql',
    ]) {
      expect(listing).toContain(name)
    }
    expect(listing).not.toContain('docker/runtime/')
  })

  it('liefert Originaltexte und aktuelle Quellen ohne private Dateien oder Buildreste', () => {
    const root = mkdtempSync(join(tmpdir(), 'stockportfolio-license-test-'))
    temporaryDirectories.push(root)
    mkdirSync(join(root, 'frontend'))
    writeFileSync(
      join(root, 'frontend/package.json'),
      JSON.stringify({
        name: 'license-test',
        version: '1.0.0',
        private: true,
        sourceFiles: ['src'],
      }),
    )
    mkdirSync(join(root, 'src'))
    writeFileSync(join(root, 'src', 'main.ts'), 'export const changed = true\n')
    if (process.platform === 'darwin') {
      execFileSync('xattr', ['-w', 'user.license-test', 'metadata', join(root, 'src', 'main.ts')])
    }
    writeFileSync(join(root, 'private.txt'), 'must-not-be-published')
    mkdirSync(join(root, 'dist'))
    writeFileSync(join(root, 'dist', 'stale.js'), 'old build')
    for (const file of documents) {
      writeFileSync(join(root, file), `Original ${file}\n`)
    }
    const assets = createLegalAssets(root)
    for (const file of documents) {
      const outputName = file === 'LICENSE' ? 'LICENSE.txt' : file
      expect(assets.find((asset) => asset.fileName === outputName)?.source).toEqual(
        readFileSync(join(root, file)),
      )
    }
    const archive = join(root, 'source.tgz')
    writeFileSync(archive, assets.find((asset) => asset.fileName === SOURCE_ARCHIVE)!.source)
    const listing = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' })
    expect(listing).toContain('src/main.ts')
    expect(listing).not.toContain('private.txt')
    expect(listing).not.toContain('dist/')
    expect(gunzipSync(readFileSync(archive)).includes(Buffer.from('._main.ts'))).toBe(false)
    expect(execFileSync('tar', ['-xOzf', archive, 'src/main.ts'], { encoding: 'utf8' })).toBe(
      'export const changed = true\n',
    )
  })

  it('bricht bei fehlendem Lizenztext ab', () => {
    const root = mkdtempSync(join(tmpdir(), 'stockportfolio-license-missing-'))
    temporaryDirectories.push(root)
    expect(() => createLegalAssets(root)).toThrow()
  })
})

describe('Lizenzangaben', () => {
  const read = (path: string) => readFileSync(join(projectRoot, path), 'utf8')
  const lockfile = (part: string) =>
    JSON.parse(read(`${part}/package-lock.json`)) as {
      packages: Record<string, { license?: string; dependencies?: Record<string, string> }>
    }

  it('nennen überall dieselbe Lizenz', () => {
    expect(read('LICENSE')).toContain('GNU AFFERO GENERAL PUBLIC LICENSE')
    expect(read('LICENSING.md')).toContain('`AGPL-3.0-only`')
    expect(read('docker/Dockerfile')).toContain('image.licenses="AGPL-3.0-only"')
    for (const part of ['frontend', 'api']) {
      expect(JSON.parse(read(`${part}/package.json`)).license).toBe('AGPL-3.0-only')
      expect(lockfile(part).packages['']!.license).toBe('AGPL-3.0-only')
    }
  })

  it('führen in den Fremdhinweisen jede Laufzeitabhängigkeit', () => {
    const notices = read('THIRD_PARTY_NOTICES.md')
    const names = ['frontend', 'api'].flatMap((part) =>
      Object.keys(lockfile(part).packages['']!.dependencies!),
    )
    expect(names).toContain('hono')
    expect(names.filter((name) => !notices.includes(`\`${name}\``))).toEqual([])
  })

  it('verlinken auf der Lizenzseite jede beigelegte Datei', () => {
    const page = read('frontend/public/legal.html')
    const names = [
      ...createLegalAssets(projectRoot).map((asset) => asset.fileName),
      BUNDLED_LICENSES,
    ]
    expect(names.filter((name) => !page.includes(`href="${name}"`))).toEqual([])
  })

  it('sammeln die Lizenztexte der gebündelten Pakete und Schriften', () => {
    const modules = join(projectRoot, 'frontend/node_modules')
    const text = createBundledLicenses([
      join(modules, 'chart.js/dist/chart.js'),
      `${join(modules, '@fontsource-variable/inter/files/inter.woff2')}?url`,
      join(projectRoot, 'frontend/src/main.ts'),
    ]).source.toString()
    expect(text.match(/^## /gm)).toHaveLength(2)
    expect(text).toMatch(/## chart\.js .+\n\nLicense: MIT/)
    expect(text).toContain('SIL OPEN FONT LICENSE')
  })
})
