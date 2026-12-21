// Card width and gap of the wishlist grid; the exported image is built from
// these, so it has the same width on every device.
const WISHLIST_CARD_WIDTH = '18rem'
const WISHLIST_GRID_GAP = '1rem'

/** Configured columns, reduced to the item count for short sections. */
export const wishlistColumns = (itemCount: number, configured?: number) => {
  const columns = Math.max(1, configured || 1)

  return itemCount > 0 && itemCount < columns ? itemCount : columns
}

/** CSS width of a grid with the given number of columns. */
export const wishlistGridWidth = (columns: number) =>
  `calc(${columns} * ${WISHLIST_CARD_WIDTH} + ${Math.max(columns - 1, 0)} * ${WISHLIST_GRID_GAP})`

/** Featured caps a section may show large; more would crowd out the rest. */
export const WISHLIST_FEATURED_MAX = 3

/** Sizes a featured cap can take, in grid cells per side. */
export const WISHLIST_FEATURED_SIZES = [2, 3, 4]

/**
 * Grid cells a section fills: one per cap, `size × size` per featured cap.
 * Column counts are worked out from this rather than the cap count.
 */
export const wishlistCellCount = (items: any[], size: number) =>
  items.reduce((cells, item) => cells + (item.featured ? size * size : 1), 0)

/** Most columns the Layout slider offers. */
export const WISHLIST_MAX_COLUMNS = 10

/**
 * Where featured caps sit in their section (Layout's _Featured Position_):
 * `center` in the middle of the grid with caps all around, `top` centered in
 * the first rows with the rest below, `left` / `right` against that side from
 * the first row, with the rest beside and under them.
 */
export const WISHLIST_FEATURED_LAYOUTS = [
  { label: 'Center', value: 'center' },
  { label: 'Top', value: 'top' },
  { label: 'Left', value: 'left' },
  { label: 'Right', value: 'right' },
] as const

export type WishlistFeaturedLayout =
  (typeof WISHLIST_FEATURED_LAYOUTS)[number]['value']

// Layouts that center the blocks across the grid, and so balance its columns
const CENTERED_LAYOUTS: string[] = ['center', 'top']

/**
 * A section's columns: the configured ones, reduced for short sections, then
 * moved by one when that leaves the caps on either side of the featured block
 * uneven (one column on one side, two on the other). The first row of blocks
 * decides; a stacked row of a different width may still sit half a cap off.
 */
export const wishlistSectionColumns = (
  items: any[],
  configured: number | undefined,
  size: number,
  layout: string = 'center',
) => {
  const columns = wishlistColumns(wishlistCellCount(items, size), configured)
  const featured = items.filter((item) => item.featured).length

  // Blocks against one side leave nothing to balance
  if (!featured || !CENTERED_LAYOUTS.includes(layout)) return columns

  const balanced = (count: number) => {
    const span = Math.min(size, count)
    const inRow = Math.min(Math.max(1, Math.floor(count / span)), featured)

    return (count - inRow * span) % 2 === 0
  }

  // Wider first, so the image stays closer to square
  return (
    [columns, columns + 1, columns - 1].find(
      (count) => count >= 1 && count <= WISHLIST_MAX_COLUMNS && balanced(count),
    ) ?? columns
  )
}

/**
 * Where a section's featured caps sit: blocks of `size × size` cells (fewer
 * when the grid is narrower), side by side as far as they fit and stacked
 * after that, placed by `layout` (`WISHLIST_FEATURED_LAYOUTS`; `center` by
 * default). The other caps flow around them (`grid-auto-flow: dense`).
 * Returns the CSS grid placement per item id.
 */
export const wishlistFeaturedPlacement = (
  items: any[],
  columns: number,
  size: number,
  layout: string = 'center',
) => {
  const featured = items.filter((item) => item.featured)
  const placement = new Map<number, { gridColumn: string; gridRow: string }>()

  if (!featured.length) return placement

  const span = Math.max(1, Math.min(size, columns))
  const perRow = Math.max(1, Math.floor(columns / span))
  const blockRows = Math.ceil(featured.length / perRow)
  const cells =
    items.length - featured.length + featured.length * span * span
  const rows = Math.max(Math.ceil(cells / columns), blockRows * span)
  // Only `center` sits in the middle rows; the others start at the top
  const top =
    layout === 'center' ? Math.floor((rows - blockRows * span) / 2) : 0

  featured.forEach((item, index) => {
    const row = Math.floor(index / perRow)
    const inRow = Math.min(perRow, featured.length - row * perRow)
    const start =
      layout === 'left'
        ? 0
        : layout === 'right'
          ? columns - inRow * span
          : Math.floor((columns - inRow * span) / 2)
    const left = start + (index % perRow) * span

    placement.set(item.id, {
      gridColumn: `${left + 1} / span ${span}`,
      gridRow: `${top + row * span + 1} / span ${span}`,
    })
  })

  return placement
}

/**
 * Section headings: the custom titles, else the placeholder for the list type
 * (a selling list shows its WTS/WTT placeholder in the first section).
 */
export const wishlistSectionTitles = ({ type, buying, selling }: any) => ({
  buying:
    buying.title ||
    (type === 'selling' ? selling.placeholder : buying.placeholder),
  selling: selling.title || selling.placeholder,
})

/**
 * A list's sections, shared by the image and the text: the first one (Want,
 * or the caps for sale on a selling list), then Have on a trading list.
 * `buying` marks a section of caps wanted.
 */
export const wishlistSections = (
  config: any,
  buyingItems: any[],
  sellingItems: any[],
) => {
  const titles = wishlistSectionTitles(config)
  const sections = [
    {
      key: 'buying',
      title: titles.buying,
      items: buyingItems,
      buying: config.type !== 'selling',
    },
  ]

  if (config.type === 'trading') {
    sections.push({
      key: 'selling',
      title: titles.selling,
      items: sellingItems,
      buying: false,
    })
  }

  return sections
}

export type WishlistTextFormat = 'markdown' | 'plain'

interface WishlistTextSection {
  title: string
  items: any[]
  // Buying sections mark items already found; selling sections mark them sold.
  buying?: boolean
}

const wishlistItemText = (
  { artisan, exchange, asking_price }: any,
  format: WishlistTextFormat,
  buying = false,
) => {
  const name = colorwayTitle(artisan)

  if (!exchange) {
    if (format === 'markdown') return `- ~~${name}~~`
    return `- ${name} (${buying ? 'found' : 'sold'})`
  }

  return asking_price ? `- ${name} - $${asking_price}` : `- ${name}`
}

/**
 * Trading list as text: Markdown for Discord and Reddit (bold titles, struck
 * through unavailable items), or plain text for apps that show Markdown as is.
 */
export const wishlistText = (
  sections: WishlistTextSection[],
  format: WishlistTextFormat = 'markdown',
) =>
  sections
    .filter((section) => section.items.length)
    .map(({ title, items, buying }) => {
      const heading = format === 'markdown' ? `**${title}**` : title
      const lines = items.map((item) => wishlistItemText(item, format, buying))

      return [heading, ...lines].join('\n')
    })
    .join('\n\n')
