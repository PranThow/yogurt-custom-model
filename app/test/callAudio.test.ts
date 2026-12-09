import { describe, expect, it } from 'vitest'
import { callAudioChoice, callAudioFiles, callAudioLabel } from '../src/shared/callAudio'
import { captureArgs } from '../src/main/capture'
import { onlyOther, type CallSample } from '../src/main/callNames/attribute'

describe('recording the call from one app', () => {
  it("records the call's app by default, a picked app, or every app", () => {
    expect(callAudioChoice(undefined)).toBe('call')
    expect(callAudioChoice('nonsense')).toBe('call')
    expect(callAudioFiles(true, 'call', 'Chrome')).toEqual(['chrome.exe'])
    expect(callAudioFiles(true, 'Teams', 'Chrome')).toEqual(['ms-teams.exe', 'teams.exe'])
    expect(callAudioFiles(true, 'all', 'Chrome')).toEqual([])
    // off, a meeting started by hand, or an app not on the list: every app, as Yogurt does
    expect(callAudioFiles(false, 'Chrome', 'Chrome')).toEqual([])
    expect(callAudioFiles(true, 'call', null)).toEqual([])
    expect(callAudioFiles(true, 'call', 'Webex')).toEqual([])
    expect(callAudioLabel('call', 'Edge')).toEqual({ app: 'Edge' })
    expect(callAudioLabel('all', 'Edge')).toEqual({ app: null })
  })
  it('tells the recorder which programs', () => {
    expect(captureArgs('/m', { apps: ['chrome.exe'] })).toEqual(['record', '--dir', '/m', '--app', 'chrome.exe'])
    expect(captureArgs('/m', { apps: [] })).toEqual(['record', '--dir', '/m'])
  })
})

describe('naming the other person in a one-to-one call', () => {
  const s = (ms: number, participants: string[], o: Partial<CallSample> = {}): CallSample => ({ ms, speaking: [], participants, me: 'Pran', ...o })
  it('is the one other person seen in the whole call', () => {
    expect(onlyOther([s(0, ['Pran', 'Pitcha Than']), s(500, [], { ok: false }), s(1000, ['Pran', 'Pitcha Than'])])).toBe('Pitcha Than')
  })
  it('is nobody when a third person was seen, the call looked bigger, or the app was never read', () => {
    expect(onlyOther([s(0, ['Pran', 'Pitcha Than']), s(1000, ['Pran', 'Pitcha Than', 'Mr West'])])).toBeNull()
    expect(onlyOther([s(0, ['Pran', 'A']), s(1000, ['Pran', 'B'])])).toBeNull()
    expect(onlyOther([s(0, ['Pran', 'A'], { most: 5 })])).toBeNull()
    expect(onlyOther([s(0, [], { ok: false })])).toBeNull()
    expect(onlyOther([])).toBeNull()
  })
})
