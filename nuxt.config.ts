// `npm run generate:screenshots` builds a separate copy that can be driven frame by frame.
const screenshots = process.env.NOCTURNE_SCREENSHOTS === '1'

export default defineNuxtConfig({
  modules: ['@nuxt/eslint'],
  devtools: { enabled: true },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      link: ['bodoni-moda', 'hanken-grotesk'].map(font => ({
        rel: 'preload',
        as: 'font',
        type: 'font/woff2',
        href: `/fonts/${font}.woff2`,
        crossorigin: '',
      })),
    },
  },
  css: ['~/assets/main.css'],
  buildDir: screenshots ? '.nuxt-screenshots' : '.nuxt',
  compatibilityDate: '2026-12-01',
  nitro: screenshots ? { output: { dir: '.output-screenshots' } } : {},
  vite: {
    define: { __SCREENSHOTS__: JSON.stringify(screenshots) },
  },
  typescript: { strict: true },
  telemetry: false,
  eslint: {
    config: { stylistic: true },
  },
})
