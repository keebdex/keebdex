<template>
  <UPageCard
    :title="item.artisan.name"
    :description="colorwayCaption(item.artisan)"
    :to="to"
    reverse
    variant="soft"
    :highlight="!!item.priority"
    :ui="{
      root: 'h-full flex flex-col',
      container: imageCardContainerClass,
      footer: 'w-full',
    }"
  >
    <div class="relative aspect-square overflow-hidden">
      <NuxtImg
        preset="square"
        loading="lazy"
        decoding="async"
        :alt="item.artisan.name"
        :src="item.artisan.img"
        class="size-full rounded object-cover"
      />
      <UBadge
        v-if="item.priority"
        label="Top Priority"
        icon="solar:star-line-duotone"
        color="primary"
        size="sm"
        class="absolute top-2 left-2"
      />
    </div>

    <template v-if="item.asking_price || $slots.default" #footer>
      <div class="flex flex-col gap-1 text-sm">
        <p v-if="item.asking_price" class="flex items-baseline gap-1">
          <span class="text-muted">{{ buying ? 'Offer' : 'Asking' }}</span>
          <span class="font-semibold text-highlighted">
            {{ formatPrice(item.asking_price) }}
          </span>
        </p>
        <slot />
      </div>
    </template>
  </UPageCard>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

// One cap of a Trading Hub listing, with its price; the slot adds lines under it
const { item, buying = false } = defineProps<{
  // A listed collection item: `artisan`, `priority`, `asking_price`
  item: Record<string, any>
  to: RouteLocationRaw
  // Whether the collector is looking for the cap rather than selling it
  buying?: boolean
}>()
</script>
