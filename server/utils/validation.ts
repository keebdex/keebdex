import { createError, getQuery, getRouterParams, readBody } from 'h3'
import type { H3Event } from 'h3'
import { ZodError } from 'zod'
import type { ZodType } from 'zod'

interface ValidationErrorOverride {
  statusCode?: number
  statusMessage?: string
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
 * Parses `data` with `schema`, turning a Zod failure into a `400` whose
 * `statusMessage` is the first issue (or the override). Other errors pass
 * through. The readers below are this applied to h3's body, query, and
 * route params, as h3's own `readValidatedBody` and friends do.
 */
export const validate = <T>(
  schema: ZodType<T>,
  data: unknown,
  override?: ValidationErrorOverride,
): T => {
  try {
    return schema.parse(data)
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
