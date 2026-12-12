import { createError, defineEventHandler } from 'h3'
import { getActorProfile } from '../../utils/admin'
import { urlSlugify } from '~/utils/slug'
import { toNullableNumber } from '../../utils'
import { canManageAssignment } from '~/utils/permissions'
import { keyboardSubmissionBodySchema } from '~/utils/schemas/keyboard'

export default defineEventHandler(async (event) => {
  const { client, user, profile } = await getActorProfile(event)

  const body = await validatedBody(event, keyboardSubmissionBodySchema)
  // The database builds brand_keyboard_slug from brand_slug and slug.
  const keyboardInput = pickTableFields('keyboards', body.keyboard || {}, [
    'brand_keyboard_slug',
  ])

  const slug = urlSlugify(String(keyboardInput.name))

  // Staff submitting through the community form don't need to self-approve.
  const isModerator = canManageAssignment(
    profile,
    `${keyboardInput.brand_slug}`,
  )

  const keyboardPayload = {
    ...keyboardInput,
    slug,
    typing_angle: toNullableNumber(keyboardInput.typing_angle),
    ...getSubmissionAttribution(isModerator, user.sub),
  }

  const { data: keyboard, error: keyboardError } = await client
    .from('keyboards')
    .insert(keyboardPayload)
    .select()
    .single()

  if (keyboardError) {
    throw createError({
      statusCode: 500,
      statusMessage: keyboardError.message,
    })
  }

  return keyboard
})
