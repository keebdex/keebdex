import { createError, defineEventHandler } from 'h3'
import { numericIdParamSchema } from '~/utils/schemas/common'
import { requireAdminClient } from '../../../utils/admin'
import { testimonialPatchSchema } from '~/utils/schemas/testimonial'

export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { id: testimonialId } = await validatedParams(
    event,
    numericIdParamSchema,
  )

  const body = pickTableFields(
    'testimonials',
    await validatedBody(event, testimonialPatchSchema),
    ['id'],
  )

  const { data, error } = await client
    .from('testimonials')
    .update(body)
    .eq('id', testimonialId)
    .select('id, featured')
    .single()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
