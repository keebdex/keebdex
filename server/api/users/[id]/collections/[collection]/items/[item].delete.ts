import { serverSupabaseClient } from '#supabase/server'
import { collectionItemParamsSchema } from '~/utils/schemas/collection'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id, item } = await validatedParams(event, collectionItemParamsSchema)

  const { data, error } = await client
    .from('user_collection_items')
    .delete()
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
