import { serverSupabaseClient } from '#supabase/server'
import {
  collectionItemParamsSchema,
  collectionItemPatchSchema,
} from '~/utils/schemas/collection'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id, collection, item } = await validatedParams(
    event,
    collectionItemParamsSchema,
  )
  // The route names the item and its owner; `collection_id` in the body
  // moves it to another collection
  const body = pickTableFields(
    'user_collection_items',
    await validatedBody(event, collectionItemPatchSchema),
    ['id', 'uid'],
  )

  const { data, error } = await client
    .from('user_collection_items')
    .update(body)
    .eq('id', item)
    .eq('uid', id)
    .eq('collection_id', collection)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
