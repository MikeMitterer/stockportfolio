<script setup lang="ts">
/**
 * Nicht modales Fenster am rechten Rand (T-188).
 *
 * Steht unter der Kopfzeile, läuft wie der Inhalt hinter der Statusleiste
 * durch und scrollt für sich. Es gibt
 * weder Abdunklung noch Fokusfalle: Die Seite daneben bleibt lesbar und
 * bedienbar, etwa um beim Ziehen eines Reglers das Ergebnis zu verfolgen. Den
 * Platz daneben hält die Seite selbst frei (`side-panel-space`).
 */
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton } from 'naive-ui'

defineProps<{ title: string }>()
const emit = defineEmits<{ (event: 'close'): void }>()

const { t } = useI18n()
const titleId = useId()
</script>

<template>
  <aside class="side-panel" :aria-labelledby="titleId">
    <div class="side-panel__head">
      <h2 :id="titleId" class="side-panel__title">{{ title }}</h2>
      <NButton size="small" quaternary @click="emit('close')">{{ t('actions.close') }}</NButton>
    </div>
    <div class="side-panel__body">
      <slot />
    </div>
  </aside>
</template>

<style scoped lang="scss">
@use '@/assets/side-panel' as *;

.side-panel {
  position: fixed;
  z-index: 5;
  top: var(--topbar-height);
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  width: min(100vw, $side-panel-width);
  border-left: 1px solid token(--border-default);
  background-color: token(--surface-card);

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid token(--border-subtle);
  }

  &__title {
    margin: 0;
    font-family: inherit;
    font-size: var(--font-sm);
    font-weight: 500;
  }

  &__body {
    flex: 1;
    min-height: 0;
    // Die Statusleiste liegt darüber und kann zweizeilig sein.
    padding: var(--space-4) var(--space-4) 5rem;
    overflow-y: auto;
  }
}
</style>
