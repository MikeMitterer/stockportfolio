<script setup lang="ts">
/**
 * Abschnitt, der sich über seinen Kopf ein- und ausklappen lässt (T-203).
 *
 * Anfangs offen; der Zustand bleibt im Browser gespeichert. Der Inhalt wird nur
 * versteckt, damit halb ausgefüllte Felder das Zuklappen überstehen. Als Karte
 * steht der Abschnitt in einer `NCard`, im Seitenfenster für sich.
 */
import { ref, useId, watch } from 'vue'
import { safeStorage, UxCaret } from '@mmit/ux-foundation'

const props = withDefaults(
  defineProps<{
    /** Eindeutiger Name; unter ihm wird der Zustand gemerkt. */
    name: string
    title: string
    /** Überschriftenebene im Dokument. */
    level?: 2 | 3
  }>(),
  { level: 2 },
)

const storageKey = `stockportfolio.section.${props.name}.collapsed`
const collapsed = ref(safeStorage.read(storageKey) === '1')
watch(collapsed, (value) => safeStorage.write(storageKey, value ? '1' : '0'))

const bodyId = useId()
</script>

<template>
  <section class="section">
    <component :is="`h${level}`" class="section__heading">
      <button
        type="button"
        class="section__toggle"
        :aria-expanded="!collapsed"
        :aria-controls="bodyId"
        @click="collapsed = !collapsed"
      >
        <UxCaret :open="!collapsed" motion="turn" />
        {{ title }}
      </button>
    </component>
    <div v-show="!collapsed" :id="bodyId" class="section__body">
      <slot />
    </div>
  </section>
</template>

<style scoped lang="scss">
.section {
  &__heading {
    margin: 0;
    font-family: inherit;
    font-size: var(--font-sm);
    font-weight: 500;
  }

  &__toggle {
    @include row;

    width: 100%;
    text-align: left;

    /* Für Finger 44 px hoch; der Außenabstand gleicht aus, die Karte wächst kaum. */
    @media (any-pointer: coarse) {
      min-height: 44px;
      margin-block: calc(-1 * var(--space-3));
    }
  }

  &__body {
    @include stack(var(--space-4));

    margin-top: var(--space-4);
  }
}
</style>
