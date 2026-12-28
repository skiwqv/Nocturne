// `npm run generate:screenshots` builds a separate copy that can be driven frame by frame.
const screenshots = process.env.NOCTURNE_SCREENSHOTS === '1'

export default defineNuxtConfig({
  modules: ['@nuxt/eslint'],
  devtools: { enabled: true },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [{ name: 'theme-color', content: '#060508' }],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/bodoni-moda.woff2', crossorigin: '' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/hanken-grotesk.woff2', crossorigin: '' },
      ],
    },
  },
  css: ['~/assets/main.css'],
  // Set NUXT_PUBLIC_SITE_URL when building for deploy, for example https://nocturne.example.workers.dev
  runtimeConfig: { public: { siteUrl: process.env.NUXT_PUBLIC_SITE_URL ?? '' } },
  buildDir: screenshots ? '.nuxt-screenshots' : '.nuxt',
  // One page has no later navigation, so it does not need to ask the server about new versions.
  experimental: { appManifest: false },
  compatibilityDate: '2026-12-01',
  nitro: {
    output: screenshots ? { dir: '.output-screenshots' } : {},
    prerender: {
      routes: ['/bag', '/checkout'],
      // bag.html instead of bag/index.html, so Cloudflare serves /bag without a redirect.
      autoSubfolderIndex: false,
    },
  },
  vite: {
    define: { __SCREENSHOTS__: JSON.stringify(screenshots) },
  },
  typescript: { strict: true },
  telemetry: false,
  eslint: {
    config: { stylistic: true },
  },
})
