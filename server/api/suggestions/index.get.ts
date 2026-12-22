import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { getReviewQueueContext } from '../../utils/submission-queue'
import {
  SUGGESTION_COLUMNS,
  suggestionsTable,
  withSuggestionRecords,
} from '../../utils/edit-suggestions'
import { withSubmitters } from '../../utils/revisions'
import { KEEB_MODULES } from '~/utils/keeb-modules'

const querySchema = z.object({
  domain: z.enum(KEEB_MODULES),
})

/**
 * Edits tab of `/{domain}/submissions`: suggestions of one domain and status,
 * newest first, each with its record's current values and, for staff, its
 * submitter. RLS returns the
 * caller's own suggestions plus, for staff, those of their scope; regular
 * users are narrowed to their own here too.
 */
export default defineEventHandler(async (event) => {
  const [{ domain }, { client, user, isModerator, status, page, size, from }] =
    await Promise.all([
      validatedQuery(event, querySchema, { statusMessage: 'Invalid domain' }),
      getReviewQueueContext(event),
    ])

  let request = suggestionsTable(client)
    .select(SUGGESTION_COLUMNS, { count: 'exact' })
    .eq('domain', domain)
    .eq('review_status', status)
    .order('created_at', { ascending: false })
    .range(from, from + size - 1)

  if (!isModerator) {
    request = request.eq('submitted_by', user.sub)
  }

  const { data, count, error } = await request

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const rows = await withSuggestionRecords(client, data || [])

  return {
    data: isModerator ? await withSubmitters(client, rows) : rows,
    count: count || 0,
    page,
    size,
  }
})
