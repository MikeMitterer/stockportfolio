<script setup lang="ts">
/**
 * Meldet einen nicht erreichbaren Dienst als Toast, der stehen bleibt.
 *
 * Die eingestellte Anzeigedauer gilt hier nicht: Ohne StockInfo steht jede
 * Kennzahl auf altem Bestand, und eine Meldung, die nach Sekunden verschwindet,
 * wäre zu leise. Sie geht von selbst, sobald eine Prüfung den Dienst wieder
 * erreicht, gleich wer sie angestoßen hat (T-175). Geprüft wird nur bei Anlass:
 * Start, Ansichtswechsel, „Aktualisieren“, Statusseite oder der Knopf hier.
 *
 * Zeichnet selbst nichts, braucht aber den `UxNotificationProvider` über sich
 * und steht deshalb nicht in `App.vue`.
 */
import { computed, h, inject, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { NButton, NSpace, useNotification, type NotificationApi } from 'naive-ui'
import { useStateNotification } from '@mmit/ux-foundation'

import { useApiStatusStore } from '@/stores/apiStatus'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'

const { t } = useI18n()
const router = useRouter()
const apiStatus = useApiStatusStore()
const client = inject<StockInfoClient | null>(STOCK_INFO_CLIENT, null)

const notification = useNotification()

function statusPageButton() {
  return h(NButton, { text: true, onClick: () => void router.push({ name: 'status' }) }, () =>
    t('notify.apiOfflineSettings'),
  )
}

/** Das Fundament kennt je Meldung einen Knopf; hier kommt der Weg zur Statusseite dazu. */
const withStatusPage: NotificationApi = {
  ...notification,
  create: ({ action, ...options }) =>
    notification.create({
      ...options,
      action: () =>
        h(NSpace, null, () => [
          typeof action === 'function' ? action() : action,
          statusPageButton(),
        ]),
    }),
}

useStateNotification(
  withStatusPage,
  computed(() => apiStatus.state === 'offline'),
  {
    title: () => t('notify.apiOfflineTitle'),
    content: () => `${apiStatus.error ?? ''}. ${t('notify.apiOfflineBody')}`,
    type: 'error',
    seconds: ref(0),
    // Ohne Dauer läuft kein Balken, also gibt es auch nichts zu beschriften.
    countdownLabel: () => '',
    action: {
      label: () => t(apiStatus.checking ? 'statusPage.states.checking' : 'notify.apiOfflineRetry'),
      onClick: () => void apiStatus.check(client),
    },
  },
)
</script>

<template>
  <!-- Zeichnet nichts; die Meldung hängt am UxNotificationProvider. -->
  <slot />
</template>
