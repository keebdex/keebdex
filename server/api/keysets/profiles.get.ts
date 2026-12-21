import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'
import { omitSensitive, publishedOrOwnFilter } from '../../utils'
import { Constants } from '~/types/database.types'
import { booleanFlag } from '~/utils/schemas/common'

const groups = new Set<string>(Constants.public.Enums.keyset_profile_group)
const querySchema = z.object({ own: booleanFlag })

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { own } = await validatedQuery(event, querySchema)

  const { data, error } = await client
    .from('keyset_profiles')
    .select('*')
    // Profiles under review stay out of the catalog (`?own=1` adds the
    // caller's, for the keyset wizard).
    .or(await publishedOrOwnFilter(event, own))
    .order('profile')
    .order('name')

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  const groupedProfiles = (data || []).reduce<
    Record<string, Record<string, string>>
  >((acc, row) => {
    const group =
      row.profile && groups.has(row.profile) ? row.profile : 'Others'

    if (!acc[group]) {
      acc[group] = {}
    }

    acc[group][row.profile_id] = row.name

    return acc
  }, {})

  const manufacturers = (data || []).reduce<Record<string, string>>(
    (acc, row) => {
      acc[row.profile_id] = row.name
      return acc
    },
    {},
  )

  return {
    profiles: data?.map(omitSensitive),
    groupedProfiles,
    manufacturers,
  }
})
