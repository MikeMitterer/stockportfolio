<script setup lang="ts">
/**
 * Reiter „Entnahme“ der Einstellungen (T-177, T-193): Geburtsdatum und
 * Lebenserwartung im 90. Perzentil — der Zeitraum der Entnahmeseite — und die
 * bevorzugte Strategie.
 *
 * Gespeichert wird je Konto wie alle Einstellungen. Das Datum geht als
 * `YYYY-MM-DD` über `formatted-value`, nicht als Zeitstempel: Ein Zeitstempel
 * um Mitternacht verschöbe den Geburtstag je nach Zeitzone um einen Tag.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NCard, NDatePicker, NInputNumber } from 'naive-ui'
import SettingsWithdrawalCard from '@/components/SettingsWithdrawalCard.vue'
import { ageOn } from '@/domain/withdrawal'
import { useSettingsStore } from '@/stores/settings'

const { t } = useI18n()
const settingsStore = useSettingsStore()

const life = computed(() => settingsStore.settings.life)

const ageToday = computed(() =>
  life.value.birthDate ? ageOn(life.value.birthDate, new Date()) : null,
)

/** Kein Geburtstag in der Zukunft. */
function isFuture(stamp: number): boolean {
  return stamp > Date.now()
}

async function setBirthDate(value: string | null): Promise<void> {
  await settingsStore.setLife({ birthDate: value })
}

async function setLifeExpectancy(value: number | null): Promise<void> {
  await settingsStore.setLife({ lifeExpectancy: value })
}
</script>

<template>
  <div class="settings__cards">
    <NCard :bordered="false" class="settings__card">
      <template #header>
        <span class="settings__card-title">{{ t('life.heading') }}</span>
      </template>

      <div class="settings__pair">
        <label class="settings__field life__birth-date">
          <span class="settings__label">{{ t('life.birthDate') }}</span>
          <NDatePicker
            type="date"
            clearable
            value-format="yyyy-MM-dd"
            :formatted-value="life.birthDate"
            :is-date-disabled="isFuture"
            @update:formatted-value="setBirthDate"
          />
          <span class="settings__hint">
            {{
              ageToday === null ? t('life.birthDateHint') : t('life.ageToday', { age: ageToday })
            }}
          </span>
        </label>

        <label class="settings__field life__expectancy">
          <span class="settings__label">{{ t('life.lifeExpectancy') }}</span>
          <NInputNumber
            :value="life.lifeExpectancy"
            :min="1"
            :max="130"
            :step="1"
            :precision="0"
            clearable
            @update:value="setLifeExpectancy"
          >
            <template #suffix>{{ t('life.years') }}</template>
          </NInputNumber>
          <span class="settings__hint">{{ t('life.lifeExpectancyHint') }}</span>
        </label>
      </div>
    </NCard>
    <SettingsWithdrawalCard />
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;
</style>
