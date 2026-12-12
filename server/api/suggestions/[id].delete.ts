import { createError, defineEventHandler } from 'h3'
import { numericIdParamSchema } from '~/utils/schemas/common'
import { getActorProfile } from '../../utils/admin'
import {
  getSuggestion,
  suggestionError,
  suggestionsTable,
} from '../../utils/edit-suggestions'

/**
 * Withdraws a suggestion (its submitter, while Pending) or deletes it (staff
 * of its scope). RLS decides; nothing deleted means not allowed.
 */
export default defineEventHandler(async (event) => {
  const { client } = await getActorProfile(event)
  const { id } = await validatedParams(event, numericIdParamSchema, {
    statusMessage: 'Invalid suggestion id',
  })
  const suggestion = await getSuggestion(client, id)

  const { data, error } = await suggestionsTable(client)
    .delete()
    .eq('id', suggestion.id)
    .select('id')

  if (error) throw suggestionError(error)

  if (!data?.length) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Only pending suggestions can be withdrawn.',
    })
  }

  return { success: true }
})
