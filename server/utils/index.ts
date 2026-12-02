import { omit } from 'es-toolkit'
import type { H3Event } from 'h3'
import { serverSupabaseUser } from '#supabase/server'
import { isoToday } from '~/utils/date'

/**
 * Omit sensitive fields from the object before sending it to the client
 * @param obj
 * @returns
 */
export const omitSensitive = (obj: any) => omit(obj, ['fts'])

/**
 * PostgREST `or()` filter for published rows: approved, or added without
 * review (`null`: synced from a maker's doc or site, or added by staff).
 * Pending and Rejected submissions stay in the review queue.
 */
export const PUBLISHED_FILTER =
  'review_status.is.null,review_status.eq.Approved'

/**
 * Narrows a keysets query to live group buys: Confirmed sets whose
 * `start_date`–`end_date` holds today (UTC). The Live tab of Group Buys and
 * the home page's Happening Now share it; `keysetPhase` applies the same rule
 * to one keyset in the browser.
 */
export const liveGroupBuys = <
  Q extends {
    lte: (column: string, value: string) => Q
    gte: (column: string, value: string) => Q
    eq: (column: string, value: string) => Q
  },
>(
  query: Q,
  today = isoToday(),
) =>
  query
    .lte('start_date', today)
    .gte('end_date', today)
    .eq('status', 'Confirmed')

/**
 * `PUBLISHED_FILTER` plus the caller's own rows under review when `own` is
 * set (`?own=1`), for the submission wizards: someone who proposed a maker,
 * profile, or brand can pick it again for the next sculpt, keyset, or
 * keyboard. Public lists never pass it.
 */
export const publishedOrOwnFilter = async (event: H3Event, own: unknown) => {
  if (own !== true && own !== '1' && own !== 'true') return PUBLISHED_FILTER

  const user = await serverSupabaseUser(event)

  return user
    ? `${PUBLISHED_FILTER},submitted_by.eq.${user.sub}`
    : PUBLISHED_FILTER
}

/**
 * Convert a value to a number or null if it's not a valid number
 * @param value
 * @returns
 */
export function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null

  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isNaN(parsed) ? null : parsed
}

/**
 * Normalize form values for a write, touching only keys present in `record`
 * so sparse bodies (e.g. a quick approve) don't blank other columns:
 * `numbers` become numbers or null, `optional` empty values become null, and
 * `arrays` become non-empty arrays or null.
 */
export function normalizeFields<T extends Record<string, unknown>>(
  record: T,
  {
    numbers = [],
    optional = [],
    arrays = [],
  }: { numbers?: string[]; optional?: string[]; arrays?: string[] },
) {
  const result: Record<string, unknown> = { ...record }
  const present = (key: string) => key in result

  numbers.filter(present).forEach((key) => {
    result[key] = toNullableNumber(result[key])
  })
  optional.filter(present).forEach((key) => {
    result[key] = result[key] || null
  })
  arrays.filter(present).forEach((key) => {
    const value = result[key]
    result[key] = Array.isArray(value) && value.length ? value : null
  })

  return result as T
}

/**
 * Get a random cover image from a list of variants: prefer img_front, else img_back, else null
 * @param variants Array of variant objects with img_front/img_back
 * @returns string|null
 */
export function getRandomCoverImage(variants: any[]): string | null {
  const fronts = variants.map((v) => v.img_front).filter(Boolean)
  const backs = variants.map((v) => v.img_back).filter(Boolean)
  const pool = fronts.length ? fronts : backs
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null
}
