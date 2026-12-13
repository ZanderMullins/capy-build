import { app, BrowserWindow, ipcMain, shell, Menu, nativeTheme } from 'electron'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { AddonManager } from './addons'
import { CapyApiError, CapyClient } from './capy/client'
import { ThreadStream } from './capy/stream'
import { SecretStore, SettingsStore } from './store'
import type { AuthState, CreateThreadInput, Delivery, Settings, StreamEvent } from '../shared/types'

app.setName('Capy Build')

const settings = new SettingsStore()
const secrets = new SecretStore()
const addons = new AddonManager()
const streams = new Map<string, ThreadStream>()

let mainWindow: BrowserWindow | null = null

function client(): CapyClient {
  const key = secrets.read()
  if (!key) {
    throw new CapyApiError(401, 'capy/Unauthorized', 'No Capy API key is stored. Sign in first.')
  }
  return new CapyClient({ baseUrl: settings.read().apiBaseUrl, apiKey: key })
}

type Envelope<T> = { ok: true; data: T } | { ok: false; error: { tag: string; message: string; status?: number } }

async function guard<T>(fn: () => Promise<T> | T): Promise<Envelope<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (error) {
    if (error instanceof CapyApiError) {
      return { ok: false, error: { tag: error.tag, message: error.message, status: error.status } }
    }
    const message = error instanceof Error ? error.message : String(error)
    return { ok: false, error: { tag: 'capybuild/LocalError', message } }
  }
}

function handle<T>(channel: string, fn: (...args: never[]) => Promise<T> | T): void {
  ipcMain.handle(channel, (_event, ...args) => guard(() => fn(...(args as never[]))))
}

function authState(): AuthState {
  const key = secrets.read()
  return { authenticated: Boolean(key), encrypted: secrets.encryptionAvailable(), hint: secrets.hint() }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    show: false,
    backgroundColor: '#0b0d12',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    autoHideMenuBar: process.platform !== 'darwin',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  mainWindow.once('ready-to-show', () => mainWindow?.show())

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })

  const devServer = process.env.VITE_DEV_SERVER_URL
  if (devServer) {
    void mainWindow.loadURL(devServer)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function buildMenu(): void {
  const send = (command: string) => mainWindow?.webContents.send('app:command', command)
  const isMac = process.platform === 'darwin'
  const template: Electron.MenuItemConstructorOptions[] = [
    ...(isMac ? [{ role: 'appMenu' as const }] : []),
    {
      label: 'Build',
      submenu: [
        { label: 'New build…', accelerator: 'CmdOrCtrl+N', click: () => send('new-build') },
        { label: 'Command palette…', accelerator: 'CmdOrCtrl+K', click: () => send('command-palette') },
        { type: 'separator' },
        { label: 'Spend & routing', accelerator: 'CmdOrCtrl+Shift+$', click: () => send('view:armor') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

app.whenReady().then(() => {
  nativeTheme.themeSource = 'dark'
  buildMenu()
  registerIpc()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  for (const stream of streams.values()) stream.stop()
  streams.clear()
})

function registerIpc(): void {
  // ---- auth
  handle('auth:status', () => authState())
  handle('auth:login', async (apiKey: string) => {
    const candidate = new CapyClient({ baseUrl: settings.read().apiBaseUrl, apiKey })
    await candidate.usageBalance()
    secrets.write(apiKey)
    return authState()
  })
  handle('auth:logout', () => {
    secrets.clear()
    return authState()
  })

  // ---- settings
  handle('settings:get', () => settings.read())
  handle('settings:update', (patch: Partial<Settings>) => settings.update(patch))

  // ---- threads
  handle('threads:list', (params: { limit?: number; cursor?: string | null }) => client().listThreads(params ?? {}))
  handle('threads:get', (threadId: string) => client().getThread(threadId))
  handle('threads:messages', (threadId: string, params: { limit?: number; before?: string; after?: string }) =>
    client().listMessages(threadId, params ?? {}),
  )
  handle('threads:create', (input: CreateThreadInput) =>
    client().createThread({ ...input, requestId: randomUUID() }),
  )
  handle('threads:send', (threadId: string, text: string, delivery: Delivery, modelId?: string | null) =>
    client().sendMessage(threadId, text, delivery, randomUUID(), modelId ?? null),
  )
  handle('threads:interrupt', (threadId: string) => client().interrupt(threadId))
  handle('threads:archive', (threadId: string) => client().archiveThread(threadId))
  handle('threads:rename', (threadId: string, title: string) => client().renameThread(threadId, title))

  // ---- models & usage
  handle('models:list', () => client().listModels())
  handle('usage:balance', () => client().usageBalance())
  handle('usage:report', (params: { from: string; to: string }) => client().usageReport(params))
  handle('usage:series', (params: { from?: string; to?: string; granularity?: 'day' | 'hour'; groupBy?: string }) =>
    client().usageSeries(params ?? {}),
  )

  // ---- streaming
  handle('stream:start', (threadId: string) => {
    streams.get(threadId)?.stop()
    const stream = new ThreadStream({
      client: client(),
      threadId,
      emit: (event: StreamEvent) => mainWindow?.webContents.send('stream:event', { threadId, event }),
    })
    streams.set(threadId, stream)
    stream.start()
    return { streaming: true }
  })
  handle('stream:stop', (threadId: string) => {
    streams.get(threadId)?.stop()
    streams.delete(threadId)
    return { streaming: false }
  })

  // ---- add-ons
  handle('addons:registry', () => addons.registry())
  handle('addons:installed', () => addons.installed())
  handle('addons:install', (slug: string) => addons.install(slug))
  handle('addons:uninstall', (slug: string) => {
    addons.uninstall(slug)
    return addons.installed()
  })
  handle('addons:toggle', (slug: string, enabled: boolean) => {
    addons.setEnabled(slug, enabled)
    return addons.installed()
  })
  handle('addons:ui', () => addons.uiAddons())

  // ---- app
  handle('app:open-external', async (url: string) => {
    if (!/^https?:\/\//.test(url)) throw new Error('Only http(s) links open externally.')
    await shell.openExternal(url)
    return true
  })
  handle('app:info', () => ({
    version: app.getVersion(),
    platform: process.platform,
    encrypted: secrets.encryptionAvailable(),
  }))
}
