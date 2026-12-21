import { z } from 'zod'
import { blankAsNull } from './common'

/** When Supporter perks end: an ISO date-time, `'infinity'` (lifetime), or none. */
export const supporterUntilSchema = z
  .union([z.literal('infinity'), z.iso.datetime({ offset: true })])
  .nullable()

/** Where a payment came from; a webhook only ever records `buymeacoffee`. */
export const SUPPORTER_PROVIDERS = ['paypal', 'buymeacoffee', 'manual'] as const

export type SupporterProvider = (typeof SUPPORTER_PROVIDERS)[number]

/** A payment an admin records by hand (PayPal, or a past donation). */
export const supporterPaymentBodySchema = z.object({
  provider: z.enum(SUPPORTER_PROVIDERS),
  amount: z.coerce.number().positive().max(100000),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/)
    .default('USD'),
  paid_at: blankAsNull(z.iso.date().nullish()),
  note: blankAsNull(z.string().trim().max(500).nullish()),
})

export type SupporterPaymentBody = z.infer<typeof supporterPaymentBodySchema>

/** Corrects a payment an admin added by hand, its account included. */
export const supporterPaymentUpdateBodySchema = supporterPaymentBodySchema.extend(
  { user_id: z.uuid() },
)

/** Links an unmatched payment to an account. */
export const supporterLinkBodySchema = z.object({
  user_id: z.uuid(),
})
