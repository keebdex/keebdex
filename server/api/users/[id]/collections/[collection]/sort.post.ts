import { serverSupabaseClient } from '#supabase/server'
import { orderUpdatesSchema } from '~/utils/schemas/common'
import { collectionParamsSchema } from '~/utils/schemas/collection'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  await validatedParams(event, collectionParamsSchema)

  const body = await validatedBody(event, orderUpdatesSchema)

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
