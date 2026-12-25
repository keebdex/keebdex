<template>
  <UDashboardPanel id="why-choose-keebdex">
    <template v-if="$device.isMobileOrTablet" #header>
      <UDashboardNavbar :title="title" />
    </template>

    <template #body>
      <SharedInfoHero :title :description />

      <UPageCard class="mb-10">
        <UPricingTable
          :tiers="tiers"
          :sections="sections"
          :ui="{
            tierTitleWrapper: 'justify-center',
          }"
        />
      </UPageCard>
    </template>
  </UDashboardPanel>
</template>

<script setup>
const tiers = ref([
  {
    id: 'keebdex',
    title: 'Keebdex',
    description:
      'Catalogs artisan keycaps, keysets, and keyboards in one place, and tracks what you own, want, or trade.',
    highlight: true,
    button: {
      label: 'Start Exploring',
      icon: 'solar:compass-line-duotone',
      variant: 'subtle',
      color: 'primary',
      to: '/',
      ui: {
        label: 'block',
      },
    },
  },
  {
    id: 'keycaplendar',
    title: 'KeycapLendar',
    description:
      'Follows keyset group buys: which vendors carry a set, and when its sale opens and closes.',
    button: {
      label: 'Visit Alternative',
      icon: 'solar:calendar-line-duotone',
      variant: 'soft',
      to: 'https://keycaplendar.firebaseapp.com/',
      target: '_blank',
      ui: {
        label: 'block',
      },
    },
  },
  {
    id: 'archivist',
    title: 'Keycap Archivist',
    description:
      'Puts the artisan listings kept in shared Google Docs on a simple website.',
    button: {
      label: 'Visit Alternative',
      icon: 'solar:archive-down-minimalistic-line-duotone',
      variant: 'soft',
      to: 'https://keycap-archivist.com',
      target: '_blank',
      ui: {
        label: 'block',
      },
    },
  },
])

const sections = ref([
  {
    title: 'Scope & Purpose',
    features: [
      {
        title: 'Coverage & Focus',
        tiers: {
          keebdex:
            'Built for keyboards, keysets, and artisans, with detailed pages and collection tracking',
          keycaplendar:
            'Focused on keysets, especially where and when to buy them through vendor and timing visibility',
          archivist:
            'Focused on a simple web view of artisan data from Google Docs table-style listings',
        },
      },
      {
        title: 'Data Management',
        tiers: {
          keebdex:
            'Moves beyond artisan Google Docs into a fully managed database that now covers artisans, keyboards, and keysets',
          keycaplendar:
            'A Firebase-backed app that modernizes keyset tracking beyond a spreadsheet workflow',
          archivist:
            'Document-based, manually maintained across shared Google Docs',
        },
      },
    ],
  },
  {
    title: 'Experience & Maintenance',
    features: [
      {
        title: 'User Interface',
        tiers: {
          keebdex: 'Modern, responsive design optimized for collectors',
          keycaplendar:
            'A good simpler UI with lightweight drawer-based information',
          archivist: 'Static site with minimal interaction',
        },
      },
      {
        title: 'Themes & Appearance',
        tiers: {
          keebdex:
            'A growing set of theme presets, most inspired by keysets, that restyle colors, fonts, and components, in light, dark, or system mode',
          keycaplendar:
            'Light or dark mode with a few color themes for each, not tied to keysets, plus a density setting',
          archivist: 'Light and dark mode toggle only',
        },
      },
      {
        title: 'Image Support',
        tiers: {
          keebdex:
            'Rich, high-quality images to showcase keysets, artisans, and keyboard variants, served at the size your screen needs so pages stay fast on phones',
          keycaplendar:
            'Smaller preview images that keep the browsing layout compact',
          archivist: 'Limited preview images only',
        },
      },
      {
        title: 'Editing & Community Submissions',
        tiers: {
          keebdex:
            'Any signed-in collector can propose new entries through a guided wizard, or fix details and add photos on any page, reviewed by moderators',
          keycaplendar:
            'Site content is actively curated by editors for keyset listings',
          archivist:
            'Only updated through its Google Docs files; adding a new file requires a GitHub PR with unpredictable approval times',
        },
      },
      {
        title: 'Public Codebase Activity',
        tiers: {
          keebdex: 'Actively evolving across the full collector workflow',
          keycaplendar:
            'Its public GitHub repository shows older visible commits, with the latest listed from 4 years ago',
          archivist:
            'Longtime without major feature updates, mainly relying on a daily cronjob to refresh the database',
        },
      },
    ],
  },
  {
    title: 'Accounts & Collector Tools',
    features: [
      {
        title: 'Login Methods',
        tiers: {
          keebdex: 'Quick sign-in with Google or Discord',
          keycaplendar:
            'Google, GitHub, and Twitter authentication for account-based features',
          archivist: 'Discord login only',
        },
      },
      {
        title: 'Saved Preferences',
        tiers: {
          keebdex:
            'Collections, pins, theme presets, and light or dark mode sync across devices with your account',
          keycaplendar:
            'Favourite, bought, and hidden sets, saved filter presets, and theme or density settings sync with your account',
          archivist: 'Minimal personalization and syncing options',
        },
      },
      {
        title: 'Wishlist Sharing',
        tiers: {
          keebdex:
            'Wishlist images with prices, priorities, and Found or Sold marks in your own order, or Discord/Reddit-ready text, plus colorway cards to copy or download',
          keycaplendar:
            'Favourite, bought, and hidden marks help track sets, but not as a shareable visual wishlist',
          archivist: 'Static images generated server-side',
        },
      },
      {
        title: 'Trading Community',
        tiers: {
          keebdex:
            'Dedicated Trading Hub that connects artisan buyers and sellers directly',
          keycaplendar: false,
          archivist: false,
        },
      },
    ],
  },
])

const title = 'Why Choose Keebdex?'
const description =
  'Keebdex, KeycapLendar, and Keycap Archivist each do a different job for collectors. Here is how they compare, so you can pick the one that fits how you collect.'

useSeoMeta({
  title,
  description,
})
</script>
