import type { SupporterPerk } from '../supporters'

export type AccentColor =
  'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'error'

export interface ThemePreset {
  id: string
  label: string
  icon: string
  // The Supporter perk that unlocks it; without one it is for everyone
  perk?: SupporterPerk
  // For keysets with legends in many colors: the sidebar icons take these in
  // turn, and the preview card shows them
  accents?: AccentColor[]
  ui: Record<string, any>
  css: {
    root?: Record<string, string>
    html?: Record<string, string>
    body?: Record<string, string>
    headings?: Record<string, string>
    light?: Record<string, string>
    dark?: Record<string, string>
  }
}

export const palette = (name: string, shades: Record<number, string>) =>
  Object.fromEntries(
    Object.entries(shades).map(([shade, value]) => [
      `--color-${name}-${shade}`,
      value,
    ]),
  )

const decl = (variables: Record<string, string>) =>
  Object.entries(variables)
    .map(([key, value]) => `${key}:${value}`)
    .join(';')

const block = (selector: string, variables?: Record<string, string>) =>
  variables && Object.keys(variables).length
    ? `${selector}{${decl(variables)}}`
    : ''

// The sidebar menus (`accent-groups` and `accent-items` in the default layout).
// The page you are on keeps the primary color, and Support its own
const accentRules = (accents: AccentColor[] = []) =>
  accents
    .map((color, index) => {
      const nth = `${accents.length}n+${index + 1}`
      const icon =
        '>:not([aria-current=page],.text-supporter)>[data-slot=linkLeadingIcon]'

      return block(
        [
          `.accent-groups [data-slot=list]:nth-of-type(${nth})>li${icon}`,
          `.accent-groups [data-slot=childItem]:nth-child(${nth})${icon}`,
          `.accent-items [data-slot=item]:nth-child(${nth})${icon}`,
        ].join(),
        { color: `var(--ui-${color})` },
      )
    })
    .join('')

export function presetToCss(preset: ThemePreset): string {
  const css = preset.css

  return [
    block('html:root', css.root),
    block('html:root', css.html),
    block('html body', css.body),
    block('html body :is(h1,h2,h3,h4,h5,h6)', css.headings),
    block('html:root:not(.dark)', css.light),
    block('html:root.dark', css.dark),
    accentRules(preset.accents),
  ].join('')
}
