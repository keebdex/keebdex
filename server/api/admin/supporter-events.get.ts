import { createError, defineEventHandler } from 'h3'
import { createPaginationQuerySchema } from '~/utils/schemas/common'
import { requireAdminClient } from '../../utils/admin'

const querySchema = createPaginationQuerySchema({ defaultSize: 10 })

const SUPPORTER_EVENT_COLUMNS =
  'id, provider, type, live_mode, supporter_name, supporter_email, note, amount, currency, status, paid_at, created_at'

/**
 * Supporter payments no account matched yet, newest first, for an admin to
 * link (`POST /api/admin/supporter-events/:id`). Test events are included so
 * a webhook test shows up.
 */
export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { page, size } = await validatedQuery(event, querySchema)

  const from = (page - 1) * size
  const to = from + size - 1

  // Not in the generated types until the migration is applied
  const { data, count, error } = await (client as any)
    .from('supporter_events')
    .select(SUPPORTER_EVENT_COLUMNS, { count: 'exact' })
    .is('user_id', null)
    .order('created_at', { ascending: false })
    .range(from, to)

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
