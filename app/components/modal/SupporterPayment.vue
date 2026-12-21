<template>
  <UForm
    :schema="supporterPaymentBodySchema"
    :state="form"
    class="space-y-4"
    @submit="onSubmit"
  >
    <p v-if="payment" class="text-sm text-muted text-pretty">
      Fix a payment you added by hand. A new amount earns its days at today's
      rate, and the days move to the right account. No one is notified.
    </p>
    <p v-else class="text-sm text-muted text-pretty">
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
      :help="
        payment
          ? 'Only for the record: changing it moves no days.'
          : 'Only for the record: days always start from today or the end of the current perks.'
      "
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
      {{ payment ? 'Save Changes' : 'Add Payment' }}
    </UButton>
  </UForm>
</template>

<script setup lang="ts">
import {
  type CalendarDate,
  fromDate,
  getLocalTimeZone,
  toCalendarDate,
  today,
} from '@internationalized/date'
import {
  SUPPORTER_PROVIDERS,
  type SupporterPaymentBody,
  supporterPaymentBodySchema,
} from '~/utils/schemas/supporter'
import type { AdminUserOption } from '~/types/admin'

// A payment added by hand, as GET /api/admin/supporter-events lists it
type ManualPayment = SupporterPaymentBody & {
  id: number
  paid_at: string
  user: Pick<AdminUserOption, 'id' | 'full_name' | 'email'>
}

const props = defineProps<{
  // The account to record for; without it the form asks for one
  user?: Pick<AdminUserOption, 'id' | 'full_name' | 'email'> | null
  // A payment to correct instead of a new one; its account can change too
  payment?: ManualPayment | null
}>()

// A new payment returns the account's perks; a correction returns null
const emit = defineEmits<{
  onSuccess: [user: { supporter: boolean; supporter_until: string | null } | null]
}>()

const toast = useToast()

const picked = ref<AdminUserOption | undefined>(
  props.payment && ({ discord: null, ...props.payment.user } as AdminUserOption),
)
const account = computed(() => props.user || picked.value)

const { rate } = useSupporterRate()

const providerOptions = SUPPORTER_PROVIDERS.map((value) => ({
  label: supporterProviderLabel(value),
  value,
}))

const timeZone = getLocalTimeZone()

// Kept out of the reactive form, like the announcement form's dates
const paidOn = shallowRef<CalendarDate>(
  props.payment
    ? toCalendarDate(fromDate(new Date(props.payment.paid_at), timeZone))
    : today(timeZone),
)

const form = reactive<Partial<SupporterPaymentBody>>(
  props.payment
    ? {
        provider: props.payment.provider,
        amount: props.payment.amount,
        currency: props.payment.currency || 'USD',
        note: props.payment.note || '',
      }
    : {
        provider: 'paypal',
        amount: SUPPORTER_DEFAULT_RATE.usd_per_month,
        currency: 'USD',
        note: '',
      },
)

const onSubmit = async () => {
  const user = account.value
  if (!user) return

  const body = { ...form, paid_at: toISODate(paidOn.value) }

  try {
    if (props.payment) {
      await $fetch(`/api/admin/supporter-events/${props.payment.id}`, {
        method: 'patch',
        body: { ...body, user_id: user.id },
      })

      toast.add(successToast('update', { entity: 'Payment' }))
      emit('onSuccess', null)
      return
    }

    const saved = await $fetch<{
      supporter: boolean
      supporter_until: string | null
    }>(`/api/admin/users/${user.id}/payments`, {
      method: 'post',
      body,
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
