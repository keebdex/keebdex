import { serverSupabaseClient } from '#supabase/server'
import { numericIdParamSchema } from '~/utils/schemas/common'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id } = await validatedParams(event, numericIdParamSchema)

  const { data, error } = await client
    .from('colors')
    .delete()
    .eq('id', id)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
