import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// /api goes to the rooms Worker (worker/): `npm run rooms` serves it locally on :8787.
// In production the Worker answers legiochess.com/api/* itself.
const api = { '/api': { target: 'http://127.0.0.1:8787', ws: true, changeOrigin: true } }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: api },
  preview: { proxy: api },
})
