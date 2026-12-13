import { app, safeStorage } from 'electron'
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_SETTINGS, type Settings } from '../shared/types'

const settingsPath = () => join(app.getPath('userData'), 'settings.json')
const keyPath = () => join(app.getPath('userData'), 'api-key.bin')

export class SettingsStore {
  private cache: Settings | null = null

  read(): Settings {
    if (this.cache) return this.cache
    let loaded: Partial<Settings> = {}
    if (existsSync(settingsPath())) {
      try {
        loaded = JSON.parse(readFileSync(settingsPath(), 'utf8')) as Partial<Settings>
      } catch {
        loaded = {}
      }
    }
    this.cache = { ...DEFAULT_SETTINGS, ...loaded }
    return this.cache
  }

  update(patch: Partial<Settings>): Settings {
    const next = { ...this.read(), ...patch }
    writeFileSync(settingsPath(), JSON.stringify(next, null, 2), 'utf8')
    this.cache = next
    return next
  }
}

/**
 * The Capy API key never reaches the renderer: it is read here and only ever
 * used as an Authorization header in the main process. On platforms with an
 * OS keychain it is encrypted with Electron safeStorage.
 */
export class SecretStore {
  private cache: string | null = null

  encryptionAvailable(): boolean {
    try {
      return safeStorage.isEncryptionAvailable()
    } catch {
      return false
    }
  }

  read(): string | null {
    if (this.cache) return this.cache
    if (!existsSync(keyPath())) return null
    try {
      const raw = readFileSync(keyPath())
      this.cache = this.encryptionAvailable() ? safeStorage.decryptString(raw) : raw.toString('utf8')
      return this.cache
    } catch {
      return null
    }
  }

  write(key: string): void {
    const trimmed = key.trim()
    const payload = this.encryptionAvailable() ? safeStorage.encryptString(trimmed) : Buffer.from(trimmed, 'utf8')
    writeFileSync(keyPath(), payload, { mode: 0o600 })
    try {
      chmodSync(keyPath(), 0o600)
    } catch {
      /* best effort on Windows */
    }
    this.cache = trimmed
  }

  clear(): void {
    this.cache = null
    if (existsSync(keyPath())) rmSync(keyPath())
  }

  hint(): string | null {
    const key = this.read()
    if (!key) return null
    return key.length <= 4 ? '****' : '…' + key.slice(-4)
  }
}
