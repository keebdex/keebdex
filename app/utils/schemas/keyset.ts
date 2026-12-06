import { Constants } from '~/types/database.types'
import { z } from 'zod'
import { KEYSET_STATUSES } from '~/utils/keyset-status'
import {
  moderationFieldsSchema,
  nullableNumber,
  optionalSlugSchema,
  recordIdSchema,
} from '~/utils/schemas/common'

const optionalUrlSchema = z.httpUrl().nullish().or(z.string().min(0).max(0))
const optionalTextSchema = z.string().nullish().or(z.string().min(0).max(0))
// Dates as the API stores them. Not part of `createKeysetSchema`: the forms
// hold them as CalendarDate until they submit.
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format')
  .nullish()
  .or(z.string().min(0).max(0))

const optionalDateSchema = z.string().nullish().or(z.string().min(0).max(0))

export const keysetFieldsSchema = z.object({
  name: z.string().min(1),
  designer: optionalTextSchema,
  sculpt: optionalTextSchema,
  profile_id: z.string().min(1, 'Invalid keyset profile'),
  slug: optionalTextSchema,
  url: optionalUrlSchema,
  img: optionalUrlSchema,
  status: z.enum(KEYSET_STATUSES).optional(),
  review_status: z.enum(Constants.public.Enums.review_status).nullish(),
  order_graph: optionalUrlSchema,
  order_history: optionalUrlSchema,
  description: optionalTextSchema,
  ic_date: optionalDateSchema,
  start_date: optionalDateSchema,
  end_date: optionalDateSchema,
})

export const createKeysetSchema = (manufacturers?: any, options: any = {}) => {
  let profileSchema = z
    .string()
    .min(1, options?.profileMessage || 'Invalid keyset profile')

  if (manufacturers) {
    profileSchema = profileSchema.refine(
      (value: string) => {
        const map =
          'value' in manufacturers ? manufacturers.value : manufacturers
        return !map || !!map[value]
      },
      'Invalid keyset profile',
    )
  }

  return keysetFieldsSchema
    .omit({ ic_date: true, start_date: true, end_date: true })
    .extend({ profile_id: profileSchema })
}

export const keysetKitSchema = z.object({
  kit_id: z.string(),
  name: optionalTextSchema,
  qty: z.number().nullish(),
  price: z.number().nullish(),
  img: optionalUrlSchema,
  description: optionalTextSchema,
  cancelled: z.boolean().catch(false),
})

export const keysetColorSchema = z.object({
  system: z.enum(Constants.public.Enums.keyset_color_matching_system),
  code: z.string().min(1),
  name: optionalTextSchema,
  hex: z
    .string()
    .lowercase()
    .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/),
})

export const keysetColorLinkSchema = z.object({
  profile_keyset_id: z.string(),
  color_ids: z.number().array().min(1),
})

export const keysetProfileSchema = z.object({
  name: z.string().min(1),
  profile: z.enum(Constants.public.Enums.keyset_profile).nullish(),
  manufacturer: optionalTextSchema,
  manufacturer_id: optionalTextSchema,
  description: optionalTextSchema,
})

// Request bodies of the save endpoints. They are partial and loose: keys they
// don't list pass through to `pickTableFields`, which decides the writable
// columns.

export const keysetBodySchema = keysetFieldsSchema
  .partial()
  .extend({ id: recordIdSchema.optional() })
  .loose()

/** `POST /api/submissions/keyset`: `{ keyset }` with a name and a profile. */
export const keysetSubmissionBodySchema = z
  .object({
    keyset: keysetFieldsSchema
      .extend({
        name: z.string().optional(),
        profile_id: z.string().optional(),
      })
      .partial()
      .loose()
      .optional(),
  })
  .refine(
    (data) => !!data.keyset?.name?.trim() && !!data.keyset?.profile_id?.trim(),
    'Missing keyset name or profile',
  )

export const keysetKitBodySchema = keysetKitSchema
  .partial()
  .extend({
    id: recordIdSchema.optional(),
    qty: nullableNumber,
    price: nullableNumber,
    cancelled: z.boolean().nullish(),
    ...moderationFieldsSchema.shape,
  })
  .loose()

export const keysetColorLinkBodySchema = keysetColorLinkSchema.extend({
  profile_keyset_id: z.string().min(1),
  color_ids: z.number().int().positive().array().min(1),
})

/** A color update (`POST /api/colors/:id`): the route names the color. */
export const colorPatchSchema = keysetColorSchema.partial().loose()

/** `POST /api/colors`: an update with `id`, or a new color. */
export const colorBodySchema = colorPatchSchema
  .extend({ id: recordIdSchema.optional() })
  .refine(
    (data) => !!data.id || (!!data.system && !!data.code && !!data.hex),
    'System, code, and hex are required.',
  )

export const keysetProfileBodySchema = keysetProfileSchema
  .partial()
  .extend({ profile_id: optionalSlugSchema })
  .loose()
