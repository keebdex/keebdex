import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import { groupBy } from 'es-toolkit'
import { z } from 'zod'
import { createPaginationQuerySchema } from '~/utils/schemas/common'

const MAX_PAGE_SIZE = 50
const INTENTS = ['want', 'sell'] as const

const querySchema = createPaginationQuerySchema({
  defaultSize: 20,
  maxSize: MAX_PAGE_SIZE,
}).extend({
  intent: z.enum(['want', 'sell', 'all']).or(z.literal('')).optional(),
  listing: z.uuid().optional().catch(undefined),
})

/**
 * Published Wishlist / For Sale or Trade artisan collections that list at
 * least one item, last made public first, one page at a time, each with its listed
 * items. `intent=want|sell` keeps only Wishlist or For Sale or Trade
 * collections, and `listing=<collection id>` only that one (what a trade match
 * notification opens). Backs the Trading Hub. The Discord contact is left out for
 * signed-out visitors, who are asked to sign in to reach the collector.
 */
export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event).catch(() => null)
  const client = await serverSupabaseClient(event)
  const {
    page,
    size: pageSize,
    intent,
    listing,
  } = await validatedQuery(event, querySchema)
  const intents =
    intent === 'want' || intent === 'sell' ? [intent] : [...INTENTS]

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  // The inner join keeps only collections with a listed item, so pages and
  // the total count never include empty collections
  // `uid` is never sent, and guests never ask for `contact`
  const collectionColumns = user
    ? `${COLLECTION_COLUMNS}, published_at, contact`
    : `${COLLECTION_COLUMNS}, published_at`

  const listedCollections = (head = false) => {
    const query = client
      .from('user_collections')
      .select(`${collectionColumns}, listed:user_collection_items!inner(id)`, {
        count: 'exact',
        head,
      })
      .eq('published', true)
      .eq('category', 'artisan')
      .in('intent', intents)
      .eq('listed.exchange', true)

    return listing ? query.eq('id', listing) : query
  }

  const {
    data: collections,
    count,
    error: collectionsError,
  } = await listedCollections()
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('id')
    .range(from, to)

  // PostgREST rejects a range past the last row (e.g. a stale page in the
  // URL), so report the real total with an empty page instead
  if (collectionsError?.code === 'PGRST103') {
    const { count: total } = await listedCollections(true)

    return { data: [], total: total ?? 0 }
  }

  if (collectionsError) {
    throw createError({
      statusCode: 500,
      statusMessage: collectionsError.message,
    })
  }

  // The select is built from a template string, so its columns are not typed
  const rows = (collections ?? []) as any[]

  if (!rows.length) {
    return { data: [], total: count ?? 0 }
  }

  const { data: items, error: itemsError } = await client
    .from('user_collection_items')
    .select(
      // Only what the Trading Hub shows; full colorway rows made the
      // response far larger than needed
      'id, collection_id, priority, asking_price, artisan:artisan_colorways(id, name, img, maker_id, sculpt_id, colorway_id, sculpt:artisan_sculpts(name), maker:artisan_makers(name))',
    )
    .in(
      'collection_id',
      rows.map((c) => c.id),
    )
    .eq('exchange', true)
    .order('order', { ascending: true })

  if (itemsError) {
    throw createError({
      statusCode: 500,
      statusMessage: itemsError.message,
    })
  }

  const group = groupBy(items || [], (item) => item.collection_id)

  return {
    data: rows.map(({ listed: _listed, contact, ...collection }) => ({
      ...collection,
      contact: user ? contact : null,
      items: group[collection.id] || [],
    })),
    total: count ?? 0,
  }
})
