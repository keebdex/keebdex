import type { NotificationColor } from '~/utils/notifications'
import type { SupporterPerk } from '~/utils/supporters'

/**
 * Notification preference registry, shared by the settings page and the
 * preferences API. Each key is checked by `push_notification(p_preference)`
 * in the database; a key that is not stored counts as on, except `optIn` ones. To add a kind of
 * notification, add its key here (in an existing or new group) and pass it
 * to `push_notification()` from its trigger. `announcement_toasts` is the
 * exception: `GET /api/announcements` reads it to skip announcement toasts.
 */

export interface NotificationPreferenceItem {
  key: string
  label: string
  // Only when it adds something the label and group don't already say.
  description?: string
  // Shown next to the switch in groups with several items; matches the
  // notification's own icon and color where there is one.
  icon?: string
  color?: NotificationColor
  // Off until the user turns it on; its trigger must require a stored row,
  // since `push_notification()` reads a missing one as on.
  optIn?: boolean
  // Shown only to staff (moderators of some scope).
  staffOnly?: boolean
}

export interface NotificationPreferenceGroup {
  id: string
  label: string
  description: string
  icon: string
  // Notifications only this Supporter perk sends; its switches are disabled
  // while the perk is locked.
  perk?: SupporterPerk
  items: NotificationPreferenceItem[]
}

// Site news first, then the user's own activity.
export const NOTIFICATION_PREFERENCE_GROUPS: NotificationPreferenceGroup[] = [
  {
    id: 'announcements',
    label: 'Announcements',
    description:
      'News about Keebdex as toasts when you open the site. Banners at the top of the page stay on, and the Announcements tab always lists everything.',
    icon: 'solar:bell-bing-line-duotone',
    items: [{ key: 'announcement_toasts', label: 'Toasts' }],
  },
  {
    id: 'submissions',
    label: 'Submissions',
    description: 'Reviews of the colorways, kits, and variants you submit.',
    icon: 'solar:file-check-line-duotone',
    items: [
      {
        key: 'submission_approved',
        label: 'Approved',
        icon: 'solar:check-circle-line-duotone',
        color: 'success',
      },
      {
        key: 'submission_rejected',
        label: 'Rejected',
        description: "With the moderator's note.",
        icon: 'solar:close-circle-line-duotone',
        color: 'error',
      },
      {
        key: 'submission_deleted',
        label: 'Deleted',
        description: "With the moderator's reason, if any.",
        icon: 'solar:trash-bin-minimalistic-line-duotone',
        color: 'warning',
      },
      {
        key: 'submission_resubmitted',
        label: 'Resubmitted',
        description: 'Submissions you rejected come back for review.',
        icon: 'solar:refresh-line-duotone',
        color: 'info',
        staffOnly: true,
      },
    ],
  },
  {
    id: 'suggestions',
    label: 'Edit Suggestions',
    description: 'Reviews of the changes you suggest to published records.',
    icon: 'solar:pen-2-line-duotone',
    items: [
      {
        key: 'suggestion_approved',
        label: 'Approved',
        icon: 'solar:check-circle-line-duotone',
        color: 'success',
      },
      {
        key: 'suggestion_rejected',
        label: 'Rejected',
        description: "With the moderator's note.",
        icon: 'solar:close-circle-line-duotone',
        color: 'error',
      },
    ],
  },
  {
    id: 'trading',
    label: 'Trading Hub',
    description:
      'Matches between your artisan collections and the caps other collectors list. Off until you turn them on.',
    icon: 'solar:shop-line-duotone',
    perk: 'trade_alerts',
    items: [
      {
        key: 'wishlist_match',
        label: 'Wishlist Caps for Sale',
        description: 'A cap you are still looking for is listed for sale or trade.',
        icon: 'solar:tag-price-line-duotone',
        color: 'success',
        optIn: true,
      },
      {
        key: 'sale_match',
        label: 'Buyers for Your Caps',
        description: 'Someone lists a wishlist with a cap you have available.',
        icon: 'solar:money-bag-line-duotone',
        color: 'info',
        optIn: true,
      },
    ],
  },
  {
    id: 'feedback',
    label: 'Feedback',
    description: 'Feedback you send while signed in, once we resolve it.',
    icon: 'solar:chat-round-question-mark-line-duotone',
    items: [{ key: 'feedback_resolved', label: 'Resolved' }],
  },
]

export const NOTIFICATION_PREFERENCE_KEYS =
  NOTIFICATION_PREFERENCE_GROUPS.flatMap((group) =>
    group.items.map((item) => item.key),
  )

const OPT_IN_KEYS = NOTIFICATION_PREFERENCE_GROUPS.flatMap((group) =>
  group.items.filter((item) => item.optIn).map((item) => item.key),
)

export type NotificationPreferences = Record<string, boolean>

/** Every known key: as `stored`, or on (off for `optIn` keys) by default. */
export const resolveNotificationPreferences = (
  stored: { preference: string; enabled: boolean }[] = [],
): NotificationPreferences => {
  const preferences: NotificationPreferences = Object.fromEntries(
    NOTIFICATION_PREFERENCE_KEYS.map((key) => [key, !OPT_IN_KEYS.includes(key)]),
  )

  for (const row of stored) {
    if (row.preference in preferences) preferences[row.preference] = row.enabled
  }

  return preferences
}
