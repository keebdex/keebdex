<template>
  <UAlert
    v-if="visible"
    icon="solar:bell-ring-line-duotone"
    color="primary"
    variant="subtle"
    :description="`${prompt.description} ${perkOpenNote('trade_alerts')}`"
    :actions="[
      {
        label: 'Turn On Alerts',
        color: 'primary',
        variant: 'solid',
        loading: saving,
        onClick: turnOn,
      },
      {
        label: 'Notification Settings',
        variant: 'ghost',
        to: '/account/settings/notifications',
      },
    ]"
    :close="{ 'aria-label': 'Hide this suggestion' }"
    @update:open="dismissed = true"
  >
    <template #title>
      <span class="flex flex-wrap items-center gap-2">
        {{ prompt.title }}
        <SharedSupporterPerkBadge perk="trade_alerts" />
      </span>
    </template>
  </UAlert>
</template>

<script setup lang="ts">
// Trade match alerts are off by default: this offers to turn them on where
// they matter, the Trading Hub (both kinds) and the owner's own wishlist or
// for-sale collection (its kind only). Render it for signed-in users only.
const { intent = undefined } = defineProps<{ intent?: 'want' | 'sell' }>()

const toast = useToast()
const userStore = useUserStore()

const PROMPTS = {
  want: {
    keys: ['wishlist_match'],
    title: 'Know When These Caps Go on Sale',
    description:
      'Get a notification when someone lists a cap from your wishlists for sale or trade, even if this collection is private.',
  },
  sell: {
    keys: ['sale_match'],
    title: 'Know When Someone Wants These Caps',
    description:
      'Get a notification when someone adds a cap you have available to a public wishlist, even if this collection is private.',
  },
  all: {
    keys: ['wishlist_match', 'sale_match'],
    title: 'Get Trade Match Alerts',
    description:
      'Get a notification when a cap on your wishlist is listed, or when someone is looking for a cap you are selling.',
  },
}

const prompt = computed(() => PROMPTS[intent ?? 'all'])

// Hidden for good on this device once closed
const dismissed = useCookie<boolean>('trade-alerts-prompt-dismissed', {
  default: () => false,
  maxAge: 60 * 60 * 24 * 365,
})

const { preferences, save } = useNotificationPreferences({
  immediate: !dismissed.value,
})

const saving = ref(false)

// On the Trading Hub, someone who chose one kind already knows about both
const visible = computed(
  () =>
    !!preferences.value &&
    !dismissed.value &&
    userStore.canUsePerk('trade_alerts') &&
    (saving.value || prompt.value.keys.every((key) => !preferences.value![key])),
)

const turnOn = async () => {
  saving.value = true

  const saved = await save(
    Object.fromEntries(prompt.value.keys.map((key) => [key, true])),
  )

  saving.value = false
  if (saved) toast.add(noticeToast('trade_alerts_on'))
}
</script>
