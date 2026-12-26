/** Kursdiagramm der Detailansicht: Zeitraum, Schreibweise und Name für Hilfstechnik. */

import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UxLineChart } from '@mmit/ux-foundation/charts'

import PriceChart from '@/components/PriceChart.vue'
import { HistoryRepository } from '@/db/repository'
import { useLocaleStore } from '@/stores/locale'
import type { StockInfoClient } from '@/api/stockinfo/client'
import type { Position } from '@/types/portfolio'
import { installFakeStorage } from '../fixtures/storage'

const position: Position = {
  id: 'p1',
  isin: 'US0378331005',
  symbol: 'AAPL',
  displayName: 'Apple',
  kind: 'stock',
  group: 'stocks',
  units: 1,
  targetPercent: 10,
  enabled: true,
}

const getDailyHistory = vi.fn()

/** Einen Canvas gibt es in jsdom nicht; geprüft wird, was das Diagramm bekommt. */
async function mountChart() {
  const wrapper = mount(PriceChart, {
    props: { position, client: { getDailyHistory } as unknown as StockInfoClient, currency: 'USD' },
    global: { stubs: { UxLineChart: true } },
  })
  await vi.waitFor(() => expect(wrapper.findComponent(UxLineChart).exists()).toBe(true))
  return wrapper
}

beforeEach(async () => {
  installFakeStorage()
  setActivePinia(createPinia())
  await new HistoryRepository().clear()
  getDailyHistory.mockReset().mockResolvedValue([
    { date: '2026-01-02', close: 200 },
    { date: '2026-01-05', close: 190 },
    { date: '2026-01-06', close: 210 },
  ])
})

describe('PriceChart', () => {
  it.each([
    ['de', 'Kursverlauf +5,0 %', 'Kurs', 'Seit Beginn', '2.1.2026'],
    ['en', 'Price history +5.0 %', 'Price', 'Since start', '02/01/2026'],
  ] as const)('spricht in „%s“ durchgehend diese Sprache', async (...texts) => {
    const [locale, name, line, since, day] = texts
    useLocaleStore().setLocale(locale)
    const chart = (await mountChart()).getComponent(UxLineChart).props()

    expect(chart.chartLabel).toBe(name)
    expect(chart.lines[0]?.label).toBe(line)
    expect(chart.changeLabel).toBe(since)
    expect(chart.formatDate(chart.lines[0]!.points[0]!.x, 'tooltip')).toBe(day)
  })

  it('zeigt Beträge in der Währung des Papiers und die Veränderung in Prozent', async () => {
    useLocaleStore().setLocale('de')
    const chart = (await mountChart()).getComponent(UxLineChart).props()

    expect(chart.formatValue(210)).toMatch(/^\$\s210,00$/)
    expect(chart.percentAxis).toBe(true)
    expect(chart.formatPercent?.(-5)).toBe('−5,0 %')
  })

  it.each([
    ['2026-03-02', /^02\/01$/],
    ['2026-09-02', /^Jan.*26$/],
  ])('kürzt den Tag an der Achse nach der Spanne der Kurse (bis %s)', async (end, label) => {
    useLocaleStore().setLocale('en')
    getDailyHistory.mockResolvedValue([
      { date: '2026-01-02', close: 200 },
      { date: end, close: 210 },
    ])
    const chart = (await mountChart()).getComponent(UxLineChart).props()

    expect(chart.formatDate(chart.lines[0]!.points[0]!.x, 'axis')).toMatch(label)
  })

  it('beginnt mit drei Monaten und lädt den gewählten Zeitraum', async () => {
    useLocaleStore().setLocale('de')
    const wrapper = await mountChart()
    expect(getDailyHistory).toHaveBeenLastCalledWith('US0378331005', '3m')
    expect(wrapper.get('[aria-pressed="true"]').text()).toBe('3M')

    await wrapper
      .findAll('button')
      .find((button) => button.text() === '1J')!
      .trigger('click')
    await flushPromises()

    await vi.waitFor(() => expect(getDailyHistory).toHaveBeenLastCalledWith('US0378331005', '1y'))
    expect(wrapper.get('[aria-pressed="true"]').text()).toBe('1J')
  })
})
