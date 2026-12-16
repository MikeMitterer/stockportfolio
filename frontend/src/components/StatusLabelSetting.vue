<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { NInput } from 'naive-ui'
import SuggestionBadge from '@/components/SuggestionBadge.vue'
import {
  STATUS_DIRECTIONS,
  STATUS_LABEL_EXAMPLES,
  STATUS_LABEL_MAX_LENGTH,
} from '@/domain/statusLabels'
import { useSettingsStore } from '@/stores/settings'
import type { StatusDirection, Suggestion } from '@/types/portfolio'

/**
 * Eigene Wörter im Statusbadge statt des Punkts (T-161).
 *
 * Gespeichert wird bei jeder Eingabe, wie bei den externen Verweisen; der
 * Datenclient schreibt nacheinander, und der Live-Abgleich bringt die Wörter
 * in andere Browser desselben Kontos.
 */
const { t } = useI18n()
const settingsStore = useSettingsStore()

/** Badge-Zustand, an dem die Vorschau die Richtung zeigt. */
const PREVIEW: Record<StatusDirection, Suggestion> = { buy: 'buy', sell: 'sell', hold: 'ok' }

async function setLabel(direction: StatusDirection, value: string): Promise<void> {
  const ui = settingsStore.settings.ui
  await settingsStore.patch({
    ui: { ...ui, statusLabels: { ...ui.statusLabels, [direction]: value } },
  })
}
</script>

<template>
  <div class="settings__group">
    <label v-for="direction in STATUS_DIRECTIONS" :key="direction" class="settings__field">
      <span class="settings__label">{{ t(`settings.statusLabel.${direction}`) }}</span>
      <span class="settings__inline">
        <NInput
          class="settings__grow"
          :value="settingsStore.settings.ui.statusLabels[direction]"
          :maxlength="STATUS_LABEL_MAX_LENGTH"
          :placeholder="
            t('settings.statusLabelPlaceholder', { example: STATUS_LABEL_EXAMPLES[direction] })
          "
          clearable
          @update:value="(value: string) => setLabel(direction, value)"
        />
        <SuggestionBadge :suggestion="PREVIEW[direction]" />
      </span>
    </label>
    <span class="settings__hint settings__hint--wide">{{ t('settings.statusLabelHint') }}</span>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;
</style>
