import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Quellcode der gebauten Version, neben der Oberfläche ausgeliefert. */
export const SOURCE_ARCHIVE = 'stockportfolio-source.tgz'
/** Lizenztexte der npm-Pakete und Schriften, die im Bündel stecken. */
export const BUNDLED_LICENSES = 'BUNDLED_LICENSES.md'

const DOCUMENTS = ['LICENSE', 'LICENSING.md', 'SOURCE.md', 'THIRD_PARTY_NOTICES.md']

/** Eine Datei für den Produktionsbuild. */
export interface LegalAsset {
  fileName: string
  source: string | Buffer
}

/** Lizenztexte und aktueller Quellstand für denselben Produktionsbuild. */
export function createLegalAssets(root: string): LegalAsset[] {
  const documents = DOCUMENTS.map((file) => ({
    fileName: file === 'LICENSE' ? 'LICENSE.txt' : file,
    source: readFileSync(join(root, file)),
  }))
  return [...documents, { fileName: SOURCE_ARCHIVE, source: packSource(root) }]
}

function packSource(root: string): Buffer {
  const manifest = JSON.parse(readFileSync(join(root, 'frontend/package.json'), 'utf8')) as {
    sourceFiles: string[]
  }
  const directory = mkdtempSync(join(tmpdir(), 'stockportfolio-source-'))
  try {
    const archive = join(directory, SOURCE_ARCHIVE)
    // Explizite Paketdateien statt gesamtem Arbeitsbaum: keine lokalen Daten,
    // Git-Historie oder Buildreste. Anders als npm pack bleibt der Lockfile dabei.
    execFileSync(
      'tar',
      ['-czf', archive, '-C', root, '--', 'frontend/package.json', ...manifest.sourceFiles],
      {
        // macOS darf keine Finder-Metadaten als zusätzliche ._-Dateien ausliefern.
        env: { ...process.env, COPYFILE_DISABLE: '1' },
      },
    )
    return readFileSync(archive)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

/**
 * Lizenztexte aller Pakete, aus denen Module oder Schriften in den Build eingehen.
 *
 * Das Bündeln entfernt die Lizenzhinweise der Pakete; MIT, BSD, Apache und OFL
 * verlangen aber, dass sie mitgehen. Ein Paket ohne eigene Lizenzdatei
 * erscheint mit der Angabe aus seiner package.json, eines ohne jede Angabe
 * bricht den Build ab.
 */
export function createBundledLicenses(paths: Iterable<string>): LegalAsset {
  const roots = new Set<string>()
  for (const path of paths) {
    const root = /^\0?(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(path.split('?')[0]!)?.[1]
    if (root && existsSync(join(root, 'package.json'))) roots.add(root)
  }
  const sections = [...roots].map(describePackage).sort()
  return {
    fileName: BUNDLED_LICENSES,
    source: `# Licenses of bundled packages\n\n${[...new Set(sections)].join('\n')}`,
  }
}

function describePackage(root: string): string {
  const { name, version, license } = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8'),
  ) as { name: string; version: string; license?: string }
  const file = readdirSync(root).find((entry) => /^licen[sc]e(\.(md|txt))?$/i.test(entry))
  if (!file && !license) throw new Error(`Keine Lizenzangabe im Paket ${name}`)
  const text = file
    ? readFileSync(join(root, file), 'utf8').trim()
    : 'The package contains no license file.'
  return `## ${name} ${version}\n\nLicense: ${license ?? 'see text'}\n\n~~~text\n${text}\n~~~\n`
}
