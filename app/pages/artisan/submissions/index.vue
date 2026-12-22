<template>
  <UDashboardPanel id="artisan-submissions">
    <template #header>
      <UDashboardNavbar title="Artisan Submissions">
        <template #right>
          <UButton
            label="Submit an Artisan"
            icon="solar:add-line-duotone"
            to="/artisan/submissions/submit"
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

        <SharedSubmissionToolbar v-model:status="statusFilter" />

        <UTable
          sticky
          :loading="status === 'pending'"
          :data="rows"
          :columns="columns"
          class="min-w-0 max-w-full"
        >
          <template #img-cell="{ row }">
            <NuxtImg
              v-if="row.original.img"
              preset="thumb"
              loading="lazy"
              decoding="async"
              :src="row.original.img"
              :alt="row.original.name"
              class="size-12 rounded object-cover"
            />
          </template>

          <template #dimensions-cell="{ row }">
            <SharedImageDimensions :src="row.original.img" />
          </template>

          <template #name-cell="{ row }">
            <div class="font-medium truncate max-w-48">
              {{ row.original.name }}
            </div>
          </template>

          <template #maker-cell="{ row }">
            {{ row.original.maker?.name || row.original.maker_id }}
          </template>

          <template #sculpt-cell="{ row }">
            {{ row.original.sculpt?.name || row.original.sculpt_id }}
          </template>

          <template #submitter-cell="{ row }">
            <SharedSubmissionSubmitters :rows="[row.original]" />
          </template>

          <template #review_status-cell="{ row }">
            <UBadge
              :label="row.original.review_status"
              variant="subtle"
              :color="statusColorMap[row.original.review_status] || 'neutral'"
            />
          </template>

          <template #release-cell="{ row }">
            {{ row.original.release || '-' }}
          </template>

          <template #qty-cell="{ row }">
            {{ row.original.qty ?? '-' }}
          </template>

          <template #action-cell="{ row }">
            <SharedSubmissionRowActions
              :status="row.original.review_status"
              :loading="processingId === row.original.id"
              :disabled="busy"
              :can-edit="canEdit(row.original)"
              :can-delete="canDelete(row.original)"
              @approve="moderate(row.original, 'approve')"
              @reject="moderate(row.original, 'reject')"
              @edit="edit(row.original)"
              @delete="deleteTarget = row.original"
            />
          </template>
        </UTable>

        <SharedSubmissionPagination
          :meta="paginationMeta"
          :page="page"
          :size="size"
          @update:page="setPage"
        />
      </UPageCard>

      <SharedSuggestionQueue v-else domain="artisan" />

      <UModal v-model:open="editorOpen" title="Edit Colorway">
        <template #body="{ close }">
          <ArtisanModalSubmissionWizard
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
        title="Delete Colorway"
        :description="`Are you sure you want to delete ${deleteTarget?.name || 'this colorway'}? This action cannot be undone.`"
        confirm-label="Delete"
        confirm-color="error"
        label="Reason"
        help="Optional. The submitter gets a notification, with your reason if you add one."
        placeholder="e.g. This colorway is already listed."
        optional
        :loading="deleting"
        @confirm="confirmDelete"
      />
      <SharedConfirmModal
        v-else
        v-model:open="deleteOpen"
        title="Delete Colorway"
        :description="`Are you sure you want to delete ${deleteTarget?.name || 'this colorway'}? This action cannot be undone.`"
        :loading="deleting"
        @confirm="confirmDelete"
      />
      <SharedNoteModal
        v-model:open="rejectOpen"
        v-model:note="rejectNote"
        :title="rejectTitle"
        :description="rejectDescription"
        :confirm-label="rejectTitle"
        confirm-color="error"
        label="Note to submitter"
        :presets="rejectNotePresets('artisan')"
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

useSeoMeta({ title: 'Artisan Submissions' })

const { view, links: viewLinks } = useSubmissionViews()

const columns = computed(() => [
  { accessorKey: 'img', header: 'Image' },
  { id: 'dimensions', header: 'Size' },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'maker', header: 'Maker' },
  { accessorKey: 'sculpt', header: 'Sculpt' },
  { accessorKey: 'release', header: 'Release' },
  { accessorKey: 'qty', header: 'Qty' },
  ...(isModerator.value ? [{ id: 'submitter', header: 'Submitter' }] : []),
  { accessorKey: 'review_status', header: 'Status' },
  { id: 'action' },
])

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
  rejectOpen,
  rejectNote,
  rejecting,
  rejectTitle,
  rejectDescription,
  confirmReject,
} = useSubmissionReviewQueue({
  endpoint: '/api/submissions/artisan',
  key: 'artisan-submissions',
  entity: 'Colorway',
  label: (colorway) => colorway.name,
  leafUrl: (colorway) =>
    `/api/makers/${colorway.maker_id}/sculpts/${colorway.sculpt_id}/colorways`,
  statusOf: (colorway) => colorway.review_status,
})

const pageDescription = computed(() =>
  isModerator.value
    ? 'Review colorways submitted by the community and approve, reject, or edit them before they become official records.'
    : "Track the colorways you've submitted. You can edit or delete a colorway while it's pending review or after it was rejected; editing a rejected colorway sends it back for review.",
)
</script>
