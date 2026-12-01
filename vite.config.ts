import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * White-label plugin. The page <title>, meta description and the installable-app
 * manifest are static files outside React, so they are generated here from the
 * same VITE_APP_* values the app reads (src/lib/constants.ts) — the browser tab
 * and "Add to home screen" name then always match the client being served.
 */
function brandPlugin(env: Record<string, string>): Plugin {
  const name = env.VITE_APP_NAME || 'TDM Groups'
  const fullName = env.VITE_APP_FULL_NAME || `${name} CRM`
  const description =
    env.VITE_APP_DESCRIPTION || `${name} — manage your entire operations team in one place.`

  const manifest = JSON.stringify(
    {
      name: fullName,
      short_name: name,
      start_url: '/dashboard',
      scope: '/',
      display: 'standalone',
      background_color: '#f4faf8',
      theme_color: '#003333',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  )

  return {
    name: 'brand',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replaceAll('%VITE_APP_FULL_NAME%', fullName)
          .replaceAll('%VITE_APP_DESCRIPTION%', description),
    },
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json')
        res.end(manifest)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_')
  return {
    plugins: [react(), tailwindcss(), brandPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      // Matches CORS_ORIGINS in nestjs-crm-backend/.env
      // 5174 is in a Windows-reserved TCP port exclusion range (Hyper-V/WSL NAT),
      // which makes Vite fail with EACCES on some machines.
      port: 5273,
      strictPort: true,
      host: true,
    },
  }
})
