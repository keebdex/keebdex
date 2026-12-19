<template>
  <div class="space-y-8">
    <UPageHeader
      title="Supporter"
      :description="`Support Keebdex and turn on Supporter perks. ${supporterRateLabel(rate)}, and the days add up.`"
    />

    <UPageCard
      :title="status.title"
      :description="status.description"
      :icon="status.icon"
      variant="subtle"
      orientation="horizontal"
      :ui="{
        container: 'lg:items-center',
        leadingIcon: isSupporterActive ? 'text-supporter' : undefined,
      }"
    >
      <div class="flex flex-wrap gap-2 lg:justify-self-end">
        <UBadge
          v-if="supporter"
          :label="SUPPORTER_BADGE.label"
          :icon="SUPPORTER_BADGE.icon"
          :color="SUPPORTER_BADGE.color"
          variant="subtle"
        />
      </div>
    </UPageCard>

    <section class="space-y-3">
      <UPageFeature
        icon="solar:link-round-line-duotone"
        title="Your Link Code"
        description="Paste it into the note when you support on Buy Me a Coffee or PayPal, so the payment finds your account. Paying with the email you sign in with, or adding your Discord username to the note, works too."
      />

      <UInput
        :model-value="supporterLinkCode || ''"
        readonly
        icon="solar:key-minimalistic-line-duotone"
        class="w-full"
        :ui="{ base: 'font-mono', trailing: 'pe-1' }"
      >
        <template #trailing>
          <UTooltip text="Copy Link Code">
            <UButton
              icon="solar:copy-line-duotone"
              variant="link"
              size="sm"
              aria-label="Copy link code"
              :disabled="!supporterLinkCode"
              @click="copyCode"
            />
          </UTooltip>
        </template>
      </UInput>
    </section>

    <section class="space-y-3">
      <UPageFeature
        icon="solar:hand-heart-line-duotone"
        title="Support Keebdex"
        description="Join the Keeb Spark membership, or give once. PayPal payments are added by hand, so they may take a day to show up."
      />

      <div class="grid gap-2 sm:grid-cols-3">
        <UButton
          v-for="link in supportLinks"
          :key="link.label"
          v-bind="link"
          block
          target="_blank"
          :ui="{ label: 'block' }"
        />
      </div>
    </section>

    <section class="space-y-3">
      <UPageFeature
        icon="solar:bill-list-line-duotone"
        title="Payments"
        description="Every payment we received for your account, and the days of perks it added."
      />

      <UTable
        v-if="payments.length || paymentsStatus === 'pending'"
        :data="payments"
        :columns="columns"
        :loading="paymentsStatus === 'pending'"
        class="min-w-0"
      >
        <template #paid_at-cell="{ row }">
          {{ formatDate(row.original.paid_at) }}
        </template>

        <template #type-cell="{ row }">
          <div class="flex flex-col">
            <span class="font-medium text-highlighted">
              {{ supporterEventLabel(row.original.type) }}
            </span>
            <span class="text-muted text-xs">
              {{
                SUPPORTER_PROVIDER_LABELS[row.original.provider] ||
                row.original.provider
              }}
            </span>
          </div>
        </template>

        <template #amount-cell="{ row }">
          {{ paymentAmount(row.original) }}
        </template>

        <template #credit_days-cell="{ row }">
          <UBadge
            v-if="row.original.credit_days"
            :label="creditDaysLabel(row.original.credit_days)"
            :color="row.original.credit_days > 0 ? 'supporter' : 'error'"
            variant="subtle"
          />
          <span v-else class="text-muted">—</span>
        </template>
      </UTable>

      <UEmpty
        v-else
        icon="solar:hand-money-bold-duotone"
        title="No Payments Yet"
        description="Payments show up here once they are matched to your account."
      />
    </section>
  </div>
</template>

<script setup lang="ts">
useSeoMeta({ title: 'Supporter Settings' })

const userStore = useUserStore()
const { user, supporter, supporterUntil, supporterLinkCode, isSupporterActive } =
  storeToRefs(userStore)

const toast = useToast()

const { data: rateData } = useFetch<SupporterRate>('/api/supporters/settings', {
  key: 'supporter-settings',
})
const rate = computed(() => rateData.value || SUPPORTER_DEFAULT_RATE)

const { data: paymentsData, status: paymentsStatus } = useFetch<any[]>(
  () => `/api/users/${user.value.uid}/supporter-payments`,
  {
    key: 'supporter-payments',
    immediate: !!user.value.uid,
    watch: [() => user.value.uid],
  },
)
const payments = computed(() => paymentsData.value || [])

const status = computed(() => {
  if (supporterUntil.value === 'infinity') {
    return {
      title: 'Lifetime Supporter',
      description: 'Your Supporter perks are on for life. Thank you!',
      icon: 'solar:hearts-bold-duotone',
    }
  }

  if (isSupporterActive.value) {
    return {
      title: 'Supporter Perks Are On',
      description: `Your perks are on until ${supporterUntilLabel(supporterUntil.value)}. Every new payment adds more days.`,
      icon: 'solar:hearts-bold-duotone',
    }
  }

  if (supporterUntil.value) {
    return {
      title: 'Supporter Perks Ended',
      description: `Your perks ended on ${supporterUntilLabel(supporterUntil.value)}. Support again to turn them back on; nothing you saved was lost.`,
      icon: 'solar:heart-broken-line-duotone',
    }
  }

  return {
    title: 'No Supporter Perks Yet',
    description: 'Support Keebdex to turn on Supporter perks.',
    icon: 'solar:heart-line-duotone',
  }
})

const supportLinks = [
  {
    label: 'Join Keeb Spark',
    icon: 'simple-icons:buymeacoffee',
    to: SUPPORT_LINKS.membership,
    color: 'supporter' as const,
    variant: 'solid' as const,
  },
  {
    label: 'Buy a Coffee',
    icon: 'simple-icons:buymeacoffee',
    to: SUPPORT_LINKS.coffee,
  },
  {
    label: 'PayPal',
    icon: 'simple-icons:paypal',
    to: SUPPORT_LINKS.paypal,
  },
]

const columns = [
  { accessorKey: 'paid_at', header: 'Date' },
  { accessorKey: 'type', header: 'Payment' },
  { accessorKey: 'amount', header: 'Amount' },
  { accessorKey: 'credit_days', header: 'Perks' },
]

const paymentAmount = (payment: { amount: number | null; currency: string | null }) =>
  payment.amount == null
    ? '—'
    : `${Number(payment.amount).toFixed(2)} ${payment.currency || 'USD'}`

const copyCode = async () => {
  if (!supporterLinkCode.value) return

  try {
    await navigator.clipboard.writeText(supporterLinkCode.value)
    toast.add(noticeToast('copied'))
  } catch (error) {
    toast.add(errorToast(error))
  }
}
</script>
