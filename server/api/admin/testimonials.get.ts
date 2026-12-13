import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { paginationQuerySchema } from '~/utils/schemas/common'
import { requireAdminClient } from '../../utils/admin'

const querySchema = paginationQuerySchema.extend({
  featured: z.enum(['all', 'featured', 'hidden']).default('all'),
})

export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { page, size, featured } = await validatedQuery(event, querySchema)

  const from = (page - 1) * size
  const to = from + size - 1

  let request = client
    .from('testimonials')
    .select('*', {
      count: 'exact',
    })
    .order('id', { ascending: false })
    .range(from, to)

  if (featured === 'featured') {
    request = request.eq('featured', true)
  } else if (featured === 'hidden') {
    request = request.eq('featured', false)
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
