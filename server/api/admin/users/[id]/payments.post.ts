import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { supporterPaymentBodySchema } from '~/utils/schemas/supporter'
import { requireAdminClient } from '../../../../utils/admin'

const paramsSchema = z.object({ id: z.uuid() })

/**
 * Records a payment with no webhook (PayPal, or a past donation) for a user
 * and adds the days of perks it earns (`admin_add_supporter_payment`).
 * Returns the user's new `supporter` and `supporter_until`.
 */
export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { id } = await validatedParams(event, paramsSchema, {
    statusMessage: 'Invalid user id',
  })
  const body = await validatedBody(event, supporterPaymentBodySchema)

  // Not in the generated types until the migration is applied
  const { error } = await (client as any).rpc('admin_add_supporter_payment', {
    p_user_id: id,
    p_provider: body.provider,
    p_amount: body.amount,
    p_currency: body.currency.toUpperCase(),
    p_paid_at: body.paid_at ?? null,
    p_note: body.note ?? null,
  })

  if (error) {
    throw createError(
      error.code === 'P0002'
        ? { statusCode: 404, statusMessage: 'User not found.' }
        : { statusCode: 500, statusMessage: error.message },
    )
  }

  const { data, error: userError } = await (client as any)
    .from('users')
    .select('id, supporter, supporter_until')
    .eq('id', id)
    .single()

  if (userError) {
    throw createError({ statusCode: 500, statusMessage: userError.message })
  }

  return data
})
