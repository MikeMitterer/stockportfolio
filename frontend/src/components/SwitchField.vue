<script setup lang="ts">
/** Schalter mit Bezeichnung und Erklärung; ein Klick auf den Text schaltet ebenfalls (T-167, T-209). */
import { useId } from 'vue'
import { NSwitch } from 'naive-ui'

defineProps<{ label: string; hint: string }>()
const enabled = defineModel<boolean>({ required: true })

// NSwitch ist ein div mit role="switch"; der Text benennt ihn über die Kennung.
const labelId = useId()

function toggle(): void {
  enabled.value = !enabled.value
}
</script>

<template>
  <div class="switch-field">
    <div class="switch-field__head">
      <NSwitch :value="enabled" :aria-labelledby="labelId" @update:value="toggle" />
      <span :id="labelId" class="switch-field__label" @click="toggle">{{ label }}</span>
    </div>
    <span class="switch-field__hint">{{ hint }}</span>
  </div>
</template>

<style scoped lang="scss">
.switch-field {
  @include stack(var(--space-1));

  &__head {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  &__label {
    cursor: pointer;
  }

  &__hint {
    @include muted;
  }
}
</style>
