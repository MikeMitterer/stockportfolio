/**
 * Der Ausschnitt „Echt" zeigt nur, was tatsächlich dastand.
 *
 * Die übrigen Zeiträume zeigen zwei Linien: kräftig die festgehaltenen
 * Tageswerte, blass den Rückblick, der den *heutigen* Bestand gegen
 * alte Kurse rechnet. In „Echt" fällt der Rückblick weg — dort geht es genau um
 * die gemessene Reihe.
 *
 * Der Knopf ist gesperrt, solange weniger als zwei Tageswerte vorliegen: Aus
 * einem einzigen entsteht keine Linie, und ein Knopf, der ins Leere führt, ist
 * schlimmer als einer, der sagt warum er nicht geht.
 */

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { UxLineChart } from '@mmit/ux-foundation/charts'

import PortfolioValueChart from '@/components/PortfolioValueChart.vue'
import type { HistoryPoint } from '@/domain/sparkline'

/** Fortlaufende Tageswerte, rückwärts ab heute. */
function dailyValues(count: number, start = 1000): HistoryPoint[] {
  const today = new Date()
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (count - 1 - index),
    )
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
    return { date: iso, close: start + index }
  })
}

function mountChart(snapshots: HistoryPoint[]) {
  return mount(PortfolioValueChart, {
    props: {
      backtest: dailyValues(60, 900),
      snapshots,
      truthFrom: snapshots[0]?.date ?? null,
    },
    // Einen Canvas gibt es in jsdom nicht; geprüft wird, was das Diagramm bekommt.
    global: { stubs: { UxLineChart: true } },
  })
}

/** Die gezeichneten Linien mit ihrem Gewicht; ohne Angabe steht eine Linie kräftig. */
function lineWeights(wrapper: ReturnType<typeof mountChart>): Record<string, string> {
  const { lines } = wrapper.getComponent(UxLineChart).props()
  return Object.fromEntries(lines.map((line) => [line.id, line.emphasis ?? 'primary']))
}

describe('Wertverlauf — Ausschnitt „Echt"', () => {
  it('zeigt in den übrigen Zeiträumen beide Linien', () => {
    const wrapper = mountChart(dailyValues(10))

    expect(lineWeights(wrapper)).toEqual({ snapshots: 'primary', backtest: 'muted' })
  })

  it('lässt den Rückblick weg, sobald „Echt" gewählt ist', async () => {
    const wrapper = mountChart(dailyValues(10))

    await wrapper.find('.value-chart__real button').trigger('click')

    expect(lineWeights(wrapper)).toEqual({ snapshots: 'primary' })
  })

  it('sperrt den Knopf, solange kein einziger Tageswert vorliegt', () => {
    const wrapper = mountChart([])

    expect(wrapper.find('.value-chart__real button').attributes('disabled')).toBeDefined()
  })

  it('sperrt ihn auch bei einem einzigen Tageswert — daraus wird keine Linie', () => {
    const wrapper = mountChart(dailyValues(1))

    expect(wrapper.find('.value-chart__real button').attributes('disabled')).toBeDefined()
  })

  it('gibt ihn ab dem zweiten Tageswert frei', () => {
    const wrapper = mountChart(dailyValues(2))

    expect(wrapper.find('.value-chart__real button').attributes('disabled')).toBeUndefined()
  })
})
