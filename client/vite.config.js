import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // En desarrollo, /api se manda al servidor Express.
    proxy: { '/api': 'http://localhost:3001' },
  },
})
