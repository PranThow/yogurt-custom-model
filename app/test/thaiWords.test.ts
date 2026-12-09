import { describe, expect, it } from 'vitest'
import { tokens } from '../src/main/asr/echo'
import { isSilenceGuess } from '../src/main/asr/hallucination'
import { isGarbled } from '../src/main/asr/transcribe'
import { wordCount } from '../src/shared/thai'

describe('Thai in transcripts', () => {
  it('keeps vowel and tone marks inside words, and splits Thai into words', () => {
    const t = tokens('ขอบคุณที่รับชม')
    expect(t.join('')).toBe('ขอบคุณที่รับชม')
    expect(t.length).toBeGreaterThan(1)
    expect(t.every((w) => !/^[ัิ-ฺ็-๎]/u.test(w))).toBe(true)
  })
  it("drops whisper's Thai sign-offs over quiet audio", () => {
    expect(isSilenceGuess('ขอบคุณที่รับชม')).toBe(true)
    expect(isSilenceGuess('ขอบคุณที่รับชมครับ')).toBe(true)
    expect(isSilenceGuess('ขอบคุณที่ช่วยตรวจงานครับ')).toBe(false)
  })
  it('counts Thai words, not spaced phrases, so chunks stay the size they are meant to be', () => {
    expect(wordCount('ไหนดูซิ ทำเสร็จหรือยัง')).toBeGreaterThan(2)
    expect(wordCount('hello world')).toBe(2)
  })
  it('sees the same Thai word over and over as garbled', () => {
    expect(isGarbled('ปราญ ปราญ ปราญ ปราญ ปราญ ปราญ ปราญ ปราญ ปราญ')).toBe(true)
    expect(isGarbled('อ้าว พอจบชุดเนี้ยเดี๋ยวคุณจะไปสอนไทรอเจนฟิน ฟิลเซลนิดหนึ่ง')).toBe(false)
  })
})
