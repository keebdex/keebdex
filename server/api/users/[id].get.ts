import { serverSupabaseClient } from '#supabase/server'
import { uuidParamSchema } from '~/utils/schemas/common'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id } = await validatedParams(event, uuidParamSchema)
  const { data, error } = await client
    .from('users')
    .select()
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return { data }
})
