/**
 * Supporter payments and perks: where to support Keebdex, how payments turn
 * into days of perks (`supporter_settings`), and how payment events read.
 * Whether a user's perks are on is `isSupporterActive` in `permissions.ts`.
 */

import { formatDate } from './date'
import { formatPrice } from './index'
import type { SupporterProvider } from './schemas/supporter'
import { countLabel } from './toast'

export const SUPPORT_LINKS = {
  membership: 'https://www.buymeacoffee.com/anhthang/membership',
  coffee: 'https://www.buymeacoffee.com/anhthang',
  paypal: 'https://paypal.me/anhthangbui',
}

// Each payment brand's colors: its mark, and a button's hover
const SUPPORT_BRANDS = {
  buymeacoffee: {
    mark: 'bg-buymeacoffee text-black',
    hover: 'hover:bg-buymeacoffee hover:text-black',
  },
  paypal: {
    mark: 'bg-paypal text-white',
    hover: 'hover:bg-paypal hover:text-white',
  },
}

// The ways to support, in order: the Support modal lists them with their
// descriptions (the featured one highlighted), the Supporter settings show
// them as SUPPORT_BUTTONS
export const SUPPORT_OPTIONS = [
  {
    label: 'Join Keeb Spark',
    description: 'A monthly membership on Buy Me a Coffee. Cancel anytime.',
    icon: 'simple-icons:buymeacoffee',
    to: SUPPORT_LINKS.membership,
    brand: SUPPORT_BRANDS.buymeacoffee,
    featured: true,
  },
  {
    label: 'Buy a Coffee',
    description: 'Give once on Buy Me a Coffee, as many coffees as you like.',
    icon: 'simple-icons:buymeacoffee',
    to: SUPPORT_LINKS.coffee,
    brand: SUPPORT_BRANDS.buymeacoffee,
    featured: false,
  },
  {
    label: 'PayPal',
    description: 'Give once, any amount. Added by hand, so it can take a day.',
    icon: 'simple-icons:paypal',
    to: SUPPORT_LINKS.paypal,
    brand: SUPPORT_BRANDS.paypal,
    featured: false,
  },
]

// The same options as buttons, in the brand's colors on hover
export const SUPPORT_BUTTONS = SUPPORT_OPTIONS.map(
  ({ label, icon, to, brand }) => ({
    label,
    icon,
    to,
    target: '_blank',
    class: brand.hover,
  }),
)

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

const SUPPORTER_PROVIDER_LABELS: Record<SupporterProvider, string> = {
  buymeacoffee: 'Buy Me a Coffee',
  paypal: 'PayPal',
  manual: 'Other',
}

export const supporterProviderLabel = (provider: string) =>
  SUPPORTER_PROVIDER_LABELS[provider as SupporterProvider] || provider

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

// "$5": what a month of perks costs
export const supporterRateAmount = (rate: SupporterRate) =>
  formatPrice(Number(rate.usd_per_month), 'USD', { stripZeros: true })

// "Every $5 = 2 months of Supporter perks"
export const supporterRateLabel = (
  rate: SupporterRate = SUPPORTER_DEFAULT_RATE,
) =>
  `Every ${supporterRateAmount(rate)} = ${countLabel(Number(rate.bonus_multiplier), 'month')} of Supporter perks`

// "12.00 USD", or a dash for an event with no amount
export const paymentAmountLabel = (
  amount: number | null | undefined,
  currency?: string | null,
) =>
  amount == null ? '—' : `${Number(amount).toFixed(2)} ${currency || 'USD'}`

// "+60 days", "-60 days"
export const creditDaysLabel = (days: number) =>
  `${days > 0 ? '+' : days < 0 ? '-' : ''}${countLabel(Math.abs(days), 'day')}`

// When perks end: "Lifetime" or "Mar 4, 2027"
export const supporterUntilLabel = (until: string | null | undefined) =>
  until === 'infinity' ? 'Lifetime' : formatDate(until)
