import { z } from 'zod'
import { numericIdParamSchema } from '~/utils/schemas/common'

const paramsSchema = numericIdParamSchema.extend({
  brand: z.string().min(1),
  keyboard: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const { id, brand, keyboard } = await validatedParams(event, paramsSchema, {
    statusMessage: 'Invalid variant ID',
  })
  const brandKeyboardSlug = `${brand}/${keyboard}`

  const { client, parent, isOfficial, isStaff } =
    await getChildSubmissionContext(event, 'keyboard', brandKeyboardSlug)
  const keyboardUnderReview = !isOfficial && !!parent.review_status
  const keyboardMatch = { brand_keyboard_slug: brandKeyboardSlug }

  const { release_id: releaseId } = await deleteChildSubmission({
    client,
    table: 'keyboard_variants',
    match: { ...keyboardMatch, id },
    label: 'variant',
    note: await readDeletionNote(event, isStaff),
    select: 'release_id',
  })

  // A release under review with no variants left has nothing to review
  // anymore, and neither does a keyboard under review with no releases left
  // (nor a brand under review with no keyboards left).
  // A release without a status of its own follows its keyboard.
  const { data: release } = await client
    .from('keyboard_releases')
    .select('review_status')
    .eq('id', releaseId)
    .maybeSingle()

  const releaseUnderReview =
    !!release &&
    (release.review_status
      ? release.review_status !== 'Approved'
      : keyboardUnderReview)

  if (!releaseUnderReview) return { success: true }

  const releaseDeleted = await deleteParentIfEmpty(
    client,
    { table: 'keyboard_releases', match: { id: releaseId } },
    { table: 'keyboard_variants', match: { release_id: releaseId } },
  )

  if (releaseDeleted && keyboardUnderReview) {
    const keyboardDeleted = await deleteParentIfEmpty(
      client,
      { table: 'keyboards', match: keyboardMatch },
      { table: 'keyboard_releases', match: keyboardMatch },
    )

    // A brand under review with no keyboards left goes too.
    if (keyboardDeleted) await deleteOwnerIfEmpty(client, 'keyboard', brand!)
  }

  return { success: true }
})
