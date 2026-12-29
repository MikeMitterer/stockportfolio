<script setup lang="ts">
/**
 * Warnt, wenn die Entnahme auf einem unvollständigen Depotwert beruht (T-216):
 * Positionen ohne Kurs oder Wechselkurs zählen nicht in die Summe, und der
 * mögliche Betrag fällt dadurch zu niedrig aus.
 */
import { computed } from 'vue'
import { NAlert } from 'naive-ui'
import { useI18n } from 'vue-i18n'
import type { PositionResult } from '@/domain/rebalancingRows'

const props = defineProps<{
  /** Aktive Positionen, die im Depotwert fehlen. */
  missing: PositionResult[]
  /** Der unvollständige Depotwert, schon formatiert. */
  amount: string
  /** Was der Nutzer tun kann. */
  advice: string
}>()

const { t } = useI18n()

/** Je Ursache ein Satz mit den Namen der Positionen. */
const reasons = computed(() => {
  const sentences: string[] = []
  const noQuote = props.missing.filter((row) => row.excludedReason === 'missing-quote')
  const noRate = props.missing.filter((row) => row.excludedReason === 'currency')
  if (noQuote.length > 0) {
    const names = noQuote.map((row) => row.position.displayName).join(', ')
    sentences.push(t('withdrawal.partialNoQuote', { names }))
  }
  if (noRate.length > 0) {
    const names = noRate
      .map((row) => `${row.position.displayName} (${row.quote?.currency ?? '?'})`)
      .join(', ')
    sentences.push(t('withdrawal.partialNoRate', { names }))
  }
  return sentences
})
</script>

<template>
  <NAlert
    class="withdrawal__partial"
    type="warning"
    :title="t('withdrawal.partialTitle')"
    :bordered="false"
  >
    {{ t('withdrawal.partialEffect', { amount }) }}
    {{ reasons.join(' ') }}
    {{ advice }}
  </NAlert>
</template>
