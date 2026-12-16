import { describe, expect, it } from 'vitest'
import { estimateLabelRem, STATUS_LABEL_MAX_REM, statusBadgeExtraRem } from '@/domain/statusLabels'

/**
 * Breite der Pille mit eigenen Wörtern (T-161).
 *
 * Zehn chinesische Zeichen sind fast doppelt so breit wie zehn lateinische;
 * eine Schätzung nur aus der Zeichenzahl schob Wort und Symbol über den
 * Rahmen (R1-F1). Die Oberfläche misst deshalb selbst, die Schätzung bleibt
 * Ersatz ohne Layout.
 */
describe('Breite eigener Status-Wörter', () => {
  it('richtet sich nach dem breitesten gemessenen Wort, nicht nach dem längsten', () => {
    const measured: Record<string, number> = { Buy: 1.5, 买入: 1.75 }
    const extra = statusBadgeExtraRem(
      { buy: 'Buy', sell: '买入', hold: '' },
      (text) => measured[text] ?? 0,
    )
    // Breitestes Wort minus Punkt (0,375 rem) plus Rundungszuschlag (0,125 rem).
    expect(extra).toBeCloseTo(1.5)
  })

  it('begrenzt die Breite für Altbestand, den der Badge kürzen muss', () => {
    const extra = statusBadgeExtraRem({ buy: '价格低于目标建议买入', sell: '', hold: '' }, () => 8)
    expect(extra).toBeCloseTo(STATUS_LABEL_MAX_REM - 0.375 + 0.125)
  })

  it('schätzt breite Schriftzeichen ohne Layout doppelt', () => {
    expect(estimateLabelRem('价格低于目标建议买入')).toBe(estimateLabelRem('W'.repeat(20)))
  })
})
