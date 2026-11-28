import { z } from 'zod'
import { brandSchema } from '~/utils/schemas/keyboard'

const bodySchema = brandSchema.partial().extend({
  invertible_logo: z.boolean().optional(),
})

/**
 * Creates or updates a keyboard brand (`saveOwnerSubmission`): staff add
 * published brands, everyone else proposes one for review; the route param
 * is the slug.
 */
export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'brand')!
  const body = await validatedBody(event, bodySchema)

  return omitSensitive(
    await saveOwnerSubmission(
      event,
      'keyboard',
      slug,
      pickTableFields('keyboard_brands', body),
    ),
  )
})
