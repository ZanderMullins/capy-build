import { beforeEach, describe, expect, it, vi } from 'vitest'
import { validateManifest } from '../lib/addon-runtime'
import { BUILTIN_ADDONS } from '../lib/builtin-addons'

class MemoryStorage {
  private store = new Map<string, string>()
  get length() {
    return this.store.size
  }
  clear() {
    this.store.clear()
  }
  getItem(key: string) {
    return this.store.get(key) ?? null
  }
  key(index: number) {
    return [...this.store.keys()][index] ?? null
  }
  removeItem(key: string) {
    this.store.delete(key)
  }
  setItem(key: string, value: string) {
    this.store.set(key, value)
  }
}

beforeEach(() => {
  const storage = new MemoryStorage()
  const listeners = new Map<string, Set<(...args: unknown[]) => void>>()
  vi.stubGlobal('window', {
    localStorage: storage,
    addEventListener: (name: string, handler: (...args: unknown[]) => void) => {
      listeners.set(name, (listeners.get(name) ?? new Set()).add(handler))
    },
    removeEventListener: (name: string, handler: (...args: unknown[]) => void) => listeners.get(name)?.delete(handler),
    dispatchEvent: () => true,
    setInterval: () => 0,
    clearInterval: () => undefined,
  } as unknown as Window & typeof globalThis)
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('navigator', { onLine: true })
})

describe('manifest validation', () => {
  it('accepts every built-in add-on', () => {
    for (const manifest of BUILTIN_ADDONS) {
      const result = validateManifest(manifest)
      expect(result.ok, `${manifest.name}: ${result.ok ? '' : result.errors.join(', ')}`).toBe(true)
    }
  })

  it('rejects a malformed manifest', () => {
    const result = validateManifest({ name: 'Bad Name', version: 'one', description: 'x', tags: 'nope' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.join(' ')).toMatch(/kebab-case/)
      expect(result.errors.join(' ')).toMatch(/semver/)
      expect(result.errors.join(' ')).toMatch(/tags/)
    }
  })
})

describe('add-on registry', () => {
  it('installs, disables and uninstalls a manifest', async () => {
    const { AddonRegistry } = await import('../lib/addon-runtime')
    const registry = new AddonRegistry(BUILTIN_ADDONS)
    expect(registry.list().length).toBe(BUILTIN_ADDONS.length)

    registry.setEnabled('spend-guard', false)
    expect(registry.enabled().some((record) => record.manifest.name === 'spend-guard')).toBe(false)

    registry.setEnabled('spend-guard', true)
    expect(registry.enabled().some((record) => record.manifest.name === 'spend-guard')).toBe(true)

    registry.uninstall('spend-guard')
    expect(registry.get('spend-guard')?.enabled).toBe(true)
  })

  it('exposes palette actions only for enabled add-ons', async () => {
    const { AddonRegistry } = await import('../lib/addon-runtime')
    const registry = new AddonRegistry(BUILTIN_ADDONS)
    const before = registry.actions()
    expect(before.length).toBeGreaterThan(0)
    registry.setEnabled('pr-babysitter', false)
    expect(registry.actions().some((action) => action.addon === 'pr-babysitter')).toBe(false)
  })

  it('collects theme tokens from ui add-ons', async () => {
    const { AddonRegistry } = await import('../lib/addon-runtime')
    const registry = new AddonRegistry(BUILTIN_ADDONS)
    const themes = registry.themes()
    expect(themes[0]?.id).toBe('sunset')
    expect(themes[0]?.tokens.accent).toBeTruthy()
  })
})

describe('outbox', () => {
  it('queues while offline and drains when the network returns', async () => {
    const { outbox } = await import('../lib/queue')
    outbox.clear()

    const sent: Array<{ op: string; args: Record<string, unknown> }> = []
    const opsModule = await import('../lib/ops')
    const original = opsModule.ops.call
    // Replace the platform call with a recorder for the duration of this test.
    ;(opsModule.ops as unknown as { call: unknown }).call = async (op: string, args: Record<string, unknown>) => {
      sent.push({ op, args })
      return {}
    }

    try {
      outbox.enqueue('messages.send', { threadId: 't1', body: { text: 'hi' } }, 'send to t1')
      expect(outbox.size).toBe(1)

      vi.stubGlobal('navigator', { onLine: false })
      expect((await outbox.flush()).sent).toBe(0)

      vi.stubGlobal('navigator', { onLine: true })
      const result = await outbox.flush()
      expect(result.sent).toBe(1)
      expect(outbox.size).toBe(0)
      expect(sent[0].op).toBe('messages.send')
      expect(sent[0].args.clientKey).toBeTruthy()
    } finally {
      ;(opsModule.ops as unknown as { call: unknown }).call = original
      outbox.clear()
    }
  })
})
