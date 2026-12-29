/**
 * Unit-Tests für den Import aus Portfolio Performance (T-224):
 * src/domain/performanceCsv.ts. Alle Beträge sind erfunden.
 */
import { describe, expect, it } from 'vitest'
import {
  deviationPercent,
  mergePerformanceDays,
  parsePerformanceCsv,
} from '@/domain/performanceCsv'
import type { ValueSnapshot } from '@/domain/portfolioHistory'

const GERMAN = 'Datum;Wert;Zugänge;Abgänge;Delta in %;Kumulierte Performance in %'
const ENGLISH = 'Date;Value;Deposits;Withdrawals;Delta in %;Cumulated Performance in %'
const file = (header: string, ...rows: string[]) => [header, ...rows, ''].join('\r\n')

describe('CSV aus Portfolio Performance', () => {
  it.each([
    [
      'deutsch',
      file(
        GERMAN,
        '2021-01-01;0,00;0,00;0,00;0,00;0,00',
        '2021-01-02;12.345,60;12.000,00;0,00;0,01;0,01',
        '2021-01-03;1.012.345,60;1.000.000,00;500,00;0,01;0,02',
      ),
    ],
    [
      'englisch',
      file(
        ENGLISH,
        '2021-01-01;0.00;0.00;0.00;0.00;0.00',
        '2021-01-02;12,345.60;12,000.00;0.00;0.01;0.01',
        '2021-01-03;"1,012,345.60";1,000,000.00;500.00;0.01;0.02',
      ),
    ],
    [
      'in Excel deutsch gespeichert',
      file(
        `\uFEFF${GERMAN}`,
        '02.01.2021;12345,60;12000,00;0,00;0,01;0,01',
        '03.01.2021;1012345,60;1000000,00;500,00;0,01;0,02',
      ),
    ],
  ])('liest Werte und Zahlungen: %s', (_name, text) => {
    // Der Tag vor dem ersten Kauf steht mit null in der Datei und fällt weg.
    expect(parsePerformanceCsv(text)).toEqual({
      ok: true,
      days: [
        { date: '2021-01-02', total: 12_345.6, transfers: 12_000 },
        { date: '2021-01-03', total: 1_012_345.6, transfers: 999_500 },
      ],
    })
  })

  it.each([
    ['columns', 'Datum;Gesamtportfolio', undefined],
    ['date', file(GERMAN, '2021-02-30;1,00;0,00;0,00'), { line: 2, value: '2021-02-30' }],
    ['amount', file(GERMAN, '2021-02-01;***;***;***'), { line: 2, value: '***' }],
    // Tausender oder Dezimalstellen? Lieber abweisen als raten.
    ['amount', file(GERMAN, '2021-02-01;1.234;0,00;0,00'), { line: 2, value: '1.234' }],
    [
      'duplicate',
      file(GERMAN, '2021-02-01;1,00;0,00;0,00', '2021-02-01;2,00;0,00;0,00'),
      { line: 3, value: '2021-02-01' },
    ],
    ['empty', file(GERMAN, '2021-02-01;0,00;0,00;0,00'), undefined],
  ])('weist die ganze Datei ab: %s', (key, text, params) => {
    const result = parsePerformanceCsv(text)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toEqual({ key, ...(params && { params }) })
  })
})

describe('Zusammenführen mit vorhandenen Tageswerten', () => {
  const day = (date: string, total: number) => ({ date, total, transfers: 0 })
  const own: ValueSnapshot[] = [
    { date: '2026-01-02', total: 100, currency: 'EUR' },
    { date: '2026-01-01', total: 90, currency: 'USD' },
  ]

  it('lässt eigene Tage und andere Währungen stehen und verdoppelt nichts', () => {
    const days = [day('2026-01-01', 95), day('2026-01-02', 120)]
    const once = mergePerformanceDays(own, days, 'EUR')
    expect(once).toEqual([...own, { ...days[0], currency: 'EUR', imported: true }])
    expect(mergePerformanceDays(once, days, 'EUR')).toEqual(once)
    // Eine verbesserte Datei ersetzt nur früher Importiertes.
    const better = mergePerformanceDays(once, [day('2026-01-01', 96)], 'EUR')
    expect(better).toHaveLength(3)
    expect(better.at(-1)).toMatchObject({ total: 96 })
  })

  it('misst die Abweichung nur an selbst aufgezeichneten Tagen', () => {
    expect(deviationPercent(own, [day('2026-01-02', 110)], 'EUR')).toBeCloseTo(10, 10)
    expect(deviationPercent(own, [day('2026-01-01', 110)], 'EUR')).toBeNull()
  })
})
