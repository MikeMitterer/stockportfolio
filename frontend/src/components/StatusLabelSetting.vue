<script setup lang="ts">
import { reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { NInput } from 'naive-ui'
import SuggestionBadge from '@/components/SuggestionBadge.vue'
import { fitsStatusBadge } from '@/composables/useStatusLabels'
import {
  STATUS_DIRECTIONS,
  STATUS_LABEL_EXAMPLES,
  STATUS_LABEL_MAX_LENGTH,
} from '@/domain/statusLabels'
import { useSettingsStore } from '@/stores/settings'
import type { StatusDirection, StatusLabels, Suggestion } from '@/types/portfolio'

/**
 * Eigene Wörter im Statusbadge statt des Punkts (T-161).
 *
 * Gespeichert wird bei jeder Eingabe, wie bei den externen Verweisen; der
 * Datenclient schreibt nacheinander, und der Live-Abgleich bringt die Wörter
 * in andere Browser desselben Kontos.
 *
 * Gespeichert wird nur, was ungekürzt in den Badge passt (R2-F1). Ein zu
 * breites Wort bleibt im Feld stehen und ist markiert, damit man es kürzen
 * kann; beim Verlassen des Felds kehrt das zuletzt gespeicherte zurück.
 */
const { t } = useI18n()
const settingsStore = useSettingsStore()

/** Badge-Zustand, an dem die Vorschau die Richtung zeigt. */
const PREVIEW: Record<StatusDirection, Suggestion> = { buy: 'buy', sell: 'sell', hold: 'ok' }

/** Feldinhalt je Richtung; weicht vom Gespeicherten nur bei zu breiten Wörtern ab. */
const drafts = reactive<StatusLabels>({ ...settingsStore.settings.ui.statusLabels })
const tooWide = reactive<Record<StatusDirection, boolean>>({ buy: false, sell: false, hold: false })

// Änderungen aus anderen Browsern übernehmen, außer in ein Feld mit Hinweis.
watch(
  () => settingsStore.settings.ui.statusLabels,
  (labels) => {
    for (const direction of STATUS_DIRECTIONS) {
      if (!tooWide[direction]) drafts[direction] = labels[direction]
    }
  },
  { deep: true },
)

async function setLabel(direction: StatusDirection, value: string): Promise<void> {
  drafts[direction] = value
  tooWide[direction] = !fitsStatusBadge(value)
  if (tooWide[direction]) return
  const ui = settingsStore.settings.ui
  await settingsStore.patch({
    ui: { ...ui, statusLabels: { ...ui.statusLabels, [direction]: value } },
  })
}

function restoreSaved(direction: StatusDirection): void {
  if (!tooWide[direction]) return
  tooWide[direction] = false
  drafts[direction] = settingsStore.settings.ui.statusLabels[direction]
}
</script>

<template>
  <div class="settings__group">
    <label v-for="direction in STATUS_DIRECTIONS" :key="direction" class="settings__field">
      <span class="settings__label">{{ t(`settings.statusLabel.${direction}`) }}</span>
      <span class="settings__inline">
        <NInput
          class="settings__grow"
          :value="drafts[direction]"
          :status="tooWide[direction] ? 'warning' : undefined"
          :maxlength="STATUS_LABEL_MAX_LENGTH"
          :placeholder="
            t('settings.statusLabelPlaceholder', { example: STATUS_LABEL_EXAMPLES[direction] })
          "
          clearable
          @update:value="(value: string) => setLabel(direction, value)"
          @blur="restoreSaved(direction)"
        />
        <SuggestionBadge :suggestion="PREVIEW[direction]" />
      </span>
      <span v-if="tooWide[direction]" class="settings__hint" role="status">
        {{ t('settings.statusLabelTooWide') }}
      </span>
    </label>
    <span class="settings__hint settings__hint--wide">{{ t('settings.statusLabelHint') }}</span>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;
</style>
