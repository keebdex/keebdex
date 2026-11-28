import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { getActorProfile } from '../../utils/admin'
import { urlSlugify } from '~/utils/slug'
import { canManageAssignment } from '~/utils/permissions'
import { keysetFieldsSchema } from '~/utils/schemas/keyset'

const bodySchema = z
  .object({
    keyset: keysetFieldsSchema
      .extend({
        name: z.string().optional(),
        profile_id: z.string().optional(),
      })
      .partial()
      .optional(),
  })
  .refine(
    (data) => !!data.keyset?.name?.trim() && !!data.keyset?.profile_id?.trim(),
    'Missing keyset name or profile',
  )

export default defineEventHandler(async (event) => {
  const { client, user, profile } = await getActorProfile(event)

  const body = await validatedBody(event, bodySchema)
  // The database builds profile_keyset_id from profile_id and slug.
  const keysetInput = pickTableFields('keysets', body.keyset || {}, [
    'profile_keyset_id',
  ])

  const slug = urlSlugify(String(keysetInput.name))

  // Staff submitting through the community form don't need to self-approve.
  const isModerator =
    canManageAssignment(profile, `${keysetInput.profile_id}/${slug}`)

  const keysetPayload = {
    ...keysetInput,
    slug,
    ...getSubmissionAttribution(isModerator, user.sub),
  }

  const { data: keyset, error: keysetError } = await client
    .from('keysets')
    .insert(keysetPayload)
    .select()
    .single()

  if (keysetError) {
    throw createError({ statusCode: 500, statusMessage: keysetError.message })
  }

  return keyset
})
