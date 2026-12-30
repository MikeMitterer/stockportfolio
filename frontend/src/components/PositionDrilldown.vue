<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  NAlert,
  NButton,
  NCard,
  NIcon,
  NInput,
  NInputNumber,
  NModal,
  NSelect,
  NSwitch,
} from 'naive-ui'
import { UxConfirmDialog } from '@mmit/ux-foundation'
import { formatAge } from '@/composables/useRelativeTime'
import { useQuoteIssue } from '@/composables/useQuoteIssue'
import PositionReadDetails from '@/components/PositionReadDetails.vue'
import { numberInput } from '@/domain/formatters'
import {
  rebalancingDefault,
  rebalancingEnabled,
  type PositionResult,
} from '@/domain/rebalancingRows'
import type { AssetGroup, ExternalLink, Position } from '@/types/portfolio'
import { ASSET_GROUPS } from '@/types/portfolio'

const props = defineProps<{
  row: PositionResult
  links: ExternalLink[]
  visibleStockInfoFields?: readonly string[]
  /** Solange der Kurs dieser Position geholt wird — der Knopf dreht. */
  refreshing?: boolean
  historyRequest?: number
}>()

const emit = defineEmits<{
  (event: 'update', id: string, changes: Partial<Position>): void
  (event: 'remove', id: string): void
  (event: 'refresh', id: string): void
}>()

const { t } = useI18n()
// NSwitch ist ein div mit role="switch"; ein umschließendes label würde ihn
// weder benennen noch umschalten. Der Text benennt ihn über die Kennung (T-167).
const enabledLabelId = useId()
const rebalancingLabelId = useId()
const quoteIssue = useQuoteIssue()
const editing = ref(false)
const deleteDialog = ref(false)
type EditDraft = Pick<Position, 'units' | 'targetPercent' | 'displayName' | 'group' | 'enabled'> & {
  notes: string
  rebalancing: boolean
}
const draft = ref<EditDraft | null>(null)
const isCash = computed(() => props.row.position.group === 'cash')
const quoteAge = computed(() => formatAge(props.row.quote?.fetchedAt ?? null))
const groupOptions = computed<{ label: string; value: AssetGroup }[]>(() =>
  ASSET_GROUPS.filter((value) => value !== 'cash').map((value) => ({
    label: t(`groups.${value}`),
    value,
  })),
)

function openEditor(): void {
  const position = props.row.position
  draft.value = {
    units: position.units,
    targetPercent: position.targetPercent,
    displayName: position.displayName,
    group: position.group,
    notes: position.notes ?? '',
    enabled: position.enabled,
    // Derselbe wirksame Wert, nach dem die Zeile angezeigt wird (T-164).
    rebalancing: rebalancingEnabled(position),
  }
  editing.value = true
}

/** Neue Gruppe: Der Schalter springt auf deren Vorgabe (T-164). */
function updateGroup(group: AssetGroup): void {
  if (!draft.value) return
  draft.value.group = group
  draft.value.rebalancing = rebalancingDefault(group)
}

function cancelEditor(): void {
  editing.value = false
}

function saveEditor(): void {
  if (!draft.value) return
  const { rebalancing, ...changes } = draft.value
  // Gespeichert wird nur eine Abweichung von der Vorgabe der Gruppe; sonst
  // folgt die Position ihr, auch nach einem späteren Gruppenwechsel.
  emit('update', props.row.position.id, {
    ...changes,
    rebalancing: rebalancing === rebalancingDefault(changes.group) ? undefined : rebalancing,
  })
  cancelEditor()
}

function deletePosition(): void {
  deleteDialog.value = false
  emit('remove', props.row.position.id)
  cancelEditor()
}

function updateUnits(value: number | null): void {
  if (draft.value && value !== null) draft.value.units = value
}

function updateTargetPercent(value: number | null): void {
  if (draft.value && value !== null) draft.value.targetPercent = value
}
</script>

<template>
  <div class="drill">
    <NAlert v-if="quoteIssue(row)" type="warning" :bordered="false">{{ quoteIssue(row) }}</NAlert>

    <PositionReadDetails
      :row="row"
      :links="links"
      :visible-stock-info-fields="visibleStockInfoFields"
      :history-request="historyRequest"
      :quote-age-visible="true"
      :links-visible="!isCash"
    >
      <template #toolbar>
        <div class="drill__head">
          <span v-if="row.quote" class="drill__quote-age"
            >{{ t('dashboard.quoteAge') }}: {{ quoteAge }}</span
          >
          <span v-else-if="!isCash" class="drill__quote-age">{{ t('currency.missingQuote') }}</span>
          <div class="drill__actions">
            <NButton
              v-if="!isCash"
              size="small"
              quaternary
              circle
              class="drill__refresh"
              :class="{ 'drill__refresh--loading': refreshing }"
              :disabled="refreshing"
              :aria-busy="refreshing"
              :aria-label="t('dashboard.reloadQuote')"
              :title="t('dashboard.reloadQuote')"
              @click="emit('refresh', row.position.id)"
            >
              <template #icon>
                <NIcon>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    aria-hidden="true"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v6h6M20 20v-6h-6" />
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M20 10a8 8 0 0 0-14-4M4 14a8 8 0 0 0 14 4"
                    />
                  </svg>
                </NIcon>
              </template>
            </NButton>
            <NButton
              size="small"
              type="primary"
              circle
              :aria-label="t('drilldown.editHeading')"
              :title="t('drilldown.editHeading')"
              @click="openEditor"
            >
              <template #icon>
                <NIcon>
                  <!-- Feather „edit-3“, leicht verändert; Lizenz in THIRD_PARTY_NOTICES.md. -->
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    aria-hidden="true"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 20h9" />
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4 10.5-10.5Z"
                    />
                  </svg>
                </NIcon>
              </template>
            </NButton>
          </div>
        </div>
      </template>
    </PositionReadDetails>

    <NModal v-if="draft" :show="editing" @update:show="!$event && cancelEditor()">
      <NCard
        class="drill__editor"
        data-position-editor
        :bordered="false"
        role="dialog"
        aria-modal="true"
        :title="t('drilldown.editHeading')"
        closable
        @close="cancelEditor"
      >
        <div class="drill__form">
          <div class="drill__pair">
            <label class="drill__field">
              <span>{{
                isCash
                  ? t('dashboard.amountEuro', { currency: row.baseCurrency })
                  : t('table.units')
              }}</span>
              <NInputNumber
                :value="draft.units"
                v-bind="numberInput(isCash ? 2 : 0, { grouped: true })"
                :min="0"
                :step="isCash ? 100 : 1"
                size="small"
                @update:value="updateUnits"
              />
            </label>
            <label class="drill__field">
              <span>{{ t('table.targetPercent') }}</span>
              <NInputNumber
                :value="draft.targetPercent"
                v-bind="numberInput(2)"
                :min="0"
                :max="100"
                :step="0.5"
                size="small"
                @update:value="updateTargetPercent"
              />
            </label>
          </div>
          <div class="drill__pair" :class="{ 'drill__pair--single': isCash }">
            <label class="drill__field">
              <span>{{ t('drilldown.displayName') }}</span>
              <NInput v-model:value="draft.displayName" size="small" />
            </label>
            <label v-if="!isCash" class="drill__field">
              <span>{{ t('drilldown.group') }}</span>
              <NSelect
                :value="draft.group"
                :options="groupOptions"
                size="small"
                @update:value="updateGroup"
              />
            </label>
          </div>
          <label class="drill__field">
            <span>{{ t('drilldown.notes') }}</span>
            <NInput v-model:value="draft.notes" type="textarea" :rows="2" size="small" />
          </label>
          <!-- Schalter vor der Bezeichnung, wie bei Schaltern üblich; ein Klick auf
               die Bezeichnung schaltet ebenfalls (T-167). -->
          <div class="drill__enabled">
            <NSwitch v-model:value="draft.enabled" size="small" :aria-labelledby="enabledLabelId" />
            <span
              :id="enabledLabelId"
              class="drill__switch-label"
              @click="draft.enabled = !draft.enabled"
              >{{ t('drilldown.enabled') }}</span
            >
          </div>
          <div class="drill__rebalancing">
            <div class="drill__enabled">
              <NSwitch
                v-model:value="draft.rebalancing"
                size="small"
                :aria-labelledby="rebalancingLabelId"
              />
              <span
                :id="rebalancingLabelId"
                class="drill__switch-label"
                @click="draft.rebalancing = !draft.rebalancing"
                >{{ t('drilldown.rebalancing') }}</span
              >
            </div>
            <!-- Der Hilfstext erklärt die aktuelle Stellung des Schalters (T-167). -->
            <span class="drill__hint">{{
              t(draft.rebalancing ? 'drilldown.rebalancingOnHint' : 'drilldown.rebalancingOffHint')
            }}</span>
          </div>
          <div class="drill__footer">
            <NButton size="small" quaternary type="error" @click="deleteDialog = true">{{
              t('actions.delete')
            }}</NButton>
            <div class="drill__footer-actions">
              <NButton size="small" @click="cancelEditor">{{ t('actions.cancel') }}</NButton>
              <NButton size="small" type="primary" @click="saveEditor">{{
                t('actions.save')
              }}</NButton>
            </div>
          </div>
        </div>
      </NCard>
    </NModal>

    <UxConfirmDialog
      v-model:show="deleteDialog"
      :title="t('dashboard.removeTitle', { name: row.position.displayName })"
      :text="t('dashboard.removeText')"
      :confirm-label="t('actions.delete')"
      :cancel-label="t('actions.cancel')"
      danger
      @confirm="deletePosition"
    />
  </div>
</template>

<style scoped lang="scss">
.drill {
  @include stack(var(--space-3));
  min-width: 0;
  width: min(100%, calc(100vw - 5rem));
  box-sizing: border-box;
  padding: var(--space-3);

  &__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-2);
  }
  &__quote-age {
    @include muted(var(--font-xs));
  }
  &__actions {
    @include row(var(--space-2));
    flex-wrap: wrap;
  }
  &__refresh--loading :deep(svg) {
    animation: drill-refresh-spin 0.9s linear infinite;
  }
  &__editor {
    width: min(calc(100vw - 2rem), 48rem);
    min-width: 0;
  }
  &__form,
  &__field {
    @include stack(var(--space-2));
  }
  &__field {
    font-size: var(--font-xs);
  }
  &__pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);

    &--single {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-top: var(--space-2);
    padding-top: var(--space-3);
    border-top: 1px solid token(--border-subtle);
  }
  &__footer-actions {
    display: flex;
    gap: var(--space-2);
  }
  &__enabled {
    @include row(var(--space-2));
    align-items: center;
    font-size: var(--font-xs);
  }
  &__switch-label {
    cursor: pointer;
    user-select: none;
  }
  &__rebalancing {
    @include stack(var(--space-1));
  }
  &__hint {
    @include muted(var(--font-xs));
  }
  @media (max-width: 600px) {
    &__pair {
      grid-template-columns: minmax(0, 1fr);
    }
    &__footer {
      flex-wrap: wrap;
    }
  }
}

@keyframes drill-refresh-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .drill__refresh--loading :deep(svg) {
    animation: none;
  }
}
</style>
