<template>
  <UForm
    :schema="collectionItemNoteBodySchema"
    :state="state"
    class="space-y-4"
    @submit="onSubmit"
  >
    <UFormField
      name="note"
      help="Only you can see this, even when the collection is public."
    >
      <UTextarea
        v-model="state.note"
        :rows="5"
        :maxlength="COLLECTION_ITEM_NOTE_MAX"
        autoresize
        autofocus
        placeholder="e.g. Bought from @maker on Discord, $120 shipped, March 2025"
        class="w-full"
      />
    </UFormField>

    <UButton block color="primary" type="submit" loading-auto>
      Save Note
    </UButton>
  </UForm>
</template>

<script setup lang="ts">
import {
  COLLECTION_ITEM_NOTE_MAX,
  collectionItemNoteBodySchema,
} from '~/utils/schemas/collection'

/**
 * The private note on one of the owner's collection items: where it came
 * from, what it cost, anything to remember. Saving a blank note clears it.
 */
const props = defineProps<{
  // The item as GET /api/collections/:id sends it to the owner
  item: { id: number; uid: string; collection_id: string; note?: string | null }
}>()

const emit = defineEmits<{ onSuccess: [note: string | null] }>()

const toast = useToast()

const state = reactive({ note: props.item.note || '' })

const onSubmit = async () => {
  const { id, uid, collection_id } = props.item

  try {
    const { note } = await $fetch<{ note: string | null }>(
      `/api/users/${uid}/collections/${collection_id}/items/${id}/note`,
      { method: 'put', body: { note: state.note } },
    )

    toast.add(successToast(note ? 'update' : 'delete', { entity: 'Note' }))
    emit('onSuccess', note)
  } catch (error) {
    toast.add(errorToast(error))
  }
}
</script>
