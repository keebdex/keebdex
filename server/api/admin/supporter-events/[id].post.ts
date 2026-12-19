import { createError, defineEventHandler } from 'h3'
import { numericIdParamSchema } from '~/utils/schemas/common'
import { supporterLinkBodySchema } from '~/utils/schemas/supporter'
import { requireAdminClient } from '../../../utils/admin'

/**
 * Links an unmatched Supporter payment to an account, together with the
 * other unmatched payments of the same subscription or payer, and adds the
 * days of perks they earn (`admin_link_supporter_event`). Returns how many
 * payments it linked.
 */
export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { id } = await validatedParams(event, numericIdParamSchema, {
    statusCode: 404,
    statusMessage: 'Payment not found.',
  })
  const { user_id } = await validatedBody(event, supporterLinkBodySchema)

  // Not in the generated types until the migration is applied
  const { data, error } = await (client as any).rpc(
    'admin_link_supporter_event',
    { p_event_id: id, p_user_id: user_id },
  )

  if (error) {
    throw createError(
      error.code === 'P0002'
        ? { statusCode: 404, statusMessage: error.message }
        : error.code === '23505'
          ? { statusCode: 409, statusMessage: error.message }
          : { statusCode: 500, statusMessage: error.message },
    )
  }

  return { linked: data as number }
})
