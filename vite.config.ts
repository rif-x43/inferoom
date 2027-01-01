import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import svgr from 'vite-plugin-svgr'

/** Crawlers need absolute og:image URLs, so index.html gets the site origin at build time. */
function siteUrl(url: string): Plugin {
  return {
    name: 'inferoom:site-url',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', url.replace(/\/$/, '')),
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  if (mode === 'production' && !env.VITE_SITE_URL) {
    console.warn('[inferoom] VITE_SITE_URL is not set; OG image URLs will point at localhost.')
  }

  return {
    define: {
      // Short commit on Cloudflare Pages builds; "dev" locally. Shown in About and bug reports.
      __BUILD_ID__: JSON.stringify(process.env.CF_PAGES_COMMIT_SHA?.slice(0, 7) ?? 'dev'),
    },
    plugins: [
      react(),
      tailwindcss(),
      svgr({
        svgrOptions: {
          plugins: ['@svgr/plugin-svgo', '@svgr/plugin-jsx'],
          // Size logos with CSS; the viewBox keeps the aspect ratio.
          dimensions: false,
          svgoConfig: {
            plugins: [
              { name: 'preset-default', params: { overrides: { removeViewBox: false } } },
              // Figma ids like "paint0_linear_18_25" would collide across files once inlined.
              'prefixIds',
            ],
          },
        },
      }),
      siteUrl(env.VITE_SITE_URL ?? 'http://localhost:5173'),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        // Install icons are fetched by the browser at install time; no need to precache them.
        includeManifestIcons: false,
        manifest: {
          name: 'Inferoom',
          short_name: 'Inferoom',
          description: 'Your class, organized.',
          id: '/',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait',
          theme_color: '#07071A',
          background_color: '#07071A',
          icons: [
            { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
              src: '/pwa-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // App shell only. Fonts are cached on first use (Bengali is only fetched when needed),
          // and share/install images never need to be offline.
          globPatterns: ['**/*.{js,css,html,svg,webmanifest}'],
          // Cloudflare's answer for a missing asset; the app never loads it.
          globIgnores: ['assets/404.html'],
          // Give every file a revision so installs fetch with cache: 'reload'. Without one,
          // Workbox reads the browser's HTTP cache, and a bad copy stored there (the old
          // index.html-for-missing-assets answer, cached as immutable) gets precached again.
          // Unchanged files keep their revision, so updates still download only what changed.
          dontCacheBustURLsMatching: /(?!)/,
          navigateFallback: '/index.html',
          cleanupOutdatedCaches: true,
          // The very first visit works offline too, without a reload. Updates still wait to be asked.
          clientsClaim: true,
          runtimeCaching: [
            {
              urlPattern: ({ request }) => request.destination === 'font',
              handler: 'CacheFirst',
              options: {
                cacheName: 'fonts',
                expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              },
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      rolldownOptions: {
        output: {
          // Vendor code changes rarely; separate chunks stay cached across app deploys.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
              { name: 'router', test: /node_modules[\\/]react-router/ },
              { name: 'supabase', test: /node_modules[\\/](@supabase|iceberg-js|tslib)[\\/]/ },
              { name: 'query', test: /node_modules[\\/]@tanstack[\\/]/ },
            ],
          },
        },
      },
    },
    server: { port: 5173, strictPort: true },
    preview: { port: 4173, strictPort: true },
  }
})
