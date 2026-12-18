import { createError, defineEventHandler } from 'h3'
import { getActorProfile } from '../../utils/admin'
import { getAssignmentScope } from '../../utils/child-submissions'
import { suggestionsTable } from '../../utils/edit-suggestions'
import { candidatesTable } from '../../utils/ingest'
import {
  KEYBOARD_QUEUE,
  KEYSET_QUEUE,
  countGroupedPending,
} from '../../utils/submission-queue'
import { canManageAnyAssignment } from '~/utils/permissions'
import { KEEB_MODULES } from '~/utils/keeb-modules'
import type { KeebModule } from '~/utils/keeb-modules'

/**
 * What waits for the staff member's review, per module: Pending submissions
 * (colorways, kits, variants, counted like the New tab's Pending filter) and
 * Pending edit suggestions of their scope (the Edits tab, without their own),
 * and the discovered keysets waiting in `ingest.candidates` (the keyset
 * Discovered tab; RLS limits them to the caller's scope).
 * Drives the badges of the sidebar's Submissions links; never a notification.
 */
export default defineEventHandler(async (event) => {
  const { client, user, profile } = await getActorProfile(event)

  if (!canManageAnyAssignment(profile)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  const scope = getAssignmentScope(profile)

  // GET with no rows rather than HEAD, so a failed count carries a message
  const countColorways = async () => {
    let request = client
      .from('artisan_colorways')
      .select('id', { count: 'exact' })
      .eq('review_status', 'Pending')
      .limit(0)

    if (scope) request = request.in('maker_id', scope)

    const { count, error } = await request

    if (error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }

    return count || 0
  }

  // RLS returns suggestions of the caller's scope plus their own, so their
  // own (made outside their scope) are left out.
  const countEdits = async (domain: KeebModule) => {
    const { count, error } = await suggestionsTable(client)
      .select('id', { count: 'exact' })
      .eq('domain', domain)
      .eq('review_status', 'Pending')
      .neq('submitted_by', user.sub)
      .limit(0)

    if (error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }

    return (count as number) || 0
  }

  // Zero, not a failed request, where the `ingest` schema is not exposed
  // yet: the other badges still load.
  const countDiscovered = async () => {
    const { count, error } = await candidatesTable(client)
      .select('id', { count: 'exact', head: true })
      .eq('module', 'Keyset')
      .eq('state', 'new')

    if (error) {
      console.error('count discovered keysets error', error)
      return 0
    }

    return (count as number) || 0
  }

  // A count that fails (a statement timeout when the database stalls) shows
  // as 0 instead of failing every badge; the error is logged with its label
  const orZero = (label: string, count: Promise<number>) =>
    count.catch((error) => {
      console.error(`count pending ${label} error`, error)
      return 0
    })

  const [artisan, keyset, keyboard, discovered, ...edits] = await Promise.all([
    orZero('colorways', countColorways()),
    orZero(
      'kits',
      countGroupedPending(client, KEYSET_QUEUE, { userId: user.sub, scope }),
    ),
    orZero(
      'variants',
      countGroupedPending(client, KEYBOARD_QUEUE, { userId: user.sub, scope }),
    ),
    countDiscovered(),
    ...KEEB_MODULES.map((domain) => orZero(`${domain} edits`, countEdits(domain))),
  ])

  const submissions = { artisan, keyset, keyboard }

  return Object.fromEntries(
    KEEB_MODULES.map((domain, i) => [
      domain,
      {
        submissions: submissions[domain],
        edits: edits[i] || 0,
        discovered: domain === 'keyset' ? discovered : 0,
      },
    ]),
  ) as Record<
    KeebModule,
    { submissions: number; edits: number; discovered: number }
  >
})
