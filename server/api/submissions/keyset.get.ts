import { defineEventHandler } from 'h3'
import {
  KEYSET_QUEUE,
  listGroupedSubmissions,
} from '../../utils/submission-queue'

const KIT_SELECT =
  '*, category:kit_categories(name), keyset:keysets(profile_keyset_id, name, img, profile_id, review_status, submitted_by, profile:keyset_profiles(name, review_status))'

// One group per keyset, each holding its kits that match the status filter.
export default defineEventHandler((event) =>
  listGroupedSubmissions(event, {
    queue: KEYSET_QUEUE,
    select: KIT_SELECT,
    parentName: 'keyset',
    childrenName: 'kits',
    parentOf: (kit) => kit.keyset,
  }),
)
