<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { UxStatusBar } from '@mmit/ux-foundation'
import { useApiStatusStore } from '@/stores/apiStatus'
import { useLiveSyncStore } from '@/stores/liveSync'
import { usePortfolioStore } from '@/stores/portfolio'
import { useQuotesStore } from '@/stores/quotes'
import { useRelativeTime } from '@/composables/useRelativeTime'
import { integer } from '@/domain/formatters'
import { baseCurrencyOf } from '@/domain/fx'

/**
 * Die Statuszeile dieser App.
 *
 * Aussehen und Aufbau liefert das Fundament (`UxStatusBar`). Hier bleibt die
 * Verdrahtung: welche Stores gefragt werden, wie die Angaben heißen und wohin
 * der Klick auf die Gegenstelle führt.
 *
 * Die Trennung ist nicht kosmetisch. Ein Paket kennt weder Stores noch einen
 * Message-Katalog — „Kurse vor 4 Std" weiß nur diese App. Umgekehrt weiß die
 * App nicht, wie eine Statuszeile auszusehen hat; das ist über alle Apps
 * dasselbe.
 */

const { t } = useI18n()

const router = useRouter()
const aboutHref = computed(
  () => router.resolve({ path: '/settings', query: { tab: 'about' } }).href,
)

const apiStatus = useApiStatusStore()
const liveSync = useLiveSyncStore()
const portfolioStore = usePortfolioStore()
const quotesStore = useQuotesStore()

const quoteAge = useRelativeTime(computed(() => quotesStore.lastRefreshAt))

/*
 * Geprüft wird nicht mehr hier, sondern in `App.vue`: Diese Zeile zeigt den
 * Zustand an, sie ermittelt ihn nicht. Der Unterschied wurde praktisch, als der
 * Ausfall auch gemeldet werden sollte — eine Meldung, die aus der Statuszeile
 * käme, hinge an einem Bauteil, das nur anzeigt.
 */

const stateLabel = computed<Record<string, string>>(() => ({
  unknown: t('status.apiUnknown'),
  checking: t('status.apiChecking'),
  online: t('status.apiOnline'),
  offline: t('status.apiOffline'),
}))

/** Kurze Adresse ohne Schema — die volle steht auf der Statusseite. */
const host = computed(() => {
  const url = apiStatus.target
  if (!url) return ''
  try {
    return new URL(url).host
  } catch {
    return url
  }
})

/** Nur aktive Positionen — ausgeblendete zählen nicht mit. */
const positionCount = computed(
  () => portfolioStore.positions.filter((position) => position.enabled).length,
)

const version = __APP_VERSION__

/**
 * Depotname und Größe in einem Zug.
 *
 * Sobald es mehr als ein Depot gibt, ist der Name Pflicht: Ohne ihn wäre jede
 * Zahl der App mehrdeutig — man sähe nicht, worauf sie sich bezieht.
 */
const context = computed(() => {
  const name = portfolioStore.portfolio?.name ?? ''
  const count = t('units.positions', positionCount.value, {
    named: { count: integer(positionCount.value) },
  })
  return name ? `${name} (${baseCurrencyOf(portfolioStore.portfolio)}), ${count}` : count
})

/**
 * Alter der Kurse — jede Kennzahl der App hängt daran.
 *
 * `busy` und nicht `loading`: Letzteres setzt nur der Sammelabruf, nicht der
 * Einzel-Refresh im Drilldown. Die Zeile behauptete dort ein Alter, während
 * oben sichtbar geladen wurde — drei Anzeigen, zwei Meinungen.
 */
const dataAge = computed(() => {
  const age = quotesStore.busy ? t('status.quotesLoading') : quoteAge.value
  return `${t('status.quotes')} ${age}`
})

const failureCount = computed(() => quotesStore.failures.length)

const failures = computed(() =>
  failureCount.value > 0
    ? t('status.quotesMissing', {
        quotes: t('units.quotes', failureCount.value, {
          named: { count: integer(failureCount.value) },
        }),
      })
    : '',
)
</script>

<template>
  <UxStatusBar
    class="status"
    app-name="StockPortfolio"
    :powered-by-label="t('status.poweredBy')"
    origin-name="MangoLila"
    origin-href="https://www.mangolila.at/"
    :version="t('common.version', { version })"
    :backend-host="host"
    :backend-state="apiStatus.state"
    :backend-version="apiStatus.version ?? ''"
    :backend-state-label="t('status.apiDetails', { state: stateLabel[apiStatus.state] })"
    :about-href="aboutHref"
    :about-label="t('status.aboutLabel')"
    repository-href="https://github.com/MikeMitterer/stockportfolio"
    :repository-label="t('status.repositoryLabel')"
    compact-links
    :context="context"
    :data-age="dataAge"
    :failures="failures"
    @backend-click="router.push({ name: 'status' })"
  >
    <template #left>
      <span
        v-if="liveSync.status !== 'connected'"
        class="status__sync"
        :class="{ 'status__sync--offline': liveSync.status === 'disconnected' }"
        role="status"
        aria-live="polite"
      >
        {{
          liveSync.status === 'connecting'
            ? t('status.syncConnecting')
            : t('status.syncDisconnected')
        }}
      </span>
    </template>
  </UxStatusBar>
</template>

<style scoped lang="scss">
.status {
  /*
   * Mobil bleibt die Leiste einzeilig (Mike, 2026-12-16, T-161). `UxStatusBar`
   * bricht dort um; bis das Fundament eine einzeilige Fassung hat, hält diese
   * Regel die Zeile. Der Depotname gibt nach, Kursalter und Warnungen bleiben
   * ganz. Der volle Name steht im Kopf der Übersicht.
   */
  @include below(sm) {
    :deep(.ux-statusbar__inner),
    :deep(.ux-statusbar__left) {
      flex-wrap: nowrap;
      white-space: nowrap;
    }

    :deep(.ux-statusbar__left > *) {
      flex: none;
    }

    :deep(.ux-statusbar__left > .ux-statusbar__strong) {
      flex: 0 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  &__sync {
    color: token(--text-bar-secondary);
  }
  &__sync--offline {
    color: token(--status-out);
  }
}
</style>
