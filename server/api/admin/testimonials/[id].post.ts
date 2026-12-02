import { createError, defineEventHandler } from 'h3'
import { numericIdParamSchema } from '~/utils/schemas/common'
import { requireAdminClient } from '../../../utils/admin'

const bodySchema = testimonialSchema.partial()

export default defineEventHandler(async (event) => {
  const client = await requireAdminClient(event)
  const { id: testimonialId } = await validatedParams(event, numericIdParamSchema)

  const { id, ...body } = pickTableFields(
    'testimonials',
    await validatedBody(event, bodySchema),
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
