import { describe, expect, it } from 'vitest'
import { summarizeQuoteFailures } from '@/domain/quoteFailures'

describe('Zusammenfassung fehlender Kurse (T-184)', () => {
  it('nennt einen gemeinsamen Grund einmal, mit allen Kürzeln davor', () => {
    const shortReason = 'StockInfo ist nicht erreichbar.'
    expect(
      summarizeQuoteFailures([
        { symbol: 'AAA', shortReason },
        { symbol: 'BBB', shortReason },
        { symbol: 'CCC', shortReason },
      ]),
    ).toBe('AAA, BBB, CCC: StockInfo ist nicht erreichbar.')
  })

  it('lässt verschiedene Gründe bei ihren Kürzeln, auch wenn sie sich abwechseln', () => {
    expect(
      summarizeQuoteFailures([
        { symbol: 'AAA', shortReason: 'nicht erreichbar' },
        { symbol: 'BBB', shortReason: 'unbekanntes Papier' },
        { symbol: 'CCC', shortReason: 'nicht erreichbar' },
      ]),
    ).toBe('AAA, CCC: nicht erreichbar · BBB: unbekanntes Papier')
  })
})
