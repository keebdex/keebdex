import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import { isKeebModule } from '~/utils/keeb-modules'
import type { KeebModule } from '~/utils/keeb-modules'
import { canManageAssignment } from '~/utils/permissions'

interface CloudflareImageUploadResponse {
  success: boolean
  errors?: Array<{ message?: string }>
  result?: {
    id?: string
    variants?: string[]
  }
}

function resolveUploadLimit(
  config: ReturnType<typeof useRuntimeConfig>,
  category?: KeebModule,
) {
  if (!category) {
    return 5
  }

  const maxSizeMap =
    (config.public.upload?.max_image_size as Partial<
      Record<KeebModule, number>
    >) || {}

  return Number(maxSizeMap[category]) || 10
}

// HEVC-coded HEIF brands. The generic mif1/msf1 are left out: they only say
// "HEIF container", and AVIF files use them too
const HEIC_BRANDS = [
  'heic',
  'heix',
  'heim',
  'heis',
  'hevc',
  'hevx',
  'hevm',
  'hevs',
]

const ascii = (bytes: Uint8Array, start: number, end: number) =>
  String.fromCharCode(...bytes.subarray(start, end))

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((value, index) => bytes[offset + index] === value)

// The image's real type from its leading bytes, so the client's MIME type and
// file name are never trusted. JPEG, PNG, GIF, WebP, and HEIC only: no SVG (it
// can carry scripts) and no AVIF (Cloudflare Images takes it on Enterprise
// only). Reads 64 bytes, which covers an `ftyp` box's brands in real files
async function detectImageType(file: Blob) {
  const bytes = new Uint8Array(await file.slice(0, 64).arrayBuffer())

  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return { mime: 'image/jpeg', ext: 'jpg' }
  }

  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mime: 'image/png', ext: 'png' }
  }

  // GIF87a / GIF89a
  if (
    startsWith(bytes, [0x47, 0x49, 0x46, 0x38]) &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { mime: 'image/gif', ext: 'gif' }
  }

  // RIFF....WEBP
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return { mime: 'image/webp', ext: 'webp' }
  }

  // ISO BMFF `ftyp` box: size (0-3), 'ftyp' (4-7), major brand (8-11), minor
  // version (12-15), then compatible brands of 4 bytes each
  if (bytes.length >= 16 && ascii(bytes, 4, 8) === 'ftyp') {
    const size = new DataView(bytes.buffer).getUint32(0)
    const brands = [ascii(bytes, 8, 12)]

    for (let at = 16; at + 4 <= Math.min(size, bytes.length); at += 4) {
      brands.push(ascii(bytes, at, at + 4))
    }

    if (
      !brands.some((brand) => brand === 'avif' || brand === 'avis') &&
      brands.some((brand) => HEIC_BRANDS.includes(brand))
    ) {
      return { mime: 'image/heic', ext: 'heic' }
    }
  }

  return null
}

function isAuthorizedUploader(
  profile: { role?: string | null; assignments?: string[] | null } | null,
  assignment: string,
  category: KeebModule,
) {
  // Any authenticated user can upload artisan, keyset, or keyboard images
  // (submissions and edit suggestions); permission for the underlying record
  // is enforced separately when it's saved.
  if (isKeebModule(category)) return true

  return canManageAssignment(profile, assignment)
}

export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event)

  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  // A body that is not valid multipart form data is the caller's mistake
  const formData = await readFormData(event).catch(() => {
    throw createError({ statusCode: 400, statusMessage: 'Invalid form data' })
  })

  const file = formData.get('file')
  const assignment = String(
    formData.get('assignment') || formData.get('maker_id') || '',
  ).trim()
  const category = String(formData.get('category') || '')
    .trim()
    .toLowerCase() as KeebModule

  if (!(file instanceof File)) {
    throw createError({ statusCode: 400, statusMessage: 'Missing image file' })
  }

  if (!assignment) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing assignment identifier (e.g. maker_id)',
    })
  }

  // Decide by the file's own bytes; the client's MIME type and name are ignored
  const imageType = await detectImageType(file)

  if (!imageType) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Only JPEG, PNG, GIF, WebP, or HEIC images are allowed',
    })
  }

  const config = useRuntimeConfig(event)
  const maxSizeMb = resolveUploadLimit(config, category)
  const maxSize = maxSizeMb * 1024 * 1024

  if (file.size > maxSize) {
    throw createError({
      statusCode: 400,
      statusMessage: `Image file size must be less than ${maxSizeMb}MB`,
    })
  }

  const client = await serverSupabaseClient(event)
  const { data: profile } = await client
    .from('users')
    .select('role, assignments')
    .eq('id', user.sub)
    .single()

  if (!isAuthorizedUploader(profile, assignment, category)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Insufficient permissions',
    })
  }

  const accountId = config.cloudflare?.accountId
  const apiToken = config.cloudflare?.imagesApiToken

  if (!accountId || !apiToken) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Cloudflare Images is not configured',
    })
  }

  const body = new FormData()
  // Send the detected type and a server-chosen name, never the client's
  body.append(
    'file',
    new Blob([file], { type: imageType.mime }),
    `upload.${imageType.ext}`,
  )

  const response = await $fetch<CloudflareImageUploadResponse>(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
      },
      body,
    },
  )

  if (!response.success || !response.result?.id) {
    throw createError({
      statusCode: 502,
      statusMessage:
        response.errors?.[0]?.message || 'Cloudflare image upload failed',
    })
  }

  // Cloudflare lists the image's named variants with the account's own
  // delivery URL, so uploads never depend on a configured hash
  const imageUrl = response.result.variants?.find((url) =>
    url.endsWith('/public'),
  )

  if (!imageUrl) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Cloudflare did not return a usable image URL',
    })
  }

  return {
    id: response.result.id,
    url: imageUrl,
    variants: response.result.variants || [],
  }
})
