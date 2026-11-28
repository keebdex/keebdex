import { optionalSlugSchema } from '~/utils/schemas/common'
import { keysetProfileSchema } from '~/utils/schemas/keyset'

const bodySchema = keysetProfileSchema.partial().extend({
  profile_id: optionalSlugSchema,
})

/**
 * Creates or updates a keyset profile (`saveOwnerSubmission`): staff add
 * published profiles, everyone else proposes one for review; the route param
 * is the profile_id.
 */
export default defineEventHandler(async (event) => {
  const profileId = getRouterParam(event, 'profile')!
  const body = await validatedBody(event, bodySchema)

  return omitSensitive(
    await saveOwnerSubmission(
      event,
      'keyset',
      profileId,
      pickTableFields('keyset_profiles', body),
    ),
  )
})
