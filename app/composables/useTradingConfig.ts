const createDefaultTradingConfig = (
  social: Record<string, string | undefined> = {},
) => ({
  selling: {
    collection: undefined,
    title: '',
    placeholder: 'WTS/WTT',
  },
  buying: {
    collection: undefined,
    title: '',
    placeholder: 'WTB/WTTF',
  },
  social: {
    discord: social.discord,
    reddit: social.reddit,
    qq: social.qq,
  },
  type: 'buying',
  fnf_only: false,
  shipping_included: false,
  columns: 5,
  // Cells per side of a featured cap (see `WISHLIST_FEATURED_SIZES`)
  featured_size: 3,
  // Where featured caps sit (see `WISHLIST_FEATURED_LAYOUTS`)
  featured_layout: 'center' as WishlistFeaturedLayout,
})

export const useTradingConfig = () => {
  const userStore = useUserStore()

  return useState('trading-config', () =>
    createDefaultTradingConfig(userStore.social),
  )
}

export { createDefaultTradingConfig }

/**
 * Whether the wishlist settings are open. They always sit beside the sheet on
 * wide screens; below `lg` `USidebar` starts its slideover closed and restores
 * this value when the window widens, so it stays `true` there.
 */
export const useWishlistSidebar = () =>
  useState('wishlist-sidebar-open', () => true)

/**
 * Columns the image uses instead of the configured ones, when featured caps
 * move a section by one column to center them (see `wishlistSectionColumns`);
 * `null` when every section keeps the configured count. Set by the preview,
 * shown beside the Layout slider.
 */
export const useWishlistBalancedColumns = () =>
  useState<number | null>('wishlist-balanced-columns', () => null)

/** The kinds of list a wishlist image can be, in the order they are offered. */
export const WISHLIST_TYPE_ITEMS = [
  { label: 'Buying', value: 'buying' },
  { label: 'Selling', value: 'selling' },
  { label: 'Trading', value: 'trading' },
]

// Collection intents each list type draws from; a trading list's Have
// section draws from the selling ones
const WISHLIST_INTENTS: Record<string, string[]> = {
  buying: ['keep', 'want'],
  selling: ['keep', 'sell'],
  trading: ['keep', 'want'],
}

/**
 * The list type and collection pickers' logic, shared by the settings and
 * the start screen: the user's artisan collections that fit a list type, and
 * a type change, which clears the picked collections, titles, and terms.
 */
export const useWishlistPicker = () => {
  const { collections } = storeToRefs(useUserStore())
  const config = useTradingConfig()

  const collectionItems = (type: string) =>
    collections.value.filter(
      (c: any) =>
        c.category === 'artisan' && WISHLIST_INTENTS[type]?.includes(c.intent),
    )

  const setType = (type: string) => {
    const { social, columns, featured_size, featured_layout } = config.value

    // The layout carries over; only what the list holds starts again
    config.value = {
      ...createDefaultTradingConfig(social),
      columns,
      featured_size,
      featured_layout,
      type,
    }
  }

  return { collectionItems, setType }
}

/**
 * Featured caps as this viewer may see them, with the config's size and
 * position applied. While the `featured_caps` perk (SUPPORTER_PERKS) is
 * locked for the viewer, featured caps keep their flag but draw as regular
 * caps, and the Feature button and settings are disabled.
 */
export const useWishlistFeatured = () => {
  const config = useTradingConfig()
  const userStore = useUserStore()

  const canFeature = computed(() => userStore.canUsePerk('featured_caps'))
  const size = () => config.value.featured_size || 3

  // The items as drawn: unflagged while the perk is locked
  const displayItems = (items: any[]) =>
    canFeature.value
      ? items
      : items.map((item) => (item.featured ? { ...item, featured: false } : item))

  // Columns before featured caps balance them (see wishlistSectionColumns)
  const plainColumns = (items: any[]) =>
    wishlistColumns(
      wishlistCellCount(displayItems(items), size()),
      config.value.columns,
    )

  const sectionColumns = (items: any[]) =>
    wishlistSectionColumns(
      displayItems(items),
      config.value.columns,
      size(),
      config.value.featured_layout,
    )

  const placement = (items: any[], columns: number) =>
    wishlistFeaturedPlacement(
      displayItems(items),
      columns,
      size(),
      config.value.featured_layout,
    )

  return { canFeature, displayItems, plainColumns, sectionColumns, placement }
}
