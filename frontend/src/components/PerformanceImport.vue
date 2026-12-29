<script setup lang="ts">
/**
 * Übernimmt die Depotentwicklung aus Portfolio Performance (T-224).
 *
 * Wie beim Backup in zwei Schritten: erst lesen und zeigen, was die Datei
 * enthält, dann übernehmen. Die Datei nennt weder Währung noch Depot; die
 * Vorschau sagt deshalb, was angenommen wird, und warnt, wenn die Werte nicht zu
 * den selbst aufgezeichneten passen.
 */
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { NAlert, NButton } from 'naive-ui'
import { consola } from 'consola'
import { usePortfolioCurrency } from '@/composables/usePortfolioCurrency'
import { integer, money, percent, shortDate } from '@/domain/formatters'
import {
  deviationPercent,
  newDays,
  parsePerformanceCsv,
  type PerformanceDay,
} from '@/domain/performanceCsv'
import { usePortfolioStore } from '@/stores/portfolio'
import { useValueHistoryStore } from '@/stores/valueHistory'

/** Ab dieser mittleren Abweichung in Prozent passt die Datei vermutlich nicht zum Depot. */
const DEVIATION_WARNING = 5

const { t } = useI18n()
const portfolioStore = usePortfolioStore()
const valueHistory = useValueHistoryStore()
const { baseCurrency } = usePortfolioCurrency()

const fileInput = ref<HTMLInputElement | null>(null)
/** Gelesene Tage; warten auf die Bestätigung. */
const pending = ref<PerformanceDay[] | null>(null)
const error = ref('')
const done = ref('')
const saving = ref(false)

const portfolioId = computed(() => portfolioStore.portfolio?.id ?? '')

function reset(): void {
  pending.value = null
  error.value = ''
  done.value = ''
}

// Die Vorschau gilt für das Depot, für das die Datei gewählt wurde.
watch([portfolioId, baseCurrency], reset)

function failed(cause: unknown): void {
  const reason = cause instanceof Error ? cause.message : String(cause)
  error.value = t('performanceImport.failed', { reason })
  consola.error('performanceImport: Übernehmen fehlgeschlagen', { reason })
}

async function onFileChosen(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // Sonst bliebe `change` stumm, wenn dieselbe Datei erneut gewählt wird.
  input.value = ''
  if (!file) return
  reset()
  const result = parsePerformanceCsv(await file.text())
  if (!result.ok) {
    const { key, params } = result.error
    error.value = t(`performanceImport.errors.${key}`, params ?? {})
    return
  }
  try {
    // Die Vorschau zählt gegen die schon vorhandenen Tage.
    await valueHistory.ensure(portfolioId.value, baseCurrency.value)
    pending.value = result.days
  } catch (cause) {
    failed(cause)
  }
}

const daysText = (count: number) => t('units.days', count, { named: { count: integer(count) } })

const preview = computed(() => {
  const days = pending.value
  if (!days) return null
  const currency = baseCurrency.value
  const [first, last] = [days[0]!, days.at(-1)!]
  const taken = newDays(valueHistory.snapshots, days, currency).length
  const deviation = deviationPercent(valueHistory.snapshots, days, currency)
  return {
    period: t('performanceImport.periodValue', {
      from: shortDate(first.date),
      to: shortDate(last.date),
    }),
    lastValue: money(last.total, currency),
    taken,
    skipped: days.length - taken,
    deviation:
      deviation !== null && Math.abs(deviation) >= DEVIATION_WARNING
        ? percent(Math.abs(deviation))
        : null,
  }
})

async function apply(): Promise<void> {
  if (!pending.value || !preview.value) return
  const { taken } = preview.value
  saving.value = true
  try {
    await valueHistory.importDays(portfolioId.value, pending.value, baseCurrency.value)
    reset()
    done.value = t('performanceImport.done', { days: daysText(taken) })
  } catch (cause) {
    failed(cause)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="performance-import">
    <p class="performance-import__note">{{ t('performanceImport.intro') }}</p>
    <div>
      <NButton secondary :disabled="!portfolioId || saving" @click="fileInput?.click()">
        {{ t('performanceImport.choose') }}
      </NButton>
      <!-- Unsichtbar: Der Knopf daneben ist das Bedienelement. -->
      <input
        ref="fileInput"
        type="file"
        accept=".csv,text/csv"
        class="performance-import__file"
        @change="onFileChosen"
      />
    </div>

    <NAlert v-if="error" class="performance-import__error" type="error" :bordered="false">
      {{ error }}
    </NAlert>
    <p v-if="done" class="performance-import__done" role="status">{{ done }}</p>

    <div v-if="preview" class="performance-import__preview">
      <dl class="performance-import__facts">
        <dt>{{ t('backup.portfolio') }}</dt>
        <dd>{{ portfolioStore.portfolio?.name }}</dd>
        <dt>{{ t('performanceImport.period') }}</dt>
        <dd>{{ preview.period }}</dd>
        <dt>{{ t('performanceImport.taken') }}</dt>
        <dd class="performance-import__taken">{{ daysText(preview.taken) }}</dd>
        <template v-if="preview.skipped > 0">
          <dt>{{ t('performanceImport.skipped') }}</dt>
          <dd class="performance-import__skipped">
            {{ t('performanceImport.skippedValue', { days: daysText(preview.skipped) }) }}
          </dd>
        </template>
        <dt>{{ t('performanceImport.lastValue') }}</dt>
        <dd class="tabular-nums">{{ preview.lastValue }}</dd>
      </dl>
      <p class="performance-import__note">
        {{ t('performanceImport.currency', { currency: baseCurrency }) }}
      </p>
      <NAlert
        v-if="preview.deviation"
        class="performance-import__deviation"
        type="warning"
        :bordered="false"
      >
        {{ t('performanceImport.deviation', { percent: preview.deviation }) }}
      </NAlert>
      <div class="performance-import__actions">
        <NButton
          type="primary"
          size="small"
          :loading="saving"
          :disabled="preview.taken === 0"
          @click="apply"
        >
          {{ t('performanceImport.apply') }}
        </NButton>
        <NButton size="small" quaternary :disabled="saving" @click="reset">
          {{ t('actions.cancel') }}
        </NButton>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.performance-import {
  @include stack(var(--space-3));

  &__file {
    display: none;
  }

  &__note,
  &__done {
    max-width: 48rem;
    margin: 0;
    line-height: 1.5;

    @include muted(var(--font-sm));
  }

  &__preview {
    @include stack(var(--space-3));

    padding: var(--space-4);
    border: 1px solid token(--border-default);
    border-radius: var(--radius-lg);
    background-color: token(--surface-raised);
  }

  &__facts {
    display: grid;
    grid-template-columns: 8rem minmax(0, 1fr);
    gap: 0.375rem var(--space-4);
    margin: 0;
    font-size: var(--font-sm);

    dt {
      @include muted(null);
    }

    dd {
      margin: 0;
    }
  }

  &__actions {
    @include row(var(--space-2));
  }
}
</style>
