<template>
  <div v-if="submitters.length" class="flex items-center gap-1.5">
    <UUser
      :name="nameOf(submitters[0])"
      :avatar="userAvatar(submitters[0]?.avatar, submitters[0]?.name)"
      size="xs"
      class="min-w-0 max-w-40"
      :ui="{ wrapper: 'min-w-0', name: 'truncate font-normal' }"
    />
    <UTooltip
      v-if="submitters.length > 1"
      :text="submitters.slice(1).map(nameOf).join(', ')"
    >
      <UBadge :label="`+${submitters.length - 1}`" size="sm" />
    </UTooltip>
  </div>
  <span v-else>-</span>
</template>

<script setup lang="ts">
// Submitter column of the review tables (staff only): who sent the row, or,
// for a keyset or keyboard, everyone who sent one of the rows under it.
// Records added by a sync have no submitter.
type Submitter = { id: string; name: string | null; avatar: string | null }

const props = defineProps<{ rows: { submitter?: Submitter | null }[] }>()

const submitters = computed(() => [
  ...new Map(
    props.rows.flatMap(({ submitter }) =>
      submitter ? [[submitter.id, submitter] as const] : [],
    ),
  ).values(),
])

const nameOf = (submitter?: Submitter) => submitter?.name || 'Unknown'
</script>
