import { defineEventHandler } from 'h3'
import {
  KEYBOARD_QUEUE,
  listGroupedSubmissions,
} from '../../utils/submission-queue'

const VARIANT_SELECT =
  '*, release:keyboard_releases(id, name, currency, review_status, submitted_by, keyboard:keyboards(brand_keyboard_slug, name, brand_slug, form_factor, review_status, submitted_by, brand:keyboard_brands(name, review_status)))'

// One group per keyboard, each holding its variants (keyboard > release >
// variant) that match the status filter.
export default defineEventHandler((event) =>
  listGroupedSubmissions(event, {
    queue: KEYBOARD_QUEUE,
    select: VARIANT_SELECT,
    parentName: 'keyboard',
    childrenName: 'variants',
    parentOf: (variant) => variant.release?.keyboard,
  }),
)
