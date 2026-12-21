import { z } from 'zod'

// Used by wizard steps that only allow picking an existing entity (e.g. maker, profile, brand).
export const entitySelectionSchema = z.object({
  id: z.string().min(1, 'Please make a selection'),
})

type SafeParser = {
  safeParse: (value: unknown) => {
    success: boolean
    error?: { issues: { message: string }[] }
  }
}

// Validates repeatable wizard items (colorways, kits, variants), returning the
// first failure or a success result.
export const validateEach = (schema: SafeParser, items: unknown[]) => {
  for (const item of items) {
    const result = schema.safeParse(item)
    if (!result.success) return result
  }

  return { success: true as const, error: undefined }
}

export const REVIEW_NOTE_MAX_LENGTH = 280

// A note staff write for the person who submitted something (a reject
// reason, a resolution comment); they read it in their notification.
const noteSchema = (requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(1, requiredMessage)
    .max(
      REVIEW_NOTE_MAX_LENGTH,
      `The note can be at most ${REVIEW_NOTE_MAX_LENGTH} characters.`,
    )

export const reviewNoteSchema = noteSchema(
  'Add a note explaining why this submission is rejected.',
)

export const deletionNoteSchema = noteSchema(
  'Add a reason for deleting this submission.',
)

/**
 * The optional `{ note }` body of a staff delete; empty means none. `''` is
 * read as `null` before `deletionNoteSchema` runs (not a union with it), so a
 * blank or too long note fails with that schema's own message.
 */
export const deletionNoteBodySchema = z
  .object({
    note: z
      .preprocess(
        (value) => (value === '' ? null : value),
        deletionNoteSchema.nullish(),
      )
      .optional(),
  })
  .nullish()

export const resolutionNoteSchema = noteSchema(
  'Add a comment for the person who sent this feedback.',
)

/**
 * An integer query value kept within `[min, max]`: a missing, zero, or
 * non-numeric value falls back to `fallback`, and an out-of-range one is
 * clamped, so a hand-edited or stale URL still lists a page.
 */
export const clampedInt = (fallback: number, min: number, max: number) =>
  z.preprocess(
    (value) =>
      Math.min(Math.max(Math.trunc(Number(value)) || fallback, min), max),
    z.number().int(),
  )

export const createPaginationQuerySchema = ({
  defaultSize = 20,
  maxSize = 100,
}: {
  defaultSize?: number
  maxSize?: number
} = {}) =>
  z.object({
    page: clampedInt(1, 1, Number.MAX_SAFE_INTEGER),
    size: clampedInt(defaultSize, 1, maxSize),
  })

export const paginationQuerySchema = createPaginationQuerySchema()

/** A positive integer id, from a route param or a body. */
export const recordIdSchema = z.coerce.number().int().positive()

export const numericIdParamSchema = z.object({
  id: recordIdSchema,
})

/**
 * Route params of a child record under a page, e.g. `kits/[id]` under
 * `[profile]/[keyset]`: the two parent segments plus the numeric `id`.
 */
export const childIdParamSchema = <P extends string, S extends string>(
  parent: P,
  page: S,
) =>
  numericIdParamSchema.extend({
    [parent]: z.string().min(1),
    [page]: z.string().min(1),
  } as Record<P | S, z.ZodString>)

/** Form inputs send `''` for an empty number field. */
export const emptyToNull = (value: unknown) => (value === '' ? null : value)

/** `schema`, reading an empty input (`''`) as `null`. */
export const blankAsNull = <T extends z.ZodType>(schema: T) =>
  z.preprocess(emptyToNull, schema)

export const nullableNumber = blankAsNull(z.coerce.number().nullish())

/**
 * What staff send with a child save to review it in the same request
 * (`getModerationOverride`): `action` and the reject `note`.
 */
export const moderationFieldsSchema = z.object({
  action: z.enum(['update', 'approve', 'reject']).nullish(),
  note: z.unknown().optional(),
})

/** Drag-and-drop order updates: `[{ id, order }]`. */
export const orderUpdatesSchema = z.array(
  z.object({
    id: z.number().int().positive(),
    order: z.number().int(),
  }),
)

export const optionalSlugSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Use lowercase letters, numbers, and hyphens only',
  )
  .nullish()
  .or(z.string().min(0).max(0))

/** Query flag accepting `'1'`, `'true'`, `'0'`, `'false'`, or omitted. */
export const booleanFlag = z
  .enum(['1', 'true', '0', 'false'])
  .optional()
  .transform((value) => value === '1' || value === 'true')
