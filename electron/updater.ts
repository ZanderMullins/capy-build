import { app } from 'electron'
import { ipcMain, BrowserWindow } from 'electron'
import { EventEmitter } from 'node:events'

export type UpdateStatus =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'available'; version: string; notes?: string }
  | { state: 'downloading'; percent: number }
  | { state: 'ready'; version: string }
  | { state: 'error'; message: string }
  | { state: 'current'; version: string }
  | { state: 'disabled'; reason: string }

/**
 * Auto-updates for packaged builds. The feed is the GitHub release for this
 * repository (electron-builder writes latest*.yml on publish), so a tagged
 * release is all it takes to ship.
 */
export class UpdateService extends EventEmitter {
  private status: UpdateStatus = { state: 'idle' }
  private updater: typeof import('electron-updater').autoUpdater | null = null
  private timer: NodeJS.Timeout | null = null
  private checking = false

  constructor(private readonly channel = 'stable') {
    super()
  }

  current(): UpdateStatus {
    return this.status
  }

  private set(next: UpdateStatus) {
    this.status = next
    this.emit('status', next)
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('update:status', next)
    }
  }

  async start(): Promise<void> {
    if (!app.isPackaged) {
      this.set({ state: 'disabled', reason: 'Updates are disabled in development builds.' })
      return
    }
    const { autoUpdater } = await import('electron-updater')
    this.updater = autoUpdater
    autoUpdater.autoDownload = true
    autoUpdater.autoInstallOnAppQuit = true
    autoUpdater.allowPrerelease = this.channel === 'beta'
    autoUpdater.logger = null

    autoUpdater.on('checking-for-update', () => this.set({ state: 'checking' }))
    autoUpdater.on('update-available', (info) =>
      this.set({ state: 'available', version: info.version, notes: typeof info.releaseNotes === 'string' ? info.releaseNotes : undefined }),
    )
    autoUpdater.on('download-progress', (progress) =>
      this.set({ state: 'downloading', percent: Math.round(progress.percent) }),
    )
    autoUpdater.on('update-downloaded', (info) => this.set({ state: 'ready', version: info.version }))
    autoUpdater.on('update-not-available', () => this.set({ state: 'current', version: app.getVersion() }))
    autoUpdater.on('error', (error) => this.set({ state: 'error', message: error?.message ?? 'Update failed' }))

    ipcMain.handle('update:status', () => this.status)
    ipcMain.handle('update:check', () => this.check())
    ipcMain.handle('update:install', () => {
      if (this.status.state !== 'ready') return false
      setImmediate(() => this.updater?.quitAndInstall())
      return true
    })

    this.timer = setInterval(() => void this.check(), 6 * 60 * 60 * 1000)
    setTimeout(() => void this.check(), 8_000)
  }

  async check(): Promise<UpdateStatus> {
    if (!this.updater || this.checking) return this.status
    this.checking = true
    try {
      await this.updater.checkForUpdates()
    } catch (error) {
      this.set({ state: 'error', message: (error as Error)?.message ?? 'Update check failed' })
    } finally {
      this.checking = false
    }
    return this.status
  }

  stop() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }
}
