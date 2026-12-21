<template>
  <SharedRedirectPage v-if="!isAdmin" to="/account/settings" />

  <UDashboardPanel v-else id="admin-supporters">
    <template #header>
      <UDashboardNavbar title="Supporter Payments">
        <template #right>
          <UButton
            label="Add Payment"
            icon="solar:add-circle-line-duotone"
            color="primary"
            @click="paymentVisible = true"
          />
        </template>
      </UDashboardNavbar>

      <UDashboardToolbar>
        <template #left>
          <UTabs
            v-model="view"
            :items="viewItems"
            :content="false"
            size="xs"
            aria-label="Show"
          />
        </template>
      </UDashboardToolbar>
    </template>

    <template #body>
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <UPageCard
          v-for="stat in statCards"
          :key="stat.label"
          variant="subtle"
          :icon="stat.icon"
          :title="stat.value"
          :description="stat.label"
          :ui="{
            title: 'font-mono text-xl tabular-nums text-pretty',
            description: 'text-pretty',
          }"
        />
      </div>

      <UPageCard
        variant="subtle"
        class="space-y-4 min-w-0"
        :ui="{ container: 'min-w-0', wrapper: 'min-w-0' }"
      >
        <template #header>
          <template v-if="view === 'unmatched'">
            Payments no account matched yet: no link code or Discord username
            in the note, and a payer email no account signs in with. Link each
            to its account to add its days of perks.
          </template>
          <template v-else>
            Every payment, matched or not, with the account it went to and the
            days of perks it added.
          </template>
        </template>

        <UTable
          v-if="data.data.length || status === 'pending'"
          sticky
          :loading="status === 'pending'"
          :data="data.data"
          :columns="columns"
          class="min-w-0 max-w-full"
        >
          <template #paid_at-cell="{ row }">
            {{ formatDate(row.original.paid_at) }}
          </template>

          <template #supporter_name-cell="{ row }">
            <!-- Every payment leads with where it came from; one added by hand
                 has no payer, so it names the channel, with the admin's note
                 on hover -->
            <UTooltip
              v-if="isManual(row.original)"
              :text="row.original.note"
              :disabled="!row.original.note"
            >
              <UUser
                :name="supporterProviderLabel(row.original.provider)"
                :avatar="supporterProviderAvatar(row.original.provider)"
                size="sm"
                class="max-w-56"
                :ui="{ name: 'flex items-center gap-1.5' }"
              >
                <template #name>
                  <span class="truncate">
                    {{ supporterProviderLabel(row.original.provider) }}
                  </span>
                  <UBadge label="Manual" size="sm" variant="subtle" />
                </template>
              </UUser>
            </UTooltip>

            <UUser
              v-else
              :name="row.original.supporter_name || 'Anonymous'"
              :description="row.original.supporter_email"
              :avatar="supporterProviderAvatar(row.original.provider)"
              size="sm"
              class="max-w-56"
              :ui="{ name: 'truncate', description: 'truncate' }"
            />
          </template>

          <template #type-cell="{ row }">
            <div class="flex flex-wrap items-center gap-1">
              <span>{{ supporterEventLabel(row.original.type) }}</span>
              <UBadge
                v-if="!row.original.live_mode"
                label="Test"
                variant="subtle"
                color="warning"
                size="sm"
              />
            </div>
          </template>

          <template #amount-cell="{ row }">
            {{
              paymentAmountLabel(row.original.amount, row.original.currency)
            }}
          </template>

          <template #user-cell="{ row }">
            <div v-if="row.original.user" class="flex flex-col max-w-56">
              <span class="font-medium text-highlighted truncate">
                {{ row.original.user.full_name || row.original.user.email }}
              </span>
              <span class="text-muted text-xs truncate">
                {{ row.original.user.email }}
              </span>
            </div>
            <span v-else class="text-muted">Unmatched</span>
          </template>

          <template #credit_days-cell="{ row }">
            <SupporterCreditDaysBadge :days="row.original.credit_days" />
          </template>

          <template #note-cell="{ row }">
            <p class="text-muted max-w-64 truncate">
              {{ row.original.note }}
            </p>
          </template>

          <template #action-cell="{ row }">
            <UButton
              v-if="!row.original.user"
              label="Link"
              size="sm"
              icon="solar:link-round-line-duotone"
              :disabled="!row.original.live_mode"
              @click="openLink(row.original)"
            />

            <!-- Only payments added by hand can be corrected -->
            <UTooltip v-else-if="isManual(row.original)" text="Edit Payment">
              <UButton
                icon="solar:pen-line-duotone"
                size="sm"
                variant="ghost"
                aria-label="Edit Payment"
                @click="openEdit(row.original)"
              />
            </UTooltip>
          </template>
        </UTable>

        <UEmpty
          v-else-if="view === 'unmatched'"
          icon="solar:hand-money-bold-duotone"
          title="All Payments Matched"
          description="Every payment found its account. New ones that don't will wait here."
        />

        <UEmpty
          v-else
          icon="solar:hand-money-bold-duotone"
          title="No Payments Yet"
          description="Payments from Buy Me a Coffee, and the ones you add, show up here."
        />

        <div
          v-if="data.count > size"
          class="border-t border-default pt-4 mt-auto px-4 flex justify-center sm:justify-end"
        >
          <UPagination
            :page="page"
            :items-per-page="size"
            :total="data.count"
            @update:page="setPage"
          />
        </div>
      </UPageCard>

      <UModal v-model:open="linkVisible" title="Link Payment to Account">
        <template #body>
          <ModalSupporterLink
            v-if="selectedPayment"
            :payment="selectedPayment"
            @on-success="onLinked"
          />
        </template>
      </UModal>

      <UModal v-model:open="paymentVisible" title="Add Supporter Payment">
        <template #body>
          <ModalSupporterPayment @on-success="onPaymentAdded" />
        </template>
      </UModal>

      <UModal v-model:open="editVisible" title="Edit Supporter Payment">
        <template #body>
          <ModalSupporterPayment
            v-if="editingPayment"
            :payment="editingPayment"
            @on-success="onPaymentEdited"
          />
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>

<script setup>
const { isAdmin } = storeToRefs(useUserStore())

const route = useRoute()
const router = useRouter()

const { page, size, setPage } = usePagination(10)

const viewItems = [
  { label: 'All', value: 'all' },
  { label: 'Unmatched', value: 'unmatched' },
]

// Kept in the URL like the page (All by default); switching starts from the
// first page
const view = computed({
  get: () => (route.query.view === 'unmatched' ? 'unmatched' : 'all'),
  set: (value) =>
    router.replace({
      path: route.path,
      query: {
        ...route.query,
        view: value === 'unmatched' ? 'unmatched' : undefined,
        page: undefined,
      },
    }),
})

const { data: stats, refresh: refreshStats } = useFetch(
  '/api/admin/supporter-events/stats',
  {
    key: 'admin-supporter-stats',
    default: () => ({ total: {}, month: {}, supporters: 0, unmatched: 0 }),
  },
)

// "120.00 USD", or one per currency: payments are never converted
const amountsLabel = (amounts) => {
  const entries = Object.entries(amounts).filter(([, amount]) => amount)
  return entries.length
    ? entries
        .map(([currency, amount]) => paymentAmountLabel(amount, currency))
        .join(' · ')
    : paymentAmountLabel(0, 'USD')
}

const statCards = computed(() => [
  {
    label: 'Received in total',
    value: amountsLabel(stats.value.total),
    icon: 'solar:hand-money-line-duotone',
  },
  {
    label: 'Received this month',
    value: amountsLabel(stats.value.month),
    icon: 'solar:calendar-line-duotone',
  },
  {
    label: 'Supporters who donated',
    value: formatNumber(stats.value.supporters),
    icon: 'solar:heart-line-duotone',
  },
  {
    label: 'Payments waiting for an account',
    value: formatNumber(stats.value.unmatched),
    icon: 'solar:unlink-line-duotone',
  },
])

const { data, status, refresh } = useFetch('/api/admin/supporter-events', {
  key: 'admin-supporter-events',
  query: { page, size, view },
  default: () => ({ data: [], count: 0 }),
})

// All payments add the account and the perks; unmatched ones, the note that
// helps find the account
const columns = computed(() => {
  const all = view.value === 'all'

  return [
    { accessorKey: 'paid_at', header: 'Date' },
    { accessorKey: 'supporter_name', header: 'From' },
    ...(all ? [{ accessorKey: 'user', header: 'Account' }] : []),
    { accessorKey: 'type', header: 'Payment' },
    { accessorKey: 'amount', header: 'Amount' },
    all
      ? { accessorKey: 'credit_days', header: 'Perks' }
      : { accessorKey: 'note', header: 'Note' },
    { id: 'action' },
  ]
})

// Payments an admin added by hand have no webhook payload, so no payer
const isManual = (payment) => !payment.webhook_type

const linkVisible = ref(false)
const selectedPayment = ref(null)

const openLink = (payment) => {
  selectedPayment.value = payment
  linkVisible.value = true
}

const paymentVisible = ref(false)

// A payment added here is already matched, so the All tab shows it
const onPaymentAdded = async () => {
  paymentVisible.value = false
  refreshStats()
  if (view.value === 'all') await refresh()
  else view.value = 'all'
}

const editVisible = ref(false)
const editingPayment = ref(null)

const openEdit = (payment) => {
  editingPayment.value = payment
  editVisible.value = true
}

const onPaymentEdited = async () => {
  editVisible.value = false
  await Promise.all([refresh(), refreshStats()])
}

const onLinked = async () => {
  linkVisible.value = false
  await Promise.all([refresh(), refreshStats()])
}

useSeoMeta({
  title: 'Supporter Payments',
})

definePageMeta({
  middleware: 'admin',
})
</script>
