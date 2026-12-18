<template>
  <figure class="flex h-full flex-col" :class="featured ? 'gap-4' : 'gap-2'">
    <!-- Always square, featured too: the rows a featured cap spans leave
    room to spare under its caption, which keeps it large and centered -->
    <div
      class="relative aspect-square overflow-hidden rounded-xl bg-elevated ring"
      :class="frameClass"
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

    <figcaption class="min-w-0 px-0.5" :class="featured && 'text-center'">
      <p class="truncate text-highlighted" :class="nameClass">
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
  if (featured) return ['font-bold', compact ? 'text-lg' : 'text-3xl']
  return ['font-semibold', compact ? 'text-sm' : 'text-base']
})

const captionClass = computed(() => {
  if (featured) return compact ? 'text-sm' : 'text-xl'
  return compact ? 'text-xs' : 'text-sm'
})

// Top priority only means something on a list of caps wanted
const highlighted = computed(() => buying && !!item.priority)

// Featured caps stand out like Top Priority ones, with a thicker ring and a
// glow; Top Priority keeps its badge to tell the two apart
const frameClass = computed(() => {
  if (featured) {
    return [
      'ring-primary shadow-xl shadow-primary/30',
      compact ? 'ring-2' : 'ring-4',
    ]
  }

  return highlighted.value ? 'ring-2 ring-primary' : 'ring-default'
})
</script>
