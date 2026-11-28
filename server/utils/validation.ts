import {
  createError,
  getValidatedQuery,
  getValidatedRouterParams,
  readValidatedBody,
} from 'h3'
import type { H3Event } from 'h3'
import { ZodError } from 'zod'
import type { ZodType } from 'zod'

interface ValidationErrorOverride {
  statusCode?: number
  statusMessage?: string
}

const asZodError = (error: unknown): ZodError | null => {
  const candidate =
    error instanceof ZodError
      ? error
      : typeof error === 'object' && error !== null && 'data' in error
        ? (error as { data?: unknown }).data
        : null

  return candidate instanceof ZodError ? candidate : null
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

const rethrowValidationError = (
  error: unknown,
  override?: ValidationErrorOverride,
): never => {
  const zodError = asZodError(error)
  if (!zodError) throw error

  throw createError({
    statusCode: override?.statusCode ?? 400,
    statusMessage: override?.statusMessage ?? zodMessage(zodError),
  })
}

export const validatedBody = async <T>(
  event: H3Event,
  schema: ZodType<T>,
  override?: ValidationErrorOverride,
): Promise<T> => {
  try {
    return await readValidatedBody(event, (data) => schema.parse(data))
  } catch (error) {
    return rethrowValidationError(error, override)
  }
}

export const validatedQuery = async <T>(
  event: H3Event,
  schema: ZodType<T>,
  override?: ValidationErrorOverride,
): Promise<T> => {
  try {
    return await getValidatedQuery(event, (data) => schema.parse(data))
  } catch (error) {
    return rethrowValidationError(error, override)
  }
}

export const validatedParams = async <T>(
  event: H3Event,
  schema: ZodType<T>,
  override?: ValidationErrorOverride,
): Promise<T> => {
  try {
    return await getValidatedRouterParams(event, (data) => schema.parse(data))
  } catch (error) {
    return rethrowValidationError(error, override)
  }
}
