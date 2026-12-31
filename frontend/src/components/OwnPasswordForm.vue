<script setup lang="ts">
/** Formular, mit dem ein Admin das eigene Passwort ändert (T-94); geschlossen vergisst es alles. */
import { reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NSpace } from 'naive-ui'
import AccountPasswordField from '@/components/AccountPasswordField.vue'

defineProps<{ busy: boolean }>()
const emit = defineEmits<{
  submit: [current: string, next: string, repeat: string]
  cancel: []
}>()
const { t } = useI18n()
const fields = reactive({ current: '', next: '', repeat: '' })
</script>

<template>
  <form @submit.prevent="emit('submit', fields.current, fields.next, fields.repeat)">
    <AccountPasswordField
      v-model="fields.current"
      :label="t('auth.currentPassword')"
      autocomplete="current-password"
    />
    <AccountPasswordField
      v-model="fields.next"
      :label="t('auth.newPassword')"
      autocomplete="new-password"
      described-by="own-password-requirements"
    />
    <p id="own-password-requirements" class="hint">
      {{ t('auth.passwordRequirements') }}
    </p>
    <AccountPasswordField
      v-model="fields.repeat"
      :label="t('auth.repeatPassword')"
      autocomplete="new-password"
    />
    <NSpace>
      <NButton
        type="primary"
        attr-type="submit"
        :loading="busy"
        :disabled="busy || !fields.current || !fields.next || !fields.repeat"
        >{{ t('auth.saveOwnPassword') }}</NButton
      >
      <NButton :disabled="busy" @click="emit('cancel')">{{ t('actions.cancel') }}</NButton>
    </NSpace>
  </form>
</template>

<style scoped lang="scss">
.hint {
  margin: 0 0 var(--space-4);
  color: rgb(var(--text-secondary));
  font-size: 0.8125rem;
}
</style>
