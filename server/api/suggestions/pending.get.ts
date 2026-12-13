import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import { SUGGESTION_ENTITY_TYPES } from '~/utils/suggestions'
import {
  SUGGESTION_COLUMNS,
  suggestionsTable,
} from '../../utils/edit-suggestions'

const querySchema = z.object({
  entity_type: z.enum(SUGGESTION_ENTITY_TYPES),
  entity_id: z.coerce.number().int().positive(),
})

/**
 * The caller's pending suggestion for a record, if any, so the Suggest Edit
 * modal reopens it instead of filing a second one.
 */
export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event)

  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const { entity_type, entity_id } = await validatedQuery(event, querySchema, {
    statusMessage: 'Invalid record',
  })

  const client = await serverSupabaseClient(event)
  const { data, error } = await suggestionsTable(client)
    .select(SUGGESTION_COLUMNS)
    .eq('entity_type', entity_type)
    .eq('entity_id', entity_id)
    .eq('submitted_by', user.sub)
    .eq('review_status', 'Pending')
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})
