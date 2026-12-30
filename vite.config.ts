import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Kenz — Varlık & Altın Takibi',
        short_name: 'Kenz',
        description: 'Kişisel altın, gümüş ve döviz birikim takibi uygulaması.',
        lang: 'tr',
        theme_color: '#0A0A0C',
        background_color: '#0A0A0C',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
    proxy: {
      '/api/currency': {
        target: 'https://api.frankfurter.app',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/currency/, '/latest?from=TRY&to=USD,EUR,GBP,CHF'),
      },
      '/api/gold': {
        target: 'https://finance.truncgil.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/gold/, '/api/today.json'),
      },
    },
  },
});
