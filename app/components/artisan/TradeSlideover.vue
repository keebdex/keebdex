<template>
  <USlideover
    v-model:open="open"
    :title="trade.name"
    :description="description"
    :ui="{
      // Nuxt UI sets the width as sm:max-w-md, so override it at sm too
      content: 'sm:max-w-4xl',
    }"
    @after:leave="emit('closed')"
  >
    <template v-if="$slots.default" #default>
      <slot />
    </template>

    <template #body>
      <div v-if="trade.message" class="text-muted whitespace-pre-line mb-4">
        {{ trade.message }}
      </div>

      <UPageGrid class="grid !grid-cols-2 md:!grid-cols-3 xl:!grid-cols-4 gap-4">
        <ArtisanTradeItemCard
          v-for="item in trade.items"
          :key="item.id"
          :item="item"
          :buying="buying"
          :to="`/artisan/maker/${item.artisan.maker_id}/${item.artisan.sculpt_id}?cid=${item.artisan.colorway_id}`"
        />
      </UPageGrid>
    </template>

    <template #footer>
      <div class="flex flex-col sm:flex-row gap-2 w-full">
        <UButton
          label="View Collection"
          icon="solar:link-square-line-duotone"
          :to="`/collection/artisan/${trade.id}`"
          class="justify-center sm:flex-1"
          :ui="{ label: 'block' }"
        />
        <!-- Contacts are for signed-in collectors only; the API leaves
             them out for everyone else -->
        <UButton
          v-if="!authenticated"
          label="Sign In to Contact"
          icon="solar:login-2-line-duotone"
          color="primary"
          class="justify-center sm:flex-1"
          :ui="{ label: 'block' }"
          @click="signInOpen = true"
        />
        <UButton
          v-else-if="trade.contact"
          :label="`Copy Discord: ${trade.contact}`"
          icon="simple-icons:discord"
          color="info"
          class="justify-center sm:flex-1"
          :ui="{ label: 'block truncate' }"
          @click="copyDiscord"
        />
      </div>
    </template>
  </USlideover>

  <SharedSignInModal v-model:open="signInOpen" />
</template>

<script setup lang="ts">
// A Trading Hub listing in full: its caps, and how to reach the collector.
// The default slot is what opens it.
const { trade } = defineProps<{
  // A collection with its listed items (`GET /api/marketplace`)
  trade: Record<string, any>
}>()

const emit = defineEmits<{ closed: [] }>()

const open = defineModel<boolean>('open', { default: false })

const toast = useToast()

const { authenticated } = storeToRefs(useUserStore())

// The sign-in modal for signed-out visitors who want to reach a collector
const signInOpen = ref(false)

const buying = computed(() => trade.intent === 'want')

const description = computed(() => {
  const reach = authenticated.value
    ? 'Reach out on Discord'
    : 'Sign in to see their Discord and reach out'

  return buying.value
    ? `Caps this collector is looking for. ${reach} if you have one to sell or trade.`
    : `Caps available for sale or trade. ${reach} to make an offer.`
})

const copyDiscord = () => {
  navigator.clipboard.writeText(trade.contact)
  toast.add(noticeToast('copied'))
}
</script>
