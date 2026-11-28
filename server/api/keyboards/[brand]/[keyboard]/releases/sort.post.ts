import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'

const bodySchema = z.array(
  z.object({
    id: z.number().int().positive(),
    order: z.number().int(),
  }),
)

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { brand, keyboard } = getRouterParams(event)
  const body = await validatedBody(event, bodySchema)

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
