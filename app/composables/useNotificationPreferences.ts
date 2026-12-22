import type { NotificationPreferences } from '~/utils/notification-preferences'

/**
 * The signed-in user's notification preferences, shared under one key by the
 * settings page and `ArtisanTradeAlertsPrompt`. Fetched in the browser only,
 * and not at all with `immediate: false`.
 */
export const useNotificationPreferences = ({ immediate = true } = {}) => {
  const toast = useToast()

  const { data } = useFetch<{ preferences: NotificationPreferences }>(
    '/api/notifications/preferences',
    { key: 'notification-preferences', server: false, lazy: true, immediate },
  )

  const preferences = computed(() => data.value?.preferences)

  // Applies the change right away and rolls it back if saving fails; returns
  // whether it was saved.
  const save = async (patch: NotificationPreferences) => {
    if (!data.value) return false

    const previous = data.value.preferences

    data.value = { preferences: { ...previous, ...patch } }

    try {
      data.value = await $fetch('/api/notifications/preferences', {
        method: 'patch',
        body: patch,
      })
      return true
    } catch (error) {
      data.value = { preferences: previous }
      toast.add(errorToast(error))
      return false
    }
  }

  return { preferences, save }
}
