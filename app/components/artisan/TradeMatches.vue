<template>
  <div>
    <template v-if="!authenticated">
      <UEmpty
        icon="solar:shop-bold-duotone"
        title="Sign In to See Your Matches"
        description="See who is selling the caps on your wishlist, and who is looking for the caps you are selling."
        :actions="[
          {
            label: 'Sign In',
            icon: 'solar:login-2-line-duotone',
            color: 'primary',
            ui: { label: 'block' },
            onClick: () => {
              signInOpen = true
            },
          },
        ]"
      />

      <UModal v-model:open="signInOpen">
        <template #content>
          <UPageCard>
            <ModalLogin />
          </UPageCard>
        </template>
      </UModal>
    </template>

    <div v-else-if="status === 'pending' && !data" :class="artisanGridClass">
      <div
        v-for="index in 6"
        :key="index"
        class="flex flex-col gap-4 rounded-lg p-4 ring ring-default"
      >
        <USkeleton class="aspect-square rounded-md" />
        <USkeleton class="h-5 w-3/4" />
        <USkeleton class="h-4 w-1/2" />
      </div>
    </div>

    <UEmpty
      v-else-if="error"
      icon="solar:danger-triangle-bold-duotone"
      title="Matches Did Not Load"
      description="Something went wrong while looking for your matches."
      :actions="[
        {
          label: 'Try Again',
          icon: 'solar:refresh-line-duotone',
          ui: { label: 'block' },
          onClick: () => refresh(),
        },
      ]"
    />

    <UEmpty
      v-else-if="!sections.length"
      icon="solar:shop-bold-duotone"
      :title="data?.listed ? 'No Matches Yet' : 'Nothing to Match Yet'"
      :description="
        data?.listed
          ? 'Nobody is selling the caps on your wishlist or looking for the ones you are selling right now.'
          : 'Add caps to a Wishlist or a For Sale or Trade collection to see who has them or wants them. It can stay private.'
      "
      :actions="[
        {
          label: 'Go to My Collection',
          icon: 'solar:arrow-right-linear',
          to: '/collection',
          ui: { label: 'block' },
        },
      ]"
    />

    <div v-else class="flex flex-col gap-10">
      <section v-for="section in sections" :key="section.title">
        <h2 class="text-lg font-semibold text-highlighted">
          {{ section.title }}
        </h2>
        <p class="mt-1 mb-4 text-sm text-muted">{{ section.description }}</p>

        <div :class="artisanGridClass">
          <UPageCard
            v-for="match in section.matches"
            :key="match.id"
            :title="match.artisan.name ?? undefined"
            :description="colorwayCaption(match.artisan)"
            :to="{
              path: '/artisan/marketplace',
              query: { intent: 'matches', listing: match.collection.id },
            }"
            reverse
            variant="soft"
            :highlight="!!match.priority"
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
                :alt="match.artisan.name ?? ''"
                :src="match.artisan.img ?? undefined"
                class="size-full rounded object-cover"
              />
              <UBadge
                v-if="match.priority"
                label="Top Priority"
                icon="solar:star-line-duotone"
                color="primary"
                size="sm"
                class="absolute top-2 left-2"
              />
            </div>

            <template #footer>
              <div class="flex flex-col gap-1 text-sm">
                <p v-if="match.asking_price" class="flex items-baseline gap-1">
                  <span class="text-muted">{{ section.priceLabel }}</span>
                  <span class="font-semibold text-highlighted">
                    {{ formatPrice(match.asking_price) }}
                  </span>
                </p>
                <p class="truncate text-muted">{{ match.collection.name }}</p>
                <p v-if="match.collection.published_at" class="text-dimmed">
                  {{ formatDate(match.collection.published_at) }}
                </p>
              </div>
            </template>
          </UPageCard>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
// The Trading Hub's Matches tab: other collectors' listings for the caps the
// user wants or sells. A card opens its listing, where the contact is.
const { authenticated, user } = storeToRefs(useUserStore())

const signInOpen = ref(false)

const { data, status, error, refresh } = await useAsyncData(
  () => `marketplace-matches-${authenticated.value ? user.value.uid : 'guest'}`,
  async () =>
    authenticated.value ? await $fetch('/api/marketplace/matches') : null,
)

const sections = computed(() =>
  [
    {
      title: 'Caps You Want',
      description: 'On your wishlists, and listed for sale or trade.',
      priceLabel: 'Asking',
      matches: data.value?.selling ?? [],
    },
    {
      title: 'Collectors Who Want Yours',
      description: 'Caps you have available that others are looking for.',
      priceLabel: 'Offer',
      matches: data.value?.buying ?? [],
    },
  ].filter(({ matches }) => matches.length),
)
</script>
