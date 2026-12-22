<template>
  <div class="space-y-8">
    <UPageHeader
      title="Appearance"
      description="Choose how Keebdex looks. Changes apply immediately."
    />

    <section class="space-y-3">
      <h2 class="text-lg font-semibold text-highlighted">Theme</h2>
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <USelect
          v-model="colorMode.preference"
          :items="modeItems"
          value-key="value"
          class="w-full sm:w-56"
        />
        <p class="text-sm text-muted">
          {{ modeDescription }}
        </p>
      </div>
    </section>

    <section v-for="group in groups" :key="group.title" class="space-y-4">
      <div>
        <h2
          class="flex items-center gap-2 text-lg font-semibold text-highlighted"
        >
          {{ group.title }}
          <SharedSupporterPerkBadge v-if="group.perk" :perk="group.perk" />
        </h2>
        <p class="text-sm text-muted">
          <template v-if="group.locked">
            <ULink to="/account/settings/supporter" class="text-primary">
              Support Keebdex</ULink
            >
            to unlock these palettes.
          </template>
          <template v-else>{{ group.description }}</template>
        </p>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <button
          v-for="preset in group.presets"
          :key="preset.id"
          type="button"
          class="overflow-hidden rounded-lg border text-start transition-colors"
          :class="[
            themeId === preset.id
              ? 'border-primary ring-2 ring-primary/20'
              : 'border-default',
            group.locked
              ? 'cursor-not-allowed'
              : themeId !== preset.id && 'hover:border-primary/50',
          ]"
          :style="previewStyle(preset, previewMode)"
          :aria-pressed="themeId === preset.id"
          :aria-disabled="group.locked"
          @click="!group.locked && setTheme(preset.id)"
        >
          <!-- A small page in the palette's own colors: its name, a card with
               a title and text, and a button -->
          <span class="block space-y-2.5 bg-(--preview-bg) p-3">
            <span
              class="flex items-center gap-1.5 text-sm font-semibold text-(--preview-text)"
            >
              <UIcon :name="preset.icon" class="size-4 shrink-0" />
              <span class="truncate">{{ preset.label }}</span>
              <UIcon
                v-if="themeId === preset.id"
                name="solar:check-circle-line-duotone"
                class="ms-auto size-4 shrink-0 text-(--preview-primary)"
              />
            </span>
            <span
              class="flex items-end justify-between gap-3 rounded-(--preview-radius) border border-(--preview-border) bg-(--preview-surface) p-2.5"
            >
              <span class="flex-1 space-y-1.5">
                <span
                  class="block h-1.5 w-2/3 rounded-full bg-(--preview-primary)"
                />
                <span class="block h-1.5 rounded-full bg-(--preview-text)/20" />
                <span v-if="preset.accents" class="flex w-4/5 gap-1">
                  <span
                    v-for="accent in preset.accents"
                    :key="accent"
                    class="h-1.5 flex-1 rounded-full"
                    :style="{
                      backgroundColor: resolvePresetToken(
                        preset,
                        previewMode,
                        `--ui-${accent}`,
                      ),
                    }"
                  />
                </span>
                <span
                  v-else
                  class="block h-1.5 w-4/5 rounded-full bg-(--preview-text)/20"
                />
              </span>
              <span
                class="h-4 w-7 shrink-0 rounded-(--preview-radius) bg-(--preview-primary)"
              />
            </span>
          </span>
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import {
  resolvePresetToken,
  type ThemePreset,
} from '~/utils/theme-presets'

useSeoMeta({ title: 'Appearance Settings' })

const colorMode = useColorMode()
const { themeId, presets, setTheme } = useAppTheme()
const userStore = useUserStore()

// Everyone's palettes, then the Supporter ones
const groups = computed(() => [
  {
    title: 'Palette',
    description: 'Select a palette to apply it immediately.',
    presets: presets.filter((preset) => !preset.perk),
    perk: undefined,
    locked: false,
  },
  {
    title: 'Supporter Palettes',
    description: 'Extra palettes for supporters. Thanks for your support!',
    presets: presets.filter((preset) => preset.perk),
    perk: 'themes' as const,
    locked: !userStore.canUsePerk('themes'),
  },
])

const modeItems = [
  { label: 'Sync with system', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
]

const modeDescription = computed(() => {
  if (colorMode.preference === 'system') {
    return 'Keebdex will follow your operating system preference.'
  }

  return `Keebdex will use ${colorMode.preference} mode.`
})

const previewMode = computed(() =>
  colorMode.value === 'dark' ? 'dark' : 'light',
)

function previewStyle(preset: ThemePreset, mode: 'light' | 'dark') {
  const token = (name: string) => resolvePresetToken(preset, mode, name)

  return {
    '--preview-bg': token('--ui-bg'),
    '--preview-surface': token('--ui-bg-elevated'),
    '--preview-border': token('--ui-border'),
    '--preview-primary': token('--ui-primary'),
    '--preview-text': token('--ui-text-highlighted'),
    '--preview-radius': preset.css.root?.['--ui-radius'] || 'var(--ui-radius)',
  }
}
</script>
