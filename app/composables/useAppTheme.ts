import {
  DEFAULT_THEME_ID,
  findPreset,
  THEME_COOKIE,
  themePresets,
  type ThemePreset,
} from '~/utils/theme-presets'

export function useAppTheme() {
  const userStore = useUserStore()

  const cookie = useCookie<string>(THEME_COOKIE, {
    default: () => DEFAULT_THEME_ID,
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/',
  })

  // The user's choice, kept even while its Supporter perk is locked
  const chosenId = useState<string>(
    'app-theme-id',
    () => findPreset(cookie.value).id,
  )

  const canUseTheme = (preset: ThemePreset) =>
    !preset.perk || userStore.canUsePerk(preset.perk)

  // What shows: the choice, or the default once the account is loaded and its
  // perk is off. Until then the cookie is trusted, so a supporter's page does
  // not flash the default theme while loading.
  const preset = computed(() => {
    const chosen = findPreset(chosenId.value)
    return userStore.appearanceLoaded && !canUseTheme(chosen)
      ? findPreset(DEFAULT_THEME_ID)
      : chosen
  })
  const themeId = computed(() => preset.value.id)

  // The cookie holds what shows, so the next page load starts with it
  watch(themeId, (value) => {
    cookie.value = value
  })

  watch(cookie, (value) => {
    const nextId = findPreset(value).id
    if (themeId.value !== nextId) chosenId.value = nextId
  })

  function setTheme(next: string) {
    chosenId.value = findPreset(next).id
  }

  return {
    themeId,
    chosenId,
    preset,
    presets: themePresets,
    canUseTheme,
    setTheme,
  }
}
