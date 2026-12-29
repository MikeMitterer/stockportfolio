<script setup lang="ts">
/** Warnt, wenn Lebensdaten fehlen oder erreicht sind, und führt in die Einstellungen (T-177). */
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { NAlert, NButton } from 'naive-ui'
import type { LifeIssue } from '@/composables/useLifeSpan'

defineProps<{ issue: LifeIssue }>()

const { t } = useI18n()
const router = useRouter()

function openLifeSettings(): void {
  void router.push({ path: '/settings', query: { tab: 'life' } })
}
</script>

<template>
  <NAlert type="warning" :bordered="false">
    <template v-if="issue.kind === 'missing'">
      {{ t('withdrawal.lifeMissing') }}
      <ul class="life-notice__missing">
        <li v-if="issue.birthDate">{{ t('withdrawal.missingBirthDate') }}</li>
        <li v-if="issue.lifeExpectancy">{{ t('withdrawal.missingLifeExpectancy') }}</li>
      </ul>
    </template>
    <template v-else>
      {{ t('withdrawal.lifeReached', { age: issue.age, expectancy: issue.expectancy }) }}
    </template>
    <div class="life-notice__action">
      <NButton size="small" secondary @click="openLifeSettings">
        {{ t('withdrawal.openSettings') }}
      </NButton>
    </div>
  </NAlert>
</template>

<style scoped lang="scss">
.life-notice {
  &__missing {
    margin: var(--space-1) 0 0;
    padding-left: var(--space-6);
  }

  &__action {
    margin-top: var(--space-2);
  }
}
</style>
