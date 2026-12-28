/**
 * Unit-Tests für die Auflösung externer Verweise.
 *
 * Kernregel: Ein Meldefonds-Nachweis darf bei einer Aktie nicht erscheinen —
 * eine Aktie kann keiner sein, der Link ginge ins Leere.
 */

import { describe, expect, it } from 'vitest'
import { appliesToKind, fillTemplate, resolveKind, resolveLinks } from '@/domain/links'
import type { ExternalLink, Position } from '@/types/portfolio'

function makeLink(overrides: Partial<ExternalLink> = {}): ExternalLink {
  return {
    id: 'test',
    label: 'Test',
    urlTemplate: 'https://example.test/{isin}',
    appliesTo: [],
    enabled: true,
    ...overrides,
  }
}

function makePosition(overrides: Partial<Position> = {}): Position {
  return {
    id: 'p-1',
    isin: 'IE0000000001',
    symbol: 'AAA.DE',
    displayName: 'AAA',
    group: 'stocks',
    kind: 'etf',
    units: 10,
    targetPercent: 50,
    enabled: true,
    ...overrides,
  }
}

describe('resolveKind', () => {
  it('nimmt die auf der Position gespeicherte Gattung', () => {
    expect(resolveKind({ kind: 'stock', group: 'stocks' })).toBe('stock')
  })

  it('fällt auf die Angabe aus dem Kurs zurück', () => {
    expect(resolveKind({ kind: null, group: 'stocks' }, 'etf')).toBe('etf')
  })

  it('bevorzugt den aktuellen Kurs gegenüber der gespeicherten Position', () => {
    expect(resolveKind({ kind: 'stock', group: 'stocks' }, 'etf')).toBe('etf')
  })

  it('liefert null für Cash', () => {
    expect(resolveKind({ kind: null, group: 'cash' }, 'etf')).toBeNull()
  })

  it('erhält neue Kurs-Typen ohne feste Liste', () => {
    expect(resolveKind({ kind: null, group: 'stocks' }, 'future-type')).toBe('future-type')
  })

  it('liefert null, wenn nichts bekannt ist', () => {
    expect(resolveKind({ kind: null, group: 'stocks' })).toBeNull()
  })
})

describe('fillTemplate', () => {
  it('setzt die ISIN ein', () => {
    expect(fillTemplate('https://x.test/{isin}', { isin: 'IE123', symbol: 'A.DE' })).toBe(
      'https://x.test/IE123',
    )
  })

  it('setzt das Symbol ein', () => {
    expect(fillTemplate('https://x.test/{symbol}', { isin: null, symbol: 'A.DE' })).toBe(
      'https://x.test/A.DE',
    )
  })

  it('ersetzt mehrfache Platzhalter', () => {
    expect(fillTemplate('{isin}/{isin}', { isin: 'IE123', symbol: 'A.DE' })).toBe('IE123/IE123')
  })

  it('liefert null, wenn die Vorlage eine ISIN braucht, aber keine da ist', () => {
    expect(fillTemplate('https://x.test/{isin}', { isin: null, symbol: 'A.DE' })).toBeNull()
  })

  it('kommt ohne Platzhalter aus', () => {
    expect(fillTemplate('https://x.test/', { isin: null, symbol: 'A.DE' })).toBe('https://x.test/')
  })
})

describe('appliesToKind', () => {
  it('leeres appliesTo gilt für alle Gattungen', () => {
    expect(appliesToKind(makeLink({ appliesTo: [] }), 'etf')).toBe(true)
    expect(appliesToKind(makeLink({ appliesTo: [] }), 'stock')).toBe(true)
    expect(appliesToKind(makeLink({ appliesTo: [] }), null)).toBe(true)
  })

  it('greift nur bei passender Gattung', () => {
    const link = makeLink({ appliesTo: ['etf'] })
    expect(appliesToKind(link, 'etf')).toBe(true)
    expect(appliesToKind(link, 'stock')).toBe(false)
  })

  it('greift nicht bei unbekannter Gattung, wenn eingeschränkt', () => {
    expect(appliesToKind(makeLink({ appliesTo: ['etf'] }), null)).toBe(false)
  })
})

describe('resolveLinks', () => {
  const oekb = makeLink({
    id: 'oekb',
    label: 'myOEKB',
    urlTemplate: 'https://my.oekb.at/…?isin={isin}',
    appliesTo: ['etf'],
  })
  const extraetfEtf = makeLink({
    id: 'extraetf-etf',
    label: 'extraETF',
    urlTemplate: 'https://extraetf.com/de/etf-profile/{isin}',
    appliesTo: ['etf'],
  })
  const extraetfStock = makeLink({
    id: 'extraetf-stock',
    label: 'extraETF',
    urlTemplate: 'https://extraetf.com/de/stock-profile/{isin}',
    appliesTo: ['stock'],
  })
  const allLinks = [oekb, extraetfEtf, extraetfStock]

  it('zeigt einem ETF den Meldefonds-Nachweis und das ETF-Profil', () => {
    const links = resolveLinks(makePosition({ kind: 'etf' }), allLinks)
    expect(links.map((link) => link.id)).toEqual(['oekb', 'extraetf-etf'])
  })

  it('zeigt einer Aktie weder Meldefonds-Nachweis noch ETF-Profil', () => {
    const links = resolveLinks(makePosition({ kind: 'stock' }), allLinks)
    expect(links.map((link) => link.id)).toEqual(['extraetf-stock'])
  })

  it('nutzt für eine Aktie die Aktien-Adresse', () => {
    const links = resolveLinks(makePosition({ kind: 'stock', isin: 'US0846707026' }), allLinks)
    expect(links[0]?.url).toBe('https://extraetf.com/de/stock-profile/US0846707026')
  })

  it('lässt abgeschaltete Verweise weg', () => {
    const links = resolveLinks(makePosition({ kind: 'etf' }), [
      { ...oekb, enabled: false },
      extraetfEtf,
    ])
    expect(links.map((link) => link.id)).toEqual(['extraetf-etf'])
  })

  it('lässt Verweise weg, deren Platzhalter nicht füllbar ist', () => {
    const links = resolveLinks(makePosition({ kind: 'etf', isin: null }), allLinks)
    expect(links).toHaveLength(0)
  })

  // Vorlagen aus einem Backup kommen ungeprüft hier an (T-197).
  it('verlinkt nur Webadressen, auch wenn erst das Symbol das Schema einsetzt', () => {
    const urlOf = (urlTemplate: string, symbol = 'AAA.DE') =>
      resolveLinks(makePosition({ symbol }), [makeLink({ urlTemplate })])[0]?.url
    for (const template of [
      'javascript:alert(1)//{isin}',
      ' JavaScript:alert("https://{isin}")',
      'data:text/html,{symbol}',
      'example.test/{isin}',
      '//example.test/{isin}',
    ]) {
      expect(urlOf(template), template).toBeUndefined()
    }
    expect(urlOf('{symbol}', 'javascript:alert(1)')).toBeUndefined()
    expect(urlOf('http://{symbol}.example.test/{isin}?s={symbol}', 'BTC')).toBe(
      'http://BTC.example.test/IE0000000001?s=BTC',
    )
  })

  it('liefert für Cash gar nichts', () => {
    const cash = makePosition({ group: 'cash', kind: null, isin: null, symbol: 'CASH' })
    expect(resolveLinks(cash, allLinks)).toHaveLength(0)
  })

  it('liefert nichts bei leerer Verweisliste', () => {
    expect(resolveLinks(makePosition(), [])).toHaveLength(0)
  })

  it('zieht die Gattung aus dem Kurs, wenn die Position sie nicht kennt', () => {
    const links = resolveLinks(makePosition({ kind: null }), allLinks, 'stock')
    expect(links.map((link) => link.id)).toEqual(['extraetf-stock'])
  })

  it('verknüpft Gruppen- und Gattungsfilter; Cash braucht keine Gattung', () => {
    const groupOnly = makeLink({
      id: 'cash',
      urlTemplate: 'https://example.test/cash',
      appliesToGroups: ['cash'],
    })
    const both = makeLink({ id: 'bond-etf', appliesTo: ['etf'], appliesToGroups: ['bonds'] })
    const cash = makePosition({ group: 'cash', kind: null, isin: null, symbol: 'CASH' })
    expect(resolveLinks(cash, [groupOnly, both]).map((link) => link.id)).toEqual(['cash'])
    expect(
      resolveLinks(makePosition({ group: 'bonds', kind: 'etf' }), [groupOnly, both]).map(
        (link) => link.id,
      ),
    ).toEqual(['bond-etf'])
    expect(resolveLinks(makePosition({ group: 'etfs', kind: 'etf' }), [groupOnly, both])).toEqual(
      [],
    )
    expect(
      resolveLinks(makePosition({ group: 'bonds', kind: 'stock' }), [groupOnly, both]),
    ).toEqual([])
  })
})

describe('Dynamische Typen und Gruppenfilter', () => {
  it('verwendet den aktuellen Typ und kombiniert ihn mit der gewählten Depotgruppe', () => {
    const link = makeLink({ appliesTo: ['future-type'], appliesToGroups: ['bonds'] })
    expect(
      resolveLinks(makePosition({ kind: 'stock', group: 'bonds' }), [link], 'future-type'),
    ).toHaveLength(1)
    expect(
      resolveLinks(makePosition({ kind: 'future-type', group: 'stocks' }), [link], 'future-type'),
    ).toHaveLength(0)
    expect(
      resolveLinks(makePosition({ kind: 'future-type', group: 'bonds' }), [link], 'fund'),
    ).toHaveLength(0)
    expect(
      resolveLinks(makePosition({ kind: 'future-type', group: 'bonds' }), [link]),
    ).toHaveLength(1)
  })
})
