import { useEffect, useState } from 'react'
import { t } from '../../../shared/i18n'
import { cleanServerUrl, onThisComputer, type OwnServerInput, type OwnServerKind, type OwnServers as Servers } from '../../../shared/ownServers'
import { LoadingContent } from './LoadingContent'

type Check = 'checking' | 'ok' | 'off' | undefined
type Draft = { url: string; model: string; key: string; context: string }
const blank: Draft = { url: '', model: '', key: '', context: '' }
const draftOf = (s: Servers, kind: OwnServerKind): Draft => ({ url: s[kind]?.url ?? '', model: s[kind]?.model ?? '', key: '', context: s[kind]?.context ? String(s[kind]!.context) : '' })

/**
 * Settings → Beta → Your own AI servers: a speech server and a notes server used instead of Yogurt's own models,
 * each an address with an optional API key and model name. Saved when a field is left; a blank address goes back to
 * Yogurt's model. A saved key is shown only as saved, and can be replaced or removed.
 */
export function OwnServers() {
  const [saved, setSaved] = useState<Servers>()
  const [draft, setDraft] = useState<Record<OwnServerKind, Draft>>({ asr: blank, llm: blank })
  const [check, setCheck] = useState<Record<OwnServerKind, Check>>({ asr: undefined, llm: undefined })
  const [error, setError] = useState<Partial<Record<OwnServerKind, string>>>({})
  const probe = (kind: OwnServerKind, s: Servers) => {
    if (!s[kind]) { setCheck((c) => ({ ...c, [kind]: undefined })); return }
    setCheck((c) => ({ ...c, [kind]: 'checking' }))
    void window.yogurt.settings.checkOwnServer(kind).then((ok) => setCheck((c) => ({ ...c, [kind]: ok ? 'ok' : 'off' })))
  }
  useEffect(() => {
    void window.yogurt.settings.ownServers().then((s) => {
      setSaved(s); setDraft({ asr: draftOf(s, 'asr'), llm: draftOf(s, 'llm') })
      probe('asr', s); probe('llm', s)
    })
  }, [])
  const save = (kind: OwnServerKind, input: OwnServerInput) => {
    void window.yogurt.settings.setOwnServer(kind, input).then(({ servers, error: e }) => {
      setSaved(servers)
      setDraft((d) => ({ ...d, [kind]: draftOf(servers, kind) }))
      setError((x) => ({ ...x, [kind]: e }))
      probe(kind, servers)
    })
  }
  const edit = (kind: OwnServerKind, field: keyof Draft, value: string) => setDraft((d) => ({ ...d, [kind]: { ...d[kind], [field]: value } }))
  const leave = (kind: OwnServerKind, field: keyof Draft) => {
    const d = draft[kind], s = saved?.[kind]
    if (field === 'url' && (cleanServerUrl(d.url) ?? '') !== (s?.url ?? '')) save(kind, { url: d.url })
    if (field === 'model' && d.model.trim() !== (s?.model ?? '') && s) save(kind, { model: d.model })
    if (field === 'key' && d.key.trim() && s) save(kind, { key: d.key })
    if (field === 'context' && d.context.trim() !== (s?.context ? String(s.context) : '') && s) save(kind, { context: d.context.trim() ? Number(d.context) : null })
  }
  const input = (kind: OwnServerKind, field: keyof Draft, label: string, placeholder: string, o: { type?: string; disabled?: boolean } = {}) => (
    <label className="own-server-field" key={field}>
      <span className="settings-description">{label}</span>
      <input data-testid={`own-server-${kind}-${field}`} type={o.type ?? 'text'} value={draft[kind][field]} placeholder={placeholder} disabled={o.disabled}
        autoComplete="off" spellCheck={false} dir="ltr" className="settings-name-field"
        onChange={(e) => edit(kind, field, e.target.value)} onBlur={() => leave(kind, field)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
    </label>
  )
  const block = (kind: OwnServerKind, title: string, description: string, urlHint: string, modelHint: string) => {
    const s = saved?.[kind]
    const url = cleanServerUrl(draft[kind].url)
    return (
      <div className="settings-row own-server" data-testid={`own-server-${kind}`}>
        <div className="settings-row-copy">
          <p className="settings-label">{title}</p>
          <p className="settings-description">{description}</p>
          {url && !onThisComputer(url) && <p className="settings-description" role="alert" data-testid={`own-server-${kind}-remote`}>{kind === 'asr' ? t('This address is another computer or an online service. Meeting audio will be sent to it.') : t('This address is another computer or an online service. Transcripts and notes will be sent to it.')}</p>}
          {check[kind] && check[kind] !== 'checking' && <p className="settings-description" role="status" data-testid={`own-server-${kind}-status`}>{check[kind] === 'ok' ? t('Connected') : t("Couldn't reach this server. Yogurt will keep trying it.")}</p>}
          {error[kind] && <p className="settings-description" role="alert">{error[kind]}</p>}
          <div className="own-server-fields">
            {input(kind, 'url', t('Address'), urlHint)}
            {input(kind, 'model', t('Model (for online services)'), modelHint, { disabled: !s })}
            {input(kind, 'key', s?.hasKey ? t('API key (saved; type a new one to replace it)') : t('API key (for online services)'), s?.hasKey ? '••••••••' : 'sk-…', { type: 'password', disabled: !s })}
            {kind === 'llm' && input(kind, 'context', t('Context size in tokens (when the server can’t say)'), '32768', { disabled: !s })}
          </div>
          {s?.hasKey && <button type="button" data-testid={`own-server-${kind}-forget-key`} className="workspace-button settings-action own-server-forget" onClick={() => save(kind, { key: null })}>{t('Remove the key')}</button>}
        </div>
      </div>
    )
  }
  return (
    <>
      <h2 className="settings-section-heading">{t('Your own AI servers')}</h2>
      <LoadingContent pending={!saved}><div data-testid="settings-own-servers" className="settings-group">
        <p className="settings-description settings-row">{t("Use AI servers you run, or an online service with an API key, instead of Yogurt's own models. Leave an address blank to use Yogurt's. Keys are kept in this computer's secure storage.")}</p>
        {block('asr', t('Speech server'), t('whisper-server (its address, with the path if it isn’t /inference), or any …/audio/transcriptions API such as OpenAI, Groq or Typhoon.'),
          'http://127.0.0.1:8178', 'whisper-large-v3-turbo')}
        {block('llm', t('Notes server'), t('An OpenAI-compatible server: llama-server, LM Studio, Ollama, or an online one. It writes summaries and answers Ask.'),
          'http://127.0.0.1:8081', 'qwen4-35b-a3b')}
      </div></LoadingContent>
    </>
  )
}
