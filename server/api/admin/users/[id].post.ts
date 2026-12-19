import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { Constants } from '~/types/database.types'
import { supporterUntilSchema } from '~/utils/schemas/supporter'
import { requireAdminClient } from '../../../utils/admin'

const paramsSchema = z.object({ id: z.uuid() })

const bodySchema = z.object({
  role: z.enum(Constants.public.Enums.user_role).nullish(),
  assignments: z.array(z.string()).nullish(),
  supporter: z.boolean().optional(),
  supporter_until: supporterUntilSchema.optional(),
})

export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { id } = await validatedParams(event, paramsSchema, {
    statusMessage: 'Invalid user id',
  })
  const body = await validatedBody(event, bodySchema)

  const role = body.role ?? null
  const assignments = Array.isArray(body.assignments)
    ? [...new Set(body.assignments.map((item) => item.trim()).filter(Boolean))]
    : null

  // The Supporter badge and when its perks end are independent of the role;
  // each is left as is when omitted
  const { supporter, supporter_until } = body

  const payload = {
    role,
    assignments,
    ...(supporter !== undefined && { supporter }),
    ...(supporter_until !== undefined && { supporter_until }),
  }

  // supporter_until is not in the generated types until the migration is
  // applied
  const { data, error } = await (client as any)
    .from('users')
    .update(payload)
    .eq('id', id)
    .select('id, email, role, supporter, supporter_until, assignments')
    .single()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
