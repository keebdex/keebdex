import { serverSupabaseClient } from '#supabase/server'
import { numericIdParamSchema } from '~/utils/schemas/common'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id } = await validatedParams(event, numericIdParamSchema, {
    statusMessage: 'Invalid release ID',
  })

  // Check if release has variants
  const { count, error: countError } = await client
    .from('keyboard_variants')
    .select('id', { count: 'exact', head: true })
    .eq('release_id', id)

  if (countError) {
    throw createError({
      statusCode: 500,
      statusMessage: countError.message,
    })
  }

  if (count && count > 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Cannot delete release with variants',
    })
  }

  const { data, error } = await client
    .from('keyboard_releases')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  // RLS filters rows silently, so an empty result means nothing was allowed.
  if (!data?.length) {
    throw createError({
      statusCode: 403,
      statusMessage: "You can't delete this release in its current state",
    })
  }

  return { success: true }
})
