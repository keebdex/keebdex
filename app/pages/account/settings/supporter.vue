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
      <UBadge
        v-if="supporter"
        :label="SUPPORTER_BADGE.label"
        :icon="SUPPORTER_BADGE.icon"
        :color="SUPPORTER_BADGE.color"
        variant="subtle"
        class="w-fit lg:justify-self-end"
      />
    </UPageCard>

    <section class="space-y-3">
      <UPageFeature
        icon="solar:link-round-line-duotone"
        title="Your Link Code"
        description="Paste it into the note when you support on Buy Me a Coffee or PayPal, so your support finds your account. Supporting with the email you sign in with, or adding your Discord username to the note, works too."
      />

      <SupporterLinkCodeInput />
    </section>

    <section class="space-y-3">
      <UPageFeature
        icon="solar:hand-heart-line-duotone"
        title="Support Keebdex"
        description="Join the Keeb Spark membership, or give once. Support through PayPal is added by hand, so it may take a day to show up."
      />

      <div class="grid gap-2 sm:grid-cols-3">
        <UButton
          v-for="button in SUPPORT_BUTTONS"
          :key="button.label"
          v-bind="button"
          block
          :ui="{ label: 'block' }"
        />
      </div>
    </section>

    <section class="space-y-3">
      <UPageFeature
        icon="solar:bill-list-line-duotone"
        title="Your Support"
        description="Every time you supported Keebdex, and the days of perks each one added."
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
              {{ supporterProviderLabel(row.original.provider) }}
            </span>
          </div>
        </template>

        <template #amount-cell="{ row }">
          {{ paymentAmountLabel(row.original.amount, row.original.currency) }}
        </template>

        <template #credit_days-cell="{ row }">
          <SupporterCreditDaysBadge :days="row.original.credit_days" />
        </template>
      </UTable>

      <UEmpty
        v-else
        icon="solar:hand-heart-bold-duotone"
        title="Nothing Here Yet"
        description="Your support shows up here once it is matched to your account."
      />
    </section>
  </div>
</template>

<script setup lang="ts">
useSeoMeta({ title: 'Supporter Settings' })

const { user, supporter, supporterUntil, isSupporterActive } = storeToRefs(
  useUserStore(),
)

const { rate } = useSupporterRate()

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
      description: `Your perks are on until ${supporterUntilLabel(supporterUntil.value)}. Supporting again adds more days.`,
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

const columns = [
  { accessorKey: 'paid_at', header: 'Date' },
  { accessorKey: 'type', header: 'Support' },
  { accessorKey: 'amount', header: 'Amount' },
  { accessorKey: 'credit_days', header: 'Perks' },
]
</script>
