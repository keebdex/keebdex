import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { requireAdminClient } from '../../../utils/admin'
import {
  numericIdParamSchema,
  resolutionNoteSchema,
} from '~/utils/schemas/common'

const bodySchema = z.object({
  resolved: z.boolean(),
  // Optional comment sent to the author with the resolved notification.
  note: resolutionNoteSchema.optional(),
})

// Resolves (or reopens) a feedback. Resolving a signed-in user's feedback
// notifies them through the notify_feedback_resolved trigger.
export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { id } = await validatedParams(event, numericIdParamSchema)
  const { resolved, note } = await validatedBody(event, bodySchema)

  const { data, error } = await client
    .from('feedbacks')
    .update({ resolved, resolution_note: resolved ? note || null : null })
    .eq('id', id)
    .select('id, resolved')
    .single()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
