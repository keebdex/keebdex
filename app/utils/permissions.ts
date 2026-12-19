// Shared, isomorphic permission logic reused by both the Pinia user store
// (client) and Nitro server utils (server/utils/admin.ts), so the
// admin/editor/maker/designer rules are defined in exactly one place.

export type AssignableProfile = {
  role?: string | null
  assignments?: string[] | null
}

/**
 * - admin: can manage everything
 * - editor: can manage everything, or only pages they're assigned to
 * - maker / designer: can only manage pages they're assigned to
 */
export function canManageAssignment(
  profile: AssignableProfile | null | undefined,
  page: string | undefined,
): boolean {
  if (!profile?.role) return false

  switch (profile.role) {
    case 'admin':
      return true
    case 'editor':
      return (
        !profile.assignments || !!profile.assignments.includes(page as string)
      )
    case 'maker':
    case 'designer':
      return (
        !!profile.assignments && profile.assignments.includes(page as string)
      )
    default:
      return false
  }
}

/**
 * Whether a profile can manage at least one page for a given role, without
 * checking a specific assignment (e.g. to decide whether to show a
 * moderation dashboard/nav link).
 */
export function canManageAnyAssignment(
  profile: AssignableProfile | null | undefined,
): boolean {
  if (!profile?.role) return false

  switch (profile.role) {
    case 'admin':
    case 'editor':
      return true
    case 'maker':
    case 'designer':
      return !!profile.assignments?.length
    default:
      return false
  }
}

/**
 * Whether a profile manages every page: admins, and editors without
 * assignments. Only they add a maker, keyset profile, or keyboard brand
 * published, since assignments are plain keys shared by every module (a
 * maker assigned `foo` would otherwise publish keyboard brand `foo`).
 * Mirrors can_manage_all() in the database.
 */
export function canManageAll(
  profile: AssignableProfile | null | undefined,
): boolean {
  return (
    profile?.role === 'admin' ||
    (profile?.role === 'editor' && !profile.assignments)
  )
}

export type SupporterProfile = {
  // users.supporter_until: an ISO date, or 'infinity' for lifetime
  supporter_until?: string | null
}

/**
 * Whether a user's Supporter perks are on: `supporter_until` is in the
 * future. The badge (`users.supporter`) is a thank-you and grants nothing;
 * every perk checks this instead. Mirrors is_supporter() in the database.
 */
export function isSupporterActive(
  profile: SupporterProfile | null | undefined,
  now: number = Date.now(),
): boolean {
  const until = profile?.supporter_until
  if (!until) return false
  if (until === 'infinity') return true

  const time = Date.parse(until)
  return Number.isFinite(time) && time > now
}
