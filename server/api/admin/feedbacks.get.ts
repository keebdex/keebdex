import { createError, defineEventHandler } from 'h3'
import { booleanFlag, paginationQuerySchema } from '~/utils/schemas/common'
import { requireAdminClient } from '../../utils/admin'

const querySchema = paginationQuerySchema.extend({
  resolved: booleanFlag,
})

export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { page, size, resolved } = await validatedQuery(event, querySchema)

  const from = (page - 1) * size
  const to = from + size - 1

  let request = client
    .from('feedbacks')
    // Signed-in authors' name and email come from their profile.
    .select(
      '*, submitter:users!feedbacks_submitted_by_fkey(full_name, email)',
      {
        count: 'exact',
      },
    )
    .order('id', { ascending: false })
    .range(from, to)

  if (resolved) {
    request = request.eq('resolved', true)
  } else {
    request = request.eq('resolved', false)
  }

  const { data, count, error } = await request

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return {
    data: data || [],
    count: count || 0,
    page,
    size,
  }
})
