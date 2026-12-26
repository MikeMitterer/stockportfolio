<script setup lang="ts">
import { computed, onMounted, onUnmounted, provide, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { NButton, NConfigProvider, NSpace, darkTheme } from 'naive-ui'
import { UxConfirmDialog, buildNaiveOverrides, useNaiveThemeOverrides } from '@mmit/ux-foundation'
import { STOCK_INFO_CLIENT, StockInfoClient } from '@/api/stockinfo/client'
import { useApiStatusStore } from '@/stores/apiStatus'
import { naiveLocales } from '@/i18n/naiveLocale'
import { useThemeStore } from '@/stores/theme'
import { activatePrivateData, deactivatePrivateData, PrivateDataClient } from '@/api/data/client'
import { clearMarketCaches } from '@/db/cache'
import { useLegacyStore } from '@/stores/legacy'
import { useTradePlanDraftStore } from '@/stores/tradePlanDraft'
import AuthenticatedApp from './AuthenticatedApp.vue'
import LegacyPortfolioList from './LegacyPortfolioList.vue'
import LoginForm from './LoginForm.vue'
import PasswordChangeForm from './PasswordChangeForm.vue'
import SetupForm from './SetupForm.vue'
import { PortfolioAuthClient, PortfolioApiError, type PortfolioUser } from '@/api/account/client'
import { AUTH_CLIENT, AUTH_LOGOUT, AUTH_USER } from './context'

type View =
  'loading' | 'setup' | 'login' | 'change' | 'app' | 'legacy' | 'missingStockInfo' | 'unavailable'

const { t, te, locale } = useI18n()
const router = useRouter()
const client = new PortfolioAuthClient()
const user = ref<PortfolioUser | null>(null)
const view = ref<View>('loading')
const showStartupStatus = ref(false)
let startupTimer: ReturnType<typeof setTimeout> | null = null
const busy = ref(false)
const errorCode = ref('')
const setupCode = ref('')
const username = ref('')
const password = ref('')
const newPassword = ref('')
/*
 * Bestätigung des Hinweises zu Anlageentscheidungen. Sie gilt nur für diesen
 * einen Login und wird nicht gespeichert (Mike, 2026-10-01).
 */
const noticeAccepted = ref(false)
/*
 * Der einzige StockInfo-Client der Sitzung. Seine Adresse kennt er selbst
 * (Weiterleitung über den eigenen Server, T-82); niemand reicht sie durch.
 */
const stockInfoClient = new StockInfoClient()
const apiStatus = useApiStatusStore()
const legacyStore = useLegacyStore()
const tradePlanDraft = useTradePlanDraftStore()
const { legacyData } = storeToRefs(legacyStore)
const themeStore = useThemeStore()
const naiveOverrides = useNaiveThemeOverrides(buildNaiveOverrides, () => themeStore.current)

provide(AUTH_CLIENT, client)
provide(STOCK_INFO_CLIENT, stockInfoClient)
provide(AUTH_USER, user)
provide(AUTH_LOGOUT, logout)

const errorMessage = computed(() => {
  if (!errorCode.value) return ''
  const key = `auth.errors.${errorCode.value}`
  return te(key) ? t(key) : t('auth.errors.request_failed')
})

async function acceptUser(nextUser: PortfolioUser): Promise<void> {
  const cameFromLogin = view.value === 'login' || view.value === 'change' || view.value === 'setup'
  user.value = nextUser
  errorCode.value = ''
  legacyStore.clearPreview()
  if (nextUser.mustChangePassword) {
    view.value = 'change'
  } else {
    try {
      if (!(await loadStockInfoTarget())) {
        view.value = 'missingStockInfo'
        return
      }
      activatePrivateData(new PrivateDataClient())
      if (nextUser.isSetupAccount) {
        if (await legacyStore.inspect()) {
          view.value = 'legacy'
          return
        }
      }
      view.value = 'app'
      if (cameFromLogin) void router.replace({ name: 'dashboard' })
    } catch (error) {
      reportError(error)
      view.value = 'unavailable'
    }
  }
}

/**
 * Fragt den Server, welche StockInfo-Adresse er nutzt, und legt sie für die
 * Anzeige im Status-Store ab.
 *
 * @returns `false` nur, wenn der Server sicher keine Adresse kennt. Ist die
 *   Auskunft gerade nicht zu haben, startet die App trotzdem; die Statusseite
 *   meldet den Rest.
 */
async function loadStockInfoTarget(): Promise<boolean> {
  try {
    const target = await stockInfoClient.target()
    apiStatus.setTarget(target.url, target.dashboardUrl)
    return target.url !== null
  } catch (error) {
    console.warn('StockInfo-Adresse nicht abfragbar', error)
    return true
  }
}

function reportError(error: unknown): void {
  errorCode.value = error instanceof PortfolioApiError ? error.code : 'request_failed'
}

async function initialize(): Promise<void> {
  view.value = 'loading'
  showStartupStatus.value = false
  if (startupTimer !== null) clearTimeout(startupTimer)
  startupTimer = setTimeout(() => {
    showStartupStatus.value = true
  }, 350)
  try {
    const setup = await client.setupStatus()
    if (setup.required) {
      view.value = 'setup'
      return
    }
    const session = await client.session()
    if (session) await acceptUser(session)
    else {
      deactivatePrivateData()
      view.value = 'login'
    }
  } catch (error) {
    console.error('StockPortfolio auth initialization failed', error)
    view.value = 'unavailable'
  } finally {
    if (startupTimer !== null) clearTimeout(startupTimer)
    startupTimer = null
  }
}

async function submitSetup(): Promise<void> {
  busy.value = true
  errorCode.value = ''
  try {
    await client.setup(setupCode.value, username.value, password.value)
    await acceptUser((await client.login(username.value, password.value)).user)
    setupCode.value = ''
    password.value = ''
  } catch (error) {
    reportError(error)
  } finally {
    busy.value = false
  }
}

async function submitLogin(): Promise<void> {
  // Enter im Formular umgeht den gesperrten Knopf; deshalb auch hier prüfen.
  if (!noticeAccepted.value) return
  busy.value = true
  errorCode.value = ''
  try {
    await acceptUser((await client.login(username.value, password.value)).user)
    password.value = ''
    noticeAccepted.value = false
  } catch (error) {
    reportError(error)
  } finally {
    busy.value = false
  }
}

async function submitPassword(): Promise<void> {
  busy.value = true
  errorCode.value = ''
  try {
    await acceptUser((await client.changePassword(newPassword.value)).user)
    newPassword.value = ''
  } catch (error) {
    reportError(error)
  } finally {
    busy.value = false
  }
}

async function logout(): Promise<void> {
  busy.value = true
  try {
    await clearMarketCaches()
    await client.logout()
    deactivatePrivateData()
    legacyStore.clearPreview()
    // Der Rebalancing-Plan lebt im Tab-Speicher; nach der Abmeldung gehört er niemandem mehr.
    tradePlanDraft.useFor(null)
    user.value = null
    view.value = 'login'
    errorCode.value = ''
    void router.replace({ name: 'dashboard' })
    window.location.reload()
  } catch (error) {
    reportError(error)
  } finally {
    busy.value = false
  }
}

async function importLegacy(): Promise<void> {
  if (!legacyData.value || !user.value) return
  busy.value = true
  errorCode.value = ''
  try {
    await legacyStore.importToSetupAccount()
    user.value = { ...user.value, legacyImported: true }
    view.value = 'app'
  } catch (error) {
    reportError(error)
  } finally {
    busy.value = false
  }
}

const discardDialog = ref(false)

async function discardLegacy(): Promise<void> {
  busy.value = true
  errorCode.value = ''
  try {
    await legacyStore.discard()
    view.value = 'app'
  } catch (error) {
    reportError(error)
  } finally {
    discardDialog.value = false
    busy.value = false
  }
}

function continueWithoutImport(): void {
  view.value = 'app'
}

onMounted(() => {
  void initialize()
})
onUnmounted(() => {
  if (startupTimer !== null) clearTimeout(startupTimer)
})
</script>

<template>
  <NConfigProvider
    :locale="locale === 'de' ? naiveLocales.de : naiveLocales.en"
    :theme="themeStore.isDark ? darkTheme : null"
    :theme-overrides="naiveOverrides"
    inline-theme-disabled
  >
    <AuthenticatedApp v-if="view === 'app'" />
    <main
      v-else-if="view !== 'loading' || showStartupStatus"
      class="auth-page"
      :class="{ 'auth-page--login': view === 'login' }"
    >
      <section class="auth-panel" :class="{ 'auth-panel--wide': view === 'login' }">
        <header class="auth-panel__header">
          <h1 class="auth-panel__brand">
            <img
              class="auth-panel__logo"
              src="/favicon.svg"
              alt=""
              aria-hidden="true"
              width="48"
              height="48"
            />
            <span
              >{{ t('app.brandLead')
              }}<span class="auth-panel__brand-accent">{{ t('app.brandAccent') }}</span></span
            >
          </h1>
        </header>
        <p v-if="view === 'loading'" role="status">{{ t('auth.loading') }}</p>
        <template v-else-if="view === 'setup'">
          <h2 class="auth-panel__title">{{ t('auth.setupTitle') }}</h2>
          <p class="auth-panel__intro">{{ t('auth.setupHint') }}</p>
          <SetupForm
            v-model:setup-code="setupCode"
            v-model:username="username"
            v-model:password="password"
            class="auth-panel__form"
            :busy="busy"
            @submit="submitSetup"
          />
        </template>
        <template v-else-if="view === 'login'">
          <h2 class="auth-panel__title">{{ t('auth.loginTitle') }}</h2>
          <LoginForm
            v-model:username="username"
            v-model:password="password"
            v-model:notice-accepted="noticeAccepted"
            class="auth-panel__form"
            :busy="busy"
            @submit="submitLogin"
          />
        </template>
        <template v-else-if="view === 'change'">
          <h2 class="auth-panel__title">{{ t('auth.changeTitle') }}</h2>
          <p class="auth-panel__intro">{{ t('auth.changeHint') }}</p>
          <PasswordChangeForm
            v-model="newPassword"
            class="auth-panel__form"
            :busy="busy"
            @submit="submitPassword"
            @logout="logout"
          />
        </template>
        <template v-else-if="view === 'legacy'">
          <h2 class="auth-panel__title">{{ t('legacy.title') }}</h2>
          <p class="auth-panel__intro">
            {{ user?.legacyImported ? t('legacy.alreadyImported') : t('legacy.intro') }}
          </p>
          <LegacyPortfolioList
            :username="user?.username ?? ''"
            :imported="user?.legacyImported ?? false"
          />
          <p class="auth-panel__intro">
            {{ user?.legacyImported ? t('legacy.restoreHint') : t('legacy.importHint') }}
          </p>
          <NSpace class="legacy-actions">
            <NButton
              v-if="!user?.legacyImported"
              type="primary"
              :loading="busy"
              @click="importLegacy"
              >{{ t('legacy.import') }}</NButton
            >
            <NButton :disabled="busy" @click="continueWithoutImport">{{
              t('legacy.later')
            }}</NButton>
            <NButton type="error" ghost :disabled="busy" @click="discardDialog = true">{{
              t('legacy.discard')
            }}</NButton>
          </NSpace>
          <UxConfirmDialog
            v-model:show="discardDialog"
            :title="t('legacy.discardTitle')"
            :text="t('legacy.discardText')"
            :confirm-label="t('legacy.discardAction')"
            :cancel-label="t('actions.cancel')"
            danger
            :busy="busy"
            @confirm="discardLegacy"
          />
        </template>
        <template v-else-if="view === 'missingStockInfo'">
          <h2 class="auth-panel__title">{{ t('startup.noApiUrlTitle') }}</h2>
          <p>{{ t('startup.noApiUrlBody') }}</p>
          <div class="auth-actions">
            <NButton :disabled="busy" @click="logout">{{ t('auth.logout') }}</NButton>
          </div>
        </template>
        <template v-else>
          <h2 class="auth-panel__title">{{ t('auth.unavailableTitle') }}</h2>
          <p>{{ t('auth.unavailableHint') }}</p>
          <div class="auth-actions">
            <NButton @click="initialize">{{ t('auth.retry') }}</NButton>
          </div>
        </template>
        <p v-if="errorMessage" role="alert" class="auth-error">{{ errorMessage }}</p>
      </section>
    </main>
  </NConfigProvider>
</template>

<style scoped lang="scss">
.auth-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: var(--space-6);
  background:
    radial-gradient(circle at 50% 0, rgb(var(--brand-from) / 0.12), transparent 55%),
    rgb(var(--surface-page));
}

// Die Mitte des Login-Panels liegt bei 38,2 % der Fensterhöhe.
.auth-page--login {
  padding-bottom: calc(var(--space-6) + 23.6vh);

  @media (max-height: 650px) {
    padding-bottom: var(--space-6);
  }
}

.auth-panel {
  width: min(100%, 30rem);
  padding: clamp(var(--space-6), 5vw, var(--space-8));
  border: 1px solid rgb(var(--border-default));
  border-radius: var(--radius-lg);
  background: rgb(var(--surface-card));
  box-shadow: var(--shadow-lg);

  &__header {
    margin-bottom: var(--space-8);
  }
  &__brand {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(1.5rem, 5vw, 1.875rem);
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.15;
  }
  &__brand-accent {
    color: rgb(var(--brand-word));
  }
  &__logo {
    flex: none;
    width: 3rem;
    height: 3rem;
  }
  &__title {
    margin: 0 0 var(--space-3);
    font-family: var(--font-display);
    font-size: 1.375rem;
    line-height: 1.3;
  }
  &__intro {
    margin: 0;
    color: rgb(var(--text-secondary));
  }
  &__form {
    margin-top: var(--space-6);
  }

  // Login mit Hinweis braucht auf breiten Bildschirmen Platz für zwei Spalten.
  &--wide {
    @include up(md) {
      width: min(100%, 54rem);
    }
  }
  p {
    line-height: 1.5;
  }
}

.auth-actions {
  margin-top: var(--space-6);
}
.auth-error {
  color: rgb(var(--status-out));
  margin-top: var(--space-4);
}
.legacy-actions {
  margin-top: var(--space-6);
}
</style>
