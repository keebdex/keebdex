<template>
  <UModal
    v-model:open="open"
    description="Keebdex is free and open source. Your support keeps it online and growing."
    :ui="{ body: 'flex flex-col gap-6' }"
  >
    <template #title>
      <span class="flex items-center gap-2">
        <UIcon
          name="solar:hand-heart-bold-duotone"
          class="size-6 shrink-0 text-supporter"
        />
        Support Keebdex
      </span>
    </template>

    <template #body>
      <!-- The rate as two keycaps, in the keycap style of the info pages:
      what you give, and the perks it turns into, which presses once on open -->
      <figure class="space-y-3">
        <div class="flex items-center gap-3">
          <div
            class="rounded-xl bg-accented p-1 pb-2.5 shadow-sm ring ring-default"
          >
            <div
              class="flex h-20 w-28 flex-col justify-between rounded-lg bg-elevated p-2.5 sm:w-32"
            >
              <span
                class="text-3xl leading-none font-bold text-highlighted tabular-nums"
              >
                {{ amountLabel }}
              </span>
              <span class="text-xs leading-none text-dimmed">You give</span>
            </div>
          </div>

          <UIcon
            name="solar:arrow-right-linear"
            class="size-5 shrink-0 text-dimmed"
          />

          <div
            class="perk-key rounded-xl bg-supporter/25 p-1 ring ring-supporter/70"
          >
            <div
              class="flex h-20 w-28 flex-col justify-between rounded-lg bg-elevated p-2.5 sm:w-32"
            >
              <span
                class="text-3xl leading-none font-bold text-supporter tabular-nums"
              >
                {{ rate.bonus_multiplier }}
              </span>
              <span class="text-xs leading-none text-dimmed">
                {{ monthsLabel }}
              </span>
            </div>
          </div>
        </div>

        <figcaption class="text-sm text-pretty text-muted">
          Each time you support, the days add on top of the ones you have left.
        </figcaption>
      </figure>

      <div class="space-y-2">
        <UPageCard
          v-for="option in options"
          :key="option.label"
          :to="option.to"
          target="_blank"
          :variant="option.featured ? 'subtle' : 'outline'"
          :highlight="option.featured"
          highlight-color="supporter"
          :ui="{ container: 'p-3 sm:p-3' }"
        >
          <div class="flex items-center gap-3">
            <UUser
              :name="option.label"
              :description="option.description"
              :avatar="option.avatar"
              size="lg"
              class="min-w-0 flex-1"
              :ui="{ description: 'text-pretty' }"
            />
            <UIcon
              name="solar:arrow-right-up-linear"
              class="size-4 shrink-0 text-dimmed"
            />
          </div>
        </UPageCard>
      </div>

      <USeparator />

      <!-- How a contribution finds the supporter's account -->
      <UFormField
        v-if="authenticated"
        label="Your Link Code"
        description="Paste it into the note you leave with your support, so the days go to your account."
      >
        <SupporterLinkCodeInput />
      </UFormField>
      <UAlert
        v-else
        icon="solar:link-round-line-duotone"
        variant="outline"
        description="Support with the email you sign in to Keebdex with, or add your Discord username to your note, so the days go to your account."
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
const open = defineModel<boolean>('open', { default: false })

const { authenticated } = storeToRefs(useUserStore())

// The rate loads the first time the modal opens, not on every page
const { rate, load } = useSupporterRate({ immediate: false })
watch(open, (value) => value && load(), { immediate: true })

const amountLabel = computed(() => supporterRateAmount(rate.value))
// The perks key's legend is the number of months, this its sublegend
const monthsLabel = computed(() =>
  Number(rate.value.bonus_multiplier) === 1
    ? 'Month of perks'
    : 'Months of perks',
)

// Each way to support with its brand's mark as the avatar
const options = SUPPORT_OPTIONS.map((option) => ({
  ...option,
  avatar: {
    icon: option.icon,
    class: `rounded-md ${option.brand.mark}`,
    ui: { icon: 'text-current' },
  },
}))
</script>

<style scoped>
/* The perks key starts up and presses down once, like a keystroke */
.perk-key {
  animation: perk-press 180ms ease-out 450ms both;
}

@keyframes perk-press {
  from {
    padding-top: 0.25rem;
    padding-bottom: 0.625rem;
    box-shadow: var(--shadow-sm);
  }
  to {
    padding-top: 0.5rem;
    padding-bottom: 0.25rem;
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .perk-key {
    animation: none;
    padding-top: 0.5rem;
    padding-bottom: 0.25rem;
  }
}
</style>
