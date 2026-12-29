<script setup lang="ts">
import { usePortfolioCurrency } from '@/composables/usePortfolioCurrency'
import { computed } from 'vue'
import { UxCaret } from '@mmit/ux-foundation'
import { useI18n } from 'vue-i18n'
import { percent } from '@/domain/formatters'
import { assetColor } from '@/domain/assetColors'
import SuggestionBadge from '@/components/SuggestionBadge.vue'
import { useStatusLabels } from '@/composables/useStatusLabels'
import type { GroupResult } from '@/domain/rebalancingRows'

const props = defineProps<{
  group: GroupResult
  positionCount: number
  collapsed: boolean
}>()

const emit = defineEmits<{
  (event: 'toggle'): void
}>()

const { t } = useI18n()
const { extraStyle } = useStatusLabels()

const label = computed(() => t(`groups.${props.group.group}`))
const color = computed(() => assetColor(props.group.group))

/**
 * Hintergrund der Kopfzeile — ein Hauch der Klassenfarbe.
 *
 * Bewusst aus derselben Farbe wie der Punkt davor statt aus einem neutralen
 * Grau: die Zeile hebt sich ab und verstärkt zugleich die Zuordnung, ohne
 * eine zweite Gestaltungssprache einzuführen. Bei 7 % bleibt es eine
 * Andeutung — kräftiger las sich die Zeile wie ein Schaltfeld.
 */
const bandColor = computed(() => `color-mix(in srgb, ${color.value} 7%, transparent)`)
const { formatMoney, formatMoneySigned } = usePortfolioCurrency()
</script>

<template>
  <!--
    Klickfläche über die ganze Zeile (gut bedienbar), aber optisch reagiert
    nur das Label links — eine Zeile, die auf voller Breite aufleuchtet,
    liest sich als Button statt als Gliederung.
  -->
  <button
    type="button"
    class="groupheader"
    :style="{ backgroundColor: bandColor, ...extraStyle }"
    :aria-expanded="!collapsed"
    @click="emit('toggle')"
  >
    <!--
      `turn`: offen zeigt nach unten, eingeklappt zur Seite — „hier hängt etwas
      darunter". Nicht `flip`: Die Gruppe verschwindet nicht, sie ist nur
      zusammengeschoben.
    -->
    <UxCaret
      class="groupheader__chevron"
      :style="{ color }"
      :open="!collapsed"
      motion="turn"
      size="md"
    />

    <!-- Farbpunkt wie im Assetklassen-Balken oben — gleiche Klasse, gleiche Farbe -->
    <span class="groupheader__dot" :style="{ backgroundColor: color }" aria-hidden="true"></span>

    <span class="groupheader__label">
      {{ label }}
      <span class="groupheader__count tabular-nums">{{ positionCount }}</span>
    </span>

    <span class="groupheader__figures tabular-nums">
      <span class="groupheader__value">{{ formatMoney(group.actualValue) }}</span>
      <span>
        {{ percent(group.targetPercent) }}
        <span class="groupheader__actual">/ {{ percent(group.actualPercent) }}</span>
      </span>
      <span
        class="groupheader__delta"
        :class="
          !group.rebalancingEnabled
            ? 'groupheader__delta--neutral'
            : group.deltaEuro >= 0
              ? 'groupheader__delta--up'
              : 'groupheader__delta--down'
        "
      >
        {{ formatMoneySigned(group.deltaEuro) }}
      </span>
      <span class="groupheader__status">
        <SuggestionBadge
          :suggestion="group.suggestion"
          :below-min-trade="group.belowMinTrade"
          :rebalancing-off="!group.rebalancingEnabled"
          plain
        />
      </span>
    </span>
  </button>
</template>

<style scoped lang="scss">
// Status-Spalte der Tabelle (110 px in PositionsTable), breiter um eigene
// Badge-Texte (T-161) — damit die Symbole im Kopf genau über denen der
// Zeilen stehen.
$status-column: calc(6.875rem + var(--status-badge-extra, 0rem));

.groupheader {
  @include row(0.625rem);
  width: 100%;
  padding: 0.375rem 1.25rem;
  text-align: left;
  @include muted(null);

  &:hover {
    .groupheader__chevron {
      opacity: 1;
    }
    .groupheader__label {
      color: token(--text-primary);
    }
  }

  // Form, Größe und Drehung stehen in `UxCaret` (Fundament) — hier bleibt die
  // Farbe aus dem Gruppenkopf. Gruppen bleiben mindestens so deutlich wie Zeilen.
  &__chevron {
    opacity: 1;
    // `transform` muss mitgeführt werden: Das Kurzschreiben setzt
    // `transition-property` neu und hätte sonst die Drehung aus `UxCaret`
    // gestrichen — der Pfeil sprang um.
    transition:
      opacity 0.15s ease,
      transform 0.15s ease;
  }

  &__dot {
    display: inline-block;
    flex-shrink: 0;
    width: 0.375rem;
    height: 0.375rem;
    border-radius: var(--radius-full);
  }

  &__label {
    min-width: 0;
    flex: 1;
    font-size: 0.6875rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    transition: color 0.15s ease;
  }

  &__count {
    opacity: 0.5;
  }

  &__figures {
    display: grid;
    // Letzte Spalte = Status-Spalte der Tabelle.
    grid-template-columns: 6.5rem $status-column;
    gap: var(--space-2);
    align-items: center;
    margin-left: auto;
    font-size: 0.6875rem;
    opacity: 0.8;

    @include up(sm) {
      grid-template-columns: 6.5rem 6rem $status-column;
    }
    @include up(md) {
      grid-template-columns: 8rem 6.5rem 6rem $status-column;
    }

    > span {
      text-align: right;
    }
  }

  &__value {
    display: none;

    @include up(md) {
      display: block;
    }
  }

  &__actual {
    opacity: 0.6;
  }

  &__delta {
    display: none;
    text-align: right;

    @include up(sm) {
      display: block;
    }

    &--up {
      color: token(--status-ok, 0.7);
    }
    &--down {
      color: token(--status-out, 0.7);
    }
    // Rebalancing aus (T-164): Abweichung gewollt, keine Wertung.
    &--neutral {
      color: token(--text-secondary);
    }
  }

  &__status {
    display: flex;
    justify-content: center;
    // Die Tabellenspalte schließt am Rand ab, der Kopf hat rechts 1,25 rem
    // Innenabstand: um genau diesen Betrag verschieben, ohne zu verbreitern.
    position: relative;
    left: 1.25rem;
  }
}
</style>
