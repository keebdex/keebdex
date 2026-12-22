<template>
  <UDashboardPanel id="keyboard-submissions">
    <template #header>
      <UDashboardNavbar title="Keyboard Submissions">
        <template #right>
          <UButton
            label="Submit a Keyboard"
            icon="solar:add-line-duotone"
            to="/keyboard/submissions/submit"
          />
        </template>
      </UDashboardNavbar>

      <UDashboardToolbar>
        <template #left>
          <UNavigationMenu :items="viewLinks" highlight class="-mx-1 flex-1" />
        </template>
      </UDashboardToolbar>
    </template>

    <template #body>
      <UPageCard
        v-if="view === 'new'"
        variant="subtle"
        class="space-y-4 min-w-0"
        :ui="{ container: 'min-w-0', wrapper: 'min-w-0' }"
      >
        <template #header>
          {{ pageDescription }}
        </template>

        <SharedSubmissionToolbar
          v-model:status="statusFilter"
          expandable
          :all-expanded="allExpanded"
          :disabled="!rows.length"
          @toggle-all="toggleAll"
        />

        <UTable
          v-model:expanded="expanded"
          :get-row-id="(group) => group.brand_keyboard_slug"
          sticky
          :loading="status === 'pending'"
          :data="rows"
          :columns="groupColumns"
          :ui="{ tr: 'data-[expanded=true]:bg-elevated/50' }"
          class="min-w-0 max-w-full"
        >
          <template #expand-cell="{ row }">
            <UButton
              variant="ghost"
              size="sm"
              :icon="
                row.getIsExpanded()
                  ? 'solar:alt-arrow-down-linear'
                  : 'solar:alt-arrow-right-linear'
              "
              :aria-label="row.getIsExpanded() ? 'Collapse' : 'Expand'"
              @click="row.toggleExpanded()"
            />
          </template>

          <template #keyboard-cell="{ row }">
            <UButton
              :label="groupLabel(row.original)"
              variant="link"
              class="p-0 font-medium text-highlighted"
              :ui="{ label: 'truncate max-w-64' }"
              @click="row.toggleExpanded()"
            />
          </template>

          <template #form_factor-cell="{ row }">
            {{ row.original.keyboard?.form_factor || '-' }}
          </template>

          <template #releases-cell="{ row }">
            {{ releaseCount(row.original) }}
          </template>

          <template #variants-cell="{ row }">
            {{ row.original.variants.length }}
          </template>

          <template #submitter-cell="{ row }">
            <SharedSubmissionSubmitters :rows="row.original.variants" />
          </template>

          <template #status-cell="{ row }">
            <UBadge
              :label="row.original.keyboard?.review_status || 'Published'"
              variant="subtle"
              :color="
                statusColorMap[row.original.keyboard?.review_status] ||
                'neutral'
              "
            />
          </template>

          <template #action-cell="{ row }">
            <SharedSubmissionBulkActions
              :moderatable="
                isModerator && pendingLeaves(row.original).length > 0
              "
              :deletable="rejectedLeaves(row.original).length > 0"
              :running="bulkActionFor(row.original)"
              :disabled="busy"
              @approve="bulkTarget = { group: row.original, action: 'approve' }"
              @reject="bulkTarget = { group: row.original, action: 'reject' }"
              @delete="bulkTarget = { group: row.original, action: 'delete' }"
            />
          </template>

          <template #expanded="{ row }">
            <UTable
              :data="row.original.variants"
              :columns="variantColumns"
              :ui="{
                root: 'rounded-md border border-default bg-default',
                th: 'py-2',
              }"
              class="min-w-0 max-w-full"
            >
              <template #img-cell="{ row: variantRow }">
                <NuxtImg
                  v-if="
                    variantRow.original.img_front ||
                    variantRow.original.img_back
                  "
                  preset="thumb"
                  loading="lazy"
                  decoding="async"
                  :src="
                    variantRow.original.img_front ||
                    variantRow.original.img_back
                  "
                  :alt="variantRow.original.variant_name"
                  class="size-10 rounded object-cover"
                />
              </template>

              <template #dimensions-cell="{ row: variantRow }">
                <SharedImageDimensions
                  :src="
                    variantRow.original.img_front ||
                    variantRow.original.img_back
                  "
                />
              </template>

              <template #release-cell="{ row: variantRow }">
                <span class="truncate max-w-40 block">
                  {{ variantRow.original.release?.name || '-' }}
                </span>
              </template>

              <template #variant-cell="{ row: variantRow }">
                <div class="font-medium truncate max-w-48">
                  {{ variantRow.original.variant_name }}
                </div>
              </template>

              <template #price-cell="{ row: variantRow }">
                {{
                  formatPrice(
                    variantRow.original.msrp_price,
                    variantRow.original.currency ||
                      variantRow.original.release?.currency,
                  ) || '-'
                }}
              </template>

              <template #submitter-cell="{ row: variantRow }">
                <SharedSubmissionSubmitters :rows="[variantRow.original]" />
              </template>

              <template #status-cell="{ row: variantRow }">
                <UBadge
                  :label="variantRow.original.status"
                  variant="subtle"
                  :color="
                    statusColorMap[variantRow.original.status] || 'neutral'
                  "
                />
              </template>

              <template #action-cell="{ row: variantRow }">
                <SharedSubmissionRowActions
                  :status="variantRow.original.status"
                  :loading="processingId === variantRow.original.id"
                  :disabled="busy"
                  :can-edit="canEdit(variantRow.original)"
                  :can-delete="canDelete(variantRow.original)"
                  @approve="moderate(variantRow.original, 'approve')"
                  @reject="moderate(variantRow.original, 'reject')"
                  @edit="edit(variantRow.original)"
                  @delete="deleteTarget = variantRow.original"
                />
              </template>
            </UTable>
          </template>
        </UTable>

        <SharedSubmissionPagination
          :meta="paginationMeta"
          :page="page"
          :size="size"
          :nouns="['keyboard', 'keyboards']"
          @update:page="setPage"
        />
      </UPageCard>

      <SharedSuggestionQueue v-else domain="keyboard" />

      <UModal v-model:open="editorOpen" title="Edit Variant">
        <template #body="{ close }">
          <KeyboardModalSubmissionWizard
            v-if="selectedSubmission"
            mode="review"
            :submission="selectedSubmission"
            @on-success="(result) => onEditSuccess(close, result)"
            @on-delete="() => onDeleteSuccess(close)"
          />
        </template>
      </UModal>

      <SharedNoteModal
        v-if="deleteAsksReason"
        v-model:open="deleteOpen"
        v-model:note="deleteNote"
        title="Delete Variant"
        :description="`Are you sure you want to delete ${variantLabel(deleteTarget || {})}? This action cannot be undone.`"
        confirm-label="Delete"
        confirm-color="error"
        label="Reason"
        help="Optional. The submitter gets a notification, with your reason if you add one."
        placeholder="e.g. This variant is already listed."
        optional
        :loading="deleting"
        @confirm="confirmDelete"
      />
      <SharedConfirmModal
        v-else
        v-model:open="deleteOpen"
        title="Delete Variant"
        :description="`Are you sure you want to delete ${variantLabel(deleteTarget || {})}? This action cannot be undone.`"
        :loading="deleting"
        @confirm="confirmDelete"
      />

      <SharedConfirmModal
        v-model:open="bulkOpen"
        :title="bulkTitle"
        :description="bulkDescription"
        :confirm-label="bulkTitle"
        :confirm-color="bulkTarget?.action === 'approve' ? 'success' : 'error'"
        :loading="bulkRunning"
        @confirm="confirmBulk"
      />
      <SharedNoteModal
        v-model:open="rejectOpen"
        v-model:note="rejectNote"
        :title="rejectTitle"
        :description="rejectDescription"
        :confirm-label="rejectTitle"
        confirm-color="error"
        label="Note to submitter"
        :presets="rejectNotePresets('keyboard')"
        placeholder="e.g. The photo shows a different colorway."
        :loading="rejecting"
        @confirm="confirmReject"
      />
    </template>
  </UDashboardPanel>
</template>

<script setup>
definePageMeta({
  middleware: 'auth',
})

useSeoMeta({ title: 'Keyboard Submissions' })

const { view, links: viewLinks } = useSubmissionViews()

const groupColumns = computed(() => [
  { id: 'expand' },
  { id: 'keyboard', header: 'Keyboard' },
  { id: 'form_factor', header: 'Form Factor' },
  { id: 'releases', header: 'Releases' },
  { id: 'variants', header: 'Variants' },
  ...(isModerator.value ? [{ id: 'submitter', header: 'Submitter' }] : []),
  { id: 'status', header: 'Status' },
  { id: 'action' },
])

const variantColumns = computed(() => [
  { accessorKey: 'img', header: 'Image' },
  { id: 'dimensions', header: 'Size' },
  { accessorKey: 'release', header: 'Release' },
  { accessorKey: 'variant', header: 'Variant' },
  { accessorKey: 'price', header: 'Price' },
  ...(isModerator.value ? [{ id: 'submitter', header: 'Submitter' }] : []),
  { accessorKey: 'status', header: 'Status' },
  { id: 'action' },
])

const variantLabel = (variant) =>
  [variant.release?.keyboard?.name, variant.release?.name, variant.variant_name]
    .filter(Boolean)
    .join(' - ')

// e.g. "Wuque Studio Zoom65"; falls back to the slug when the keyboard is
// missing.
const groupLabel = (group) =>
  group?.keyboard?.name
    ? [
        group.keyboard.brand?.name || group.keyboard.brand_slug,
        group.keyboard.name,
      ]
        .filter(Boolean)
        .join(' ')
    : group?.brand_keyboard_slug

// Releases that have at least one variant in this group.
const releaseCount = (group) =>
  new Set(group.variants.map((variant) => variant.release_id)).size

// One row per keyboard; each group carries the variants matching the status
// filter.
const {
  isModerator,
  statusFilter,
  page,
  size,
  setPage,
  status,
  rows,
  paginationMeta,
  canEdit,
  canDelete,
  processingId,
  busy,
  moderate,
  deleteTarget,
  deleteOpen,
  deleting,
  deleteNote,
  deleteAsksReason,
  confirmDelete,
  editorOpen,
  selectedSubmission,
  edit,
  onEditSuccess,
  onDeleteSuccess,
  expanded,
  allExpanded,
  toggleAll,
  pendingLeaves,
  rejectedLeaves,
  bulkTarget,
  bulkOpen,
  bulkRunning,
  bulkActionFor,
  bulkTitle,
  bulkDescription,
  confirmBulk,
  rejectOpen,
  rejectNote,
  rejecting,
  rejectTitle,
  rejectDescription,
  confirmReject,
} = useSubmissionReviewQueue({
  endpoint: '/api/submissions/keyboard',
  key: 'keyboard-submissions',
  entity: 'Variant',
  label: variantLabel,
  leafUrl: (variant) =>
    `/api/keyboards/${variant.brand_keyboard_slug}/variants`,
  grouping: {
    idKey: 'brand_keyboard_slug',
    leavesKey: 'variants',
    label: groupLabel,
    nouns: ['variant', 'variants'],
  },
})

const pageDescription = computed(() =>
  isModerator.value
    ? 'Review keyboards submitted by the community and approve, reject, or edit them before they become official records.'
    : "Track the keyboards you've submitted. You can edit or delete a keyboard while it's pending review or after it was rejected; editing a rejected keyboard sends it back for review.",
)
</script>
