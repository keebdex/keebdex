import { z } from 'zod'

const paramsSchema = z.object({
  maker: z.string().min(1),
  sculpt: z.string().min(1),
  id: z.coerce.number().int().positive(),
})

export default defineEventHandler(async (event) => {
  const { maker, sculpt, id } = await validatedParams(event, paramsSchema)
  const makerSculptId = `${maker}/${sculpt}`

  const { client, parent, isOfficial, isStaff } =
    await getChildSubmissionContext(event, 'artisan', makerSculptId)
  const match = { maker_id: maker!, sculpt_id: sculpt! }

  await deleteChildSubmission({
    client,
    table: 'artisan_colorways',
    match: { ...match, id },
    label: 'colorway',
    note: await readDeletionNote(event, isStaff),
  })

  // A sculpt under review with no colorways left has nothing to review
  // anymore, and neither does a maker under review with no sculpts left.
  if (!isOfficial && parent.review_status) {
    const sculptDeleted = await deleteParentIfEmpty(
      client,
      { table: 'artisan_sculpts', match: { maker_sculpt_id: makerSculptId } },
      { table: 'artisan_colorways', match },
    )

    if (sculptDeleted) await deleteOwnerIfEmpty(client, 'artisan', maker!)
  }

  return { success: true }
})
