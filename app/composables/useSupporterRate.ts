/**
 * The supporter rate (`supporter_settings`), shared under one key. It is
 * fetched in the browser only, since the pages showing it are client
 * rendered and the Support modal sits in the layout of every page: pass
 * `immediate: false` there and call `load()` when it opens. Until it loads
 * the rate is `SUPPORTER_DEFAULT_RATE`.
 */
export const useSupporterRate = ({ immediate = true } = {}) => {
  const { data, execute, status } = useFetch<SupporterRate>(
    '/api/supporters/settings',
    {
      key: 'supporter-settings',
      server: false,
      lazy: true,
      immediate,
    },
  )

  const rate = computed(() => data.value || SUPPORTER_DEFAULT_RATE)

  const load = () => {
    if (!data.value && status.value !== 'pending') execute()
  }

  return { rate, load }
}
