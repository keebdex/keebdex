import { z } from 'zod'
import { makerSchema } from '~/utils/schemas/artisan'

const bodySchema = makerSchema.partial().extend({
  bio: z.string().nullish().or(z.string().min(0).max(0)),
  invertible_logo: z.boolean().optional(),
})

/**
 * Creates or updates a maker (`saveOwnerSubmission`): staff add published
 * makers, everyone else proposes one for review; the route param is the
 * maker_id.
 */
export default defineEventHandler(async (event) => {
  const makerId = getRouterParam(event, 'maker')!
  const body = await validatedBody(event, bodySchema)

  return omitSensitive(
    await saveOwnerSubmission(
      event,
      'artisan',
      makerId,
      pickTableFields('artisan_makers', body),
    ),
  )
})
