import { useEffect, useState } from 'react'
import { t } from '../../../shared/i18n'
import { CALL_AUDIO_APPS, callAudioLabel, isCallAudioChoice, type CallAudioApp, type CallAudioChoice } from '../../../shared/callAudio'
import { AudioLines } from './Icons'

/**
 * The meeting's header (Windows, Settings → Beta → Record the call from one app): which app the other side is recorded
 * from. A change counts for the meeting recording now, without stopping, and for the next ones.
 */
export function CallAudioChip({ callApp }: { callApp: string | null }) {
  const [state, setState] = useState<{ on: boolean; choice: CallAudioChoice }>()
  useEffect(() => {
    let active = true
    const read = () => void window.yogurt.settings.callAudio().then((s) => { if (active) setState(s) })
    read()
    // Settings → Beta can turn it on or off while this meeting is open
    window.addEventListener('focus', read)
    return () => { active = false; window.removeEventListener('focus', read) }
  }, [])
  if (!state?.on) return null
  const { app } = callAudioLabel(state.choice, callApp)
  const label = app ? t('{app} only', { app }) : t('Every app')
  const choose = (choice: string) => {
    if (!isCallAudioChoice(choice)) return
    setState({ ...state, choice })
    void window.yogurt.settings.setCallAudio(choice)
  }
  return (
    <label data-testid="call-audio" title={t('The other side is recorded from')} className="note-chip call-audio-chip flex max-w-64 items-center gap-1.5 rounded-md border border-line px-2.5 text-[13px] text-muted">
      <AudioLines size={14} aria-hidden="true" className="shrink-0" />
      <span className="truncate" data-testid="call-audio-label">{label}</span>
      <select data-testid="call-audio-select" aria-label={t('The other side is recorded from')} value={state.choice} onChange={(e) => choose(e.target.value)}>
        <option value="call">{callApp ? t("The call's app ({app})", { app: callApp }) : t("The call's app")}</option>
        {(Object.keys(CALL_AUDIO_APPS) as CallAudioApp[]).map((a) => <option key={a} value={a}>{t('{app} only', { app: a })}</option>)}
        <option value="all">{t('Every app')}</option>
      </select>
    </label>
  )
}
