# Supporter Payments and Perks

Keebdex takes support through Buy Me a Coffee (one-off coffees and the monthly _Keeb Spark_ membership) and PayPal. Every payment turns into days of Supporter perks; the badge stays a thank-you.

## Schema

Migration `supabase/migrations/20261219000000_supporter_membership.sql`:

- `users.supporter` (`20261113000000_user_supporter`): the badge, kept once earned. Grants nothing.
- `users.supporter_until`: perks are on while it is in the future; `'infinity'` is lifetime, `null` never supported. PostgREST returns `'infinity'` as that string.
- `users.supporter_link_code`: `KDX-` and 10 hex digits, unique, generated for every user. `users` rows are readable only by their owner and admins, so it stays private.
- `guard_user_role()` lets only admins change `supporter`, `supporter_until`, and `supporter_link_code`; payments change them through security definer functions (no signed-in user for the webhook).
- `supporter_settings` (one row, public read, admin update): a payment earns `floor(amount / usd_per_month * 30 * bonus_multiplier)` days (`supporter_credit_days`); 5 USD and x2 by default, so 5 USD = 60 days. `grace_days` (3) keeps an active membership's perks on past its paid period. Change it in the table editor: each event stores the `credit_days` it earned, so only new payments follow.
- `supporter_events`: one row per provider event (`unique (provider, event_id)`, so webhook retries are ignored): `type`, `live_mode`, `object_id` (the provider's payment or subscription id), `subscription_id`, `supporter_ref` (Buy Me a Coffee `supporter_id`), payer name, email, and note, `amount`, `currency`, `status`, `period_end`, `credit_days`, `user_id`, `matched_by`, `applied_at`, `paid_at`, `recorded_by`, `payload`. RLS: users read their own rows, admins all; nothing writes directly.

## Functions

- `record_supporter_event(p_body, p_signature)` (anon, authenticated): checks the HMAC-SHA256 of the raw body against the Vault secret `bmc_webhook_secret` (`28000` when it does not match, `55000` when the secret is missing), records the event, then `settle_supporter_event` matches and applies it. Returns `{ id, matched }` or `{ duplicate: true }`.
- `match_supporter_event(id)`, in order: the same subscription as an earlier matched event, a link code in the note, a Discord username in the note that exactly one `users.discord` has, the payer email equal to one `users.email`, the same Buy Me a Coffee supporter as an earlier matched event. The note may be public on Buy Me a Coffee, so the app never asks for an email there.
- `apply_supporter_event(id)`, once per matched live event (`applied_at`): `donation.created` adds days after `max(now(), supporter_until)`; `donation.refunded` takes back the days of its donation; `membership.*` and `recurring_donation.*` `started`/`updated` add days for a new paid period (a `period_end` later than any credited one of the subscription) and, while `status` is `active`, keep `supporter_until` at least `period_end + grace_days`. Cancelling or pausing removes nothing. Lifetime (`infinity`) never changes. Test events (`live_mode` false) are recorded and never applied. Earned days send `supporter_perks_extended`.
- `admin_link_supporter_event(event_id, user_id)` (admins): links an unmatched event and the other unmatched events of the same subscription or payer, oldest first, and applies them. Returns how many.
- `admin_add_supporter_payment(user_id, provider, amount, currency, paid_at, note)` (admins): records a payment with no webhook (`paypal`, `buymeacoffee`, `manual`) as `donation.created` and applies it. Past donations of earlier supporters are backfilled this way.
- `admin_update_supporter_payment(id, user_id, provider, amount, currency, paid_at, note)` (admins): corrects a payment added by hand (no `payload`, a live, applied `donation.created`; anything else raises `42501`). A new amount earns its days at today's rate, the same amount keeps its `credit_days`; the same account gets the difference on `supporter_until`, another account takes the payment over (the first loses its days, the second gets them after `max(now(), supporter_until)`); lifetime never changes and the badge stays. Notifies no one. Returns the new `credit_days`.
- `is_supporter(user_id?)`: whether perks are on (the caller by default), for RLS of future perks. `isSupporterActive` in `app/utils/permissions.ts` mirrors it.

## Endpoints

- `POST /api/webhooks/buymeacoffee`: reads the raw body (`readRawBody`; the signature covers the exact bytes) and the `x-signature-sha256` header and calls `record_supporter_event`; 401 on a bad signature. The Worker holds no secret.
- `GET /api/supporters/settings`: `{ usd_per_month, bonus_multiplier }`, public, for the Support modal and settings.
- `GET /api/users/:id/supporter-payments`: the session owner's live payment events, newest first.
- `POST /api/admin/users/:id`: also takes `supporter_until` (ISO date-time, `'infinity'`, or `null`).
- `POST /api/admin/users/:id/payments`: `supporterPaymentBodySchema`; returns the user's `supporter` and `supporter_until`.
- `GET /api/admin/supporter-events`: `view=all` (default, with each event's `user`) or `view=unmatched`, test events included, paginated.
- `GET /api/admin/supporter-events/stats`: live payments only: `total` and `month` (UTC) per currency, net of refunds (a payment counts once it earned days, so membership updates without a new period count nothing), `supporters` (accounts with at least one counted payment; perks set by hand count nowhere), and `unmatched`.
- `POST /api/admin/supporter-events/:id`: `{ user_id }`; returns `{ linked }`.
- `PATCH /api/admin/supporter-events/:id`: `supporterPaymentUpdateBodySchema` (the payment body plus `user_id`); 403 for a webhook payment; returns `{ credit_days }`.

Request schemas live in `app/utils/schemas/supporter.ts`.

## Perks

Every perk is a key of `SUPPORTER_PERKS` (`app/utils/supporters.ts`), with a `label` and a `gated` flag; the perks still to build are in `.ai/plan/supporter-perks.md`.

- `gated: false`: open to everyone, marked ahead of time with `SharedSupporterPerkBadge` (`perk` prop: the Supporter badge, its tooltip _A Supporter perk, free for everyone for now_).
- `gated: true`: only active supporters, plus admins and editors (`hasStaffPerks`: a thank-you for running Keebdex, and so admins can try every perk; makers and designers manage their own pages and do not get them). Locking a perk is that one-line change: the badge's tooltip turns into _Support Keebdex to unlock it_ (or a thank-you for supporters and staff), and every check follows. Staff never see a perk locked, so try the locked state from a regular account.
- Check a perk with `canUsePerk(perk, profile)` (open, `isSupporterActive`, or `hasStaffPerks` from the profile's `role`), on the client through the user store getter `userStore.canUsePerk('featured_caps')`. Never test `gated` or the supporter date yourself. A perk that saves data also needs its check on the server (and in RLS through `is_supporter()` if it is read directly), which `gated` does not cover; the database check must let admins and editors through too, as `has_supporter_perks()` does.
- A locked perk keeps what the user already set, and only stops showing it, so supporting again brings it back.
- `featured_caps`: the Wishlist Image's featured caps (the _Featured Caps_ settings group, `useWishlistFeatured` in `useTradingConfig.ts`). Locked, the group and the Feature buttons are disabled and featured caps draw as regular caps, keeping their flag.
- `themes` (gated): the Supporter palettes on the Appearance page (see `docs/agents/theme-presets.md`). They save for anyone and are checked where they show.
- `trade_alerts` (open for now, off by default): notifications when a cap on your wishlist is listed for sale or trade, and when someone lists a wishlist with a cap you have available (see `docs/agents/notifications.md`). `gated` only locks the switches: locking the perk also takes `has_supporter_perks(user_id)`, the check for any perk that runs in SQL (supporters, admins, and editors), in `notify_trade_matches()`.

## App

- `app/utils/supporters.ts`: `SUPPORT_LINKS` (membership, coffee, PayPal), `SUPPORT_OPTIONS` (the ways to support in order, each with its description, brand colors, and whether it is featured) and `SUPPORT_BUTTONS` (the same as buttons filled with the brand's color, for the settings tab), `SUPPORTER_DEFAULT_RATE`, `supporterRateAmount` (_$5_), `supporterRateLabel` (_Every $5 = 2 months of Supporter perks_), `paymentAmountLabel` (_12.00 USD_), `creditDaysLabel`, `supporterUntilLabel` (_Lifetime_ or a date), `supporterProviderLabel`, `supporterProviderAvatar` (the provider's logo on its brand color, as a `UUser` avatar: the _From_ column of `/admin/supporters`, where a payment added by hand names its channel with a _Manual_ badge), and `supporterEventLabel`. The providers are `SUPPORTER_PROVIDERS` in `app/utils/schemas/supporter.ts`.
- `useSupporterRate({ immediate })`: the rate under one `useFetch` key, fetched in the browser only and `SUPPORTER_DEFAULT_RATE` until it loads; the Support modal passes `immediate: false` and calls `load()` when it opens, since it sits in every page's layout.
- `SupporterLinkCodeInput` (the link code with a copy button) and `SupporterCreditDaysBadge` (a payment's days) are shared by the Support modal, the settings tab, and `/admin/supporters`.
- User store: `supporterUntil`, `supporterLinkCode`, and the `isSupporterActive` getter, loaded with the profile.
- `/account/settings/supporter`: status, the link code with a copy button, the support links, and the payment list.
- `ModalDonate` (`<ModalDonate v-model:open>`, its own `UModal`, opened from the sidebar and `/about`): the rate as two keycaps (_$5_ you give, _2_ months of perks, from `supporter_settings`; the second presses once on open, not with reduced motion), `SUPPORT_OPTIONS` as `UPageCard` links holding a `UUser` with the brand's mark (the featured one highlighted), and how a payment finds the account: the link code in a `UFormField` with a copy button for signed-in users, a `UAlert` about the sign-in email or Discord otherwise.
- `/admin/users`: a perks-until badge per user, and in the editor a _Supporter Perks_ field (pick the last day, add +1, +3, +6, or +12 months after today or the current end, _Lifetime_, or none) plus _Add Payment_ (`ModalSupporterPayment`). `/admin/supporters` (_Supporter Payments_ in the Management menu) opens on its _All_ tab, with _Unmatched_ beside it (`?view=unmatched`), under four totals (received in total and this month, supporters who donated, payments waiting for an account): unmatched payments are linked with `ModalSupporterLink`, and _Add Payment_ in the navbar opens `ModalSupporterPayment` without a user, so it asks for the account. Payments added by hand (no `webhook_type`) have an _Edit Payment_ button on the _All_ tab, which opens `ModalSupporterPayment` with `payment`: the same fields, filled in, its account included. Both pick accounts with `SharedUserSelect` (admin search through `GET /api/admin/users`, `AdminUserOption` in `app/types/admin.ts`). That search, and the one on `/admin/users`, matches email, name, Discord, or the link code, so a supporter who shares their `KDX-…` code is found at once.

## Setup (once)

1. Apply the migration and run `generate:types`.
2. In the Supabase SQL editor: `select vault.create_secret('<signing secret>', 'bmc_webhook_secret');` with the webhook's signing secret from Buy Me a Coffee.
3. On Buy Me a Coffee, add a webhook to `https://keebdex.org/api/webhooks/buymeacoffee` for the `donation.*`, `membership.*`, and `recurring_donation.*` events, then send a test event: it shows on `/admin/supporters` with a _Test_ badge.

## Open

- Buy Me a Coffee has no event for a renewal payment; whether `membership.updated` arrives with each new `current_period_end` needs checking after the first renewal. If it does not, a daily job reading active members from the Buy Me a Coffee API must add the days.
- No reminder before perks end yet (needs `pg_cron`).
- The perks themselves are listed in `.ai/plan/supporter-perks.md`.
