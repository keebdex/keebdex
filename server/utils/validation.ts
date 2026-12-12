import { createError, getQuery, getRouterParams, readBody } from 'h3'
import type { H3Event } from 'h3'
import { ZodError } from 'zod'
import type { ZodType, z } from 'zod'

interface ValidationErrorOverride {
  statusCode?: number
  statusMessage?: string
}

// Issues that say a value is wrong rather than how (unlike `too_big`, whose
// default message gives the limit)
const FIELD_ISSUE_CODES = new Set([
  'invalid_type',
  'invalid_value',
  'invalid_format',
  'invalid_union',
])

/**
 * Words for Zod's default messages on a named field: `Invalid period.`, or
 * `Name is required.` when it is missing. A message set on the schema
 * (`z.enum(values, 'Invalid record.')`, `.refine(..., 'msg')`) still wins,
 * and other issues (`too_big`, a whole body of the wrong type) keep Zod's.
 * The period makes `zodMessage` leave the field path out.
 */
export const fieldErrorMap: z.core.$ZodErrorMap = (issue) => {
  if (!FIELD_ISSUE_CODES.has(issue.code ?? '')) return undefined

  // The innermost named key: `kit_id` in `kits.0.kit_id`
  const key = issue.path?.findLast(
    (segment): segment is string => typeof segment === 'string',
  )
  if (!key) return undefined

  const field = key.replaceAll('_', ' ')

  if (issue.code === 'invalid_type' && issue.input === undefined) {
    return `${field[0]!.toUpperCase()}${field.slice(1)} is required.`
  }

  return `Invalid ${field}.`
}

/**
 * Formats the first issue of a `ZodError` as `path: message`, omitting the
 * path when it is empty or when the message already reads as a sentence.
 */
export const zodMessage = (error: ZodError, fallback = 'Invalid request') => {
  const issue = error.issues[0]
  if (!issue) return fallback

  const path = issue.path.join('.')
  if (!path || /[.!?]$/.test(issue.message)) return issue.message

  return `${path}: ${issue.message}`
}

/**
 * Parses `data` with `schema` (worded by `fieldErrorMap`), turning a Zod
 * failure into a `400` whose `statusMessage` is the first issue (or the
 * override). Other errors pass through. The readers below are this applied
 * to h3's body, query, and route params, as h3's own `readValidatedBody` and
 * friends do.
 */
export const validate = <T>(
  schema: ZodType<T>,
  data: unknown,
  override?: ValidationErrorOverride,
): T => {
  try {
    return schema.parse(data, { error: fieldErrorMap })
  } catch (error) {
    if (!(error instanceof ZodError)) throw error

    throw createError({
      statusCode: override?.statusCode ?? 400,
      statusMessage: override?.statusMessage ?? zodMessage(error),
    })
  }
}

export const validatedBody = async <T>(
  event: H3Event,
  schema: ZodType<T>,
  override?: ValidationErrorOverride,
): Promise<T> =>
  validate(schema, await readBody(event, { strict: true }), override)

export const validatedQuery = async <T>(
  event: H3Event,
  schema: ZodType<T>,
  override?: ValidationErrorOverride,
): Promise<T> => validate(schema, getQuery(event), override)

export const validatedParams = async <T>(
  event: H3Event,
  schema: ZodType<T>,
  override?: ValidationErrorOverride,
): Promise<T> => validate(schema, getRouterParams(event), override)
