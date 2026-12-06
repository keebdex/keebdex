import { serverSupabaseClient } from '#supabase/server'
import { orderUpdatesSchema } from '~/utils/schemas/common'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { brand, keyboard } = getRouterParams(event)
  const body = await validatedBody(event, orderUpdatesSchema)

  const updates = body.map(async ({ id, order }) => {
    const { error } = await client
      .from('keyboard_releases')
      .update({ order })
      .eq('id', id)
      .eq('brand_keyboard_slug', `${brand}/${keyboard}`)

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
