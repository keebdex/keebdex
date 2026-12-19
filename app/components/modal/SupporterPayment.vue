<template>
  <UForm
    :schema="supporterPaymentBodySchema"
    :state="form"
    class="space-y-4"
    @submit="onSubmit"
  >
    <p class="text-sm text-muted text-pretty">
      For payments with no webhook, such as PayPal or donations made before
      payments were tracked. {{ supporterRateLabel(rate) }}, added after the
      user's current perks.
    </p>

    <!-- Opened from a user, it records for them; otherwise the admin picks -->
    <UFormField v-if="!user" label="Account" name="user_id" required>
      <SharedUserSelect v-model="picked" />
    </UFormField>

    <UFormField label="Paid With" name="provider" required>
      <USelect
        v-model="form.provider"
        :items="providerOptions"
        class="w-full"
      />
    </UFormField>

    <div class="grid gap-4 sm:grid-cols-[1fr_7rem]">
      <UFormField label="Amount" name="amount" required>
        <UInputNumber
          v-model="form.amount"
          :min="0.01"
          :step="0.01"
          :format-options="{ minimumFractionDigits: 0, maximumFractionDigits: 2 }"
          class="w-full"
        />
      </UFormField>

      <UFormField label="Currency" name="currency" required>
        <UInput v-model="form.currency" maxlength="3" class="w-full" />
      </UFormField>
    </div>

    <UFormField
      label="Paid On"
      name="paid_at"
      help="Only for the record: days always start from today or the end of the current perks."
    >
      <UPopover>
        <UButton
          icon="solar:calendar-line-duotone"
          variant="outline"
          class="w-full"
        >
          {{ formatDate(paidOn.toDate(timeZone)) }}
        </UButton>

        <template #content>
          <UCalendar v-model="paidOn" :max-value="today(timeZone)" />
        </template>
      </UPopover>
    </UFormField>

    <UFormField label="Note" name="note">
      <UTextarea
        v-model="form.note"
        :rows="2"
        autoresize
        placeholder="e.g. PayPal transaction id"
        class="w-full"
      />
    </UFormField>

    <UButton
      type="submit"
      block
      color="primary"
      :disabled="!account"
      loading-auto
    >
      Add Payment
    </UButton>
  </UForm>
</template>

<script setup lang="ts">
import {
  type CalendarDate,
  getLocalTimeZone,
  today,
} from '@internationalized/date'
import {
  type SupporterPaymentBody,
  supporterPaymentBodySchema,
} from '~/utils/schemas/supporter'
import type { AdminUserOption } from '~/types/admin'

const props = defineProps<{
  // The account to record for; without it the form asks for one
  user?: Pick<AdminUserOption, 'id' | 'full_name' | 'email'> | null
}>()

const emit = defineEmits<{
  onSuccess: [user: { supporter: boolean; supporter_until: string | null }]
}>()

const toast = useToast()

const picked = ref<AdminUserOption>()
const account = computed(() => props.user || picked.value)

const { data: rateData } = useFetch<SupporterRate>('/api/supporters/settings', {
  key: 'supporter-settings',
  lazy: true,
})
const rate = computed(() => rateData.value || SUPPORTER_DEFAULT_RATE)

const providerOptions = (['paypal', 'buymeacoffee', 'manual'] as const).map(
  (value) => ({ label: SUPPORTER_PROVIDER_LABELS[value], value }),
)

const timeZone = getLocalTimeZone()

// Kept out of the reactive form, like the announcement form's dates
const paidOn = shallowRef<CalendarDate>(today(timeZone))

const form = reactive<Partial<SupporterPaymentBody>>({
  provider: 'paypal',
  amount: SUPPORTER_DEFAULT_RATE.usd_per_month,
  currency: 'USD',
  note: '',
})

const onSubmit = async () => {
  const user = account.value
  if (!user) return

  try {
    const saved = await $fetch<{
      supporter: boolean
      supporter_until: string | null
    }>(`/api/admin/users/${user.id}/payments`, {
      method: 'post',
      body: { ...form, paid_at: paidOn.value.toString() },
    })

    toast.add(
      successToast('add', {
        entity: 'Payment',
        target: user.full_name || user.email,
      }),
    )
    emit('onSuccess', saved)
  } catch (error) {
    toast.add(errorToast(error, { showOriginalMessage: true }))
  }
}
</script>
