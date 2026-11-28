import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'
import { keysetColorSchema } from '~/utils/schemas/keyset'

const bodySchema = keysetColorSchema
  .partial()
  .extend({
    id: z.coerce.number().int().positive().optional(),
  })
  .refine(
    (data) => !!data.id || (!!data.system && !!data.code && !!data.hex),
    'System, code, and hex are required.',
  )

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const rawBody = await validatedBody(event, bodySchema)
  const body = pickTableFields('colors', rawBody)

  const query = body.id
    ? client.from('colors').update(body).eq('id', body.id)
    : client.from('colors').upsert(body, {
        onConflict: 'system,code',
        ignoreDuplicates: true,
      })

  const { data, error } = await query.select()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
