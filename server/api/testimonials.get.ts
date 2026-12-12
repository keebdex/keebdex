import { serverSupabaseClient } from '#supabase/server'
import {
  booleanFlag,
  createPaginationQuerySchema,
} from '~/utils/schemas/common'

const querySchema = createPaginationQuerySchema({
  defaultSize: 12,
  maxSize: 48,
}).extend({
  featured: booleanFlag,
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { page, size, featured } = await validatedQuery(event, querySchema)

  const from = (page - 1) * size
  const to = from + size - 1

  let request = client
    .from('testimonials')
    .select('*', {
      count: 'exact',
    })
    .eq('status', 'Approved')
    .order('id', { ascending: false })
    .range(from, to)

  if (featured) {
    request = request.eq('featured', true)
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
