import { serverSupabaseClient } from '#supabase/server'
import { childIdParamSchema } from '~/utils/schemas/common'

const paramsSchema = childIdParamSchema('profile', 'keyset')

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
