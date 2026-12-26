<script setup lang="ts">
/**
 * Reiter „Theme" der Einstellungen.
 *
 * Kacheln und Vorschau zeichnet das Fundament. Von hier kommen die Texte je
 * Theme und der Store, der die Wahl speichert.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NCard } from 'naive-ui'
import { THEME_IDS, UxThemePicker, type ThemeId } from '@mmit/ux-foundation'
import { useThemeStore } from '@/stores/theme'

const { t } = useI18n()
const themeStore = useThemeStore()

function textPerTheme(textFor: (id: ThemeId) => string): Record<ThemeId, string> {
  return Object.fromEntries(THEME_IDS.map((id) => [id, textFor(id)])) as Record<ThemeId, string>
}

const labels = computed(() => textPerTheme((id) => t(`settings.themeNames.${id}`)))
const hints = computed(() => textPerTheme((id) => t(`settings.themeHints.${id}`)))
</script>

<template>
  <NCard :bordered="false" class="settings__card">
    <template #header>
      <span class="settings__card-title">{{ t('settings.themeHeading') }}</span>
    </template>

    <UxThemePicker
      :current="themeStore.current"
      :labels="labels"
      :hints="hints"
      :active-label="t('settings.themeActive')"
      :group-label="t('settings.themeHeading')"
      @select="themeStore.setTheme"
    />
  </NCard>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;
</style>
