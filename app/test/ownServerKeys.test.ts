import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

// the IPC handlers, called the way the page calls them
const handlers = new Map<string, (...a: unknown[]) => unknown>()
vi.mock('electron', () => ({
  ipcMain: { handle: (ch: string, fn: (...a: unknown[]) => unknown) => handlers.set(ch, fn) },
  safeStorage: { isEncryptionAvailable: () => true, getSelectedStorageBackend: () => 'dpapi', encryptString: (s: string) => Buffer.from(`sealed:${s}`), decryptString: (b: Buffer) => b.toString().replace(/^sealed:/, '') },
}))

const { applyInput, forPage, hookOwnServers, ownServer } = await import('../src/main/ownServers')
const { loadSettings } = await import('../src/main/settings')

const dirs: string[] = []
afterEach(() => { handlers.clear(); dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })) })
const sealer = { seal: (k: string) => `S(${k})`, unseal: (s: string) => s.slice(2, -1) }

describe('your own AI servers: keys', () => {
  it('seals a key, keeps it until replaced or removed, and forgets it with the address', () => {
    let s = applyInput(undefined, { url: 'https://api.groq.com/openai/v1/audio/transcriptions', key: ' gsk-1 ' }, 'asr', sealer)
    expect(s).toEqual({ url: 'https://api.groq.com/openai/v1/audio/transcriptions', key: 'S(gsk-1)' })
    s = applyInput(s, { model: 'whisper-large-v3' }, 'asr', sealer)
    expect(s).toMatchObject({ key: 'S(gsk-1)', model: 'whisper-large-v3' })
    expect(applyInput(s, { key: null }, 'asr', sealer)).not.toHaveProperty('key')
    expect(applyInput(s, { key: '' }, 'asr', sealer)).not.toHaveProperty('key')
    expect(applyInput(s, { url: '' }, 'asr', sealer)).toBeUndefined()
    // a context is only for the notes server
    expect(applyInput(s, { context: 32768 }, 'asr', sealer)).not.toHaveProperty('context')
    expect(applyInput(undefined, { url: 'http://127.0.0.1:8081', context: 32768 }, 'llm', sealer)).toMatchObject({ context: 32768 })
  })

  it('never shows the page a key, only that one is saved', () => {
    const settings = { ownServers: { llm: { url: 'https://openrouter.ai/api/v1', model: 'qwen/qwen4', key: 'S(sk-or)' } } }
    expect(forPage(settings)).toEqual({ llm: { url: 'https://openrouter.ai/api/v1', model: 'qwen/qwen4', hasKey: true } })
    expect(JSON.stringify(forPage(settings))).not.toContain('sk-or')
    expect(ownServer(settings, 'llm', sealer)).toMatchObject({ key: 'sk-or', model: 'qwen/qwen4' })
    expect(ownServer({}, 'llm', sealer)).toBeUndefined()
  })

  it('writes only ciphertext to settings.json, through the page’s calls', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'yogurt-own-')); dirs.push(dir)
    const file = join(dir, 'settings.json')
    hookOwnServers({ file })
    const set = handlers.get('own-servers:set')!
    const r = await set({}, 'asr', { url: 'https://api.opentyphoon.ai/v1/audio/transcriptions', model: 'typhoon-asr-realtime', key: 'typhoon-secret' }) as { servers: unknown }
    expect(r.servers).toEqual({ asr: { url: 'https://api.opentyphoon.ai/v1/audio/transcriptions', model: 'typhoon-asr-realtime', hasKey: true } })
    expect(readFileSync(file, 'utf8')).not.toContain('typhoon-secret')
    expect(ownServer(loadSettings(file), 'asr')?.key).toBe('typhoon-secret')
    // anything else from the page is refused
    expect(await set({}, 'video', { url: 'http://x' })).toEqual({ servers: forPage(loadSettings(file)) })
  })
})
