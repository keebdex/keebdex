<template>
  <!-- Private to the owner; lit up once a note is saved -->
  <UModal
    v-model:open="open"
    :title="`Note on ${name}`"
    description="Where it came from, what it cost, anything to remember."
  >
    <UTooltip :text="item.note ? 'Edit Note' : 'Add Note'">
      <UButton
        icon="solar:notebook-line-duotone"
        :color="item.note ? 'primary' : 'neutral'"
        variant="ghost"
        :aria-label="`${item.note ? 'Edit' : 'Add'} note on ${name}`"
      />
    </UTooltip>

    <template #body>
      <CollectionModalItemNoteForm :item="item" @on-success="onSaved" />
    </template>
  </UModal>
</template>

<script setup lang="ts">
/**
 * The owner's Add Note / Edit Note button on a collection card, with the
 * note form in a modal. Emits `saved` so the page reloads the collection.
 */
defineProps<{
  // The item as GET /api/collections/:id sends it to the owner
  item: { id: number; uid: string; collection_id: string; note?: string | null }
  // The item's name, for the title and the button's label
  name: string
}>()

const emit = defineEmits<{ saved: [] }>()

const open = ref(false)

const onSaved = () => {
  open.value = false
  emit('saved')
}
</script>
