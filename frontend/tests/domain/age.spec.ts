/** Unit-Tests für das Alter in vollendeten Jahren: src/domain/age.ts. */
import { describe, expect, it } from 'vitest'
import { ageOn } from '@/domain/age'

describe('ageOn', () => {
  it('zählt vollendete Lebensjahre, der Geburtstag selbst zählt mit', () => {
    expect(ageOn('1965-06-15', new Date(2026, 5, 14))).toBe(60)
    expect(ageOn('1965-06-15', new Date(2026, 5, 15))).toBe(61)
  })

  it('weist ungültige und künftige Daten ab', () => {
    expect(ageOn('15.06.1965', new Date(2026, 0, 1))).toBeNull()
    expect(ageOn('2030-01-01', new Date(2026, 0, 1))).toBeNull()
  })
})
