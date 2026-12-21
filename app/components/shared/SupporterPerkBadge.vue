<template>
  <UTooltip :text="tooltip">
    <UBadge
      :label="SUPPORTER_BADGE.label"
      :icon="SUPPORTER_BADGE.icon"
      :color="SUPPORTER_BADGE.color"
      variant="subtle"
      size="sm"
      v-bind="$attrs"
    />
  </UTooltip>
</template>

<script setup lang="ts">
import type { SupporterPerk } from '~/utils/supporters'

// Marks a control as a Supporter perk (SUPPORTER_PERKS); the tooltip says
// whether it is open to everyone, unlocked, or locked for this viewer
const { perk } = defineProps<{ perk: SupporterPerk }>()

// Classes go to the badge, not the tooltip wrapper
defineOptions({ inheritAttrs: false })

const userStore = useUserStore()

const tooltip = computed(() => {
  if (!SUPPORTER_PERKS[perk].gated)
    return 'A Supporter perk, free for everyone for now'

  if (userStore.isSupporterActive)
    return 'A Supporter perk. Thanks for your support!'

  return hasStaffPerks({ role: userStore.role })
    ? 'A Supporter perk, yours as a thank-you for helping run Keebdex'
    : 'A Supporter perk. Support Keebdex to unlock it.'
})
</script>
