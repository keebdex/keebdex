<template>
  <SharedRedirectPage v-if="!isAdmin" to="/account/settings" />

  <UDashboardPanel v-else id="account-users">
    <template #header>
      <UDashboardNavbar title="User Management" />
    </template>

    <template #body>
      <UPageCard
        variant="subtle"
        class="space-y-4 min-w-0"
        :ui="{ container: 'min-w-0', wrapper: 'min-w-0' }"
      >
        <div
          class="flex flex-col gap-2 px-4 py-3.5 border-b border-accented sm:flex-row sm:items-center"
        >
          <UInput
            v-model="term"
            icon="solar:magnifier-line-duotone"
            placeholder="Search by email, name, discord, or link code"
            class="min-w-0 w-full sm:flex-1"
          />

          <USelect
            v-model="role"
            :items="filterOptions"
            class="w-full sm:w-44"
          />
        </div>

        <template #header>
          Manage roles, assignments, Supporter badges, and Supporter perks for
          platform users.
        </template>

        <UTable
          sticky
          :loading="status === 'pending'"
          :data="data.data"
          :columns="columns"
          class="min-w-0 max-w-full"
        >
          <template #full_name-cell="{ row }">
            <div class="font-medium truncate max-w-48">
              {{ row.original.full_name }}
            </div>
          </template>

          <template #email-cell="{ row }">
            <div class="font-medium truncate max-w-48">
              {{ row.original.email }}
            </div>
          </template>

          <template #role-cell="{ row }">
            <div class="flex flex-wrap items-center gap-1">
              <UBadge
                v-if="row.original.role"
                :label="getRoleLabel(row.original.role)"
                variant="subtle"
                :color="roleMap[row.original.role]?.color"
                :icon="roleMap[row.original.role]?.icon"
              />
              <UBadge
                v-if="row.original.supporter"
                :label="SUPPORTER_BADGE.label"
                variant="subtle"
                :color="SUPPORTER_BADGE.color"
                :icon="SUPPORTER_BADGE.icon"
              />
              <UTooltip
                v-if="row.original.supporter_until"
                :text="
                  isSupporterActive(row.original)
                    ? 'Supporter perks are on'
                    : 'Supporter perks ended'
                "
              >
                <UBadge
                  :label="supporterUntilLabel(row.original.supporter_until)"
                  variant="outline"
                  :color="
                    isSupporterActive(row.original) ? 'supporter' : undefined
                  "
                  icon="solar:calendar-line-duotone"
                />
              </UTooltip>
            </div>
          </template>

          <template #assignments-cell="{ row }">
            <div class="flex flex-wrap items-center gap-1 max-w-72">
              <UBadge
                v-for="assignment in getVisibleAssignments(
                  row.original.assignments,
                )"
                :key="assignment"
                :label="assignment"
                :avatar="{
                  src: logoUrl(assignment),
                  ui: {
                    root: 'rounded-none bg-transparent',
                    image: 'dark:invert',
                  },
                }"
                variant="subtle"
              />

              <UBadge
                v-if="getOverflowCount(row.original.assignments) > 0"
                :label="`+${getOverflowCount(row.original.assignments)}`"
                variant="soft"
              />
            </div>
          </template>

          <template #action-cell="{ row }">
            <UButton
              label="Edit"
              size="sm"
              icon="solar:pen-new-square-line-duotone"
              @click="openEditor(row.original)"
            />
          </template>
        </UTable>

        <div
          class="border-t border-default pt-4 mt-auto px-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p class="text-toned text-sm text-center sm:text-left">
            Showing {{ paginationMeta.from }} to {{ paginationMeta.to }} of
            <span class="font-semibold text-highlighted">{{
              paginationMeta.total
            }}</span>
          </p>

          <UPagination
            v-if="data.count > size"
            :page="page"
            :items-per-page="size"
            :total="data.count"
            :ui="{
              list: 'flex-wrap justify-center sm:justify-end',
            }"
            @update:page="setPage"
          />
        </div>
      </UPageCard>

      <UModal v-model:open="editVisible" title="Edit User Access">
        <template #body>
          <UForm :state="form" class="space-y-4" @submit="onSubmit">
            <UFormField label="Email">
              <UInput
                :model-value="selectedUser?.email"
                disabled
                class="w-full"
              />
            </UFormField>

            <UFormField label="Role" name="role">
              <USelectMenu
                v-model="form.role"
                :items="roleOptions"
                value-key="value"
                label-key="label"
                clear
                placeholder="Select a role"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Assignments"
              name="assignments"
              help="Press Enter to add multiple assignments."
            >
              <UInputTags
                v-model="form.assignments"
                placeholder="Type assignment and press Enter"
                class="w-full"
              />
            </UFormField>

            <UFormField name="supporter">
              <USwitch
                v-model="form.supporter"
                label="Supporter"
                description="Shows the Supporter badge for donating to Keebdex, alongside any role."
              />
            </UFormField>

            <UFormField
              label="Supporter Perks"
              name="supporter_until"
              :help="perksHelp"
            >
              <UFieldGroup class="w-full">
                <UPopover>
                  <UButton
                    icon="solar:calendar-line-duotone"
                    variant="outline"
                    class="flex-1"
                  >
                    {{
                      form.supporterUntil
                        ? supporterUntilLabel(form.supporterUntil)
                        : 'No perks'
                    }}
                  </UButton>

                  <template #content>
                    <UCalendar
                      :model-value="perksDay"
                      @update:model-value="onPerksDay"
                    />
                  </template>
                </UPopover>

                <UButton
                  label="Lifetime"
                  variant="outline"
                  :color="
                    form.supporterUntil === 'infinity' ? 'supporter' : undefined
                  "
                  :ui="{ label: 'block' }"
                  @click="form.supporterUntil = 'infinity'"
                />

                <UButton
                  v-if="form.supporterUntil"
                  icon="solar:close-line-duotone"
                  variant="outline"
                  aria-label="Clear Supporter perks"
                  @click="form.supporterUntil = null"
                />
              </UFieldGroup>

              <div class="flex flex-wrap gap-2 mt-2">
                <UButton
                  v-for="months in PERK_MONTH_STEPS"
                  :key="months"
                  :label="`+${countLabel(months, 'month')}`"
                  size="xs"
                  variant="outline"
                  :disabled="form.supporterUntil === 'infinity'"
                  :ui="{ label: 'block' }"
                  @click="addPerkMonths(months)"
                />

                <UButton
                  v-if="perksEdited"
                  label="Reset"
                  icon="solar:restart-line-duotone"
                  size="xs"
                  variant="ghost"
                  :ui="{ label: 'block' }"
                  @click="form.supporterUntil = selectedUser.supporter_until || null"
                />
              </div>
            </UFormField>

            <div class="flex flex-col gap-2 sm:flex-row">
              <UButton
                label="Add Payment"
                icon="solar:hand-money-line-duotone"
                block
                variant="outline"
                :ui="{ label: 'block' }"
                class="sm:flex-1"
                @click="paymentVisible = true"
              />

              <UButton
                type="submit"
                block
                color="primary"
                :loading="saving"
                class="sm:flex-1"
              >
                Save
              </UButton>
            </div>
          </UForm>
        </template>
      </UModal>

      <UModal v-model:open="paymentVisible" title="Add Supporter Payment">
        <template #body>
          <ModalSupporterPayment
            v-if="selectedUser"
            :user="selectedUser"
            @on-success="onPaymentAdded"
          />
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>

<script setup>
import {
  fromDate,
  getLocalTimeZone,
  toCalendarDate,
} from '@internationalized/date'

const userStore = useUserStore()
const { isAdmin } = storeToRefs(userStore)
const toast = useToast()

const roleOptions = Object.entries(roleMap).map(([value, { label, icon }]) => ({
  label,
  value,
  icon,
}))

const columns = [
  {
    accessorKey: 'full_name',
    header: 'Name',
  },
  {
    accessorKey: 'email',
    header: 'Email',
  },
  {
    accessorKey: 'discord',
    header: 'Discord',
  },
  {
    accessorKey: 'role',
    header: 'Role',
  },
  {
    accessorKey: 'assignments',
    header: 'Assignments',
  },
  {
    id: 'action',
  },
]

const { page, size, setPage, resetPage } = usePagination(10)
const term = ref('')
const role = ref('all')

const filterOptions = [
  {
    label: 'All Users',
    value: 'all',
    icon: 'solar:users-group-two-rounded-line-duotone',
  },
  ...roleOptions,
  {
    label: SUPPORTER_BADGE.label,
    value: 'supporter',
    icon: SUPPORTER_BADGE.icon,
  },
]

const { data, status, refresh } = useAdvancedSearch('/api/admin/users', {
  key: 'admin-users',
  term,
  minLength: 0,
  pagination: {
    page,
    size,
  },
  filters: {
    role,
  },
})

const paginationMeta = computed(() => {
  const total = data.value?.count || 0
  const visibleOnPage = data.value?.data?.length || 0

  if (!total || !visibleOnPage) {
    return {
      total,
      from: 0,
      to: 0,
      pageSize: size,
    }
  }

  const from = (page.value - 1) * size + 1
  const to = from + visibleOnPage - 1

  return {
    total,
    from,
    to,
    pageSize: size,
  }
})

watch([term, role], resetPage)

const getVisibleAssignments = (assignments) => {
  if (!Array.isArray(assignments) || assignments.length === 0) {
    return []
  }

  return assignments.length > 3 ? assignments.slice(0, 2) : assignments
}

const getOverflowCount = (assignments) => {
  if (!Array.isArray(assignments) || assignments.length <= 3) {
    return 0
  }

  return assignments.length - 2
}

const normalizeAssignments = (values) => {
  if (!Array.isArray(values)) {
    return null
  }

  const parsed = values.map((item) => item.trim()).filter(Boolean)

  return parsed.length ? [...new Set(parsed)] : null
}

// Supporter perk dates compare as instants: the API may format them
// differently from what the form sent
const sameInstant = (a, b) => {
  if (!a || !b || a === 'infinity' || b === 'infinity') return (a || null) === (b || null)

  return new Date(a).getTime() === new Date(b).getTime()
}

const editVisible = ref(false)
const saving = ref(false)
const selectedUser = ref(null)

const form = ref({
  role: null,
  assignments: [],
  supporter: false,
  // users.supporter_until: an ISO date-time, 'infinity', or null
  supporterUntil: null,
})

// Payments set perks on their own, so these only correct them: a day picked
// in the admin's time zone (perks last through it), or months added after
// today or the current end, like a payment
const timeZone = getLocalTimeZone()
const PERK_MONTH_STEPS = [1, 3, 6, 12]

const perksDay = computed(() => {
  const until = form.value.supporterUntil
  if (!until || until === 'infinity') return undefined

  return toCalendarDate(
    fromDate(new Date(new Date(until).getTime() - 1), timeZone),
  )
})

const onPerksDay = (day) => {
  if (!day) return

  form.value.supporterUntil = toCalendarDate(day)
    .add({ days: 1 })
    .toDate(timeZone)
    .toISOString()
}

const addPerkMonths = (months) => {
  const until = form.value.supporterUntil
  if (until === 'infinity') return

  const now = Date.now()
  const base = until && new Date(until).getTime() > now ? new Date(until) : new Date(now)

  form.value.supporterUntil = fromDate(base, timeZone)
    .add({ months })
    .toDate()
    .toISOString()
}

// Back to the saved value, e.g. after adding months by mistake
const perksEdited = computed(
  () =>
    !!selectedUser.value &&
    !sameInstant(form.value.supporterUntil, selectedUser.value.supporter_until),
)

const perksHelp = computed(() => {
  const until = form.value.supporterUntil
  if (!until) return 'No perks. Pick a day, add months, or make them lifetime.'
  if (until === 'infinity') return 'Lifetime perks.'

  const label = supporterUntilLabel(until)
  return isSupporterActive({ supporter_until: until })
    ? `On until ${label}. Adding months extends from there.`
    : `Ended on ${label}. Adding months starts from today.`
})

const paymentVisible = ref(false)

// A recorded payment saves on its own: the table and the open form follow it
const onPaymentAdded = ({ supporter, supporter_until }) => {
  paymentVisible.value = false
  form.value.supporter = supporter
  form.value.supporterUntil = supporter_until
  // The payment returned the new values: update the row instead of
  // reloading the list
  const row = data.value?.data?.find(({ id }) => id === selectedUser.value.id)
  if (row) Object.assign(row, { supporter, supporter_until })
  selectedUser.value = { ...selectedUser.value, supporter, supporter_until }
}

const openEditor = (user) => {
  selectedUser.value = user
  form.value.role = user.role || null
  form.value.supporter = !!user.supporter
  form.value.supporterUntil = user.supporter_until || null
  form.value.assignments = Array.isArray(user.assignments)
    ? [...user.assignments]
    : []
  editVisible.value = true
}

const onSubmit = async () => {
  if (!selectedUser.value) {
    return
  }

  saving.value = true

  const user = selectedUser.value
  const role = form.value.role || null
  const assignments = normalizeAssignments(form.value.assignments)
  const supporter = form.value.supporter
  // Access (role, assignments) and the Supporter badge each get their own toast
  const accessChanged =
    role !== (user.role || null) ||
    JSON.stringify(assignments) !==
      JSON.stringify(normalizeAssignments(user.assignments))
  const supporterChanged = supporter !== !!user.supporter
  const supporterUntil = form.value.supporterUntil
  const perksChanged = !sameInstant(supporterUntil, user.supporter_until)

  try {
    await $fetch(`/api/admin/users/${user.id}`, {
      method: 'post',
      body: {
        role,
        assignments,
        supporter,
        ...(perksChanged && { supporter_until: supporterUntil }),
      },
    })

    if (accessChanged) {
      toast.add(successToast('update', { entity: 'User access' }))
    }

    if (supporterChanged) {
      toast.add(
        successToast(supporter ? 'add' : 'remove', {
          entity: 'Supporter badge',
          target: user.full_name || user.email,
        }),
      )
    }
    if (perksChanged) {
      toast.add(
        successToast('update', { entity: 'Supporter perks', plural: true }),
      )
    }

    editVisible.value = false
    await refresh()
  } catch (error) {
    toast.add(errorToast(error))
  } finally {
    saving.value = false
  }
}

useSeoMeta({
  title: 'User Management',
})

definePageMeta({
  middleware: 'admin',
})
</script>
