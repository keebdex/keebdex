import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { Constants } from '~/types/database.types'
import { paginationQuerySchema } from '~/utils/schemas/common'
import { requireAdminClient } from '../../utils/admin'
import { getActorNames } from '../../utils/revisions'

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
      'id, full_name, email, role, supporter, supporter_until, supporter_link_code, assignments, discord, reddit, qq',
      {
        count: 'exact',
      },
    )
    .order('email')
    .range(from, to)

  if (term) {
    // The link code a supporter shares (KDX-…) finds them fastest
    const pattern = ilikeOrValue(term)
    request = request.or(
      `email.ilike.${pattern},full_name.ilike.${pattern},discord.ilike.${pattern},supporter_link_code.ilike.${pattern}`,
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

  // Provider avatars live on the sign-in account, not in users
  const actors = await getActorNames(
    client,
    (data || []).map((user) => user.id),
  )

  return {
    data: (data || []).map((user) => ({
      ...user,
      avatar: actors.get(user.id)?.avatar ?? null,
    })),
    count: count || 0,
    page,
    size,
  }
})
