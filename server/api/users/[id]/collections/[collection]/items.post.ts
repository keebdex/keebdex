import { serverSupabaseClient } from '#supabase/server'
import {
  COLLECTION_ITEM_KEYS,
  collectionItemBodySchema,
  collectionParamsSchema,
} from '~/utils/schemas/collection'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id, collection } = await validatedParams(
    event,
    collectionParamsSchema,
  )

  // The route names the owner and the collection, never the body
  const body = {
    ...pickTableFields(
      'user_collection_items',
      await validatedBody(event, collectionItemBodySchema),
      ['id', 'uid', 'collection_id'],
    ),
    uid: id,
    collection_id: collection,
  }

  const selectedItemKey = COLLECTION_ITEM_KEYS.find(
    (key) => body?.[key] !== undefined && body?.[key] !== null,
  )!

  const { data: exist, error: checkError } = await client
    .from('user_collection_items')
    .select('*')
    .eq('uid', body.uid)
    .eq('collection_id', body.collection_id)
    .eq(selectedItemKey, body[selectedItemKey]!)

  if (checkError) {
    throw createError({
      statusCode: 500,
      statusMessage: checkError.message,
    })
  }

  if (exist?.length) {
    return { duplicate: true }
  }

  const { data, error } = await client
    .from('user_collection_items')
    .insert(body)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
