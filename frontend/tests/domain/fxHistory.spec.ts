/** Umrechnung einer Kurshistorie mit früheren Wechselkursen (T-201). */
import { describe, expect, it } from 'vitest'
import { convertCloses, describeConversion } from '@/domain/fxHistory'
import { returnHistory } from '@/domain/montecarlo'
import type { FxHistory } from '@/types/fx'

/** Letzter Tag des Monats, `index` Monate nach Januar 1995. */
function monthEnd(index: number): string {
  return new Date(Date.UTC(1995, index + 1, 0)).toISOString().slice(0, 10)
}

function fxHistory(points: FxHistory['points'], segments: FxHistory['segments'] = []): FxHistory {
  return { base: 'USD', quote: 'EUR', points, segments }
}

const closes = Array.from({ length: 49 }, (_, index) => ({ date: monthEnd(index), close: 100 }))

describe('Umrechnung der Kurshistorie', () => {
  it('macht aus einem unveränderten Dollarkurs die Bewegung des Wechselkurses', () => {
    // Jahresende je 1,00 · 1,25 · 1,00 · 0,80 · 1,00: +25 %, −20 %, −20 %, +25 %.
    const yearly = [1, 1.25, 1, 0.8, 1]
    const rates = closes.map(({ date }, index) => ({ date, rate: yearly[Math.floor(index / 12)]! }))
    const converted = returnHistory(convertCloses(closes, fxHistory(rates)))!

    expect(returnHistory(closes)!.annualReturns[0]).toBe(0)
    const starts = [0, 12, 24, 36].map((start) => converted.annualReturns[start])
    expect(starts).toEqual([0.25, -0.2, -0.2, 0.25].map((value) => expect.closeTo(value, 10)))
  })

  it('füllt fehlende Wechselkurse nicht auf', () => {
    const rates = closes.slice(6).map(({ date }) => ({ date, rate: 0.8 }))
    rates.splice(10, 1)
    const converted = returnHistory(convertCloses(closes, fxHistory(rates)))!

    expect(converted.from).toBe(monthEnd(6))
    expect(converted.missingMonths).toBe(1)
  })

  it('verwirft einen Wechselkurs, der zu weit vom Kurs entfernt liegt', () => {
    const rates = [{ date: '1995-01-31', rate: 0.8 }]
    expect(convertCloses([{ date: '1995-01-25', close: 100 }], fxHistory(rates))).toHaveLength(1)
    expect(convertCloses([{ date: '1995-01-10', close: 100 }], fxHistory(rates))).toEqual([])
  })

  it('nennt die Ersatzreihe nur, wenn der verwendete Zeitraum sie berührt', () => {
    const fx = fxHistory(
      [],
      [
        { firstDate: '1948-06-21', lastDate: '1998-12-30', substituteCurrency: 'DEM' },
        { firstDate: '1999-01-04', lastDate: '2026-12-28', substituteCurrency: null },
      ],
    )
    const used = (from: string) => describeConversion(fx, { from, to: '2026-12-28' }, closes)
    expect(used('1998-12-30').substitute).toEqual({ currency: 'DEM', until: '1998-12-30' })
    expect(used('1999-01-29').substitute).toBeNull()
  })
})
