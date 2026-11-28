import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'

const paramsSchema = z.object({
  id: z.uuid(),
  collection: z.uuid(),
})

const bodySchema = z.array(
  z.object({
    id: z.number().int().positive(),
    order: z.number().int(),
  }),
)

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  await validatedParams(event, paramsSchema)

  const body = await validatedBody(event, bodySchema)

  const updates = body.map(async ({ id, order }) => {

    const { error } = await client
      .from('user_collection_items')
      .update({ order })
      .eq('id', id)

    if (error) {
      throw createError({
        statusCode: 500,
        statusMessage: error.message,
      })
    }
  })

  await Promise.all(updates)

  return { success: true }
})
