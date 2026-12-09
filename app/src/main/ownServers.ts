import { ipcMain, safeStorage } from 'electron'
import { loadSettings, updateSettings, type Settings, type StoredServer } from './settings'
import { authHeaders, cleanContext, cleanModelName, cleanServerUrl, probeUrl, type OwnServer, type OwnServerInput, type OwnServerKind, type OwnServers } from '../shared/ownServers'

/** a server as the rest of Yogurt uses it: the key unsealed */
export type ResolvedServer = { url: string; model?: string; key?: string; context?: number }

type Sealer = { seal(key: string): string; unseal(sealed: string): string }

/** Electron's safeStorage (DPAPI on Windows, the Keychain on a Mac): a key is never written in the clear */
export const keychain: Sealer = {
  seal(key) {
    if (!safeStorage.isEncryptionAvailable() || (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text')) throw new Error("This computer's secure storage isn't available, so the key wasn't saved")
    return safeStorage.encryptString(key).toString('base64')
  },
  unseal: (sealed) => safeStorage.decryptString(Buffer.from(sealed, 'base64')),
}

const KINDS: OwnServerKind[] = ['asr', 'llm']
export const isOwnServerKind = (v: unknown): v is OwnServerKind => KINDS.includes(v as OwnServerKind)

/** what the page sees: never a key */
export function forPage(s: Settings): OwnServers {
  const out: OwnServers = {}
  for (const kind of KINDS) {
    const v = s.ownServers?.[kind]
    const url = cleanServerUrl(v?.url)
    if (!v || !url) continue
    const one: OwnServer = { url, ...(v.model ? { model: v.model } : {}), ...(v.key ? { hasKey: true } : {}), ...(kind === 'llm' && v.context ? { context: v.context } : {}) }
    out[kind] = one
  }
  return out
}

/**
 * A change from the page applied to what is stored. A blank address turns the server off and forgets its key; a key
 * of '' or null forgets it; none keeps it. The rest is cleaned the way the page shows it.
 */
export function applyInput(stored: StoredServer | undefined, input: OwnServerInput, kind: OwnServerKind, sealer: Sealer): StoredServer | undefined {
  const url = input.url !== undefined ? cleanServerUrl(input.url) : cleanServerUrl(stored?.url)
  if (!url) return undefined
  const model = input.model !== undefined ? cleanModelName(input.model) : stored?.model
  const key = input.key === undefined ? stored?.key : input.key && input.key.trim() ? sealer.seal(input.key.trim()) : undefined
  const context = kind !== 'llm' ? undefined : input.context === undefined ? stored?.context : cleanContext(input.context)
  return { url, ...(model ? { model } : {}), ...(key ? { key } : {}), ...(context ? { context } : {}) }
}

/** the server set for this kind, its key unsealed; none: Yogurt's own model */
export function ownServer(s: Settings, kind: OwnServerKind, sealer: Sealer = keychain): ResolvedServer | undefined {
  const v = s.ownServers?.[kind]
  const url = cleanServerUrl(v?.url)
  if (!v || !url) return undefined
  let key: string | undefined
  if (v.key) {
    try { key = sealer.unseal(v.key) } catch (e) { console.warn(`own servers: the ${kind} key couldn't be read (${e instanceof Error ? e.message : String(e)}): sending none`) }
  }
  return { url, ...(v.model ? { model: v.model } : {}), ...(key ? { key } : {}), ...(kind === 'llm' && v.context ? { context: v.context } : {}) }
}

/** Settings → Beta → Your own AI servers */
export function hookOwnServers(d: { file: string; sealer?: Sealer; fetchFn?: typeof fetch }) {
  const sealer = d.sealer ?? keychain
  ipcMain.handle('own-servers:get', () => forPage(loadSettings(d.file)))
  ipcMain.handle('own-servers:set', (_e, kind: unknown, input: unknown) => {
    if (!isOwnServerKind(kind) || !input || typeof input !== 'object') return { servers: forPage(loadSettings(d.file)) }
    const i = input as Record<string, unknown>
    const clean: OwnServerInput = {
      ...(typeof i.url === 'string' ? { url: i.url } : {}),
      ...(typeof i.model === 'string' ? { model: i.model } : {}),
      ...(typeof i.key === 'string' || i.key === null ? { key: i.key as string | null } : {}),
      ...(typeof i.context === 'number' || i.context === null || typeof i.context === 'string' ? { context: i.context === null ? null : Number(i.context) } : {}),
    }
    const s = loadSettings(d.file)
    let error: string | undefined
    let next: StoredServer | undefined
    try { next = applyInput(s.ownServers?.[kind], clean, kind, sealer) } catch (e) {
      // the key couldn't be sealed: the rest is saved, the key isn't
      error = e instanceof Error ? e.message : String(e)
      next = applyInput(s.ownServers?.[kind], { ...clean, key: undefined }, kind, sealer)
    }
    const servers = { ...s.ownServers, [kind]: next }
    if (!next) delete servers[kind]
    updateSettings(d.file, { ownServers: Object.keys(servers).length ? servers : undefined })
    return { servers: forPage(loadSettings(d.file)), ...(error ? { error } : {}) }
  })
  ipcMain.handle('own-servers:check', async (_e, kind: unknown) => {
    if (!isOwnServerKind(kind)) return false
    const server = ownServer(loadSettings(d.file), kind, sealer)
    if (!server) return false
    try { return (await (d.fetchFn ?? fetch)(probeUrl(kind, server.url), { headers: authHeaders(server.key), signal: AbortSignal.timeout(5000) })).ok } catch { return false }
  })
}
