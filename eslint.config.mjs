import withNuxt from '@nuxt/eslint-config'
import eslintConfigPrettier from 'eslint-config-prettier/flat'

// Project conventions a tool can check, so the agent instructions only have to
// give the reason. A later block replaces a rule's options instead of adding to
// them, so blocks that extend one repeat the shared entries.
const lodash = {
  group: ['lodash', 'lodash/*', 'lodash-es', 'lodash-es/*'],
  message: 'Use native JavaScript or es-toolkit.',
}

const slugify = {
  group: ['slugify'],
  message: 'Use urlSlugify from app/utils/slug.ts, so slugs match the syncs.',
}

const dateFormatting = [
  {
    selector: "MemberExpression[property.name='toLocaleDateString']",
    message: 'Use the helpers in app/utils/date.ts, or the text may not hydrate.',
  },
  {
    selector: "MemberExpression[object.name='Intl'][property.name='DateTimeFormat']",
    message: 'Use the helpers in app/utils/date.ts, or the text may not hydrate.',
  },
]

export default withNuxt(
  // The first argument is Nuxt's options, not a config
  {},
  // oxfmt formats the code, so the style rules it would fight are off
  eslintConfigPrettier,
  {
    languageOptions: {
      globals: {
        $fetch: false,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-restricted-imports': ['error', { patterns: [lodash, slugify] }],
      'no-restricted-syntax': ['error', ...dateFormatting],
    },
  },
  {
    files: ['**/*.vue'],
    rules: {
      'vue/block-order': ['error', { order: ['template', 'script', 'style'] }],
      'vue/no-restricted-syntax': ['error', ...dateFormatting],
      'vue/no-restricted-static-attribute': [
        'error',
        {
          key: 'color',
          value: 'neutral',
          element: '/^U(Button|Badge)$/',
          message: 'neutral is already the default color.',
        },
        {
          key: 'toggle-side',
          message: 'toggleSide is set once in app/app.config.ts.',
        },
      ],
    },
  },
  {
    files: ['app/pages/**/*.vue'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...dateFormatting,
        {
          selector: 'Property[key.name=/^(ogTitle|ogDescription|twitter)/]',
          message: 'app/plugins/seo.ts infers these from title and description.',
        },
      ],
    },
  },
  {
    files: ['server/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...dateFormatting,
        {
          selector: 'CallExpression[callee.name=/^(readBody|getQuery)$/]',
          message: 'Use validatedBody or validatedQuery from server/utils/validation.ts.',
        },
      ],
    },
  },
  {
    // The helpers those messages point to
    files: ['app/utils/date.ts', 'server/utils/validation.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    // urlSlugify itself, and the colorway ids, which hash a plain slugify slug
    files: ['app/utils/slug.ts', 'server/api/makers/**/colorways.post.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [lodash] }] },
  },
)
