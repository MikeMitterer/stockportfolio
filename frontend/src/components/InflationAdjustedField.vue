<script setup lang="ts">
/** Schalter der x%-Strategie: Betrag jährlich an die Inflation anpassen (T-177, T-208). */
import { useI18n } from 'vue-i18n'
import SwitchField from '@/components/SwitchField.vue'

const adjusted = defineModel<boolean>({ required: true })

const { t } = useI18n()
</script>

<template>
  <SwitchField
    v-model="adjusted"
    class="strategy__switch"
    :label="t('withdrawal.inflationAdjusted')"
    :hint="adjusted ? t('withdrawal.inflationAdjustedOn') : t('withdrawal.inflationAdjustedOff')"
  />
</template>
