import { serverSupabaseClient } from '#supabase/server'
import { numericIdParamSchema } from '~/utils/schemas/common'
import { colorPatchSchema } from '~/utils/schemas/keyset'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { id } = await validatedParams(event, numericIdParamSchema)
  // The route names the color; an `id` in the body never redirects the update
  const body = pickTableFields(
    'colors',
    await validatedBody(event, colorPatchSchema),
    ['id'],
  )

  const { data, error } = await client.from('colors').update(body).eq('id', id)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return data
})
