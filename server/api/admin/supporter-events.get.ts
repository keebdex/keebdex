import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { createPaginationQuerySchema } from '~/utils/schemas/common'
import { requireAdminClient } from '../../utils/admin'

const querySchema = createPaginationQuerySchema({ defaultSize: 10 }).extend({
  view: z.enum(['unmatched', 'all']).catch('unmatched'),
})

const SUPPORTER_EVENT_COLUMNS =
  'id, provider, type, live_mode, supporter_name, supporter_email, note, amount, currency, credit_days, paid_at, webhook_type:payload->>type, recorder:users!supporter_events_recorded_by_fkey(full_name, email)'

// Only matched payments have an account to show
const USER_COLUMN = 'user:users!supporter_events_user_id_fkey(id, full_name, email)'

/**
 * Supporter payments, newest first: `view=unmatched` (default) lists those no
 * account matched yet, for an admin to link
 * (`POST /api/admin/supporter-events/:id`); `view=all` every payment with its
 * account. Test events are included so a webhook test shows up.
 * `webhook_type` is null for payments an admin added by hand (no payload),
 * and `recorder` is the admin who added or linked one.
 */
export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { page, size, view } = await validatedQuery(event, querySchema)

  const from = (page - 1) * size
  const to = from + size - 1

  // Not in the generated types until the migration is applied
  let request = (client as any)
    .from('supporter_events')
    .select(
      view === 'all'
        ? `${SUPPORTER_EVENT_COLUMNS}, ${USER_COLUMN}`
        : SUPPORTER_EVENT_COLUMNS,
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(from, to)

  if (view === 'unmatched') {
    request = request.is('user_id', null)
  }

  const { data, count, error } = await request

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return {
    data: data || [],
    count: count || 0,
    page,
    size,
  }
})
