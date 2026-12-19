/**
 * Supporter payments and perks: where to support Keebdex, how payments turn
 * into days of perks (`supporter_settings`), and how payment events read.
 * Whether a user's perks are on is `isSupporterActive` in `permissions.ts`.
 */

import { formatDate } from './date'

export const SUPPORT_LINKS = {
  membership: 'https://www.buymeacoffee.com/anhthang/membership',
  coffee: 'https://www.buymeacoffee.com/anhthang',
  paypal: 'https://paypal.me/anhthangbui',
}

// The support buttons, in the payment brands' colors on hover: the Support
// modal and the Supporter settings show the same ones
export const SUPPORT_BUTTONS = [
  {
    label: 'Join Keeb Spark',
    icon: 'simple-icons:buymeacoffee',
    to: SUPPORT_LINKS.membership,
    target: '_blank',
    class: 'hover:bg-buymeacoffee hover:text-black',
  },
  {
    label: 'Buy a Coffee',
    icon: 'simple-icons:buymeacoffee',
    to: SUPPORT_LINKS.coffee,
    target: '_blank',
    class: 'hover:bg-buymeacoffee hover:text-black',
  },
  {
    label: 'PayPal',
    icon: 'simple-icons:paypal',
    to: SUPPORT_LINKS.paypal,
    target: '_blank',
    class: 'hover:bg-paypal hover:text-white',
  },
]

export interface SupporterRate {
  usd_per_month: number
  bonus_multiplier: number
}

// supporter_settings' defaults, used until the settings load
export const SUPPORTER_DEFAULT_RATE: SupporterRate = {
  usd_per_month: 5,
  bonus_multiplier: 2,
}

// The payment events that earn or take back days (others only record state)
export const SUPPORTER_PAYMENT_TYPES = [
  'donation.created',
  'donation.refunded',
  'membership.started',
  'membership.updated',
  'recurring_donation.started',
  'recurring_donation.updated',
]

export const SUPPORTER_PROVIDER_LABELS: Record<string, string> = {
  buymeacoffee: 'Buy Me a Coffee',
  paypal: 'PayPal',
  manual: 'Other',
}

const SUPPORTER_EVENT_LABELS: Record<string, string> = {
  'donation.created': 'Donation',
  'donation.refunded': 'Refund',
  'membership.started': 'Membership',
  'membership.updated': 'Membership',
  'membership.cancelled': 'Membership Cancelled',
  'membership.paused': 'Membership Paused',
  'recurring_donation.started': 'Monthly Donation',
  'recurring_donation.updated': 'Monthly Donation',
  'recurring_donation.cancelled': 'Monthly Donation Cancelled',
}

export const supporterEventLabel = (type: string) =>
  SUPPORTER_EVENT_LABELS[type] || type

const formatUsd = (amount: number) =>
  `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`

// "Every $5 = 2 months of Supporter perks"
export const supporterRateLabel = (
  rate: SupporterRate = SUPPORTER_DEFAULT_RATE,
) => {
  const months = Number(rate.bonus_multiplier)
  const unit = months === 1 ? 'month' : 'months'

  return `Every ${formatUsd(Number(rate.usd_per_month))} = ${months} ${unit} of Supporter perks`
}

// "+60 days", "-60 days"
export const creditDaysLabel = (days: number) =>
  `${days > 0 ? '+' : ''}${days} ${Math.abs(days) === 1 ? 'day' : 'days'}`

// When perks end: "Lifetime" or "Mar 4, 2027"
export const supporterUntilLabel = (until: string | null | undefined) =>
  until === 'infinity' ? 'Lifetime' : formatDate(until)
