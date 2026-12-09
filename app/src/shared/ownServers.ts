/**
 * Settings → Beta → Your own AI servers: a speech server and a notes server used instead of Yogurt's own models.
 * Each is an address, with an API key and a model name for the hosted ones (OpenAI-compatible: OpenAI, Groq, Typhoon,
 * OpenRouter...). Nothing goes anywhere until the person types an address. The keys never come back to the page.
 * Built on Ruchkung/yogurt-thai's local servers (MIT).
 */

/** one server as the page sees it: the key only as whether there is one */
export type OwnServer = { url: string; model?: string; hasKey?: boolean; /** notes only: the model's context, in tokens, when the server can't say */ context?: number }
export type OwnServers = { asr?: OwnServer; llm?: OwnServer }
export type OwnServerKind = keyof OwnServers
/** a change from the page: a key of '' (or null) removes the saved one, none keeps it; an empty url turns the server off */
export type OwnServerInput = { url?: string; model?: string; key?: string | null; context?: number | null }

/** an http(s) address as typed, without a trailing slash, query or fragment; undefined when it isn't one */
export function cleanServerUrl(v: unknown): string | undefined {
  if (typeof v !== 'string' || !v.trim()) return undefined
  let raw = v.trim()
  if (!/^[a-z][a-z\d+.-]*:\/\//i.test(raw)) raw = `http://${raw}`
  let u: URL
  try { u = new URL(raw) } catch { return undefined }
  if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.username || u.password) return undefined
  return `${u.origin}${u.pathname.replace(/\/+$/, '')}`
}

/** a model name as typed: one line, no more than 200 characters; undefined when blank */
export function cleanModelName(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  const m = v.replace(/[\r\n\t]/g, ' ').trim()
  return m ? m.slice(0, 200) : undefined
}

/** a context size in tokens the person typed: 512 to 10 million, else none */
export function cleanContext(v: unknown): number | undefined {
  const n = typeof v === 'string' ? Number(v.trim()) : v
  return typeof n === 'number' && Number.isInteger(n) && n >= 512 && n <= 10_000_000 ? n : undefined
}

/** where a speech server is, and the path chunks are posted to: /inference (whisper-server) unless the address names another */
export function asrEndpoint(url: string): { base: string; path: string } {
  const u = new URL(url)
  const path = u.pathname.replace(/\/+$/, '')
  return { base: u.origin, path: path || '/inference' }
}

/** an OpenAI-style transcription endpoint (…/audio/transcriptions), which takes a model and fewer of whisper-server's fields */
export const isOpenAiAsr = (path: string): boolean => /\/audio\/transcriptions$/.test(path)

/** the chat server's base, without a /v1 the person may have typed */
export const llmBase = (url: string): string => url.replace(/\/v1(\/chat\/completions)?$/, '')

/** whether an address is this computer itself (localhost, 127.x.x.x, ::1): anything else is another machine, and what Yogurt sends there leaves this one */
export function onThisComputer(url: string): boolean {
  let host: string
  try { host = new URL(url).hostname.toLowerCase() } catch { return false }
  return host === 'localhost' || host.endsWith('.localhost') || /^127(\.\d{1,3}){3}$/.test(host) || host === '[::1]'
}

/**
 * Where to ask whether a server is there: a chat server's /v1/models; an OpenAI-style speech API's models list next to
 * its transcriptions path; whisper-server's page at its root. Only that it answers: a wrong path shows on the first chunk.
 */
export function probeUrl(kind: OwnServerKind, url: string): string {
  if (kind === 'llm') return `${llmBase(url)}/v1/models`
  const { base, path } = asrEndpoint(url)
  return isOpenAiAsr(path) ? `${base}${path.replace(/\/audio\/transcriptions$/, '')}/models` : `${base}/`
}

/** the request headers for a server with this key */
export const authHeaders = (key: string | undefined): Record<string, string> => (key ? { authorization: `Bearer ${key}` } : {})
