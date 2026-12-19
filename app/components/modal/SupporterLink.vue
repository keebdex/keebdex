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
      <!-- Starts from the payer's email, the likeliest match -->
      <SharedUserSelect
        v-model="selected"
        :initial-term="payment.supporter_email"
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
import type { AdminUserOption } from '~/types/admin'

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

const selected = ref<AdminUserOption>()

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
      { method: 'post', body: { user_id: selected.value.id } },
    )

    toast.add(
      successToast('add', {
        entity: countLabel(linked, 'payment'),
        target: selected.value.full_name || selected.value.email,
      }),
    )
    emit('onSuccess', linked)
  } catch (error) {
    toast.add(errorToast(error, { showOriginalMessage: true }))
  }
}
</script>
