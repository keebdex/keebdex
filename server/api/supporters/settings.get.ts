import { serverSupabaseClient } from '#supabase/server'
import { SUPPORTER_DEFAULT_RATE } from '~/utils/supporters'

/**
 * How payments turn into Supporter perks (`supporter_settings`): every
 * `usd_per_month` earns 30 days times `bonus_multiplier`. Public, for the
 * Support modal and the Supporter settings.
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)

  // Not in the generated types until the migration is applied
  const { data, error } = await (client as any)
    .from('supporter_settings')
    .select('usd_per_month, bonus_multiplier')
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data ?? SUPPORTER_DEFAULT_RATE
})
