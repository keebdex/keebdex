import { serverSupabaseClient } from '#supabase/server'
import { orderUpdatesSchema } from '~/utils/schemas/common'
import { collectionParamsSchema } from '~/utils/schemas/collection'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id: uid, collection } = await validatedParams(
    event,
    collectionParamsSchema,
  )

  const body = await validatedBody(event, orderUpdatesSchema)

  // Only items of the collection in the route are reordered
  const updates = body.map(async ({ id, order }) => {
    const { error } = await client
      .from('user_collection_items')
      .update({ order })
      .eq('id', id)
      .eq('uid', uid)
      .eq('collection_id', collection)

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
