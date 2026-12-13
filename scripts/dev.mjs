import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import electronPath from 'electron'

process.env.NODE_ENV = 'development'
await import('./build-electron.mjs')

const server = await createServer()
await server.listen()
const url = server.resolvedUrls?.local?.[0] ?? 'http://localhost:5273/'
server.printUrls()

const child = spawn(electronPath, ['.'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_SERVER_URL: url },
})

child.on('close', async (code) => {
  await server.close()
  process.exit(code ?? 0)
})
