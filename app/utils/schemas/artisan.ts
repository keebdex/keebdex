import { Constants } from '~/types/database.types'
import { discordInviteRegex, instagramProfileRegex } from '~/utils'
import {
  moderationFieldsSchema,
  nullableNumber,
  recordIdSchema,
} from '~/utils/schemas/common'
import { z } from 'zod'

const optionalTextSchema = z.string().nullish().or(z.string().min(0).max(0))
const optionalUrlSchema = z.httpUrl().nullish().or(z.string().min(0).max(0))

export const artisanSaleFormats = Constants.public.Enums.sale_format
export const artisanSpecialSaleFormats = ['Giveaway', 'Commission', 'Auction']
// Stem types offered in the colorway form
export const artisanStems = ['MX', 'TMX', 'Alps', 'Topre', 'Choc']

// A sculpt's profile, cast, and design: the form's choices and the labels the
// sculpt page shows for stored values
export const artisanSculptProfiles = [
  { label: 'Sculpted', value: 'sculpted' },
  { label: 'Blank', value: 'blank' },
]
export const artisanSculptCasts = [
  { label: 'Resin', value: 'resin' },
  { label: 'Mixed', value: 'mixed' },
]
export const artisanSculptDesigns = [
  { label: 'Physical', value: 'physical' },
  { label: 'Digital', value: 'digital' },
  { label: 'Hybrid', value: 'hybrid' },
]

// Fields the makers' Google Doc sync fills in. Editing one by hand adds it to
// the record's overridden_fields, so the next sync keeps the edit.
// apply_edit_suggestion() in the edit_suggestions migration lists the same
// fields for approved suggestions; keep both in sync.
export const colorwayGdocManagedFields = [
  'name',
  'release',
  'qty',
  'photo_credit',
  'img',
  'stem',
]
export const sculptGdocManagedFields = [
  'name',
  'release',
  'profile',
  'cast',
  'design',
]

export const makerSchema = z.object({
  name: z.string().min(1),
  maker_id: z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Use lowercase letters, numbers, and hyphens only',
    )
    .nullish()
    .or(z.string().min(0).max(0)),
  country_origin: optionalTextSchema,
  founded: optionalTextSchema,
  document_ids: z.string().array(),
  website: optionalUrlSchema,
  instagram: z
    .httpUrl()
    .regex(instagramProfileRegex, 'Invalid Instagram profile URL')
    .nullish()
    .or(z.string().min(0).max(0)),
  discord: z
    .httpUrl()
    .regex(discordInviteRegex, 'Invalid Discord invite link')
    .nullish()
    .or(z.string().min(0).max(0)),
  artisancollector: optionalUrlSchema,
  disable_google_sync: z.boolean(),
})

export const sculptSchema = z.object({
  name: z.string().min(1),
  release: optionalTextSchema,
  profile: z.enum(['sculpted', 'blank']).nullish(),
  cast: z.enum(['resin', 'mixed']).nullish(),
  design: z.enum(['physical', 'digital', 'hybrid']).nullish(),
  collection: z.string().nullish(),
  is_revision_of: z.string().nullish(),
  story: optionalTextSchema,
})

export const colorwaySchema = z.object({
  name: optionalTextSchema,
  release: optionalTextSchema,
  qty: z.number().nullish(),
  order: z.number().nullish(),
  currency: z.enum(Constants.public.Enums.currency).nullish(),
  price: z.number().nullish(),
  sale_type: z.enum(artisanSaleFormats).nullish(),
  stem: z.string().array().nullish(),
  description: optionalTextSchema,
  img: optionalUrlSchema,
  photo_credit: optionalTextSchema,
  maker_id: z.string().min(1),
  sculpt_id: z.string().min(1),
  maker_sculpt_id: z.string().min(1),
})

// Request bodies of the save endpoints. They are partial (a save sends only
// what changed, or the whole record) and loose: keys they don't list pass
// through to `pickTableFields`, which decides the writable columns.

/** `artisan_*.overridden_fields`: Google Doc fields edited in the app. */
const overriddenFieldsSchema = z.string().array().nullish()

export const makerBodySchema = makerSchema
  .partial()
  .extend({
    bio: optionalTextSchema,
    invertible_logo: z.boolean().nullish(),
  })
  .loose()

export const sculptBodySchema = sculptSchema
  .partial()
  .extend({
    id: recordIdSchema.optional(),
    maker_id: z.string().min(1).optional(),
    sculpt_id: z.string().min(1).optional(),
    overridden_fields: overriddenFieldsSchema,
  })
  .loose()

export const colorwayBodySchema = colorwaySchema
  .partial()
  .extend({
    id: recordIdSchema.optional(),
    qty: nullableNumber,
    order: nullableNumber,
    price: nullableNumber,
    colorway_id: z.string().nullish(),
    overridden_fields: overriddenFieldsSchema,
    ...moderationFieldsSchema.shape,
  })
  .loose()
