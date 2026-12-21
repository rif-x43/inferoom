import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'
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
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { port: 5173, strictPort: true },
    preview: { port: 4173, strictPort: true },
  }
})
