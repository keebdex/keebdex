import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { Constants } from '~/types/database.types'
import { requireAdminClient } from '../../../utils/admin'

const paramsSchema = z.object({ id: z.uuid() })

const bodySchema = z.object({
  role: z.enum(Constants.public.Enums.user_role, 'Invalid role.').nullish(),
  assignments: z.array(z.string(), 'Invalid assignments.').nullish(),
  supporter: z.boolean('Invalid supporter.').optional(),
})

export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { id } = await validatedParams(event, paramsSchema, {
    statusMessage: 'Invalid user id',
  })
  const body = await validatedBody(event, bodySchema)

  const role = body.role ?? null
  const assignments = Array.isArray(body.assignments)
    ? [
        ...new Set(
          body.assignments.map((item) => item.trim()).filter(Boolean),
        ),
      ]
    : null

  // The Supporter badge is independent of the role; left as is when omitted
  const supporter = body.supporter

  const payload = {
    role,
    assignments,
    ...(supporter !== undefined && { supporter }),
  }

  const { data, error } = await client
    .from('users')
    .update(payload)
    .eq('id', id)
    .select('id, email, role, supporter, assignments')
    .single()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})