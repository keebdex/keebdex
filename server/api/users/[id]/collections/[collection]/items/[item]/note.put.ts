import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import {
  collectionItemNoteBodySchema,
  collectionItemParamsSchema,
} from '~/utils/schemas/collection'

/**
 * Saves the private note on one of the session user's collection items
 * (`user_collection_item_notes`, readable only by its owner); a blank note
 * deletes it. Returns `{ note }`, `null` once cleared.
 */
export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const { id, collection, item } = await validatedParams(
    event,
    collectionItemParamsSchema,
  )
  if (user.sub !== id) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  const { note } = await validatedBody(event, collectionItemNoteBodySchema)
  const client = await serverSupabaseClient(event)

  // The route's item must be the user's, in that collection
  const { data: owned, error: itemError } = await client
    .from('user_collection_items')
    .select('id')
    .eq('id', item)
    .eq('uid', id)
    .eq('collection_id', collection)
    .maybeSingle()

  if (itemError) {
    throw createError({ statusCode: 500, statusMessage: itemError.message })
  }
  if (!owned) {
    throw createError({ statusCode: 404, statusMessage: 'Item not found.' })
  }

  const notes = client.from('user_collection_item_notes')

  const { error } = note
    ? await notes.upsert({
        item_id: item,
        uid: id,
        note,
        updated_at: new Date().toISOString(),
      })
    : await notes.delete().eq('item_id', item).eq('uid', id)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { note: note || null }
})
