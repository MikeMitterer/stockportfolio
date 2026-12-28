<script setup lang="ts">
/**
 * Bevorzugte Entnahmestrategie (T-193) und eigene Info-Links je Strategie
 * (T-195) in den Einstellungen.
 *
 * Unabhängig davon, was „Durchspielen“ gerade zeigt: Dort wird probiert, hier
 * steht, wonach jemand wirklich entnimmt.
 *
 * Eine Adresse wird erst beim Verlassen des Felds gespeichert, sonst landete
 * jede halb getippte in den Einstellungen. Eine abgewiesene bleibt zum
 * Korrigieren stehen; gespeichert bleibt die vorherige.
 */
import { computed, reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { NCard, NInput, NRadio, NRadioGroup, NSpace } from 'naive-ui'
import { STRATEGIES, useStrategyNames } from '@/composables/useStrategyNames'
import { readWebAddress } from '@/domain/links'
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

const infoLinks = computed(() => settingsStore.settings.withdrawal.infoLinks)
const drafts = reactive({
  fixed: infoLinks.value.fixed ?? '',
  dynamic: infoLinks.value.dynamic ?? '',
})
const rejected = reactive({ fixed: false, dynamic: false })

// Änderungen aus anderen Browsern übernehmen, ohne eine offene Eingabe zu stören.
watch(infoLinks, (links, before) => {
  for (const strategy of STRATEGIES) {
    if (links[strategy] === before[strategy]) continue
    drafts[strategy] = links[strategy] ?? ''
    rejected[strategy] = false
  }
})

async function saveLink(strategy: WithdrawalStrategyKey, value: string): Promise<void> {
  const address = readWebAddress(value)
  rejected[strategy] = address === null && value.trim() !== ''
  if (rejected[strategy]) return
  drafts[strategy] = address ?? ''
  await settingsStore.setWithdrawal({ infoLinks: { ...infoLinks.value, [strategy]: address } })
}
</script>

<template>
  <NCard :bordered="false" class="settings__card preferred-strategy">
    <template #header>
      <span class="settings__card-title">{{ t('withdrawal.preferredHeading') }}</span>
    </template>

    <div class="settings__group">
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

      <label
        v-for="strategy in STRATEGIES"
        :key="strategy"
        :class="['settings__field', `preferred-strategy__link--${strategy}`]"
      >
        <span class="settings__label">
          {{ t('withdrawal.infoLink', { strategy: strategyName(strategy) }) }}
        </span>
        <NInput
          v-model:value="drafts[strategy]"
          :status="rejected[strategy] ? 'warning' : undefined"
          :placeholder="t('withdrawal.infoLinkPlaceholder')"
          clearable
          @change="(value: string) => saveLink(strategy, value)"
          @clear="saveLink(strategy, '')"
        />
        <span v-if="rejected[strategy]" class="settings__hint" role="status">
          {{ t('withdrawal.infoLinkRejected') }}
        </span>
      </label>
      <span class="settings__hint">{{ t('withdrawal.infoLinkHint') }}</span>
    </div>
  </NCard>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;
</style>
