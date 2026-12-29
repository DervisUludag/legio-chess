import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

// Stamps public/sw.js's cache name with a hash of the built page (its hashed asset names), so every release
// installs a new service worker and the app can offer "New version available · Reload".
function swBuildHash(): Plugin {
  let outDir = 'dist'
  return {
    name: 'sw-build-hash',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir
    },
    closeBundle() {
      const html = readFileSync(join(outDir, 'index.html'), 'utf8')
      const hash = createHash('sha256').update(html).digest('hex').slice(0, 10)
      const sw = join(outDir, 'sw.js')
      // what a first visit needs to work offline (Codex QA L05: pieces and art were missing offline): the app's own
      // files and the art every screen shows at install; the March maps, the woods and the big portraits right after
      const files = (dir: string): string[] => {
        const abs = join(outDir, dir)
        if (!existsSync(abs)) return []
        return readdirSync(abs, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : [`/${dir}/${e.name}`]))
      }
      const now = ['assets', 'pieces', 'game', 'vs', 'banners', 'difficulty', 'icons', 'brand', 'puzzles', 'avatars/128'].flatMap(files).filter((f) => !f.endsWith('.map'))
      const later = ['march', 'wood', 'avatars/256'].flatMap(files)
      writeFileSync(sw, readFileSync(sw, 'utf8').replace('__BUILD__', hash).replace('"__PRECACHE__"', JSON.stringify(now)).replace('"__LATER__"', JSON.stringify(later)))
      writeFileSync(join(outDir, 'build.json'), JSON.stringify({ build: hash }))
    },
  }
}

// /api goes to the rooms Worker (worker/): `npm run rooms` serves it locally on :8787.
// In production the Worker answers legiochess.com/api/* itself.
const api = { '/api': { target: 'http://127.0.0.1:8787', ws: true, changeOrigin: true } }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), swBuildHash()],
  server: { proxy: api },
  preview: { proxy: api },
})
