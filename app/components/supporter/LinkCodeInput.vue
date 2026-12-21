<template>
  <UInput
    :model-value="supporterLinkCode || ''"
    readonly
    icon="solar:key-minimalistic-line-duotone"
    class="w-full"
    :ui="{ base: 'font-mono', trailing: 'pe-1' }"
  >
    <template #trailing>
      <UTooltip text="Copy Link Code">
        <UButton
          icon="solar:copy-line-duotone"
          variant="link"
          size="sm"
          aria-label="Copy link code"
          :disabled="!supporterLinkCode"
          @click="copyCode"
        />
      </UTooltip>
    </template>
  </UInput>
</template>

<script setup lang="ts">
// The signed-in user's link code, read only, with a copy button: the Support
// modal and the Supporter settings show it
const { supporterLinkCode } = storeToRefs(useUserStore())
const toast = useToast()

const copyCode = async () => {
  if (!supporterLinkCode.value) return

  try {
    await navigator.clipboard.writeText(supporterLinkCode.value)
    toast.add(noticeToast('copied'))
  } catch (error) {
    toast.add(errorToast(error))
  }
}
</script>
