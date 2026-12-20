import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // GitHub Pages serves the game from /<repo-name>/. The deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH || '/',
  build: {
    // three.js alone is about 500 kB and is needed on the first screen.
    chunkSizeWarningLimit: 700,
  },
  plugins: [
    VitePWA({
      // The player decides when to update, so a reload never wipes a half-filled form.
      registerType: 'prompt',
      manifest: {
        name: 'เกาะลอยฟ้า',
        short_name: 'เกาะลอยฟ้า',
        description: 'อ่านหนังสือในชีวิตจริง แล้วเกาะของคุณเติบโต',
        lang: 'th',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#87c8ea',
        theme_color: '#87c8ea',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Take over the page on the first visit, so fonts get cached without a second visit.
        clientsClaim: true,
        globPatterns: ['**/*.{html,js,css,png}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
})
