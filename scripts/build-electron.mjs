import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'

mkdirSync('out/electron', { recursive: true })

await build({
  entryPoints: { main: 'electron/main.ts', preload: 'electron/preload.ts' },
  outdir: 'out/electron',
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  sourcemap: process.env.NODE_ENV !== 'production',
  external: ['electron'],
  logLevel: 'info',
})
