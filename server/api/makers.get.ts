import { serverSupabaseClient } from '#supabase/server'
import { sortBy } from 'es-toolkit/compat'
import { z } from 'zod'
import { booleanFlag } from '~/utils/schemas/common'
import { omitSensitive, publishedOrOwnFilter } from '../utils'

const querySchema = z.object({ own: booleanFlag })

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { own } = await validatedQuery(event, querySchema)
  // Makers under review stay out of the list (`?own=1` adds the caller's).
  const { data, error } = await client
    .from('artisan_makers')
    .select()
    .or(await publishedOrOwnFilter(event, own))

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return sortBy(data?.map(omitSensitive), 'maker_id')
})
