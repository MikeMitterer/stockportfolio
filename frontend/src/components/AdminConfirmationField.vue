<script setup lang="ts">
/** Eigenes Passwort als Bestätigung, bevor sich an einem Admin-Konto etwas ändert (T-236). */
import { useI18n } from 'vue-i18n'
import AccountPasswordField from '@/components/AccountPasswordField.vue'

defineProps<{ hintId: string }>()
const password = defineModel<string>({ required: true })
const { t } = useI18n()
</script>

<template>
  <div>
    <AccountPasswordField
      v-model="password"
      :label="t('auth.ownPassword')"
      autocomplete="current-password"
      :described-by="hintId"
    />
    <p :id="hintId" class="hint">{{ t('auth.ownPasswordHint') }}</p>
  </div>
</template>

<style scoped lang="scss">
.hint {
  margin: 0 0 var(--space-4);
  color: rgb(var(--text-secondary));
  font-size: 0.8125rem;
}
</style>
