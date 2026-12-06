import { serverSupabaseClient } from '#supabase/server'
import { keysetColorLinkBodySchema } from '~/utils/schemas/keyset'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { profile_keyset_id, color_ids } = await validatedBody(
    event,
    keysetColorLinkBodySchema,
  )

  const rows = color_ids.map((color_id) => ({
    profile_keyset_id,
    color_id,
  }))

  const query = client.from('keyset_colors').insert(rows)

  const { data, error } = await query

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
