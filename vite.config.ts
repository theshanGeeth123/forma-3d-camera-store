import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
const local: Plugin = {
  name: 'forma-api',
  async configureServer(server) {
    server.middlewares.use((await import('./server/local.ts')).middleware())
  },
  async configurePreviewServer(server) {
    server.middlewares.use((await import('./server/local.ts')).middleware())
  },
}
export default defineConfig({
  plugins: [react(), local],
  server: {
    hmr: process.env.SITES_MANAGED_LINUX_CONTAINER === '1' ? false : undefined,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**', '**/*.sqlite*'] },
  },
  build: {
    outDir: 'dist/client',
    target: 'es2022',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'scene', test: /node_modules[\\/]three/ },
            { name: 'motion', test: /node_modules[\\/](gsap|framer-motion|motion-dom|motion-utils|lenis)/ },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 740,
  },
})
