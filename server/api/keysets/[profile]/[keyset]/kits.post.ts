import { z } from 'zod'
import { keysetKitSchema } from '~/utils/schemas/keyset'

const emptyToNull = (value: unknown) => (value === '' ? null : value)
const nullableNumber = z.preprocess(emptyToNull, z.coerce.number().nullish())

const bodySchema = keysetKitSchema.partial().extend({
  id: z.coerce.number().int().positive().optional(),
  qty: nullableNumber,
  price: nullableNumber,
  cancelled: z.boolean().nullish(),
  action: z.enum(['update', 'approve', 'reject']).nullish(),
  note: z.unknown().optional(),
})

export default defineEventHandler(async (event) => {
  const { profile, keyset } = getRouterParams(event)
  const profileKeysetId = `${profile}/${keyset}`

  const { client, user, isStaff, attribute } = await getChildSubmissionContext(
    event,
    'keyset',
    profileKeysetId,
  )
  const body = await validatedBody(event, bodySchema)
  const kit = pickTableFields('keyset_kits', body, MODERATION_FIELDS)
  // Staff reviewing a kit can approve/reject it while saving.
  const moderation = getModerationOverride(
    body?.action,
    user.sub,
    isStaff,
    body?.note,
  )

  if (kit.id) {
    const { resubmitted } = await updateChildSubmission({
      client,
      table: 'keyset_kits',
      match: { id: kit.id as number, profile_keyset_id: profileKeysetId },
      payload: {
        ...kit,
        ...moderation,
        profile_keyset_id: profileKeysetId,
      },
      userId: user.sub,
      isStaff,
      label: 'kit',
    })

    // Editing your own rejected kit sends its rejected keyset (and profile)
    // back too.
    if (resubmitted) {
      await resubmitRejectedParent(client, 'keysets', {
        profile_keyset_id: profileKeysetId,
      })
      await resubmitRejectedOwner(client, 'keyset', profile!)
    }
  } else {
    const { error } = await client.from('keyset_kits').insert({
      ...attribute({ ...kit, profile_keyset_id: profileKeysetId }),
      ...moderation,
    })

    if (error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }
  }

  if (moderation && body.action) {
    await cascadeKeysetReview(client, profileKeysetId, body.action as 'approve' | 'reject', user.sub)
  }

  return { success: true }
})
