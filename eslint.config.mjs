// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  { ignores: ['reference/**'] },
  {
    // The engine is plain TypeScript: it must not know that Vue or Nuxt exist.
    files: ['app/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['vue', 'vue/*', '@vue/*', 'nuxt', 'nuxt/*', '#app', '#app/*', '#imports'],
      }],
    },
  },
)
