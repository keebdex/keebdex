<template>
  <UPageSection
    icon="solar:hand-heart-bold-duotone"
    title="Support Keebdex"
    :description="`Built for enthusiasts, by enthusiasts — your support fuels its future. ${supporterRateLabel(rate)}.`"
    :links="links"
    :ui="{
      leadingIcon: 'text-supporter',
    }"
  >
    <p class="text-sm text-muted text-center text-pretty">
      <template v-if="authenticated">
        Add your link code from
        <ULink to="/account/settings/supporter" class="text-primary">
          Supporter settings
        </ULink>
        to the note so your payment finds your account.
      </template>
      <template v-else>
        Pay with the email you sign in to Keebdex with, or add your Discord
        username to the note, so your payment finds your account.
      </template>
    </p>
  </UPageSection>
</template>

<script setup lang="ts">
const { authenticated } = storeToRefs(useUserStore())

const { data } = useFetch<SupporterRate>('/api/supporters/settings', {
  key: 'supporter-settings',
  lazy: true,
})
const rate = computed(() => data.value || SUPPORTER_DEFAULT_RATE)

const links = [
  {
    label: 'Join Keeb Spark',
    icon: 'simple-icons:buymeacoffee',
    block: true,
    to: SUPPORT_LINKS.membership,
    target: '_blank',
    class: 'hover:bg-buymeacoffee hover:text-black',
  },
  {
    label: 'Buy a Coffee',
    icon: 'simple-icons:buymeacoffee',
    block: true,
    to: SUPPORT_LINKS.coffee,
    target: '_blank',
    class: 'hover:bg-buymeacoffee hover:text-black',
  },
  {
    label: 'PayPal',
    icon: 'simple-icons:paypal',
    block: true,
    to: SUPPORT_LINKS.paypal,
    target: '_blank',
    class: 'hover:bg-paypal hover:text-white',
  },
]
</script>
