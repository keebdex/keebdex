import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'
import { Constants } from '~/types/database.types'
import {
  booleanFlag,
  createPaginationQuerySchema,
} from '~/utils/schemas/common'

// What the pickers, the color form, and the Colors page use
const COLUMNS = 'id, system, code, name, hex'

const querySchema = createPaginationQuerySchema({
  defaultSize: 20,
  maxSize: 200,
}).extend({
  system: z
    .enum(Constants.public.Enums.keyset_color_matching_system)
    .or(z.literal(''))
    .optional(),
  term: z.string().optional(),
  ids: z.string().optional(),
  usage: booleanFlag,
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)

  const {
    page,
    size,
    system: rawSystem,
    term: rawTerm,
    ids: rawIds,
    usage,
  } = await validatedQuery(event, querySchema)
  const system = rawSystem || undefined
  const term = cleanSearchTerm(rawTerm)
  // `ids=1,2,3`: the colors a keyset or a suggestion names
  const ids = String(rawIds || '')
    .split(',')
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, 200)

  const from = (page - 1) * size
  const to = page * size - 1

  let dbQuery = client
    .from('colors')
    .select(`${COLUMNS}${usage ? ', keysets:keyset_colors(count)' : ''}`, {
      count: 'exact',
    })

  if (system) {
    dbQuery = dbQuery.eq('system', system)
  }

  if (ids.length) {
    dbQuery = dbQuery.in('id', ids)
  }

  if (term) {
    // A `websearch` query matching any word; never fails on odd input
    dbQuery = dbQuery.textSearch('fts', websearchAny(term), {
      type: 'websearch',
    })
  }

  const { data, count, error } = await dbQuery
    .range(from, to)
    .order('system', { ascending: true })
    .order('code', { ascending: true })

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return {
    data:
      data?.map(({ keysets, ...color }: any) => ({
        ...color,
        ...(usage && { keyset_count: keysets?.[0]?.count ?? 0 }),
      })) || [],
    count: count || 0,
    page,
    size,
  }
})
