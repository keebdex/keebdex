import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'
import { numericIdParamSchema } from '~/utils/schemas/common'

const paramsSchema = numericIdParamSchema.extend({
  profile: z.string().min(1),
  keyset: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id, profile, keyset } = await validatedParams(event, paramsSchema)

  const { data, error } = await client
    .from('keyset_colors')
    .delete()
    .eq('id', id)
    .eq('profile_keyset_id', `${profile}/${keyset}`)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
