import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'

const paramsSchema = z.object({
  id: z.uuid(),
  collection: z.uuid(),
  item: z.coerce.number().int().positive(),
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id, item } = await validatedParams(event, paramsSchema)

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
