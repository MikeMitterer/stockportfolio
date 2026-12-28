<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { NInput, NSelect, NSwitch, NButton } from 'naive-ui'
import { UxConfirmDialog } from '@mmit/ux-foundation'
import type { AssetGroup, ExternalLink, InstrumentKind } from '@/types/portfolio'
import type { InstrumentTypeCatalog } from '@/types/instrumentTypes'
import { ASSET_GROUPS } from '@/types/portfolio'
import { isWebTemplate } from '@/domain/links'

const { t } = useI18n()

/**
 * Pflege der externen Verweise.
 *
 * Adressen sind weder allgemeingültig noch dauerhaft: der Meldefonds-Nachweis
 * der ÖKB gilt nur für Österreich, Anbieter ändern ihre Pfade. Deshalb hier
 * pflegbar statt im Code verdrahtet.
 */
const props = defineProps<{
  links: ExternalLink[]
  typeCatalog?: InstrumentTypeCatalog | null
  typesLoading?: boolean
  typesError?: string | null
}>()

const emit = defineEmits<{
  (event: 'update', links: ExternalLink[]): void
  (event: 'reset'): void
  (event: 'reload-types'): void
}>()

/** Fehlende gespeicherte Filter nur an ihrem Verweis erhalten, niemals als Ersatzkatalog. */
function kindOptions(link: ExternalLink): { label: string; value: InstrumentKind }[] {
  const available = props.typeCatalog?.types ?? []
  const retained = link.appliesTo.filter((type) => !available.includes(type))
  const absentLabel = props.typeCatalog?.complete ? 'links.typeNotOffered' : 'links.typeUnconfirmed'
  return [
    ...available.map((type) => ({ label: type, value: type })),
    ...retained.map((type) => ({ label: t(absentLabel, { type }), value: type })),
  ]
}
const groupOptions = computed<{ label: string; value: AssetGroup }[]>(() =>
  ASSET_GROUPS.map((value) => ({ label: t(`groups.${value}`), value })),
)

const resetDialog = ref(false)

function confirmReset(): void {
  resetDialog.value = false
  emit('reset')
}

const hasLinks = computed(() => props.links.length > 0)

function patch(id: string, changes: Partial<ExternalLink>): void {
  emit(
    'update',
    props.links.map((link) => (link.id === id ? { ...link, ...changes } : link)),
  )
}

/** Ohne Rückfrage: Ein Link besteht nur aus Bezeichnung und Adresse (T-173). */
function remove(id: string): void {
  emit(
    'update',
    props.links.filter((link) => link.id !== id),
  )
}

function add(): void {
  emit('update', [
    ...props.links,
    {
      id: `link-${Date.now().toString(36)}`,
      label: t('links.newLink'),
      urlTemplate: 'https://example.com/{isin}',
      appliesTo: [],
      appliesToGroups: [],
      enabled: true,
    },
  ])
}
</script>

<template>
  <div class="linkeditor">
    <p class="linkeditor__hint">
      {{ t('links.hint') }}
    </p>

    <div class="linkeditor__catalog" role="status">
      <span v-if="typesLoading">{{ t('links.typesLoading') }}</span>
      <span v-else-if="typesError">{{ t('links.typesFailed', { reason: typesError }) }}</span>
      <span v-else-if="typeCatalog && !typeCatalog.complete">{{ t('links.typesIncomplete') }}</span>
      <span v-else-if="typeCatalog && !typeCatalog.types.length">{{ t('links.typesEmpty') }}</span>
      <span v-else>{{ t('links.typesSource') }}</span>
      <NButton text size="small" :loading="typesLoading" @click="emit('reload-types')">{{
        t('links.reloadTypes')
      }}</NButton>
    </div>

    <div v-if="hasLinks" class="linkeditor__list">
      <div v-for="link in links" :key="link.id" class="linkeditor__row">
        <div class="linkeditor__field linkeditor__field--label">
          <span>{{ t('links.labelPlaceholder') }}</span>
          <NInput
            :value="link.label"
            size="small"
            :placeholder="t('links.labelPlaceholder')"
            @update:value="(value: string) => patch(link.id, { label: value })"
          />
        </div>
        <div class="linkeditor__field linkeditor__field--url">
          <span>{{ t('links.url') }}</span>
          <NInput
            :value="link.urlTemplate"
            :status="isWebTemplate(link.urlTemplate) ? undefined : 'warning'"
            size="small"
            :placeholder="t('links.urlPlaceholder')"
            @update:value="(value: string) => patch(link.id, { urlTemplate: value })"
          />
        </div>
        <div class="linkeditor__field linkeditor__field--kind">
          <span>{{ t('links.appliesToKind') }}</span>
          <NSelect
            :value="link.appliesTo"
            :options="kindOptions(link)"
            :loading="typesLoading"
            :aria-label="t('links.appliesToKind')"
            filterable
            multiple
            size="small"
            :placeholder="t('links.allKinds')"
            @update:value="(value: InstrumentKind[]) => patch(link.id, { appliesTo: value ?? [] })"
          />
        </div>
        <div class="linkeditor__field linkeditor__field--group">
          <span>{{ t('links.appliesToGroup') }}</span>
          <NSelect
            :value="link.appliesToGroups ?? []"
            :options="groupOptions"
            multiple
            size="small"
            :placeholder="t('links.allGroups')"
            @update:value="
              (value: AssetGroup[]) => patch(link.id, { appliesToGroups: value ?? [] })
            "
          />
        </div>
        <div class="linkeditor__controls">
          <NSwitch
            :value="link.enabled"
            size="small"
            :aria-label="t('links.enabled')"
            @update:value="(value: boolean) => patch(link.id, { enabled: value })"
          />
          <NButton size="tiny" quaternary type="error" @click="remove(link.id)">{{
            t('actions.delete')
          }}</NButton>
        </div>
        <p v-if="!isWebTemplate(link.urlTemplate)" class="linkeditor__rejected" role="status">
          {{ t('links.addressRejected') }}
        </p>
      </div>
    </div>

    <p v-else class="linkeditor__hint">
      {{ t('links.noneConfigured') }}
    </p>

    <div class="linkeditor__actions">
      <NButton size="small" secondary @click="add">{{ t('links.add') }}</NButton>
      <NButton size="small" quaternary @click="resetDialog = true">{{ t('links.reset') }}</NButton>
    </div>

    <UxConfirmDialog
      v-model:show="resetDialog"
      :title="t('links.resetTitle')"
      :text="t('links.resetText')"
      :confirm-label="t('links.resetAction')"
      :cancel-label="t('actions.cancel')"
      danger
      @confirm="confirmReset"
    />
  </div>
</template>

<style scoped lang="scss">
.linkeditor {
  @include stack(var(--space-4));

  &__hint {
    font-size: var(--font-xs);
    line-height: 1.625;
    @include muted(null);
  }

  &__catalog {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-2);
    font-size: var(--font-xs);
    @include muted(null);
    overflow-wrap: anywhere;
  }

  &__list {
    @include stack(var(--space-3));
  }

  /*
   * Am Desktop bleibt jeder Verweis in einer Zeile. Auf schmaleren Ansichten
   * stehen Adresse und Filter untereinander, ohne horizontales Scrollen.
   */
  &__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'label' 'url' 'kind' 'group' 'controls';
    gap: var(--space-2);
    align-items: end;

    @include up(md) {
      grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
      grid-template-areas:
        'label url url'
        'kind group controls';
    }

    @include up(lg) {
      grid-template-columns:
        minmax(9rem, 1fr) minmax(12rem, 2fr) minmax(9rem, 1fr) minmax(9rem, 1fr)
        auto;
      grid-template-areas: 'label url kind group controls';
    }
  }

  &__row + &__row {
    border-top: 1px solid token(--border-subtle);
    padding-top: var(--space-3);

    @include up(lg) {
      border-top: 0;
      padding-top: 0;

      // Beschriftungen bleiben für Hilfstechnik erreichbar, ohne jede Zeile zu wiederholen.
      .linkeditor__field > span {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    }
  }

  &__field {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-1);
    min-width: 0;
    font-size: var(--font-xs);
    @include muted(null);

    &--label {
      grid-area: label;
    }
    &--url {
      grid-area: url;
    }
    &--kind {
      grid-area: kind;
    }
    &--group {
      grid-area: group;
    }
  }

  &__controls {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    grid-area: controls;
    padding-bottom: var(--space-1);
  }

  // Eigene Zeile unter dem Verweis, damit die Felder darüber bündig bleiben.
  &__rejected {
    grid-column: 1 / -1;
    font-size: var(--font-xs);
    @include muted(null);
  }

  &__actions {
    @include row(var(--space-2));
  }
}
</style>
