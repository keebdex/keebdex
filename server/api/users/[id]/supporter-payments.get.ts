import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import { SUPPORTER_PAYMENT_TYPES } from '~/utils/supporters'

const SUPPORTER_PAYMENT_COLUMNS =
  'id, provider, type, amount, currency, credit_days, paid_at, applied_at'

/**
 * The session user's own Supporter payments, newest first, with the days of
 * perks each earned. Session-owner-only; test events (live_mode false) are
 * left out.
 */
export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event)
  if (!user)
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  if (user.sub !== event.context.params?.id)
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })

  const client = await serverSupabaseClient(event)

  // Not in the generated types until the migration is applied
  const { data, error } = await (client as any)
    .from('supporter_events')
    .select(SUPPORTER_PAYMENT_COLUMNS)
    .eq('user_id', user.sub)
    .eq('live_mode', true)
    .in('type', SUPPORTER_PAYMENT_TYPES)
    .order('paid_at', { ascending: false })
    .limit(50)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data ?? []
})
