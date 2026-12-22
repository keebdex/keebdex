<template>
  <div>
    <UPageGrid v-if="status === 'pending' && !trades.length">
      <div
        v-for="index in 6"
        :key="index"
        class="flex flex-col gap-4 rounded-lg p-4 ring ring-default"
      >
        <div class="grid grid-cols-3 gap-1.5">
          <USkeleton
            v-for="cell in 6"
            :key="cell"
            class="aspect-square rounded-md"
          />
        </div>
        <USkeleton class="h-5 w-48" />
        <USkeleton class="h-4 w-64 max-w-full" />
      </div>
    </UPageGrid>

    <UEmpty
      v-else-if="!trades.length"
      icon="solar:shop-bold-duotone"
      title="No Listings Yet"
      :description="emptyDescription"
      :actions="[
        {
          label: 'Go to My Collection',
          icon: 'solar:arrow-right-linear',
          to: '/collection',
          ui: { label: 'block' },
        },
      ]"
    />

    <UPageGrid v-else>
      <ArtisanTradeSlideover
        v-for="trade in trades"
        :key="trade.id"
        :trade="trade"
      >
        <ArtisanTradeCard :trade="trade" />
      </ArtisanTradeSlideover>
    </UPageGrid>

    <UPagination
      v-if="total > size"
      :page="page"
      :items-per-page="size"
      :total="total"
      class="border-t border-default pt-4 mt-6"
      :ui="{
        list: 'justify-center',
      }"
      @update:page="setPage"
    />
  </div>
</template>

<script setup>
const { intent } = defineProps({
  // 'want', 'sell', or 'all'
  intent: {
    type: String,
    default: 'all',
  },
})

const { authenticated } = storeToRefs(useUserStore())

const { page, size, setPage } = usePagination(20)

const { data, status } = await useAsyncData(
  // Signing in refetches, since contacts come only with a session
  () =>
    `marketplace-${intent}-${page.value}-${authenticated.value ? 'user' : 'guest'}`,
  () =>
    $fetch('/api/marketplace', {
      query: {
        page: page.value,
        size,
        intent: intent === 'all' ? undefined : intent,
      },
    }),
)

const trades = computed(() => data.value?.data || [])
const total = computed(() => data.value?.total || 0)

const emptyDescription = computed(() => {
  if (intent === 'want') return 'Nobody is looking for caps right now.'
  if (intent === 'sell') return 'Nobody is selling caps right now.'
  return 'Make a Wishlist or For Sale or Trade collection public to be the first.'
})
</script>
