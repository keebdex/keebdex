import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { Constants } from '~/types/database.types'
import { paginationQuerySchema } from '~/utils/schemas/common'
import { requireAdminClient } from '../../utils/admin'

const querySchema = paginationQuerySchema.extend({
  term: z.string().trim().default(''),
  role: z
    .enum(['all', 'supporter', ...Constants.public.Enums.user_role])
    .or(z.literal(''))
    .default(''),
})

export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { page, size, term, role } = await validatedQuery(event, querySchema)

  const from = (page - 1) * size
  const to = from + size - 1

  let request = client
    .from('users')
    .select(
      'id, full_name, email, role, supporter, supporter_until, assignments, discord, reddit, qq',
      {
        count: 'exact',
      },
    )
    .order('email')
    .range(from, to)

  if (term) {
    const pattern = ilikeOrValue(term)
    request = request.or(
      `email.ilike.${pattern},full_name.ilike.${pattern},discord.ilike.${pattern}`,
    )
  }

  // `supporter` filters by the Supporter badge, any other value by role
  if (role === 'supporter') {
    request = request.eq('supporter', true)
  } else if (role !== 'all' && role) {
    request = request.eq('role', role)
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
