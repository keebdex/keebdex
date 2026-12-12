import { z } from 'zod'
import { numericIdParamSchema } from '~/utils/schemas/common'

const paramsSchema = numericIdParamSchema.extend({
  profile: z.string().min(1),
  keyset: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const { id, profile, keyset } = await validatedParams(event, paramsSchema)
  const profileKeysetId = `${profile}/${keyset}`

  const { client, parent, isOfficial, isStaff } =
    await getChildSubmissionContext(event, 'keyset', profileKeysetId)
  const match = { profile_keyset_id: profileKeysetId }

  await deleteChildSubmission({
    client,
    table: 'keyset_kits',
    match: { ...match, id },
    label: 'kit',
    note: await readDeletionNote(event, isStaff),
  })

  // A keyset under review with no kits left has nothing to review anymore,
  // and neither does a profile under review with no keysets left.
  if (!isOfficial && parent.review_status) {
    const keysetDeleted = await deleteParentIfEmpty(
      client,
      { table: 'keysets', match },
      { table: 'keyset_kits', match },
    )

    if (keysetDeleted) await deleteOwnerIfEmpty(client, 'keyset', profile!)
  }

  return { success: true }
})
