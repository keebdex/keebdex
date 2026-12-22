import { createError } from 'h3'
import { groupBy } from 'es-toolkit'
import type { H3Event } from 'h3'
import { getActorProfile } from './admin'
import { OWNERS } from './child-submissions'
import {
  PARENT_LOOKUPS,
  VIRTUAL_FIELD_JOINS,
  parentName,
} from './edit-suggestions'
import { omitSensitive } from './index'
import { canManageAnyAssignment } from '~/utils/permissions'
import {
  OWNER_ENTITY_TYPES,
  PAGE_ENTITY_TYPES,
  SUGGESTION_ENTITIES,
  isSuggestionEntityType,
  suggestionRecord,
} from '~/utils/suggestions'
import type { SuggestionEntityType } from '~/utils/suggestions'
import type { KeebModule } from '~/utils/keeb-modules'

type SupabaseClient = Awaited<ReturnType<typeof getActorProfile>>['client']

// `record_revisions`, `revert_revision` and `revision_actors` are not in the
// generated types until the migration is applied, so they go through an
// untyped handle.
export const revisionsTable = (client: SupabaseClient) =>
  (client as any).from('record_revisions')

// `record_name` / `variant_name`: the record's own name at that revision,
// read from the snapshot, so lists under one page can drop the page's name.
export const REVISION_COLUMNS =
  'id, created_at, entity_type, entity_id, domain, scope, parent_key, label, action, changes, source, actor, suggestion_id, reverts_revision, run_id, record_name:snapshot->>name, variant_name:snapshot->>variant_name'

// Lists show no fields, so they leave out `changes` too.
export const REVISION_LIST_COLUMNS = REVISION_COLUMNS.replace(' changes,', '')

/**
 * Revision history is for staff only. RLS narrows what they read to their
 * scope (`can_manage(scope)`); this rejects everyone else up front.
 */
export const requireRevisionStaff = async (event: H3Event) => {
  const actor = await getActorProfile(event)

  if (!canManageAnyAssignment(actor.profile)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  return actor
}

/**
 * Maps database errors from `revert_revision()` to HTTP errors; their
 * messages are written for users. A conflicting undo (`RV409`) lists the
 * fields that changed again in `data.fields`.
 */
export const revisionError = (error: {
  code?: string
  message: string
  details?: string | null
}) => {
  switch (error.code) {
    case 'RV409':
      return createError({
        statusCode: 409,
        statusMessage: error.message,
        data: { fields: (error.details || '').split(',').filter(Boolean) },
      })
    case 'P0002':
      return createError({ statusCode: 404, statusMessage: error.message })
    case '23514':
    case '22023':
    case '22P02':
    case '23502':
    case '23503':
      return createError({ statusCode: 400, statusMessage: error.message })
    case '42501':
      return createError({ statusCode: 403, statusMessage: error.message })
    default:
      return createError({ statusCode: 500, statusMessage: error.message })
  }
}

/**
 * Names and provider avatars of users by id, through `revision_actors()`,
 * since staff other than admins cannot read other users.
 */
export const getActorNames = async (
  client: SupabaseClient,
  userIds: (string | null | undefined)[],
) => {
  const ids = [...new Set(userIds.filter(Boolean))]
  const actors = new Map<
    string,
    { name: string | null; avatar: string | null }
  >()

  if (!ids.length) return actors

  const { data, error } = await (client as any).rpc('revision_actors', {
    p_ids: ids,
  })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  for (const row of data || []) actors.set(row.id, row)

  return actors
}

/**
 * Adds `submitter` (id, name, avatar) to each row of a review queue from its
 * `submitted_by`, null when nobody submitted it. Only staff get the names, so
 * callers skip this for submitters listing their own rows.
 */
export const withSubmitters = async <
  T extends { submitted_by?: string | null },
>(
  client: SupabaseClient,
  rows: T[],
) => {
  const names = await getActorNames(
    client,
    rows.map((row) => row.submitted_by),
  )

  return rows.map((row) => ({
    ...row,
    submitter: row.submitted_by
      ? {
          id: row.submitted_by,
          name: names.get(row.submitted_by)?.name ?? null,
          avatar: names.get(row.submitted_by)?.avatar ?? null,
        }
      : null,
  }))
}

/**
 * Adds `actor_name` / `actor_avatar` to each revision, and for applied
 * suggestions `suggested_by` with the submitter's name and avatar. Names come from
 * `revision_actors()`, since staff other than admins cannot read other users.
 */
export const withRevisionActors = async (
  client: SupabaseClient,
  revisions: any[],
) => {
  const db = client as any
  const suggestionIds = [
    ...new Set(revisions.map((row) => row.suggestion_id).filter(Boolean)),
  ]
  const submitters = new Map<number, string>()

  if (suggestionIds.length) {
    const { data, error } = await db
      .from('edit_suggestions')
      .select('id, submitted_by')
      .in('id', suggestionIds)

    if (error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }

    for (const row of data || []) submitters.set(row.id, row.submitted_by)
  }

  const actors = await getActorNames(client, [
    ...revisions.map((row) => row.actor),
    ...submitters.values(),
  ])

  return revisions.map((row) => {
    const actor = row.actor ? actors.get(row.actor) : undefined
    const submitter = row.suggestion_id
      ? submitters.get(row.suggestion_id)
      : undefined

    return {
      ...row,
      actor_name: actor?.name ?? null,
      actor_avatar: actor?.avatar ?? null,
      suggested_by: submitter
        ? {
            id: submitter,
            name: actors.get(submitter)?.name ?? null,
            avatar: actors.get(submitter)?.avatar ?? null,
          }
        : null,
    }
  })
}

/**
 * Adds `parent_name` to each revision: the name of its page now (a maker,
 * profile, or brand, or a sculpt, keyset, or keyboard after its maker,
 * profile, or brand), or, once that page is gone, the label of the page's own
 * revision when one is in the list.
 */
export const withParentNames = async (
  client: SupabaseClient,
  revisions: any[],
) => {
  const db = client as any
  const names = new Map<string, string | null>()
  // Makers, profiles and brands are their own page, keyed by their own key.
  const lookupOf = (row: { domain: KeebModule; entity_type: string }) => {
    if (!OWNER_ENTITY_TYPES.includes(row.entity_type as SuggestionEntityType)) {
      return PARENT_LOOKUPS[row.domain]
    }

    const { table, key } = OWNERS[row.domain]

    return { table, key, select: `${key}, name` }
  }
  const groups = groupBy(
    revisions.filter((row) => row.parent_key && lookupOf(row)),
    (row) => lookupOf(row).table,
  )

  await Promise.all(
    Object.values(groups).map(async (rows) => {
      const lookup = lookupOf(rows[0])
      const { data, error } = await db
        .from(lookup.table)
        .select(lookup.select)
        .in(lookup.key, [...new Set(rows.map((row) => row.parent_key))])

      if (error) {
        throw createError({ statusCode: 500, statusMessage: error.message })
      }

      for (const parent of data || []) {
        names.set(`${rows[0].domain}:${parent[lookup.key]}`, parentName(parent))
      }
    }),
  )

  // Parent records are their own page.
  const ownLabels = new Map(
    revisions
      .filter((row) => PAGE_ENTITY_TYPES.includes(row.entity_type))
      .map((row) => [`${row.domain}:${row.parent_key}`, row.label]),
  )

  return revisions.map((row) => {
    const key = `${row.domain}:${row.parent_key}`

    return {
      ...row,
      parent_name: names.get(key) || ownLabels.get(key) || null,
    }
  })
}

/**
 * The record a revision belongs to, as it is now, or null once deleted. A
 * keyset also gets `colors`, its color ids sorted ascending, the way its
 * revisions record them.
 */
export const getRevisionRecord = async (
  client: SupabaseClient,
  entityType: string,
  entityId: number,
) => {
  if (!isSuggestionEntityType(entityType)) return null

  const db = client as any
  const { data, error } = await db
    .from(SUGGESTION_ENTITIES[entityType].table)
    .select(['*', VIRTUAL_FIELD_JOINS[entityType]].filter(Boolean).join(', '))
    .eq('id', entityId)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  if (!data) return null

  return omitSensitive(suggestionRecord(entityType, data))
}

/**
 * The record before a revision: nothing for an insert, the snapshot itself
 * for a delete (it holds the row as it was deleted), and for an update the
 * snapshot with the changed fields set back to their previous values.
 */
export const revisionBefore = (revision: {
  action: string
  snapshot: Record<string, unknown>
  changes: Record<string, [unknown, unknown]> | null
}) => {
  if (revision.action === 'insert') return null
  if (revision.action === 'delete') return revision.snapshot

  return {
    ...revision.snapshot,
    ...Object.fromEntries(
      Object.entries(revision.changes || {}).map(([key, [before]]) => [
        key,
        before,
      ]),
    ),
  }
}
