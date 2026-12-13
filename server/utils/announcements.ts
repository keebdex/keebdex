import { createError } from 'h3'

export const ANNOUNCEMENT_FIELDS =
  'key, title, description, icon, color, cta_label, cta_url, display, audience, priority, starts_at, ends_at'

/** The `notification_preferences` key that turns announcement toasts off. */
export const ANNOUNCEMENT_TOASTS_PREFERENCE = 'announcement_toasts'

/** Maps a failed announcement write to an API error. */
export const announcementWriteError = (error: {
  code?: string
  message: string
}) => {
  // unique_violation: the key is taken.
  if (error.code === '23505') {
    return createError({
      statusCode: 409,
      statusMessage: 'An announcement with this key already exists.',
    })
  }

  // check_violation: a table constraint (e.g. cta_url) refused the row.
  if (error.code === '23514') {
    return createError({
      statusCode: 400,
      statusMessage: 'The announcement has an invalid value.',
    })
  }

  // RLS refused the write: only admins write announcements.
  if (error.code === '42501') {
    return createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  return createError({ statusCode: 500, statusMessage: error.message })
}
