<script setup lang="ts">
/** Passwortfeld der Benutzerverwaltung: Beschriftung, Name für Vorlesehilfen und Aufdecken. */
import { NFormItem, NInput } from 'naive-ui'

defineProps<{
  label: string
  autocomplete: 'current-password' | 'new-password'
  /** Kennung des Hinweistexts, der die Anforderungen nennt. */
  describedBy?: string
}>()
const password = defineModel<string>({ required: true })
</script>

<template>
  <NFormItem :label="label" :show-feedback="false">
    <NInput
      v-model:value="password"
      :input-props="{ 'aria-label': label, 'aria-describedby': describedBy }"
      type="password"
      show-password-on="click"
      :autocomplete="autocomplete"
    />
  </NFormItem>
</template>
