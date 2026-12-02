import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'

const paramsSchema = z.object({
  id: z.uuid(),
  collection: z.uuid(),
})

const itemKeys = [
  'artisan_item_id',
  'keyset_item_id',
  'keyboard_item_id',
] as const

const bodySchema = z
  .object({
    uid: z.uuid(),
    collection_id: z.uuid(),
    artisan_item_id: z.coerce.number().int().positive().nullish(),
    keyset_item_id: z.string().min(1).nullish(),
    keyboard_item_id: z.coerce.number().int().positive().nullish(),
    asking_price: z.number().nullish(),
    exchange: z.boolean().optional(),
    priority: z.boolean().optional(),
    order: z.number().int().nullish(),
  })
  .refine(
    (data) =>
      itemKeys.filter((key) => data[key] !== undefined && data[key] !== null)
        .length === 1,
    'Collection item reference is required',
  )

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  await validatedParams(event, paramsSchema)

  const body = pickTableFields(
    'user_collection_items',
    await validatedBody(event, bodySchema),
  )

  const selectedItemKey = itemKeys.find(
    (key) => body?.[key] !== undefined && body?.[key] !== null,
  )!

  const { data: exist, error: checkError } = await client
    .from('user_collection_items')
    .select('*')
    .eq('uid', body.uid)
    .eq('collection_id', body.collection_id)
    .eq(selectedItemKey, body[selectedItemKey])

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
