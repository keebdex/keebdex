import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { Constants } from '~/types/database.types'
import { getActorProfile } from '../../utils/admin'
import { urlSlugify } from '~/utils/slug'
import { toNullableNumber } from '../../utils'
import { canManageAssignment } from '~/utils/permissions'
import { keyboardBaseSchema } from '~/utils/schemas/keyboard'

const emptyToNull = (value: unknown) => (value === '' ? null : value)

const bodySchema = z
  .object({
    keyboard: keyboardBaseSchema
      .extend({
        name: z.string().optional(),
        brand_slug: z.string().nullish(),
        top_case_styles: z
          .array(z.enum(Constants.public.Enums.keyboard_top_case_style))
          .nullish(),
        typing_angle: z.preprocess(
          emptyToNull,
          z.coerce.number().min(0).max(30).nullish(),
        ),
      })
      .partial()
      .optional(),
  })
  .refine(
    (data) =>
      !!data.keyboard?.name?.trim() && !!data.keyboard?.brand_slug?.trim(),
    'Missing keyboard name or brand',
  )

export default defineEventHandler(async (event) => {
  const { client, user, profile } = await getActorProfile(event)

  const body = await validatedBody(event, bodySchema)
  // The database builds brand_keyboard_slug from brand_slug and slug.
  const keyboardInput = pickTableFields('keyboards', body.keyboard || {}, [
    'brand_keyboard_slug',
  ])

  const slug = urlSlugify(String(keyboardInput.name))

  // Staff submitting through the community form don't need to self-approve.
  const isModerator =
    canManageAssignment(profile, `${keyboardInput.brand_slug}`)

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
