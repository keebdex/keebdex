<template>
  <draggable
    v-if="editable"
    :list="data"
    item-key="id"
    :group="buying ? 'wishlist-want' : 'wishlist-have'"
    class="grid"
    :class="compact ? 'gap-3' : 'gap-4'"
    :style="gridStyle"
    :delay="200"
    :delay-on-touch-only="true"
    :touch-start-threshold="5"
    @end="onDragEnd"
  >
    <template #item="{ element: item }">
      <div class="cursor-move" :style="placement.get(item.id)">
        <ArtisanWishlistItem
          :item="item"
          :buying="buying"
          :compact="compact"
          :featured="placement.has(item.id)"
        >
          <template #actions>
            <UTooltip :text="featureLabel(item)">
              <UButton
                icon="solar:maximize-square-minimalistic-line-duotone"
                :color="item.featured ? 'primary' : 'neutral'"
                variant="solid"
                size="sm"
                :disabled="!item.featured && featuredFull"
                :aria-label="featureLabel(item)"
                @click="$emit('onFeature', item)"
              />
            </UTooltip>

            <UTooltip
              v-if="buying && item.exchange"
              :text="priorityLabel(item)"
            >
              <UButton
                icon="solar:star-line-duotone"
                :color="item.priority ? 'primary' : 'neutral'"
                variant="solid"
                size="sm"
                :aria-label="priorityLabel(item)"
                @click="$emit('onHighlight', item.id)"
              />
            </UTooltip>

            <UTooltip text="Remove">
              <UButton
                icon="solar:trash-bin-minimalistic-line-duotone"
                color="error"
                variant="solid"
                size="sm"
                aria-label="Remove"
                @click="$emit('onRemove', item)"
              />
            </UTooltip>
          </template>
        </ArtisanWishlistItem>
      </div>
    </template>
  </draggable>

  <div v-else class="grid gap-4" :style="gridStyle">
    <ArtisanWishlistItem
      v-for="item in data"
      :key="item.id"
      :item="item"
      :buying="buying"
      :featured="placement.has(item.id)"
      :style="placement.get(item.id)"
    />
  </div>
</template>

<script setup>
import draggable from 'vuedraggable'

const emit = defineEmits(['onRemove', 'onHighlight', 'onReorder', 'onFeature'])

const tradingCfg = useTradingConfig()

const { data, editable, compact } = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
  // Drag-and-drop editor with actions; otherwise a static grid for export.
  editable: Boolean,
  // Two columns on phones; the exported image keeps the configured columns.
  compact: Boolean,
  // Want items (priority flag, "found" mark); each section drags on its own.
  buying: Boolean,
})

// The list is already reordered in place; only a real move is worth saving
const onDragEnd = ({ oldIndex, newIndex }) => {
  if (oldIndex !== newIndex) emit('onReorder', data)
}

// The Top Priority button's tooltip and label: what a click does
const priorityLabel = (item) =>
  item.priority ? 'Remove Top Priority' : 'Top Priority'

const featuredSize = computed(() => tradingCfg.value.featured_size || 3)

const featuredFull = computed(
  () => data.filter((item) => item.featured).length >= WISHLIST_FEATURED_MAX,
)

// What the Feature button does, or why it cannot
const featureLabel = (item) => {
  if (item.featured) return 'Show Smaller'
  if (featuredFull.value) return `Up to ${WISHLIST_FEATURED_MAX} Featured Caps`
  return 'Feature'
}

const gridColumns = computed(() => {
  if (compact) return 2

  return wishlistSectionColumns(
    data,
    tradingCfg.value.columns,
    featuredSize.value,
  )
})

// Featured caps take a centered block; the rest fill the cells around them
const placement = computed(() =>
  wishlistFeaturedPlacement(data, gridColumns.value, featuredSize.value),
)

const gridStyle = computed(() => {
  const columns = gridColumns.value
  const style = {
    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
    gridAutoFlow: 'row dense',
  }

  if (compact) return style

  const width = wishlistGridWidth(columns)

  // The editor shrinks with the window; the export keeps its full width.
  return { ...style, width: editable ? `min(100%, ${width})` : width }
})
</script>
