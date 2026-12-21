import { createError, defineEventHandler } from 'h3'
import { requireAdminClient } from '../../../utils/admin'

/**
 * Supporter totals for `/admin/supporters`, from live payments only: what
 * came in, all time and this month (UTC), per currency, net of refunds; how
 * many accounts have supported; and how many payments still wait for an
 * account. Perks an admin set by hand, with no payment, count nowhere here.
 */
export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const now = new Date()
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
  ).toISOString()

  const [events, unmatched] = await Promise.all([
    client
      .from('supporter_events')
      .select('amount, currency, credit_days, type, paid_at, user_id')
      .eq('live_mode', true)
      .not('applied_at', 'is', null),
    client
      .from('supporter_events')
      .select('id', { count: 'exact', head: true })
      .eq('live_mode', true)
      .is('user_id', null),
  ])

  const error = events.error || unmatched.error
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  // Each currency on its own: payments are not converted
  const total: Record<string, number> = {}
  const month: Record<string, number> = {}
  const supporters = new Set<string>()

  for (const payment of events.data) {
    // A payment that earned days counts; a refund takes its amount back;
    // membership updates with no new period carry no money
    const sign =
      payment.type === 'donation.refunded'
        ? -1
        : payment.credit_days > 0
          ? 1
          : 0
    if (!sign || payment.amount == null) continue

    if (sign > 0 && payment.user_id) supporters.add(payment.user_id)

    const currency = payment.currency || 'USD'
    const amount = sign * Number(payment.amount)

    total[currency] = (total[currency] || 0) + amount
    if (payment.paid_at >= monthStart) {
      month[currency] = (month[currency] || 0) + amount
    }
  }

  return {
    total,
    month,
    supporters: supporters.size,
    unmatched: unmatched.count || 0,
  }
})
