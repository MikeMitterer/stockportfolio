/**
 * Tests für die Sprachwahl.
 *
 * Der Punkt: Texte, Zahlen und Datumsangaben müssen zusammen umschalten. Sie
 * getrennt zu behandeln ist der übliche Fehler — die Beschriftung wäre
 * englisch und die Zahl darunter im deutschen Format.
 *
 * Die Erkennung selbst (Reihenfolge, `de-AT` → `de`) liegt im Fundament und
 * ist dort geprüft. Hier steht, was diese App daraus macht: welche Kataloge
 * es gibt, was ohne Treffer gilt und dass die drei Umschaltungen zusammen
 * passieren.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_LOCALE, readStoredLocale, useLocaleStore } from '@/stores/locale'
import { money, setFormatterLocale } from '@/domain/formatters'
import { i18n } from '@/i18n'
import { installFakeStorage } from '../fixtures/storage'

const STORAGE_KEY = 'stockportfolio.locale'

let storage: Storage

/** Stellt die Sprachliste des Browsers, in Präferenz-Reihenfolge. */
function pretendBrowser(...sprachen: string[]): void {
  vi.stubGlobal('navigator', { languages: sprachen, language: sprachen[0] ?? '' })
}

beforeEach(() => {
  setActivePinia(createPinia())
  storage = installFakeStorage()
})

afterEach(() => {
  vi.unstubAllGlobals()
  i18n.global.locale.value = 'en'
  setFormatterLocale('en-GB')
})

describe('readStoredLocale', () => {
  it('nimmt die eigene Wahl', () => {
    storage.setItem(STORAGE_KEY, 'de')

    expect(readStoredLocale()).toBe('de')
  })

  it('folgt ohne eigene Wahl dem Browser', () => {
    pretendBrowser('de-AT')

    expect(readStoredLocale()).toBe('de')
  })

  it('behandelt regionale Varianten wie ihre Hauptsprache', () => {
    // de-CH und de-AT sind beide Deutsch; eigene Kataloge dafür wären Unsinn.
    pretendBrowser('de-CH')

    expect(readStoredLocale()).toBe('de')
  })

  it('nimmt die erste Sprache mit Katalog, nicht die erste überhaupt', () => {
    // Ein französisch geführtes System mit Deutsch an zweiter Stelle: Der
    // Katalog ist da, also wird er benutzt. Die frühere Fassung las nur den
    // ersten Eintrag und zeigte hier Englisch.
    pretendBrowser('fr-FR', 'de-CH', 'en-US')

    expect(readStoredLocale()).toBe('de')
  })

  it('gibt allem anderen die Vorgabe', () => {
    // Sprachen ohne Katalog — Englisch ist die wahrscheinlichere Zweitsprache
    // als Deutsch.
    pretendBrowser('fr-FR', 'it-IT')

    expect(readStoredLocale()).toBe(DEFAULT_LOCALE)
    expect(DEFAULT_LOCALE).toBe('en')
  })

  it('lässt die eigene Wahl den Browser überstimmen', () => {
    // Einmal gewählt, bleibt gewählt — sonst wäre der Umschalter wertlos.
    pretendBrowser('de-AT')
    storage.setItem(STORAGE_KEY, 'en')

    expect(readStoredLocale()).toBe('en')
  })

  it('ignoriert eine unbekannte Kennung', () => {
    storage.setItem(STORAGE_KEY, 'klingonisch')

    expect(readStoredLocale()).toBe('en')
  })
})

describe('useLocaleStore', () => {
  it('schaltet die Texte um', () => {
    const store = useLocaleStore()

    store.setLocale('en')

    expect(i18n.global.locale.value).toBe('en')
    expect(i18n.global.t('nav.settings')).toBe('Settings')
  })

  it('schaltet das Zahlenformat mit um', () => {
    // Der Kern: „1.234 €" auf Deutsch, „€1,234" auf Englisch — Beschriftung
    // und Zahl dürfen nicht auseinanderfallen.
    const store = useLocaleStore()

    store.setLocale('de')
    const german = money(1234, 'EUR')
    store.setLocale('en')
    const english = money(1234, 'EUR')

    expect(german).not.toBe(english)
    expect(german).toContain('.')
  })

  it('merkt sich die Wahl', () => {
    const store = useLocaleStore()

    store.setLocale('en')

    expect(storage.getItem(STORAGE_KEY)).toBe('en')
  })

  it('setzt die Sprache am Dokument — für Vorlesewerkzeuge und Silbentrennung', () => {
    const store = useLocaleStore()

    store.setLocale('en')

    expect(document.documentElement.lang).toBe('en')
  })

  it('übernimmt beim Start die gespeicherte Wahl', () => {
    storage.setItem(STORAGE_KEY, 'en')
    const store = useLocaleStore()

    store.init()

    expect(store.current).toBe('en')
  })
})
