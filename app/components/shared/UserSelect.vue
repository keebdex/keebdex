<template>
  <USelectMenu
    v-model="selected"
    v-model:search-term="term"
    :items="items"
    :loading="status === 'pending'"
    ignore-filter
    placeholder="Search by email, name, or discord"
    class="w-full"
  />
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import type { AdminUserOption } from '~/types/admin'

/**
 * Picks a user for an admin tool, searching `GET /api/admin/users` by email,
 * name, or Discord as the admin types. Admin-only, like that endpoint.
 */

const props = defineProps<{
  // The search the menu opens with, e.g. a payer's email
  initialTerm?: string | null
}>()

const model = defineModel<AdminUserOption | undefined>()

const term = ref(props.initialTerm || '')
const debouncedTerm = refDebounced(term, 300)

const { data, status } = useFetch<{ data: AdminUserOption[] }>(
  '/api/admin/users',
  {
    key: `user-select-${useId()}`,
    query: { term: debouncedTerm, size: 20 },
  },
)

const userLabel = (user: AdminUserOption) =>
  [user.full_name, user.email, user.discord].filter(Boolean).join(' · ')

const items = computed(() =>
  (data.value?.data || []).map((user) => ({
    label: userLabel(user),
    value: user.id,
    user,
  })),
)

const selected = computed({
  get: () =>
    model.value
      ? { label: userLabel(model.value), value: model.value.id, user: model.value }
      : undefined,
  set: (item) => {
    model.value = item?.user
  },
})
</script>
