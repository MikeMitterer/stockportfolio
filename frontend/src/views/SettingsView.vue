<script setup lang="ts">
import { computed, inject, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { NButton, NButtonGroup, NCard, NInputNumber } from 'naive-ui'
import { UxSettingsTabs } from '@mmit/ux-foundation'
import BackupPanel from '@/components/BackupPanel.vue'
import ExternalLinkEditor from '@/components/ExternalLinkEditor.vue'
import SettingsAboutTab from '@/components/SettingsAboutTab.vue'
import SettingsCalculationTab from '@/components/SettingsCalculationTab.vue'
import SettingsDataTab from '@/components/SettingsDataTab.vue'
import SettingsLifeTab from '@/components/SettingsLifeTab.vue'
import SettingsThemeTab from '@/components/SettingsThemeTab.vue'
import StatusLabelSetting from '@/components/StatusLabelSetting.vue'
import { usePortfolioValuation } from '@/composables/usePortfolioValuation'
import { useSettingsStore } from '@/stores/settings'
import { usePortfolioStore } from '@/stores/portfolio'
import { useQuotesStore } from '@/stores/quotes'
import { useInstrumentsStore } from '@/stores/instruments'
import { LOCALE_IDS, LOCALES, useLocaleStore } from '@/stores/locale'
import { useInstrumentTypesStore } from '@/stores/instrumentTypes'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

/** Namen der Reiter — Reihenfolge wie in der Anzeige. */
const SETTINGS_TABS = [
  'calc',
  'life',
  'links',
  'theme',
  'data',
  'backup',
  'notifications',
  'language',
  'about',
] as const
type SettingsTab = (typeof SETTINGS_TABS)[number]

function isSettingsTab(name: unknown): name is SettingsTab {
  return SETTINGS_TABS.some((tab) => tab === name)
}

const tabs = computed(() => SETTINGS_TABS.map((key) => ({ key, label: t(`settings.tabs.${key}`) })))
const settingsStore = useSettingsStore()
const portfolioStore = usePortfolioStore()
const quotesStore = useQuotesStore()
const instrumentsStore = useInstrumentsStore()
const localeStore = useLocaleStore()

/** Gesamtvermögen — nur als Bezugsgröße für die Puffer-Vorschau. */
const { result: valuation } = usePortfolioValuation()
const total = computed(() => valuation.value?.total ?? 0)

onMounted(async () => {
  if (!portfolioStore.loaded) await portfolioStore.load()
  if (!settingsStore.loaded) await settingsStore.load(portfolioStore.portfolio?.id ?? '')
  await quotesStore.hydrate()
  // Ohne den Katalog, aber mit der Whitelist — die gehört in das Backup.
  await instrumentsStore.hydrateAllowlist()
})

/**
 * Angezeigter Reiter — aus der Adresse, mit „Berechnung" als Rückfallwert.
 *
 * Nur weil er in der Adresse steht, kann ein Hinweis anderswo in der App auf
 * die zugehörige Einstellung verweisen. Ein unbekannter Name landet ebenfalls
 * beim Rückfallwert: Ein leerer Inhaltsbereich wäre die schlechtere Antwort
 * auf einen Tippfehler.
 */
const activeTab = computed<SettingsTab>({
  get: () => {
    const requested = route.query.tab
    const name = Array.isArray(requested) ? requested[0] : requested
    return isSettingsTab(name) ? name : 'calc'
  },
  set: (tab) => void router.replace({ path: '/settings', query: { tab } }),
})

async function setNotificationSeconds(value: number | null): Promise<void> {
  if (value === null) return
  await settingsStore.patch({
    ui: { ...settingsStore.settings.ui, notificationSeconds: value },
  })
}

const locales = LOCALE_IDS.map((id) => LOCALES[id])

const client = inject<StockInfoClient>(STOCK_INFO_CLIENT) ?? null
const instrumentTypes = useInstrumentTypesStore()
function loadInstrumentTypes(): void {
  if (client) void instrumentTypes.load(client)
}
watch(
  activeTab,
  (tab) => {
    if (tab === 'links') loadInstrumentTypes()
  },
  { immediate: true },
)
</script>

<template>
  <div class="settings">
    <h1 class="settings__title">{{ t('views.settingsTitle') }}</h1>

    <!--
      Gegliedert statt gestapelt: Rechenvorgaben, Aussehen und Verweise haben
      nichts miteinander zu tun; untereinander ergaben sie eine lange Seite,
      auf der man scrollen musste, um überhaupt zu sehen, was es gibt.
      Umfangreiche Reiter stehen als eigene Komponente (`Settings*Tab.vue`).
      „About“ steht abgesetzt, weil es dort nichts einzustellen gibt.
    -->
    <UxSettingsTabs
      v-model:tab="activeTab"
      :tabs="tabs"
      :select-label="t('settings.sectionLabel')"
      separate-last
    >
      <template #calc>
        <SettingsCalculationTab :total="total" />
      </template>

      <template #life>
        <SettingsLifeTab />
      </template>

      <template #links>
        <NCard :bordered="false" class="settings__card">
          <template #header>
            <span class="settings__card-title">{{ t('settings.linksHeading') }}</span>
          </template>

          <ExternalLinkEditor
            :links="settingsStore.settings.links"
            :type-catalog="instrumentTypes.catalog"
            :types-loading="instrumentTypes.loading"
            :types-error="client ? instrumentTypes.error : t('notify.noClient')"
            @reload-types="loadInstrumentTypes"
            @update="settingsStore.setLinks"
            @reset="settingsStore.resetLinks"
          />
        </NCard>
      </template>

      <template #theme>
        <SettingsThemeTab />
      </template>

      <template #data>
        <SettingsDataTab />
      </template>

      <template #backup>
        <NCard :bordered="false" class="settings__card">
          <template #header>
            <span class="settings__card-title">{{ t('backup.heading') }}</span>
          </template>

          <BackupPanel />
        </NCard>
      </template>

      <template #notifications>
        <div class="settings__cards">
          <NCard :bordered="false" class="settings__card">
            <template #header>
              <span class="settings__card-title">{{ t('settings.notificationsHeading') }}</span>
            </template>

            <div class="settings__narrow">
              <!--
              Meldungen sind Zustände, keine Ereignisse: Sie verschwinden ohnehin,
              sobald ihre Ursache behoben ist. Der Zähler beendet nur das Warten
              darauf — beim Eintippen von Stückzahlen stand sonst dauerhaft ein
              Kasten im Weg.
            -->
              <label class="settings__field">
                <span class="settings__label">{{ t('settings.notificationSeconds') }}</span>
                <NInputNumber
                  :value="settingsStore.settings.ui.notificationSeconds"
                  :min="0"
                  :max="120"
                  :step="1"
                  @update:value="setNotificationSeconds"
                />
                <span class="settings__hint">
                  <template v-if="settingsStore.settings.ui.notificationSeconds === 0">
                    {{ t('settings.notificationKeep') }}
                  </template>
                  <template v-else>
                    {{ t('settings.notificationAuto') }}
                  </template>
                </span>
              </label>
            </div>
          </NCard>

          <NCard :bordered="false" class="settings__card">
            <template #header>
              <span class="settings__card-title">{{ t('settings.statusLabelsHeading') }}</span>
            </template>
            <div class="settings__narrow">
              <StatusLabelSetting />
            </div>
          </NCard>
        </div>
      </template>

      <template #language>
        <NCard :bordered="false" class="settings__card">
          <template #header>
            <span class="settings__card-title">{{ t('settings.languageHeading') }}</span>
          </template>

          <div class="settings__group settings__group--tight">
            <NButtonGroup size="small">
              <NButton
                v-for="entry in locales"
                :key="entry.id"
                :type="entry.id === localeStore.current ? 'primary' : 'default'"
                :secondary="entry.id !== localeStore.current"
                @click="localeStore.setLocale(entry.id)"
              >
                {{ entry.label }}
              </NButton>
            </NButtonGroup>
            <span class="settings__hint settings__hint--wide">
              {{ t('settings.languageHint') }}
            </span>
          </div>
        </NCard>
      </template>

      <template #about>
        <SettingsAboutTab />
      </template>
    </UxSettingsTabs>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;

.settings {
  @include content-frame(var(--space-8));

  &__title {
    margin-bottom: var(--space-4);
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: 600;
  }
}
</style>
