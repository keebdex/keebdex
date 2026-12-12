import { z } from 'zod'
import { Constants } from '~/types/database.types'

// Loose: keys these don't list pass through to `pickTableFields`.
export const testimonialSchema = z
  .object({
    name: z.string().trim().min(1),
    role: z.string().trim().nullish(),
    avatar_url: z.httpUrl().nullish().or(z.string().min(0).max(0)),
    content: z.string().trim().min(1),
    status: z.enum(Constants.public.Enums.review_status).optional(),
    featured: z.boolean().optional(),
  })
  .loose()

/** Admin testimonial updates send only the fields that change. */
export const testimonialPatchSchema = testimonialSchema.partial().loose()
