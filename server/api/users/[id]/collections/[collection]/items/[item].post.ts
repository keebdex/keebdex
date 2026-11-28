import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'

const paramsSchema = z.object({
  id: z.uuid(),
  collection: z.uuid(),
  item: z.coerce.number().int().positive(),
})

const bodySchema = z.object({
  collection_id: z.uuid().optional(),
  asking_price: z.number().nullish(),
  exchange: z.boolean().optional(),
  priority: z.boolean().optional(),
  order: z.number().int().nullish(),
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id, item } = await validatedParams(event, paramsSchema)
  const body = pickTableFields(
    'user_collection_items',
    await validatedBody(event, bodySchema),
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
