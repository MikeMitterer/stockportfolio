/**
 * Breite eines Elements in Pixeln, nachgeführt bei jeder Größenänderung.
 *
 * Die Diagramme zeichnen ihr SVG in echten Pixeln statt per `viewBox`: Sonst
 * würden Schrift und Striche mit der Breite mitskaliert. Dafür brauchen sie
 * die Breite ihres Rahmens — vor dem ersten Messen gilt `initial`.
 */
import { onMounted, onUnmounted, ref, type Ref, type ShallowRef } from 'vue'

/**
 * @param target  Element, dessen Breite gemessen wird (`useTemplateRef`).
 * @param initial Breite bis zur ersten Messung.
 */
export function useElementWidth(
  target: Readonly<ShallowRef<HTMLElement | null>>,
  initial = 720,
): Ref<number> {
  const width = ref<number>(initial)
  let observer: ResizeObserver | null = null

  onMounted(() => {
    if (!target.value) return
    observer = new ResizeObserver((entries) => {
      const measured = entries[0]?.contentRect.width ?? 0
      if (measured > 0) width.value = Math.round(measured)
    })
    observer.observe(target.value)
  })

  onUnmounted(() => observer?.disconnect())

  return width
}
