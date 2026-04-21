import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/smol-snek/',
  plugins: [react()],
  server: {
    host: true,
    open: true,
  },
  build: {
    chunkSizeWarningLimit: 4000,
  },
})
