/**
 * Tests für Backup und Wiederherstellung.
 *
 * Geprüft werden Schlüssel, nicht Sätze: Die Domäne kennt keine Sprache, und
 * ein Test, der an einem deutschen Satz klebt, bricht bei der ersten
 * Umformulierung.
 *
 * Der Schwerpunkt liegt auf dem, was `parseBackup` **ablehnt**. Eine halb
 * eingelesene Datei stellt ein halbes Depot her, und das fällt erst auf, wenn
 * die Kennzahlen nicht mehr stimmen — dann ist die Ursache längst aus dem
 * Blick. Und weil die Datei das einzige Backup ist, muss klar sein, dass ein
 * Roundtrip nichts verliert.
 */

import { describe, expect, it } from 'vitest'
import {
  BACKUP_KIND,
  BACKUP_SCHEMA_VERSION,
  backupFileName,
  buildBackup,
  parseBackup,
} from '@/domain/backup'
import { defaultSettings, withDefaults } from '@/stores/settings'
import type { Portfolio, Position } from '@/types/portfolio'

function makePosition(overrides: Partial<Position> = {}): Position {
  return {
    id: 'p-1',
    isin: 'IE00B3RBWM25',
    symbol: 'VGWL.DE',
    displayName: 'Vanguard FTSE All-World',
    group: 'stocks',
    kind: 'etf',
    units: 500,
    targetPercent: 45,
    enabled: true,
    ...overrides,
  }
}

/** Whitelist mit einem ausgeblendeten Papier — der interessante Fall. */
function makeAllowlist(): Map<string, boolean> {
  return new Map([
    ['IE00B3RBWM25', true],
    ['US0846707026', false],
  ])
}

function makePortfolio(positions: Position[] = [makePosition()]): Portfolio {
  return {
    id: 'depot-1',
    name: 'Mein Depot',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    positions,
  }
}

/** Baut ein gültiges Backup als Text — Ausgangspunkt für die Fehlerfälle. */
function validRaw(mutate: (data: Record<string, unknown>) => void = () => {}): string {
  const backup = buildBackup(
    makePortfolio(),
    defaultSettings('depot-1'),
    makeAllowlist(),
    '0.1.0',
    '2026-08-10T18:00:00.000Z',
  )
  const data = JSON.parse(JSON.stringify(backup)) as Record<string, unknown>
  mutate(data)
  return JSON.stringify(data)
}

describe('buildBackup', () => {
  it('kennzeichnet die Datei, damit fremdes JSON nicht durchrutscht', () => {
    const backup = buildBackup(
      makePortfolio(),
      defaultSettings('d'),
      makeAllowlist(),
      '0.1.0',
      'jetzt',
    )

    expect(backup.kind).toBe(BACKUP_KIND)
    expect(backup.schemaVersion).toBe(BACKUP_SCHEMA_VERSION)
  })

  it('nimmt Depot und Einstellungen unverändert auf', () => {
    const portfolio = makePortfolio()
    const settings = defaultSettings('depot-1')
    const backup = buildBackup(portfolio, settings, makeAllowlist(), '0.1.0', 'jetzt')

    expect(backup.portfolio).toEqual(portfolio)
    expect(backup.settings).toEqual(settings)
  })
})

describe('backupFileName', () => {
  it('enthält Depotnamen und Datum', () => {
    // Mehrere Backups im Download-Ordner sollen unterscheidbar sein,
    // ohne dass man sie öffnet.
    expect(backupFileName('Mein Depot', '2026-08-10T18:00:00.000Z')).toBe(
      'stockportfolio-mein-depot-2026-08-10.json',
    )
  })

  it('entschärft Zeichen, die in Dateinamen stören', () => {
    expect(backupFileName('Depot / 2026 «alt»', '2026-08-10T18:00:00.000Z')).toBe(
      'stockportfolio-depot-2026-alt-2026-08-10.json',
    )
  })

  it('fällt bei einem Namen ohne verwertbare Zeichen auf „depot" zurück', () => {
    expect(backupFileName('«»', '2026-08-10T18:00:00.000Z')).toBe(
      'stockportfolio-depot-2026-08-10.json',
    )
  })
})

describe('parseBackup — der gute Fall', () => {
  it('liest ein selbst geschriebenes Backup wieder ein', () => {
    const result = parseBackup(validRaw())
    expect(result.ok).toBe(true)
  })

  it('verliert beim Roundtrip keine Position', () => {
    // Das ist der eigentliche Zweck der Datei: Was hineingeht, kommt heraus.
    const portfolio = makePortfolio([
      makePosition({ id: 'a', symbol: 'A.DE', notes: 'Kernanlage', rebalancing: false }),
      // Abweichung von der Vorgabe der Gruppe bleibt erhalten (T-164).
      makePosition({
        id: 'b',
        symbol: 'B.DE',
        group: 'moneymarket',
        kind: null,
        enabled: false,
        rebalancing: true,
      }),
      makePosition({ id: 'c', symbol: 'CASH', group: 'cash', isin: null, units: 5000 }),
    ])
    const raw = JSON.stringify(
      buildBackup(
        portfolio,
        defaultSettings('depot-1'),
        makeAllowlist(),
        '0.1.0',
        '2026-08-10T18:00:00.000Z',
      ),
    )

    const result = parseBackup(raw)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.portfolio.positions).toEqual(portfolio.positions)
  })

  it('bewahrt die Gruppenfassung und Verweisfilter für eine spätere Wiederherstellung', () => {
    const portfolio = {
      ...makePortfolio([makePosition({ group: 'stocks', kind: 'etf' })]),
      assetGroupVersion: 2 as const,
    }
    const settings = defaultSettings('depot-1')
    settings.links[0]!.appliesToGroups = ['bonds']
    const raw = JSON.stringify(
      buildBackup(portfolio, settings, makeAllowlist(), '0.2.0', '2026-09-25T00:00:00.000Z'),
    )
    const result = parseBackup(raw)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.portfolio.assetGroupVersion).toBe(2)
    expect(result.backup.portfolio.positions[0]?.group).toBe('stocks')
    expect(result.backup.settings.links[0]?.appliesToGroups).toEqual(['bonds'])
  })

  it('rettet den Entnahmeplan mit hinüber (T-188)', () => {
    const settings = defaultSettings('p1')
    const { ratePercent, inflationAdjusted, inflationPercent } = settings.withdrawal
    const { dynamicRatePercent, ceilingPercent, floorPercent } = settings.withdrawal
    settings.withdrawal.plan = {
      portfolioId: 'depot-1',
      startYear: 2025,
      rules: {
        ratePercent,
        inflationAdjusted,
        inflationPercent,
        dynamicRatePercent,
        ceilingPercent,
        floorPercent,
      },
      years: [
        { year: 2025, value: 500_000, source: null, withdrawn: 18_000, inflationPercent: null },
        {
          year: 2026,
          value: 470_000,
          source: 'estimated',
          withdrawn: null,
          inflationPercent: null,
        },
        { year: 2027, value: 480_000, source: 'recorded', withdrawn: null, inflationPercent: null },
      ],
    }
    const json = JSON.stringify(
      buildBackup(makePortfolio(), settings, makeAllowlist(), '0.1.0', 'jetzt'),
    )
    const parsed = parseBackup(json)
    if (!parsed.ok) throw new Error('Backup abgelehnt')
    expect(withDefaults(parsed.backup.settings).withdrawal.plan).toEqual(settings.withdrawal.plan)
  })

  it('rettet den letzten Ausgleich mit hinüber', () => {
    // Ohne ihn stünde ein wiederhergestelltes Depot beim Kalender-Rebalancing
    // sofort auf „fällig" — und man hielte das für einen Rechenfehler.
    const portfolio = { ...makePortfolio(), lastRebalancedAt: '2026-03-01T00:00:00.000Z' }
    const raw = JSON.stringify(
      buildBackup(
        portfolio,
        defaultSettings('depot-1'),
        makeAllowlist(),
        '0.1.0',
        '2026-08-10T18:00:00.000Z',
      ),
    )

    const result = parseBackup(raw)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.portfolio.lastRebalancedAt).toBe('2026-03-01T00:00:00.000Z')
  })

  it('rettet die Tageswerte mit hinüber', () => {
    // Der Rückblick lässt sich neu rechnen, die gemessenen Tageswerte nicht —
    // sie entstehen nur dadurch, dass die App über Monate benutzt wird.
    const raw = JSON.stringify(
      buildBackup(
        makePortfolio(),
        defaultSettings('depot-1'),
        makeAllowlist(),
        '0.1.0',
        '2026-08-10T18:00:00.000Z',
        [
          { date: '2026-08-09', total: 160000, currency: 'EUR' },
          { date: '2026-08-08', total: 158000, currency: 'EUR' },
        ],
      ),
    )

    const result = parseBackup(raw)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    // Aufsteigend sortiert, damit die Kurve nicht springt.
    expect(result.backup.valueHistory.map((entry) => entry.date)).toEqual([
      '2026-08-08',
      '2026-08-09',
    ])
  })

  it('übergeht unlesbare Tageswerte, statt das Backup abzulehnen', () => {
    const result = parseBackup(
      validRaw((data) => {
        data.valueHistory = [
          { date: '2026-08-09', total: 160000, currency: 'EUR' },
          { date: '2026-08-10', total: 'viel' },
          { total: 1 },
        ]
      }),
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.valueHistory).toEqual([
      { date: '2026-08-09', total: 160000, currency: 'EUR' },
    ])
  })

  it('nimmt ein Backup ohne Tageswerte an', () => {
    const result = parseBackup(validRaw((data) => delete data.valueHistory))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.valueHistory).toEqual([])
  })

  it('nimmt ein Backup ohne diesen Vermerk an', () => {
    const result = parseBackup(validRaw())
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.portfolio.lastRebalancedAt).toBeNull()
  })

  it('nimmt eine ältere Format-Fassung an', () => {
    const result = parseBackup(validRaw((data) => (data.schemaVersion = BACKUP_SCHEMA_VERSION - 1)))
    expect(result.ok).toBe(true)
  })

  it('behandelt eine fehlende Aktiv-Angabe als aktiv', () => {
    // Ältere Backups kannten das Feld nicht — sie sollen nicht dazu
    // führen, dass plötzlich alle Positionen stillgelegt sind.
    const result = parseBackup(
      validRaw((data) => {
        const portfolio = data.portfolio as { positions: Record<string, unknown>[] }
        delete portfolio.positions[0]!.enabled
      }),
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.portfolio.positions[0]?.enabled).toBe(true)
  })
})

describe('parseBackup — was abgelehnt wird', () => {
  it('kein JSON', () => {
    const result = parseBackup('das ist keine Datei')
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('invalidJson')
  })

  it('fremdes JSON ohne Kennung', () => {
    // Der wahrscheinlichste Fehlgriff: irgendeine andere Datei aus dem
    // Download-Ordner.
    const result = parseBackup('{"foo": 1}')
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('wrongKind')
  })

  it('eine JSON-Liste statt eines Objekts', () => {
    expect(parseBackup('[]').ok).toBe(false)
  })

  it('eine neuere Format-Fassung, statt zu raten', () => {
    const result = parseBackup(validRaw((data) => (data.schemaVersion = BACKUP_SCHEMA_VERSION + 1)))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('newerFormat')
  })

  it('fehlendes Depot', () => {
    const result = parseBackup(validRaw((data) => delete data.portfolio))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('noPortfolio')
  })

  it('fehlende Positionsliste', () => {
    const result = parseBackup(
      validRaw((data) => delete (data.portfolio as Record<string, unknown>).positions),
    )
    expect(result.ok).toBe(false)
  })

  it('fehlende Einstellungen', () => {
    const result = parseBackup(validRaw((data) => delete data.settings))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('noSettings')
  })

  it('eine unbekannte Assetklasse', () => {
    const result = parseBackup(
      validRaw((data) => {
        const portfolio = data.portfolio as { positions: Record<string, unknown>[] }
        portfolio.positions[0]!.group = 'krypto'
      }),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('positionGroup')
    expect(result.error.params?.group).toBe('krypto')
  })

  it('einen Bestand als Text', () => {
    // "500" statt 500 rechnet sich später zu Unsinn zusammen, ohne zu werfen.
    const result = parseBackup(
      validRaw((data) => {
        const portfolio = data.portfolio as { positions: Record<string, unknown>[] }
        portfolio.positions[0]!.units = '500'
      }),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('positionUnits')
  })

  it('einen Ziel-Anteil außerhalb von 0–100', () => {
    const result = parseBackup(
      validRaw((data) => {
        const portfolio = data.portfolio as { positions: Record<string, unknown>[] }
        portfolio.positions[0]!.targetPercent = 140
      }),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('positionTargetRange')
  })

  it('doppelte Kennungen', () => {
    // Sonst trifft jede Bearbeitung womöglich die falsche Zeile.
    const result = parseBackup(
      validRaw((data) => {
        const portfolio = data.portfolio as { positions: Record<string, unknown>[] }
        portfolio.positions.push({ ...portfolio.positions[0]! })
      }),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('duplicateId')
  })

  it('nennt die Nummer der beanstandeten Position', () => {
    // Bei 30 Positionen ist „irgendwas stimmt nicht" wertlos.
    const result = parseBackup(
      validRaw((data) => {
        const portfolio = data.portfolio as { positions: Record<string, unknown>[] }
        portfolio.positions.push({ ...portfolio.positions[0]!, id: 'zwei', units: null })
      }),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.key).toBe('positionUnits')
    expect(result.error.params?.at).toBe(2)
  })
})

describe('Freigabeliste', () => {
  it('kommt als Objekt in die Datei — eine Map überlebt JSON nicht', () => {
    const backup = buildBackup(
      makePortfolio(),
      defaultSettings('d'),
      makeAllowlist(),
      '0.1.0',
      'jetzt',
    )

    expect(backup.allowlist).toEqual({ IE00B3RBWM25: true, US0846707026: false })
  })

  it('übersteht den Roundtrip', () => {
    // Wer aus einem großen Katalog ein Dutzend Papiere ausgeblendet hat, will
    // das nach einem Gerätewechsel nicht noch einmal tun.
    const result = parseBackup(validRaw())

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.allowlist).toEqual({ IE00B3RBWM25: true, US0846707026: false })
  })

  it('fehlt sie, gilt sie als leer — nicht als „nichts erlaubt"', () => {
    // Genau so sehen Backups aus, die vor dieser Erweiterung entstanden.
    const result = parseBackup(validRaw((data) => delete data.allowlist))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.allowlist).toEqual({})
  })

  it('überspringt unbrauchbare Einträge, statt die Datei abzulehnen', () => {
    // Ein kaputter Eintrag heißt höchstens: ein Papier taucht wieder auf.
    // Deswegen das ganze Backup zu verweigern stünde in keinem Verhältnis.
    const result = parseBackup(
      validRaw((data) => {
        data.allowlist = { valid: false, invalid: 'nein', alsoValid: true }
      }),
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.allowlist).toEqual({ valid: false, alsoValid: true })
  })

  it('nimmt auch eine Liste statt eines Objekts hin, ohne zu werfen', () => {
    const result = parseBackup(validRaw((data) => (data.allowlist = [1, 2, 3])))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.allowlist).toEqual({})
  })
})

describe('Depotwährung und Geldschwellen in Backups', () => {
  it.each([
    null,
    {},
    {
      securityBuffer: { mode: 'absolute', value: -1 },
      minTradeSize: { mode: 'absolute', value: 0 },
    },
    {
      securityBuffer: { mode: 'absolute', value: 300 },
      minTradeSize: { mode: 'other', value: 20 },
    },
  ])('lehnt fehlerhafte Geldschwellen ab statt sie still auf null zu setzen', (amountSettings) => {
    const result = parseBackup(
      validRaw((data) => {
        Object.assign(data.portfolio as object, { baseCurrency: 'USD', amountSettings })
      }),
    )
    expect(result).toEqual({ ok: false, error: { key: 'invalidAmountSettings' } })
  })

  it('erhält USD-Geldschwellen und gekennzeichnete Währungsreihen', () => {
    const amountSettings = {
      securityBuffer: { mode: 'absolute', value: 300 },
      minTradeSize: { mode: 'absolute', value: 20 },
    }
    const result = parseBackup(
      validRaw((data) => {
        Object.assign(data.portfolio as object, { baseCurrency: 'USD', amountSettings })
        data.valueHistory = [
          { date: '2026-09-01', total: 100, currency: 'USD' },
          { date: '2026-09-02', total: 90, currency: 'EUR' },
          { date: '2026-09-03', total: 80 },
        ]
      }),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.portfolio.baseCurrency).toBe('USD')
    expect(result.backup.portfolio.amountSettings).toEqual(amountSettings)
    expect(result.backup.valueHistory).toEqual([
      { date: '2026-09-01', total: 100, currency: 'USD' },
      { date: '2026-09-02', total: 90, currency: 'EUR' },
    ])
  })
})

describe('Dynamische Typen in Backups', () => {
  it('erhält neue Positions-Typen und Linkfilter unverändert', () => {
    const portfolio = makePortfolio([makePosition({ kind: 'future-type' })])
    const settings = defaultSettings('depot-1')
    settings.links[0]!.appliesTo = ['fund', 'future-type']
    const result = parseBackup(
      JSON.stringify(
        buildBackup(portfolio, settings, makeAllowlist(), '0.2.0', '2026-09-26T00:00:00Z'),
      ),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.portfolio.positions[0]?.kind).toBe('future-type')
    expect(result.backup.settings.links[0]?.appliesTo).toEqual(['fund', 'future-type'])
  })
})
