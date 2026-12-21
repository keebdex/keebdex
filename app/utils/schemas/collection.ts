import { z } from 'zod'
import { Constants } from '~/types/database.types'
import { recordIdSchema } from '~/utils/schemas/common'

/** `user_collections.intent`: what an artisan collection is for. */
export const COLLECTION_INTENTS = ['keep', 'want', 'sell'] as const

/**
 * `user_collections.sort_by`: `<field>|<field>` for artisan collections, or
 * `order|asc` (the order items were added, or dragged to in the Wishlist
 * Image) for keyset and keyboard collections.
 */
export const COLLECTION_SORTS = [
  'artisan.maker_sculpt_id|artisan.name',
  'artisan.name|artisan.maker_sculpt_id',
  'order|asc',
] as const

export const COLLECTION_CATEGORIES = Constants.public.Enums.module.map(
  (value) => value.toLowerCase(),
) as [string, ...string[]]

export type CollectionIntent = (typeof COLLECTION_INTENTS)[number]

// Empty inputs are stored as null.
const optionalText = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() || null : value),
  z.string().nullish(),
)

export const collectionFieldsSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  category: z.enum(COLLECTION_CATEGORIES),
  intent: z.enum(COLLECTION_INTENTS),
  sort_by: z.enum(COLLECTION_SORTS),
  contact: optionalText,
  message: optionalText,
})

export const collectionSchema = collectionFieldsSchema.refine(
  (data) => data.intent === 'keep' || !!data.contact,
  {
    message: 'Add a Discord username so others can reach you.',
    path: ['contact'],
  },
)

// Request bodies of the collection endpoints. They are loose: keys they don't
// list pass through to `pickTableFields`, which decides the writable columns.

export const collectionParamsSchema = z.object({
  id: z.uuid(),
  collection: z.uuid(),
})

export const collectionItemParamsSchema = collectionParamsSchema.extend({
  item: recordIdSchema,
})

/** A collection update: only the fields that change. */
export const collectionBodySchema = collectionFieldsSchema
  .extend({ published: z.boolean().optional() })
  .partial()
  .loose()

export const collectionCreateBodySchema = collectionBodySchema.refine(
  (data) => !!data.name?.trim(),
  'Name is required',
)

const collectionItemFieldsSchema = z.object({
  asking_price: z.number().nullish(),
  exchange: z.boolean().optional(),
  priority: z.boolean().optional(),
  order: z.number().int().nullish(),
})

/** The columns that name what an item is; exactly one is set. */
export const COLLECTION_ITEM_KEYS = [
  'artisan_item_id',
  'keyset_item_id',
  'keyboard_item_id',
] as const

/**
 * A new item. Its `uid` and `collection_id` come from the route, so any in the
 * body are ignored.
 */
export const collectionItemBodySchema = collectionItemFieldsSchema
  .extend({
    artisan_item_id: recordIdSchema.nullish(),
    keyset_item_id: z.string().min(1).nullish(),
    keyboard_item_id: recordIdSchema.nullish(),
  })
  .loose()
  .refine(
    (data) =>
      COLLECTION_ITEM_KEYS.filter(
        (key) => data[key] !== undefined && data[key] !== null,
      ).length === 1,
    'Collection item reference is required',
  )

/** An item update; `collection_id` moves it to another collection. */
export const collectionItemPatchSchema = collectionItemFieldsSchema
  .extend({ collection_id: z.uuid().optional() })
  .loose()

/** Most characters a private item note holds (as the database checks). */
export const COLLECTION_ITEM_NOTE_MAX = 2000

/** An item's private note; blank clears it. */
export const collectionItemNoteBodySchema = z.object({
  note: z.string().trim().max(COLLECTION_ITEM_NOTE_MAX),
})
