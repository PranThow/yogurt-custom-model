/**
 * Settings → Beta → "Record the call from one app" (Windows): the other side's sound from only the call's app, so music
 * or a video playing in another app stays out of the recording and the transcript. Windows records a program and the
 * programs it started, never one browser tab: every tab of a browser plays through the same process.
 */

/** the apps the picker offers, with the program files each runs as (Teams: the new one, then the classic one) */
export const CALL_AUDIO_APPS = {
  Chrome: ['chrome.exe'],
  Edge: ['msedge.exe'],
  Brave: ['brave.exe'],
  Firefox: ['firefox.exe'],
  Arc: ['arc.exe'],
  Zoom: ['zoom.exe'],
  Teams: ['ms-teams.exe', 'teams.exe'],
} as const satisfies Record<string, readonly string[]>

export type CallAudioApp = keyof typeof CALL_AUDIO_APPS
/** all: every app (Yogurt's own way); call: the app the meeting was found in; else that app */
export type CallAudioChoice = 'all' | 'call' | CallAudioApp

export const isCallAudioApp = (v: unknown): v is CallAudioApp => typeof v === 'string' && Object.hasOwn(CALL_AUDIO_APPS, v)
export const isCallAudioChoice = (v: unknown): v is CallAudioChoice => v === 'all' || v === 'call' || isCallAudioApp(v)

/** the choice to use: the one saved, else the call's app (the reason to turn the feature on) */
export const callAudioChoice = (saved: unknown): CallAudioChoice => isCallAudioChoice(saved) ? saved : 'call'

/**
 * The program files to record for a meeting found in callApp (meeting detection's name for it, e.g. "Chrome"); none is
 * every app: the feature off, "every app" picked, or the call's app picked for a meeting started by hand or in an app
 * not on the list.
 */
export function callAudioFiles(on: boolean, choice: CallAudioChoice, callApp: string | null | undefined): string[] {
  if (!on || choice === 'all') return []
  const app = choice === 'call' ? callApp : choice
  return isCallAudioApp(app) ? [...CALL_AUDIO_APPS[app]] : []
}

/** what the picker for a meeting can say it records: one app, or every app */
export function callAudioLabel(choice: CallAudioChoice, callApp: string | null | undefined): { app: CallAudioApp | null } {
  const app = choice === 'call' ? callApp : choice === 'all' ? null : choice
  return { app: isCallAudioApp(app) ? app : null }
}
