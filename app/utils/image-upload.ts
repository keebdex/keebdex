import type { KeebModule } from '~/utils/keeb-modules'

type UploadableFile = File | File[] | null | undefined

function getSingleFile(file: UploadableFile): File | null {
  if (!file) return null
  if (Array.isArray(file)) return file[0] || null
  return file
}

export function getMaxUploadSizeMb(category: KeebModule) {
  const config = useRuntimeConfig()
  const maxSizeMap = config.public.upload?.max_image_size || {}

  return Number(maxSizeMap[category]) || 10
}

// What the server accepts, checked there by the file's bytes (no AVIF, which
// Cloudflare Images takes on Enterprise only, and no SVG, which can carry
// scripts). The extensions let the picker show HEIC files whose type the
// browser does not know
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/heic',
  'image/heif',
]

export const IMAGE_UPLOAD_ACCEPT = [
  ...ALLOWED_IMAGE_TYPES,
  '.heic',
  '.heif',
].join(',')

export const IMAGE_UPLOAD_FORMATS_LABEL = 'JPEG, PNG, GIF, WebP, or HEIC'

function validateImageFile(file: File, category: KeebModule) {
  // An empty type (e.g. HEIC on Windows) is left to the server
  if (file.type && !ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error(`Only ${IMAGE_UPLOAD_FORMATS_LABEL} images are allowed`)
  }

  const maxSizeMb = getMaxUploadSizeMb(category)
  const maxSizeBytes = maxSizeMb * 1024 * 1024

  if (file.size > maxSizeBytes) {
    throw new Error(`Image file size must be less than ${maxSizeMb}MB`)
  }
}

export async function uploadImageToCloudflare(options: {
  file: UploadableFile
  assignment: string
  category: KeebModule
}) {
  const selectedFile = getSingleFile(options.file)

  if (!selectedFile) {
    throw new Error('Please select an image file to upload')
  }

  const assignment = String(options.assignment || '').trim()

  if (!assignment) {
    throw new Error('Missing upload assignment')
  }

  validateImageFile(selectedFile, options.category)

  const formData = new FormData()
  formData.append('file', selectedFile, selectedFile.name)
  formData.append('assignment', assignment)
  formData.append('category', options.category)

  const result = await $fetch<{ url?: string }>('/api/images/upload', {
    method: 'post',
    body: formData,
  })

  if (!result?.url) {
    throw new Error('Cloudflare image upload failed')
  }

  return result.url
}
