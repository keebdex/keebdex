<template>
  <UAlert
    v-if="visible"
    icon="solar:bell-bing-line-duotone"
    color="primary"
    variant="subtle"
    :description="`${description} ${perkOpenNote('trade_alerts')}`"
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
        {{ title }}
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
const { preferences, save } = useNotificationPreferences()

const KEYS = { want: ['wishlist_match'], sell: ['sale_match'] }

const keys = computed(() =>
  intent ? KEYS[intent] : [...KEYS.want, ...KEYS.sell],
)

// Hidden for good on this device once closed
const dismissed = useCookie<boolean>('trade-alerts-prompt-dismissed', {
  default: () => false,
  maxAge: 60 * 60 * 24 * 365,
})

const saving = ref(false)

// On the Trading Hub, someone who chose one kind already knows about both
const visible = computed(
  () =>
    !!preferences.value &&
    !dismissed.value &&
    userStore.canUsePerk('trade_alerts') &&
    (saving.value || keys.value.every((key) => !preferences.value![key])),
)

const title = computed(() => {
  if (intent === 'want') return 'Know When These Caps Go on Sale'
  if (intent === 'sell') return 'Know When Someone Wants These Caps'
  return 'Get Trade Match Alerts'
})

const description = computed(() => {
  if (intent === 'want')
    return 'Get a notification when someone lists a cap from your wishlists for sale or trade, even if this collection is private.'
  if (intent === 'sell')
    return 'Get a notification when someone adds a cap you have available to a public wishlist, even if this collection is private.'
  return 'Get a notification when a cap on your wishlist is listed, or when someone is looking for a cap you are selling.'
})

const turnOn = async () => {
  saving.value = true

  const saved = await save(
    Object.fromEntries(keys.value.map((key) => [key, true])),
  )

  saving.value = false
  if (saved) toast.add(noticeToast('trade_alerts_on'))
}
</script>
