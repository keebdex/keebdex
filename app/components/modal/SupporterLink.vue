<template>
  <div class="space-y-4">
    <UPageCard variant="subtle" :ui="{ container: 'gap-y-1' }">
      <p class="font-medium text-highlighted">
        {{ payment.supporter_name || 'Anonymous' }}
        <span v-if="payment.supporter_email" class="text-muted font-normal">
          · {{ payment.supporter_email }}
        </span>
      </p>
      <p class="text-sm text-toned">
        {{ supporterEventLabel(payment.type) }} ·
        {{ paymentAmount }} · {{ formatDate(payment.paid_at) }}
      </p>
      <p v-if="payment.note" class="text-sm text-muted italic text-pretty">
        “{{ payment.note }}”
      </p>
    </UPageCard>

    <UFormField
      label="Account"
      name="user_id"
      required
      help="Other unmatched payments of the same membership or payer are linked too."
    >
      <USelectMenu
        v-model="selected"
        v-model:search-term="term"
        :items="users"
        :loading="status === 'pending'"
        ignore-filter
        placeholder="Search by email, name, or discord"
        class="w-full"
      />
    </UFormField>

    <UButton
      block
      color="primary"
      :disabled="!selected"
      loading-auto
      @click="onLink"
    >
      Link Payment
    </UButton>
  </div>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'

const props = defineProps<{
  payment: {
    id: number
    type: string
    supporter_name: string | null
    supporter_email: string | null
    note: string | null
    amount: number | null
    currency: string | null
    paid_at: string
  }
}>()

const emit = defineEmits<{ onSuccess: [linked: number] }>()

const toast = useToast()

// Starts from the payer's email, the likeliest match
const term = ref(props.payment.supporter_email || '')
const debouncedTerm = refDebounced(term, 300)
const selected = ref<{ label: string; value: string } | undefined>()

const { data, status } = useFetch<{ data: any[] }>('/api/admin/users', {
  key: `supporter-link-users-${props.payment.id}`,
  query: { term: debouncedTerm, size: 20 },
})

const users = computed(() =>
  (data.value?.data || []).map((user) => ({
    label: [user.full_name, user.email, user.discord]
      .filter(Boolean)
      .join(' · '),
    value: user.id as string,
  })),
)

const paymentAmount = computed(() =>
  props.payment.amount == null
    ? '—'
    : `${Number(props.payment.amount).toFixed(2)} ${props.payment.currency || 'USD'}`,
)

const onLink = async () => {
  if (!selected.value) return

  try {
    const { linked } = await $fetch<{ linked: number }>(
      `/api/admin/supporter-events/${props.payment.id}`,
      { method: 'post', body: { user_id: selected.value.value } },
    )

    toast.add(
      successToast('add', {
        entity: countLabel(linked, 'payment'),
        target: selected.value.label.split(' · ')[0],
      }),
    )
    emit('onSuccess', linked)
  } catch (error) {
    toast.add(errorToast(error, { showOriginalMessage: true }))
  }
}
</script>
