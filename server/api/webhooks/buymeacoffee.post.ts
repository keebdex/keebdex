import { serverSupabaseClient } from '#supabase/server'
import { createError, defineEventHandler, getHeader, readRawBody } from 'h3'

/**
 * Buy Me a Coffee webhook (donations, the Keeb Spark membership). The body is
 * read raw because its HMAC-SHA256 signature (`x-signature-sha256`) covers the
 * exact bytes; `record_supporter_event()` checks it against the secret in
 * Supabase Vault, records the event once per event id, matches it to an
 * account, and adds the days of perks it earns. The Worker holds no secret.
 */
export default defineEventHandler(async (event) => {
  const body = await readRawBody(event, 'utf8')
  const signature = getHeader(event, 'x-signature-sha256')

  if (!body || !signature) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Signed body is required.',
    })
  }

  const client = await serverSupabaseClient(event)

  // Not in the generated types until the migration is applied
  const { data, error } = await (client as any).rpc('record_supporter_event', {
    p_body: body,
    p_signature: signature,
  })

  if (error) {
    throw createError(
      error.code === '28000'
        ? { statusCode: 401, statusMessage: 'Invalid signature.' }
        : error.code === '22023' || error.code === '22P02'
          ? { statusCode: 400, statusMessage: 'Invalid event.' }
          : { statusCode: 500, statusMessage: error.message },
    )
  }

  return data
})
