import { app, BrowserWindow, ipcMain, shell, Menu, nativeTheme, dialog, Notification } from 'electron'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { AddonManager } from './addons'
import { UpdateService } from './updater'
import { CapyApiError, CapyClient } from './capy/client'
import { ThreadStream } from './capy/stream'
import { SecretStore, SettingsStore } from './store'
import type { AuthState, CreateThreadInput, Delivery, Settings, StreamEvent, UploadedFile } from '../shared/types'

app.setName('Capy Build')

const settings = new SettingsStore()
const secrets = new SecretStore()
const addons = new AddonManager()
const streams = new Map<string, ThreadStream>()
const updates = new UpdateService(process.env.CAPY_UPDATE_CHANNEL ?? 'stable')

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
      label: 'Help',
      submenu: [
        {
          label: 'Check for Updates…',
          click: () => {
            void updates.check().then((status) => {
              if (status.state === 'current') {
                void dialog.showMessageBox({
                  type: 'info',
                  message: 'Capy Build ' + status.version + ' is up to date.',
                  buttons: ['Nice'],
                })
              } else if (status.state === 'error') {
                void dialog.showMessageBox({ type: 'error', message: 'Update check failed', detail: status.message })
              }
            })
          },
        },
        { type: 'separator' },
        { label: 'Version ' + app.getVersion(), enabled: false },
        {
          label: 'Release notes',
          click: () => void shell.openExternal('https://github.com/ZanderMullins/capy-build/releases'),
        },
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
  void updates.start()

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
  updates.stop()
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
  handle(
    'threads:send',
    (threadId: string, text: string, delivery: Delivery, modelId?: string | null, files?: UploadedFile[]) =>
      client().sendMessage(threadId, text, delivery, randomUUID(), modelId ?? null, files),
  )
  handle('threads:interrupt', (threadId: string) => client().interrupt(threadId))
  handle('threads:archive', (threadId: string) => client().archiveThread(threadId))
  handle('threads:rename', (threadId: string, title: string) => client().renameThread(threadId, title))

  handle('threads:pin', (threadIds: string[]) => client().pinThreads(threadIds).then(() => ({ pinned: threadIds })))
  handle('threads:unread', (threadId: string) => client().markUnread(threadId))
  handle('threads:regenerate-title', (threadId: string) => client().regenerateTitle(threadId))
  handle('threads:unarchive', (threadId: string) => client().unarchiveThread(threadId))

  // ---- subagents
  handle('subagents:list', (threadId: string) => client().listSubagents(threadId))
  handle('subagents:messages', (subagentId: string) => client().subagentMessages(subagentId))

  // ---- attachments
  handle('attachments:list', (threadId: string) => client().listAttachments(threadId))
  handle('attachments:download', async (threadId: string, fileId: string, name: string) => {
    const { bytes } = await client().downloadAttachment(threadId, fileId)
    const target = join(app.getPath('downloads'), name.replace(/[/\\]/g, '-'))
    await writeFile(target, bytes)
    return { path: target }
  })
  handle('attachments:pick', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Attach files',
      properties: ['openFile', 'multiSelections'],
    })
    if (result.canceled) return { files: [] }
    return { files: await client().uploadFiles(result.filePaths) }
  })

  // ---- projects & automations
  handle('projects:list', () => client().listProjects())
  handle('automations:list', () => client().listAutomations())
  handle('automations:create', (input: { projectId: string; name: string; description?: string; prompt: string; triggers: unknown[] }) =>
    client().createAutomation({ ...input, triggers: input.triggers as never, requestId: randomUUID() }),
  )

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
      emit: (event: StreamEvent) => {
        mainWindow?.webContents.send('stream:event', { threadId, event })
        if (event.type === 'run' && event.phase === 'end' && !mainWindow?.isFocused()) {
          if (Notification.isSupported()) {
            const notification = new Notification({
              title: 'Capy Build — run finished',
              body: 'A build came to rest. Open the thread to read what it shipped.',
            })
            notification.on('click', () => {
              mainWindow?.show()
              mainWindow?.focus()
              mainWindow?.webContents.send('notify:open-thread', threadId)
            })
            notification.show()
          }
        }
      },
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
  handle('app:save-file', async (name: string, content: string) => {
    const target = join(app.getPath('downloads'), name.replace(/[/\\]/g, '-'))
    await writeFile(target, content, 'utf8')
    shell.showItemInFolder(target)
    return { path: target }
  })
  handle('app:show-item', (path: string) => {
    shell.showItemInFolder(path)
    return true
  })
  handle('app:info', () => ({
    version: app.getVersion(),
    platform: process.platform,
    encrypted: secrets.encryptionAvailable(),
  }))
}
