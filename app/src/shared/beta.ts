import { msg } from './i18n'

/**
 * Things still being worked on, which a person can try from Settings → Beta. Each is one switch, off unless turned
 * on, kept in settings.json under its key. A new one is a line here (and the code that asks betaOn for its key).
 */
export const BETA_FEATURES = [
  {
    key: 'tellSpeakersApart',
    title: msg('Tell speakers apart'),
    description: msg('After a meeting, Yogurt tells people apart by their voices and labels them Speaker 1, Speaker 2 and so on. It all happens on this computer. Turning this on downloads a small model, about 100 MB.'),
  },
  {
    key: 'oneAppAudio',
    title: msg('Record the call from one app'),
    description: msg('Windows: record the other side from the call’s app only, so music or videos in other apps stay out. Pick the app at the top of a meeting. Windows records whole apps, not single browser tabs, so play music in a different app from the call.'),
  },
  {
    key: 'nameOneToOne',
    title: msg('Name the other person in one-to-one calls'),
    description: msg('When only one other person was seen in the call, lines Yogurt couldn’t name (Them) are given their name after the meeting.'),
  },
] as const

export type BetaKey = typeof BETA_FEATURES[number]['key']
export type VoiceModelState = { phase: 'off' | 'waiting' | 'ready' | 'failed' } | { phase: 'downloading'; fraction: number }
export const isBetaKey = (key: unknown): key is BetaKey => BETA_FEATURES.some((f) => f.key === key)

/** A beta feature is on only when the person turned it on: never by default, also for settings saved before it existed */
export const betaOn = (settings: Partial<Record<BetaKey, unknown>>, key: BetaKey): boolean => settings[key] === true
