<script setup lang="ts">
/**
 * Verweis auf die selbst hinterlegte Erklärung einer Entnahmestrategie (T-195).
 *
 * Die Adresse kommt aus den Einstellungen und ist dort schon auf Webadressen
 * geprüft (`readWebAddress`). Ohne Adresse erscheint nichts.
 */
import { useI18n } from 'vue-i18n'

defineProps<{
  /** Angezeigter Name der Strategie. */
  strategy: string
  url: string | null
}>()

const { t } = useI18n()
</script>

<template>
  <a v-if="url" class="info-link" :href="url" target="_blank" rel="noopener noreferrer">
    {{ t('withdrawal.moreInfo', { strategy }) }}
  </a>
</template>

<style scoped lang="scss">
.info-link {
  color: token(--accent);
  font-size: var(--font-sm);
  text-decoration: underline;
}
</style>
