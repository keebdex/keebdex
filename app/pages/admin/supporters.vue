<template>
  <SharedRedirectPage v-if="!isAdmin" to="/account/settings" />

  <UDashboardPanel v-else id="admin-supporters">
    <template #header>
      <UDashboardNavbar title="Supporter Payments" />
    </template>

    <template #body>
      <UPageCard
        variant="subtle"
        class="space-y-4 min-w-0"
        :ui="{ container: 'min-w-0', wrapper: 'min-w-0' }"
      >
        <template #header>
          Payments no account matched yet: no link code or Discord username in
          the note, and a payer email no account signs in with. Link each to
          its account to add its days of perks.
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
            <div class="flex flex-col max-w-56">
              <span class="font-medium text-highlighted truncate">
                {{ row.original.supporter_name || 'Anonymous' }}
              </span>
              <span class="text-muted text-xs truncate">
                {{ row.original.supporter_email }}
              </span>
            </div>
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
              row.original.amount == null
                ? '—'
                : `${Number(row.original.amount).toFixed(2)} ${row.original.currency || 'USD'}`
            }}
          </template>

          <template #note-cell="{ row }">
            <p class="text-muted max-w-64 truncate">
              {{ row.original.note }}
            </p>
          </template>

          <template #action-cell="{ row }">
            <UButton
              label="Link"
              size="sm"
              icon="solar:link-round-line-duotone"
              :disabled="!row.original.live_mode"
              @click="openLink(row.original)"
            />
          </template>
        </UTable>

        <UEmpty
          v-else
          icon="solar:hand-money-bold-duotone"
          title="All Payments Matched"
          description="Every payment found its account. New ones that don't will wait here."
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
    </template>
  </UDashboardPanel>
</template>

<script setup>
const { isAdmin } = storeToRefs(useUserStore())

const { page, size, setPage } = usePagination(10)

const { data, status, refresh } = useFetch('/api/admin/supporter-events', {
  key: 'admin-supporter-events',
  query: { page, size },
  default: () => ({ data: [], count: 0 }),
})

const columns = [
  { accessorKey: 'paid_at', header: 'Date' },
  { accessorKey: 'supporter_name', header: 'Payer' },
  { accessorKey: 'type', header: 'Payment' },
  { accessorKey: 'amount', header: 'Amount' },
  { accessorKey: 'note', header: 'Note' },
  { id: 'action' },
]

const linkVisible = ref(false)
const selectedPayment = ref(null)

const openLink = (payment) => {
  selectedPayment.value = payment
  linkVisible.value = true
}

const onLinked = async () => {
  linkVisible.value = false
  await refresh()
}

useSeoMeta({
  title: 'Supporter Payments',
})

definePageMeta({
  middleware: 'admin',
})
</script>
