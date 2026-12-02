import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'
import { keysetColorLinkSchema } from '~/utils/schemas/keyset'

const bodySchema = keysetColorLinkSchema.extend({
  profile_keyset_id: z.string().min(1),
  color_ids: z.number().int().positive().array().min(1),
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { profile_keyset_id, color_ids } = await validatedBody(event, bodySchema)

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
