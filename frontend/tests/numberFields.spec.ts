/**
 * Wächter: Jedes Zahlenfeld mit Nachkommastellen liest auch das Komma (T-221).
 *
 * Naive UI versteht von sich aus nur den Punkt und verwirft `7,5` ohne
 * Meldung. Der Fehler wirft nichts und fällt im Test mit Punkt nicht auf.
 * Zulässig ist deshalb nur `v-bind="numberInput(…)"` oder ein Feld für ganze
 * Zahlen mit `:precision="0"`.
 *
 * Ein Betrag in ganzen Zahlen muss zusätzlich den Tausenderpunkt verstehen,
 * sonst wird `250.000` still zu 250 (T-225). Woran der Scan einen Betrag
 * erkennt: Er hat keine Obergrenze (`:max`); Jahre, Minuten und Alter haben eine.
 */
import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'vue/compiler-sfc'
import { PROJECT_ROOT } from './helpers/projectRoot'
import { filesUnder, SRC } from './helpers/sourceTree'

type RootNode = NonNullable<NonNullable<ReturnType<typeof parse>['descriptor']['template']>['ast']>
type TemplateNode = RootNode | RootNode['children'][number]

const NUMBER_FIELD = /^(NInputNumber|n-input-number)$/

/** Alle Zahlenfelder eines Templates, je mit ihren gebundenen Ausdrücken. */
function numberFields(source: string): { line: number; bindings: string[] }[] {
  const found: { line: number; bindings: string[] }[] = []
  const visit = (node: TemplateNode): void => {
    if ('tag' in node && NUMBER_FIELD.test(node.tag)) {
      const bindings = node.props.flatMap((prop) => {
        if (!('rawName' in prop) || prop.name !== 'bind') return []
        const name = prop.arg && 'content' in prop.arg ? prop.arg.content : ''
        const value = prop.exp && 'content' in prop.exp ? prop.exp.content : ''
        return [`${name}=${value}`]
      })
      found.push({ line: node.loc.start.line, bindings })
    }
    if ('children' in node) {
      for (const child of node.children) {
        if (typeof child === 'object' && 'type' in child) visit(child as TemplateNode)
      }
    }
  }
  const ast = parse(source).descriptor.template?.ast
  if (ast) visit(ast)
  return found
}

const readsComma = (bindings: string[]) =>
  bindings.some((binding) => /^=numberInput\(/.test(binding) || binding === 'precision=0')

/** Ganze Zahl ohne Obergrenze, also ein Betrag, der `250.000` als 250 läse. */
const misreadsThousands = (bindings: string[]) =>
  bindings.some((binding) => /^(precision=0$|=numberInput\(\s*0\s*[,)])/.test(binding)) &&
  !bindings.some((binding) => /^max=|^=numberInput\(.*grouped: true/s.test(binding))

describe('Zahlenfelder', () => {
  const fields = filesUnder(SRC, ['.vue']).flatMap((filePath) =>
    numberFields(readFileSync(filePath, 'utf8')).map((field) => ({
      ...field,
      place: `${relative(PROJECT_ROOT, filePath)}:${field.line}`,
    })),
  )

  it('lesen das Komma oder nehmen nur ganze Zahlen', () => {
    const findings = fields
      .filter(({ bindings }) => !readsComma(bindings))
      .map(({ place }) => place)
    expect(findings, `Zahlenfeld ohne numberInput() in:\n${findings.join('\n')}`).toEqual([])
  })

  it('für Beträge verstehen den Tausenderpunkt', () => {
    const findings = fields
      .filter(({ bindings }) => misreadsThousands(bindings))
      .map(({ place }) => place)
    expect(
      findings,
      `Betragsfeld ohne numberInput(0, { grouped: true }) in:\n${findings.join('\n')}`,
    ).toEqual([])
  })

  // Gegenprobe: Fände der Scan keine Felder, wäre er stillschweigend nutzlos.
  it('werden gefunden, auch verschachtelt', () => {
    expect(fields.length).toBeGreaterThanOrEqual(10)
    const [field] = numberFields(
      '<template><div v-if="a"><p><NInputNumber :precision="2" /></p></div></template>',
    )
    expect(field && readsComma(field.bindings)).toBe(false)
  })

  it('entstehen nicht an Vorlagen vorbei', () => {
    const rendered = filesUnder(SRC, ['.vue', '.ts']).filter((filePath) =>
      /\bh\(\s*NInputNumber\b/.test(readFileSync(filePath, 'utf8')),
    )
    expect(rendered).toEqual([])
  })
})
