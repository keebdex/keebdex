import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import { z } from 'zod'

const messageSchema = z
  .string({ error: 'Message is required.' })
  .trim()
  .min(1, 'Message is required.')

const guestSchema = z.object({
  message: messageSchema,
  name: z
    .string({ error: 'Name is required.' })
    .trim()
    .min(1, 'Name is required.'),
  email: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((value) => value || null)
    .pipe(
      z.email({ error: 'Please enter a valid email address.' }).nullable(),
    ),
})

// Signed-in users only send a message: the database links the feedback to
// them (feedbacks.submitted_by), and their name and email come from their
// profile. Guests send a name and an optional email.
export default defineEventHandler(async (event) => {
  const [client, user] = await Promise.all([
    serverSupabaseClient(event),
    serverSupabaseUser(event),
  ])
  const data = await validatedBody(
    event,
    user ? z.object({ message: messageSchema }) : guestSchema,
  )

  const { error } = await client.from('feedbacks').insert(data)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return { success: true }
})
