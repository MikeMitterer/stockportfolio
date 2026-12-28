<script setup lang="ts">
/**
 * Zahlenfeld mit Schieberegler (T-188): ziehen zum Ausprobieren, tippen für
 * den genauen Wert. Der Regler deckt den üblichen Bereich ab; das Feld lässt
 * über `inputMin` und `inputMax` auch andere Werte zu.
 */
import { onMounted, useId, useTemplateRef } from 'vue'
import { NInputNumber, NSlider } from 'naive-ui'
import { decimalInput, parseDecimalInput } from '@/domain/formatters'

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
const root = useTemplateRef<HTMLElement>('root')

// Naive UI reicht keinen Namen an den fokussierbaren Griff durch; am
// Wurzelelement von NSlider läse ihn kein Screenreader.
onMounted(() => {
  root.value?.querySelector('[role="slider"]')?.setAttribute('aria-labelledby', labelId)
})

/** Mit Nachkommastelle steht sie auch bei `5,0` da; ein Alter bleibt eine ganze Zahl. */
function display(value: number | null): string {
  return props.precision ? decimalInput(value) : String(value ?? '')
}

/** Ein geleertes Feld behält den alten Wert. */
function set(value: number | null): void {
  if (value !== null && value !== props.value) emit('update', value)
}
</script>

<template>
  <div ref="root" class="slider-field">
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
          :parse="parseDecimalInput"
          :format="display"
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
