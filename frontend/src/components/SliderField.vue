<script setup lang="ts">
/**
 * Zahlenfeld mit Schieberegler (T-188): ziehen zum Ausprobieren, tippen für
 * den genauen Wert. Der Regler deckt den üblichen Bereich ab; das Feld lässt
 * über `inputMin` und `inputMax` auch andere Werte zu.
 */
import { useId } from 'vue'
import { NInputNumber, NSlider } from 'naive-ui'

const props = defineProps<{
  label: string
  value: number
  min: number
  max: number
  step: number
  /** Kleinster und größter Wert des Zahlenfelds, falls weiter als der Regler. */
  inputMin?: number
  inputMax?: number
  precision?: number
  hint?: string
}>()

const emit = defineEmits<{ (event: 'update', value: number): void }>()

const labelId = useId()

/** Ein geleertes Feld behält den alten Wert. */
function set(value: number | null): void {
  if (value !== null && value !== props.value) emit('update', value)
}
</script>

<template>
  <div class="slider-field">
    <div class="slider-field__head">
      <span :id="labelId" class="slider-field__label">{{ label }}</span>
      <div class="slider-field__input">
        <NInputNumber
          size="small"
          :value="value"
          :min="inputMin ?? min"
          :max="inputMax ?? max"
          :step="step"
          :precision="precision ?? 0"
          :input-props="{ 'aria-labelledby': labelId }"
          @update:value="set"
        />
      </div>
    </div>
    <NSlider
      :value="value"
      :min="min"
      :max="max"
      :step="step"
      :tooltip="false"
      @update:value="set"
    />
    <span v-if="hint" class="slider-field__hint">{{ hint }}</span>
  </div>
</template>

<style scoped lang="scss">
.slider-field {
  @include stack(var(--space-1));

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  &__label {
    font-size: var(--font-sm);

    @include muted(null);
  }

  &__input {
    flex: 0 0 8rem;
  }

  &__hint {
    @include muted;
  }
}
</style>
