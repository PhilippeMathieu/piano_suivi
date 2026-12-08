/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/piano_suivi/',
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Piano · suivi',
        short_name: 'Piano',
        description: 'Suivre ses exercices de piano d’un cours à l’autre.',
        lang: 'fr',
        id: '/piano_suivi/',
        start_url: '/piano_suivi/',
        scope: '/piano_suivi/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#edeffc',
        theme_color: '#edeffc',
        categories: ['music', 'education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: { skipWaiting: true, clientsClaim: true, cleanupOutdatedCaches: true, globPatterns: ['**/*.{js,css,html,png,svg,woff2}'], maximumFileSizeToCacheInBytes: 3 * 1024 * 1024 }
    })
  ],
  test: { include: ['src/**/*.test.ts'] }
});
