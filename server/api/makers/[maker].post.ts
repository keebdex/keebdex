import { makerBodySchema } from '~/utils/schemas/artisan'

/**
 * Creates or updates a maker (`saveOwnerSubmission`): staff add published
 * makers, everyone else proposes one for review; the route param is the
 * maker_id.
 */
export default defineEventHandler(async (event) => {
  const makerId = getRouterParam(event, 'maker')!
  const body = await validatedBody(event, makerBodySchema)

  return omitSensitive(
    await saveOwnerSubmission(
      event,
      'artisan',
      makerId,
      pickTableFields('artisan_makers', body),
    ),
  )
})
