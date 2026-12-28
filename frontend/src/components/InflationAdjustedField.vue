<script setup lang="ts">
/** Schalter der x%-Strategie: Betrag jährlich an die Inflation anpassen (T-177, T-208). */
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { NSwitch } from 'naive-ui'

const adjusted = defineModel<boolean>({ required: true })

const { t } = useI18n()

// NSwitch ist ein div mit role="switch"; der Text benennt ihn über die Kennung (T-167).
const labelId = useId()

function toggle(): void {
  adjusted.value = !adjusted.value
}
</script>

<template>
  <div class="settings__field">
    <!-- Schalter vor der Bezeichnung; ein Klick auf sie schaltet ebenfalls (T-167). -->
    <div class="strategy__switch">
      <NSwitch :value="adjusted" :aria-labelledby="labelId" @update:value="toggle" />
      <span :id="labelId" class="strategy__switch-label" @click="toggle">
        {{ t('withdrawal.inflationAdjusted') }}
      </span>
    </div>
    <span class="settings__hint">
      {{ adjusted ? t('withdrawal.inflationAdjustedOn') : t('withdrawal.inflationAdjustedOff') }}
    </span>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;

.strategy {
  &__switch {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  &__switch-label {
    cursor: pointer;
  }
}
</style>
