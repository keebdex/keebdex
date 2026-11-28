import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'

const paramsSchema = z.object({
  id: z.uuid(),
  collection: z.uuid(),
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id, collection } = await validatedParams(event, paramsSchema)

  const { error: itemsError } = await client
    .from('user_collection_items')
    .delete()
    .eq('uid', id)
    .eq('collection_id', collection)

  if (itemsError) {
    throw createError({
      statusCode: 500,
      statusMessage: itemsError.message,
    })
  }

  const { data, error } = await client
    .from('user_collections')
    .delete()
    .eq('id', collection)
    .eq('uid', id)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
