<script setup lang="ts">
/**
 * Bevorzugte Entnahmestrategie in den Einstellungen (T-193).
 *
 * Unabhängig davon, was „Durchspielen“ gerade zeigt: Dort wird probiert, hier
 * steht, wonach jemand wirklich entnimmt.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NCard, NRadio, NRadioGroup, NSpace } from 'naive-ui'
import { STRATEGIES, useStrategyNames } from '@/composables/useStrategyNames'
import { useSettingsStore } from '@/stores/settings'
import type { WithdrawalStrategyKey } from '@/types/portfolio'

const { t } = useI18n()
const settingsStore = useSettingsStore()

const preferred = computed(() => settingsStore.settings.withdrawal.preferredStrategy)
const { strategyName } = useStrategyNames(() => preferred.value)

/** Eine Auswahl braucht einen Wert; `none` steht für „keine festgelegt“. */
async function choose(value: WithdrawalStrategyKey | 'none'): Promise<void> {
  await settingsStore.setWithdrawal({ preferredStrategy: value === 'none' ? null : value })
}
</script>

<template>
  <NCard :bordered="false" class="settings__card preferred-strategy">
    <template #header>
      <span class="settings__card-title">{{ t('withdrawal.preferredHeading') }}</span>
    </template>

    <div class="settings__field">
      <span class="settings__label">{{ t('withdrawal.preferred') }}</span>
      <NRadioGroup
        :value="preferred ?? 'none'"
        :aria-label="t('withdrawal.preferred')"
        @update:value="choose"
      >
        <NSpace>
          <NRadio value="none">{{ t('withdrawal.preferredNone') }}</NRadio>
          <NRadio v-for="strategy in STRATEGIES" :key="strategy" :value="strategy">
            {{ strategyName(strategy) }}
          </NRadio>
        </NSpace>
      </NRadioGroup>
      <span class="settings__hint">{{ t('withdrawal.preferredHint') }}</span>
    </div>
  </NCard>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;
</style>
