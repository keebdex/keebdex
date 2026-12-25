<template>
  <UDashboardPanel :id="`collection-${route.params.collection}`">
    <template #header>
      <SharedBreadcrumbNavbar :items="breadcrumbs" />
    </template>

    <template #body>
      <UPageHeader
        :title="data?.name"
        :description="data?.message"
        :ui="detailPageHeaderUi(false)"
      >
        <template v-if="isOwner" #links>
          <CollectionHeaderActions
            :collection="data"
            @updated="refresh"
            @deleted="onDeleted"
          >
            <CollectionVisibility :collection="data" @updated="refresh" />
          </CollectionHeaderActions>
        </template>
      </UPageHeader>

      <ArtisanTradeAlertsPrompt
        v-if="isOwner && listing"
        :intent="data.intent"
      />

      <UAlert
        v-if="hasOutdated"
        description="Outdated items found during database sync. Please remove and re-add from the maker page if needed before deletion."
        icon="solar:danger-triangle-line-duotone"
        color="warning"
      />

      <UPageGrid v-if="sortedCollections.length" :class="artisanGridClass">
        <SharedCatalogCard
          v-for="{ artisan, ...rest } in sortedCollections"
          :key="rest.id"
          :title="artisan.name"
          :description="artisan?.sculpt?.name"
          :img="artisan.img"
          fallback="/artisan.png"
          aspect="square"
          :dimmed="(listing && !rest.exchange) || artisan.deleted"
          :highlight="buying && rest.priority"
          :to="
            artisan.deleted
              ? undefined
              : `/artisan/maker/${artisan.maker_sculpt_id}?cid=${artisan.colorway_id}`
          "
        >
          <!-- The same marks as the Wishlist Image -->
          <template v-if="listing" #badges>
            <ArtisanListingMarks :item="rest" :buying="buying" />
          </template>

          <template v-if="isOwner" #footer-start>
            <UButton
              v-if="artisan.deleted"
              icon="solar:broom-line-duotone"
              color="warning"
              label="Clear Outdated"
              :ui="{ label: 'block' }"
              @click="remove(rest.id, artisan)"
            />
            <SharedSaveToCollection
              v-else
              :item="{ ...rest, artisan }"
              :move="true"
              icon="solar:move-to-folder-line-duotone"
              @on-select="moveTo"
            />
          </template>

          <template v-if="isOwner && !artisan.deleted" #footer-end>
            <CollectionItemNote
              :item="rest"
              :name="colorwayTitle(artisan)"
              @saved="refresh"
            />

            <UTooltip v-if="listing" text="Edit Listing">
              <UButton
                icon="solar:pen-line-duotone"
                variant="ghost"
                :aria-label="`Edit ${colorwayTitle(artisan)} listing`"
                @click="editListing({ ...rest, artisan })"
              />
            </UTooltip>

            <UTooltip text="Remove">
              <UButton
                icon="solar:bookmark-minus-line-duotone"
                color="error"
                variant="ghost"
                :aria-label="`Remove ${colorwayTitle(artisan)}`"
                @click="confirmRemove(rest.id, colorwayTitle(artisan))"
              />
            </UTooltip>
          </template>
        </SharedCatalogCard>
      </UPageGrid>

      <UEmpty
        v-else-if="status === 'success'"
        icon="solar:ghost-smile-bold-duotone"
        title="No Artisans Have Moved In Yet"
        description="Save artisans from their pages and they will settle in right here."
      />

      <template v-if="isOwner">
        <UModal
          v-model:open="listingItem.open"
          :title="`Edit ${listingItem.name} Listing`"
        >
          <template #body>
            <CollectionModalCollectionItemForm
              :metadata="listingItem.item"
              :buying="buying"
              @on-success="
                () => {
                  listingItem.open = false
                  refresh()
                }
              "
            />
          </template>
        </UModal>

        <SharedConfirmModal
          v-model:open="removing.open"
          title="Remove Artisan"
          :description="`Are you sure you want to remove ${removing.name}?`"
          confirm-label="Remove"
          @confirm="confirmRemoval"
        />
      </template>
    </template>
  </UDashboardPanel>
</template>

<script setup>
import { sortBy } from 'es-toolkit/compat'

const route = useRoute()

const { data, status, refresh, onDeleted, isOwner } = useCollection(
  () => route.params.collection,
  'artisan keycap',
)

const { removeItem, moveItem, removing, confirmRemove, confirmRemoval } =
  useCollectionItem(() => route.params.collection, refresh)

// Wishlist and for-sale collections track per-item status and prices
const listing = computed(() => ['want', 'sell'].includes(data.value?.intent))
const buying = computed(() => data.value?.intent === 'want')

// One listing form for every item
const listingItem = reactive({ open: false, name: '', item: null })

const editListing = ({ artisan, ...item }) => {
  Object.assign(listingItem, {
    open: true,
    name: colorwayTitle(artisan),
    item,
  })
}

const sort = computed(() => artisanCollectionSort(data.value?.sort_by))

const hasOutdated = computed(() =>
  (data.value?.items || []).some((i) => i.artisan?.deleted),
)

const sortedCollections = computed(() =>
  sortBy(data.value?.items || [], [
    'artisan.maker_id',
    ...sort.value.split('|'),
  ]),
)

const breadcrumbs = computed(() => {
  return [
    {
      label: 'My Collection',
      icon: 'solar:bookmark-square-line-duotone',
      to: '/collection',
    },
  ]
})

const moveTo = (collection, item) => {
  moveItem(collection, item.id, colorwayTitle(item.artisan))
}

const remove = (id, colorway) => {
  removeItem(id, colorwayTitle(colorway))
}
</script>
