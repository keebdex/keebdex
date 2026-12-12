import type { H3Event } from 'h3'
import { z } from 'zod'
import { KEEB_MODULES } from '~/utils/keeb-modules'
import { LEADERBOARD_PERIODS } from '~/utils/leaderboard'

const querySchema = z.object({
  period: z.enum(LEADERBOARD_PERIODS, 'Invalid period.').default('all'),
  module: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.enum(KEEB_MODULES, 'Invalid module.').optional(),
  ),
})

/** `?period=all|month&module=` of the leaderboard endpoints, validated. */
export const getLeaderboardQuery = (event: H3Event) =>
  validatedQuery(event, querySchema)
