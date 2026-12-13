import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: { '@shared': dir('./shared'), '@': dir('./src') },
  },
  build: {
    outDir: 'out/renderer',
    emptyOutDir: true,
    target: 'chrome128',
  },
  server: { port: 5273, strictPort: true },
})
