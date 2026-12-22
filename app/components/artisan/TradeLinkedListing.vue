<template>
  <ArtisanTradeSlideover
    v-if="trade"
    v-model:open="open"
    :trade="trade"
    @closed="emit('closed')"
  />

  <!-- Taken down or sold since the link was made -->
  <USlideover
    v-else-if="status !== 'pending' && status !== 'idle'"
    v-model:open="open"
    title="No Longer Listed"
    description="This listing is not in the Trading Hub any more."
    @after:leave="emit('closed')"
  >
    <template #body>
      <UEmpty
        icon="solar:shop-bold-duotone"
        title="No Longer Listed"
        description="This collector took the listing down, or its caps are gone."
        :actions="[
          {
            label: 'Back to the Trading Hub',
            ui: { label: 'block' },
            onClick: () => {
              open = false
            },
          },
        ]"
      />
    </template>
  </USlideover>
</template>

<script setup lang="ts">
// The listing named by `?listing=`, open over the Trading Hub; `closed` fires
// once it has slid out. Key it by `listing`, so another link opens afresh.
const { listing } = defineProps<{ listing: string }>()

const emit = defineEmits<{ closed: [] }>()

const { authenticated } = storeToRefs(useUserStore())

const open = ref(true)

const { data, status } = useAsyncData(
  () => `marketplace-listing-${listing}`,
  () => $fetch('/api/marketplace', { query: { listing } }),
  // Contacts come only with a session
  { watch: [authenticated] },
)

const trade = computed(() => data.value?.data[0])
</script>
