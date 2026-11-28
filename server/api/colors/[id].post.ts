import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'
import { numericIdParamSchema } from '~/utils/schemas/common'
import { keysetColorSchema } from '~/utils/schemas/keyset'

const bodySchema = keysetColorSchema.partial().extend({
  id: z.coerce.number().int().positive().optional(),
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id } = await validatedParams(event, numericIdParamSchema)
  const body = pickTableFields('colors', await validatedBody(event, bodySchema))

  const { data, error } = await client
    .from('colors')
    .update(body)
    .eq('id', (body.id as number | undefined) ?? id)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
