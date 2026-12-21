<template>
  <USelectMenu
    v-model="selected"
    v-model:search-term="term"
    :items="items"
    :loading="status === 'pending'"
    :avatar="selected?.avatar"
    ignore-filter
    placeholder="Search by email, name, discord, or link code"
    class="w-full"
  >
    <template #item="{ item }">
      <UUser
        :name="item.label"
        :description="item.description"
        :avatar="item.avatar"
        size="sm"
        class="min-w-0"
        :ui="{ name: 'truncate', description: 'truncate' }"
      />
    </template>
  </USelectMenu>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import type { AdminUserOption } from '~/types/admin'

/**
 * Picks a user for an admin tool, searching `GET /api/admin/users` by email,
 * name, Discord, or Supporter link code as the admin types. Admin-only, like
 * that endpoint.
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

const toItem = (user: AdminUserOption) => ({
  label: user.full_name || user.email,
  description: [user.email, user.discord, user.supporter_link_code]
    .filter(Boolean)
    .join(' · '),
  avatar: userAvatar(user.avatar, user.full_name),
  value: user.id,
  user,
})

const items = computed(() => (data.value?.data || []).map(toItem))

const selected = computed({
  get: () => (model.value ? toItem(model.value) : undefined),
  set: (item) => {
    model.value = item?.user
  },
})
</script>
