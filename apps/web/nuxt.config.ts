export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  srcDir: 'app/',
  devtools: { enabled: false },
  ssr: true,
  css: [
    '@fortawesome/fontawesome-free/css/all.min.css',
    '~/assets/css/main.css',
    '~/assets/css/custom.css',
  ],
  runtimeConfig: {
    apiInternalBase: process.env.API_INTERNAL_URL || 'http://localhost:4000',
    public: {
      siteUrl: process.env.APP_URL || 'http://localhost:3000',
      apiBase: '/api',
    },
  },
  app: {
    head: {
      title: 'Lumiere Parfum',
      htmlAttrs: { lang: 'id' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Toko parfum premium Lumiere Parfum.' },
      ],
    },
  },
  nitro: {
    routeRules: {
      '/assets/images/products/**': {
        headers: { 'cache-control': 'public, max-age=31536000, immutable' },
      },
    },
  },
});
