<script setup lang="ts">
/** Reiter „About" der Einstellungen: Hinweise zu Daten und Nutzung, Lizenzen, Anbieter. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NCard } from 'naive-ui'
import { UxAboutPanel, type AboutLink, type AboutProvider } from '@mmit/ux-foundation'
import { useLocaleStore } from '@/stores/locale'

const { t } = useI18n()
const localeStore = useLocaleStore()

const paragraphs = computed(() => [
  t('about.intro'),
  t('about.data'),
  t('about.use'),
  t('about.legal'),
])

const links = computed<AboutLink[]>(() => [
  {
    label: t('about.licenseLink'),
    href: localeStore.current === 'de' ? './LICENSE.de.txt' : './LICENSE.txt',
  },
  { label: t('about.licensingLink'), href: './LICENSING.md' },
  { label: t('about.sourceLink'), href: './legal.html' },
  {
    label: t('about.financialContentLink'),
    href: 'https://www.mangolila.at/impressum/haftungsausschluss-disclaimer-finanzinhalte/',
  },
])

const provider = computed<AboutProvider>(() => ({
  name: t('about.providerName'),
  address: [t('about.providerStreet'), t('about.providerCity'), t('about.providerCountry')],
  website: { label: t('about.websiteLink'), href: 'https://www.mangolila.at/' },
  logo: {
    light: `${import.meta.env.BASE_URL}mangolila-logo-light.png`,
    dark: `${import.meta.env.BASE_URL}mangolila-logo-dark.png`,
  },
}))
</script>

<template>
  <NCard :bordered="false" class="settings__card settings__card--full">
    <template #header>{{ t('about.title') }}</template>
    <UxAboutPanel :paragraphs="paragraphs" :links="links" :provider="provider" />
  </NCard>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;
</style>
