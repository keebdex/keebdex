import { serverSupabaseClient } from '#supabase/server'
import { sortBy } from 'es-toolkit/compat'
import { z } from 'zod'
import { PUBLISHED_FILTER } from '../../utils'

const paramsSchema = z.object({
  id: z.coerce.number().int().min(1).max(32767),
})

type ColorKeyset = {
  id: number
  name: string
  img: string | null
  profile_keyset_id: string
  start_date: string | null
  end_date: string | null
  ic_date: string | null
  profile: { name: string } | null
}

// One color and the published keysets that use it (the Colors page drawer)
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  // `colors.id` is a smallint: a larger id is no color, not a database error
  const { id } = await validatedParams(event, paramsSchema, {
    statusCode: 404,
    statusMessage: 'Color not found.',
  })

  // Keysets under review stay in the review queue, as on the catalog pages
  const { data, error } = await client
    .from('colors')
    .select(
      'id, system, code, name, hex, keysets:keyset_colors(keyset:keysets!inner(id, name, img, profile_keyset_id, start_date, end_date, ic_date, profile:keyset_profiles(name)))',
    )
    .or(PUBLISHED_FILTER, { referencedTable: 'keysets.keyset' })
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  if (!data) {
    throw createError({ statusCode: 404, statusMessage: 'Color not found.' })
  }

  return {
    ...data,
    // Newest first: the group buy, else the interest check
    keysets: sortBy(
      data.keysets.map(({ keyset }: { keyset: ColorKeyset }) => keyset),
      [(keyset: ColorKeyset) => keyset.start_date || keyset.ic_date || ''],
    ).reverse(),
  }
})
