<template>
  <UBadge
    v-if="days"
    :label="creditDaysLabel(days)"
    :color="days > 0 ? 'supporter' : 'error'"
    variant="subtle"
  />
  <span v-else class="text-muted">—</span>
</template>

<script setup lang="ts">
// The days of perks a payment added (or a refund took back), in a payments
// table cell
defineProps<{ days: number | null | undefined }>()
</script>
