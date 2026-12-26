import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // The built app is hosted under /admin/. The dev server runs at the root, so reloading a page route works.
  base: command === 'serve' && !isPreview ? '/' : '/admin/',
  plugins: [react()],
  build: {
    outDir: '../../public/admin',
    emptyOutDir: true,
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
}))
