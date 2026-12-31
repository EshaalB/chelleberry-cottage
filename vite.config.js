import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { appendFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

/**
 * Tiny offline plugin: after the bundle is produced, write a service worker
 * that precaches every emitted file plus the public folder. No CDN, no workbox.
 */
function offlineServiceWorker() {
  return {
    name: 'sanctuary-offline-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const publicFiles = readdirSync('public')
      const files = ['./', ...publicFiles.map((f) => `./${f}`), ...Object.keys(bundle).map((f) => `./${f}`)]
      const template = readFileSync('sw-template.js', 'utf8')
      const version = createHash('sha1').update(files.join('|') + template).digest('hex').slice(0, 10)
      const source = template.replace('__PRECACHE__', JSON.stringify(files)).replace('__VERSION__', version)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

const CSP = [
  "default-src 'self'",
  "img-src 'self' blob: data:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "script-src 'self'",
  "connect-src 'self' blob:", // blob: is the page reading its own memory; the models' textures arrive that way
  "worker-src 'self'",
  "manifest-src 'self'",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

/** Production-only Content Security Policy: the page cannot reach any outside origin. */
function strictCsp() {
  return {
    name: 'sanctuary-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      )
    },
  }
}

/** While developing: crashes in the browser go into .claude/errors.log (see tools/errors.js). Emptied each time the server starts. */
function errorLog() {
  const file = '.claude/errors.log'
  return {
    name: 'sanctuary-error-log',
    apply: 'serve',
    configureServer(server) {
      mkdirSync('.claude', { recursive: true })
      writeFileSync(file, '')
      server.ws.on('game:error', (text) => appendFileSync(file, `${new Date().toISOString()} ${String(text).slice(0, 1000)}\n`))
      server.ws.on('game:title', ({ name, data }) => { if (!/^(day|sunset|night|rain|snow)-(wide|mid|tall)$/.test(name)) return; mkdirSync('src/assets/title', { recursive: true }); writeFileSync(`src/assets/title/${name}.webp`, Buffer.from(data, 'base64')) }) // the start screen's pictures (tools/title.js)
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), strictCsp(), offlineServiceWorker(), errorLog()],
  // lets a Cloudflare quick tunnel show the built app (npm run preview) to someone else
  preview: { allowedHosts: ['.trycloudflare.com'] },
  // these are loaded only when first wanted: unnamed, the dev server finds them late and answers 504 for the rest of the run
  optimizeDeps: { include: ['zzfx', 'stats.js', 'three/addons/libs/lil-gui.module.min.js'] },
  server: { watch: { ignored: ['**/src-tauri/**', '**/.claude/**'] } },
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
})
