import { createError, defineEventHandler } from 'h3'
import { z } from 'zod'
import { getActorProfile } from '../../../utils/admin'
import {
  candidateParamsError,
  candidatesTable,
  getCandidate,
} from '../../../utils/ingest'
import { DISMISS_REASONS } from '~/utils/ingest'
import { canManageAnyAssignment } from '~/utils/permissions'
import { numericIdParamSchema } from '~/utils/schemas/common'

const candidateActionSchema = z.discriminatedUnion(
  'action',
  [
    z.object({
      action: z.literal('dismiss'),
      note: z.preprocess(
        (value) => (typeof value === 'string' ? value.trim() || null : null),
        z
          .enum(DISMISS_REASONS, { error: 'Invalid dismiss reason.' })
          .nullable(),
      ),
    }),
    z.object({ action: z.literal('restore') }),
  ],
  { error: 'Invalid action' },
)

const NEWER_WAITING =
  'A newer reading of this thread is waiting for review; review that one instead.'

/**
 * Dismisses a waiting discovered keyset (`{ action: 'dismiss', note? }`) or
 * restores a dismissed one (`{ action: 'restore' }`). RLS limits it to the
 * staff who can read the candidate, and `guard_candidate()` allows only
 * these moves and stamps who and when.
 */
export default defineEventHandler(async (event) => {
  const { id } = await validatedParams(
    event,
    numericIdParamSchema,
    candidateParamsError,
  )
  const { client, profile } = await getActorProfile(event)

  if (!canManageAnyAssignment(profile)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  const body = await validatedBody(event, candidateActionSchema)
  const { action } = body
  const note = body.action === 'dismiss' ? body.note : null

  const candidate = await getCandidate(client, id)
  const from = action === 'dismiss' ? 'new' : 'dismissed'

  if (candidate.state !== from) {
    throw createError({
      statusCode: 409,
      statusMessage: 'This keyset was already reviewed; reload to see it.',
    })
  }

  // Only one candidate of a thread waits at a time (candidates_one_new_idx).
  if (action === 'restore') {
    const { count, error } = await candidatesTable(client)
      .select('id', { count: 'exact', head: true })
      .eq('thread_id', candidate.thread_id)
      .eq('module', candidate.module)
      .eq('state', 'new')

    if (error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }

    if (count) {
      throw createError({ statusCode: 409, statusMessage: NEWER_WAITING })
    }
  }

  const { data, error } = await candidatesTable(client)
    .update(
      action === 'dismiss'
        ? { state: 'dismissed', review_note: note }
        : { state: 'new', review_note: null },
    )
    .eq('id', id)
    .eq('state', from)
    .select('id, state')

  if (error) {
    throw createError(
      error.code === '23505'
        ? { statusCode: 409, statusMessage: NEWER_WAITING }
        : { statusCode: 500, statusMessage: error.message },
    )
  }

  // RLS filters rows silently, so an empty result means it was refused.
  if (!data?.length) {
    throw createError({
      statusCode: 409,
      statusMessage: 'This keyset was already reviewed; reload to see it.',
    })
  }

  return data[0]
})
