import { z } from 'zod'
import { normalizeFields, omitSensitive } from '../../../../utils'
import { keyboardReleaseSchema } from '~/utils/schemas/keyboard'

const emptyToNull = (value: unknown) => (value === '' ? null : value)

const bodySchema = keyboardReleaseSchema
  .extend({
    id: z.coerce.number().int().positive().optional(),
    order: z.preprocess(emptyToNull, z.coerce.number().int().nullish()),
    release_year: z.preprocess(
      emptyToNull,
      z.coerce.number().min(1900).max(2100).nullish(),
    ),
    msrp_price: z.preprocess(emptyToNull, z.coerce.number().min(0).nullish()),
  })
  .partial()

export default defineEventHandler(async (event) => {
  const { brand, keyboard } = getRouterParams(event)
  const brandKeyboardSlug = `${brand}/${keyboard}`

  const { client, user, isStaff, attribute } = await getChildSubmissionContext(
    event,
    'keyboard',
    brandKeyboardSlug,
  )
  const body = pickTableFields(
    'keyboard_releases',
    await validatedBody(event, bodySchema),
    MODERATION_FIELDS,
  )

  const payload = {
    ...normalizeFields(body, {
      numbers: ['release_year', 'msrp_price'],
      optional: ['currency'],
      arrays: [
        'case_materials',
        'pcb_types',
        'plate_materials',
        'weight_materials',
        'top_case_styles',
      ],
    }),
    brand_slug: brand,
    brand_keyboard_slug: brandKeyboardSlug,
  }

  if (body.id) {
    const { data } = await updateChildSubmission({
      client,
      table: 'keyboard_releases',
      match: { id: body.id as number, brand_keyboard_slug: brandKeyboardSlug },
      payload,
      userId: user.sub,
      isStaff,
      label: 'release',
    })

    return omitSensitive(data)
  }

  const { data, error } = await client
    .from('keyboard_releases')
    .insert(attribute(payload) as any)
    .select()
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return omitSensitive(data)
})
