import analog from './analog-dreams'
import aurora from './aurora'
import taro from './taro'
import carbon from './carbon'
import eva01 from './eva-01'
import gurokawa from './gurokawa'
import hyperfuse from './hyperfuse'
import laser from './laser'
import mictlan from './mictlan'
import olivia from './olivia'
import parchment from './parchment'
import type { ThemePreset } from './types'

export type { ThemePreset } from './types'
export { presetToCss } from './types'
export { resolvePresetToken } from './preview'

export const THEME_COOKIE = 'app-theme'
export const DEFAULT_THEME_ID = 'aurora'

// Everyone's first, then the Supporter ones
export const themePresets: ThemePreset[] = [
  aurora,
  analog,
  carbon,
  eva01,
  parchment,
  taro,
  gurokawa,
  hyperfuse,
  laser,
  mictlan,
  olivia,
]

export function findPreset(id?: string | null) {
  return (
    themePresets.find((preset) => preset.id === id) ||
    themePresets.find((preset) => preset.id === DEFAULT_THEME_ID)!
  )
}
