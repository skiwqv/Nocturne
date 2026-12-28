export default defineNuxtConfig({
  modules: ['@nuxt/eslint'],
  devtools: { enabled: true },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
    },
  },
  compatibilityDate: '2026-12-01',
  typescript: { strict: true },
  telemetry: false,
  eslint: {
    config: { stylistic: true },
  },
})
