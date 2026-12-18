<template>
  <figure class="flex h-full flex-col" :class="featured ? 'gap-3' : 'gap-2'">
    <!-- A featured photo is at least square and grows to fill the rows it
    spans, which the caps around it set -->
    <div
      class="relative aspect-square overflow-hidden rounded-xl bg-elevated ring"
      :class="[
        highlighted ? 'ring-2 ring-primary' : 'ring-default',
        featured && 'flex-1',
      ]"
    >
      <NuxtImg
        loading="lazy"
        :alt="item.artisan.name"
        :src="item.artisan.img"
        class="absolute inset-0 size-full object-cover"
        :class="{ 'opacity-50 grayscale': !item.exchange }"
      />

      <ArtisanListingMarks :item="item" :buying="buying" :compact="compact" />

      <!-- Editor actions, never in the exported image -->
      <div
        v-if="$slots.actions"
        class="absolute end-2 top-2 flex gap-1"
        @pointerdown.stop
      >
        <slot name="actions" />
      </div>
    </div>

    <figcaption class="min-w-0 px-0.5">
      <p
        class="truncate font-semibold text-highlighted"
        :class="nameClass"
      >
        {{ item.artisan.name }}
      </p>
      <p class="truncate text-muted" :class="captionClass">
        {{ colorwayCaption(item.artisan) }}
      </p>
    </figcaption>
  </figure>
</template>

<script setup>
const { item, buying, compact, featured } = defineProps({
  item: {
    type: Object,
    required: true,
  },
  buying: Boolean,
  // Smaller text and badges for the two-column editor on phones.
  compact: Boolean,
  // Shown large, across several grid cells, with a larger caption.
  featured: Boolean,
})

const nameClass = computed(() => {
  if (featured) return compact ? 'text-base' : 'text-2xl'
  return compact ? 'text-sm' : 'text-base'
})

const captionClass = computed(() => {
  if (featured) return compact ? 'text-sm' : 'text-lg'
  return compact ? 'text-xs' : 'text-sm'
})

// Top priority only means something on a list of caps wanted
const highlighted = computed(() => buying && !!item.priority)
</script>
