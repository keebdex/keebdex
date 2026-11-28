import { z } from 'zod'
import { booleanFlag } from '~/utils/schemas/common'

const querySchema = z.object({
  before: z
    .string()
    .refine((value) => !value || !Number.isNaN(Date.parse(value)), 'Invalid cursor')
    .optional(),
  unread: booleanFlag,
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(NOTIFICATION_PAGE_SIZE)
    .default(NOTIFICATION_PAGE_SIZE),
})

// The user's notifications, newest first. `before` (an ISO `created_at`) pages
// to older ones; `unread=1` keeps unread ones only.
export default defineEventHandler(async (event) => {
  const { client } = await getNotificationsContext(event)
  const { before, unread, limit: size } = await validatedQuery(
    event,
    querySchema,
  )

  let query = client
    .from('notifications')
    .select(NOTIFICATION_FIELDS)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(size + 1)

  if (before) query = query.lt('created_at', before)

  if (unread) query = query.is('read_at', null)

  const [{ data, error }, unreadCount] = await Promise.all([
    query,
    getUnreadCount(client),
  ])

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const rows = data || []

  return {
    data: rows.slice(0, size),
    hasMore: rows.length > size,
    unread: unreadCount,
  }
})
