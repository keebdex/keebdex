import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import { chunk, uniq } from 'es-toolkit'

// Keeps the id list in the request URL short
const IDS_PER_REQUEST = 500

const MATCH_COLUMNS =
  'id, asking_price, priority, artisan:artisan_colorways!inner(id, name, img, maker_id, sculpt_id, colorway_id, sculpt:artisan_sculpts(name), maker:artisan_makers(name)), collection:user_collections!inner(id, name, published_at)'

/**
 * The Trading Hub listings that match the signed-in collector's own caps:
 * `selling` holds caps on their wishlists that others list for sale or trade,
 * `buying` caps they have available that others are looking for, last made
 * public first. Their own collections count even when private, as they do for
 * trade match alerts (`notify_trade_matches()`, whose rules these mirror).
 * `listed` counts their own caps, to tell "no match" from "nothing to match".
 */
export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event)

  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const client = await serverSupabaseClient(event)

  const { data: own, error } = await client
    .from('user_collection_items')
    .select('artisan_item_id, collection:user_collections!inner(intent)')
    .eq('uid', user.sub)
    .eq('exchange', true)
    .not('artisan_item_id', 'is', null)
    .eq('collection.category', 'artisan')
    .in('collection.intent', ['want', 'sell'])

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const ownIds = (intent: 'want' | 'sell') =>
    uniq(
      own
        .filter(({ collection }) => collection.intent === intent)
        .map(({ artisan_item_id }) => artisan_item_id!),
    )

  const findListings = async (ids: number[], intent: 'want' | 'sell') => {
    const results = await Promise.all(
      chunk(ids, IDS_PER_REQUEST).map((batch) =>
        client
          .from('user_collection_items')
          .select(MATCH_COLUMNS)
          .in('artisan_item_id', batch)
          .neq('uid', user.sub)
          .eq('exchange', true)
          .not('artisan.deleted', 'is', true)
          .eq('collection.published', true)
          .eq('collection.category', 'artisan')
          .eq('collection.intent', intent),
      ),
    )

    const failed = results.find((result) => result.error)
    if (failed?.error) {
      throw createError({
        statusCode: 500,
        statusMessage: failed.error.message,
      })
    }

    return results
      .flatMap(({ data }) => data ?? [])
      .sort(
        (a, b) =>
          (b.collection.published_at ?? '').localeCompare(
            a.collection.published_at ?? '',
          ) || a.id - b.id,
      )
  }

  const wanted = ownIds('want')
  const available = ownIds('sell')

  const [selling, buying] = await Promise.all([
    findListings(wanted, 'sell'),
    findListings(available, 'want'),
  ])

  return { selling, buying, listed: wanted.length + available.length }
})
