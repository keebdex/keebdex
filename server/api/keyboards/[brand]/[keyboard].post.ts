import { z } from 'zod'
import { Constants } from '~/types/database.types'
import { omitSensitive, toNullableNumber } from '../../../utils'
import { canManageAssignment } from '~/utils/permissions'
import { keyboardBaseSchema } from '~/utils/schemas/keyboard'

const emptyToNull = (value: unknown) => (value === '' ? null : value)

const bodySchema = keyboardBaseSchema
  .extend({
    id: z.coerce.number().int().positive().optional(),
    top_case_styles: z
      .array(z.enum(Constants.public.Enums.keyboard_top_case_style))
      .nullish(),
    typing_angle: z.preprocess(
      emptyToNull,
      z.coerce.number().min(0).max(30).nullish(),
    ),
    review_status: z.enum(Constants.public.Enums.review_status).nullish(),
  })
  .partial()

export default defineEventHandler(async (event) => {
  const { client, user, profile } = await getActorProfile(event)
  // The database builds brand_keyboard_slug from brand_slug and slug.
  const rawBody = await validatedBody(event, bodySchema)
  const body = pickTableFields('keyboards', rawBody, [
    'brand_keyboard_slug',
    ...MODERATION_FIELDS,
  ])
  const { brand } = getRouterParams(event)

  const isStaff =
    canManageAssignment(profile, brand)

  // Approving keeps the keyboard's status-less releases and variants in
  // review.
  const moderation = await getPageSaveModeration({
    client,
    table: 'keyboards',
    id: body.id,
    status: rawBody?.review_status,
    userId: user.sub,
    isStaff,
    children: (keyboard) => {
      const match = { brand_keyboard_slug: keyboard.brand_keyboard_slug }

      return [
        { table: 'keyboard_releases', match },
        { table: 'keyboard_variants', match },
      ]
    },
  })

  const payload = {
    ...body,
    ...moderation,
    typing_angle: toNullableNumber(body.typing_angle),
  }

  const { data, error } = body.id
    ? await client
        .from('keyboards')
        .update(payload)
        .eq('id', body.id as number)
        .select()
        .maybeSingle()
    : await client
        .from('keyboards')
        .insert(payload as any)
        .select()
        .single()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  // RLS filters rows silently, so no row back means the edit was refused.
  if (body.id && !data) {
    throw createError({
      statusCode: 403,
      statusMessage: "You can't edit this keyboard in its current state",
    })
  }

  return omitSensitive(data)
})
