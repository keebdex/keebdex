import { serverSupabaseClient } from '#supabase/server'
import {
  collectionItemParamsSchema,
  collectionItemPatchSchema,
} from '~/utils/schemas/collection'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id, item } = await validatedParams(event, collectionItemParamsSchema)
  const body = pickTableFields(
    'user_collection_items',
    await validatedBody(event, collectionItemPatchSchema),
  )

  const { data, error } = await client
    .from('user_collection_items')
    .update(body)
    .eq('id', item)
    .eq('uid', id)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
