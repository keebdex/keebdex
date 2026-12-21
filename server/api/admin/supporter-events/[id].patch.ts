import { createError, defineEventHandler } from 'h3'
import { numericIdParamSchema } from '~/utils/schemas/common'
import { supporterPaymentUpdateBodySchema } from '~/utils/schemas/supporter'
import { requireAdminClient } from '../../../utils/admin'

/**
 * Corrects a Supporter payment an admin added by hand: its account, channel,
 * amount, currency, date, and note (`admin_update_supporter_payment`). The
 * days of perks move with it, and no one is notified. Webhook payments
 * cannot be edited (403). Returns the days the payment now adds.
 */
export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { id } = await validatedParams(event, numericIdParamSchema, {
    statusCode: 404,
    statusMessage: 'Payment not found.',
  })
  const body = await validatedBody(event, supporterPaymentUpdateBodySchema)

  const { data, error } = await client.rpc(
    'admin_update_supporter_payment',
    {
    p_id: id,
    p_user_id: body.user_id,
    p_provider: body.provider,
    p_amount: body.amount,
    p_currency: body.currency.toUpperCase(),
    p_paid_at: body.paid_at ?? undefined,
      p_note: body.note ?? undefined,
    },
  )

  if (error) {
    throw createError(
      error.code === 'P0002'
        ? { statusCode: 404, statusMessage: error.message }
        : error.code === '42501'
          ? { statusCode: 403, statusMessage: error.message }
          : { statusCode: 500, statusMessage: error.message },
    )
  }

  return { credit_days: data }
})
