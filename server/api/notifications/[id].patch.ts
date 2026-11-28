import { z } from 'zod'
import { uuidParamSchema } from '~/utils/schemas/common'

const bodySchema = z.object({ read: z.boolean() }).strict()

// Marks one notification as read (`{ read: true }`) or unread again.
export default defineEventHandler(async (event) => {
  const { client } = await getNotificationsContext(event)
  const { id } = await validatedParams(event, uuidParamSchema, {
    statusCode: 404,
    statusMessage: 'Notification not found',
  })

  const { read } = await validatedBody(event, bodySchema)

  const { data, error } = await client
    .from('notifications')
    .update({ read_at: read ? new Date().toISOString() : null })
    .eq('id', id)
    .select(NOTIFICATION_FIELDS)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  // RLS hides other users' notifications, so nothing back means not found.
  if (!data) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Notification not found',
    })
  }

  return { data, unread: await getUnreadCount(client) }
})
