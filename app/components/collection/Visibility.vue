<template>
  <!-- Who can see a collection: the button names the current state, and its
       popover changes it at once and holds the public link. Owner only. -->
  <UPopover :content="{ align: 'end' }">
    <UButton
      :icon="published ? PUBLIC_ICON : 'solar:lock-line-duotone'"
      :label="published ? 'Public' : 'Private'"
      :aria-label="`Visibility: ${published ? 'Public' : 'Private'}`"
      :color="published ? 'primary' : undefined"
      trailing-icon="solar:alt-arrow-down-linear"
      :ui="{ label: 'block' }"
    />

    <template #content>
      <div class="w-88 max-w-[calc(100vw-2rem)] space-y-4 p-4">
        <USwitch
          :model-value="published"
          label="Public"
          :description="description"
          :loading="saving"
          class="flex-row-reverse justify-between gap-4"
          :ui="{ wrapper: 'ms-0' }"
          @update:model-value="save"
        />

        <template v-if="published">
          <UFieldGroup class="w-full">
            <UInput
              :model-value="url"
              readonly
              aria-label="Public link"
              class="flex-1"
            />
            <UButton
              label="Copy Link"
              icon="solar:link-line-duotone"
              :ui="{ label: 'block' }"
              @click="copy"
            />
          </UFieldGroup>

          <UButton
            v-if="listable && listedCount"
            label="View in Trading Hub"
            trailing-icon="solar:arrow-right-linear"
            variant="link"
            color="primary"
            class="px-0"
            :ui="{ label: 'block' }"
            :to="`/artisan/marketplace?listing=${collection.id}`"
          />
        </template>
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
const PUBLIC_ICON = 'solar:global-line-duotone'

const { collection } = defineProps<{
  // An artisan collection of the signed-in user, with its items
  collection: Record<string, any>
}>()

const emit = defineEmits<{ updated: [] }>()

const config = useRuntimeConfig()
const toast = useToast()

const saving = ref(false)
// What was just chosen, until the page has reloaded the collection
const chosen = ref<boolean>()

const published = computed(() => chosen.value ?? !!collection.published)

watch(
  () => collection,
  () => {
    chosen.value = undefined
  },
)

const url = computed(
  () => `${config.public.site.homepage}/collection/artisan/${collection.id}`,
)

// Published wishlists and sale lists are in the Trading Hub, as long as they
// have a cap that is still looked for or available
const listable = computed(() => ['want', 'sell'].includes(collection.intent))
const listedCount = computed(
  () => (collection.items || []).filter((item: any) => item.exchange).length,
)

const description = computed(() => {
  if (!listable.value) {
    return published.value
      ? 'Anyone with the link can view it.'
      : 'Only you can see it. Turn on to share it by link.'
  }

  if (!published.value) {
    return 'Only you can see it. Turn on to share it by link and list it in the Trading Hub.'
  }

  return listedCount.value
    ? 'Anyone with the link can view it, and it is listed in the Trading Hub.'
    : `Anyone with the link can view it. It joins the Trading Hub once it has a cap marked ${collection.intent === 'want' ? 'Still Looking' : 'Available'}.`
})

const save = async (value: boolean) => {
  if (saving.value) return

  saving.value = true
  chosen.value = value

  try {
    await $fetch(`/api/users/${collection.uid}/collections/${collection.id}`, {
      method: 'post',
      body: { published: value },
    })
    emit('updated')
  } catch (error) {
    chosen.value = undefined
    toast.add(errorToast(error))
  } finally {
    saving.value = false
  }
}

const copy = async () => {
  await navigator.clipboard.writeText(url.value)
  toast.add(noticeToast('copied'))
}
</script>
