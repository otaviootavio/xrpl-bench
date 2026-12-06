import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  currentRowLabel,
  currentRowOf,
  isShowAgainAvailable,
  OFFLINE_STEPS,
  rowStatusOf,
  TRANSMITTER_BUILDS_OFFLINE_STEPS,
  TRANSMITTER_BUILDS_TRANSMITTER_STEPS,
  TRANSMITTER_STEPS,
} from '../round-steps'

const FIXED = readFileSync('_bmad-output/specs/spec-offline-signing/consequence-texts.md', 'utf8')
function rowFixed(id: string): string {
  const found = FIXED.split('\n').filter((l) => l.startsWith(`| ${id} |`))
  expect(found, `exactly one ${id} row`).toHaveLength(1)
  return found[0]
}
const quoted = (s: string) => `"${s}"`

describe('round-steps.ts (OS-FR-11, OS-FR-13, OS-FR-14, story 17)', () => {
  it('every row of all four tables holds a P-68/P-87 word approved in consequence-texts.md', () => {
    const p68 = rowFixed('P-68')
    const p87 = rowFixed('P-87')
    for (const row of [...OFFLINE_STEPS, ...TRANSMITTER_STEPS, ...TRANSMITTER_BUILDS_TRANSMITTER_STEPS, ...TRANSMITTER_BUILDS_OFFLINE_STEPS]) {
      expect(row.kind === 'wait' ? p87 : p68).toContain(quoted(row.words))
    }
  })

  it('OFFLINE_STEPS and TRANSMITTER_STEPS have 8 and 5 rows, ids 1..n in order', () => {
    expect(OFFLINE_STEPS.map((r) => r.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(TRANSMITTER_STEPS.map((r) => r.id)).toEqual([1, 2, 3, 4, 5])
    expect(OFFLINE_STEPS.filter((r) => r.kind === 'wait').map((r) => r.id)).toEqual([3, 7])
    expect(TRANSMITTER_STEPS.filter((r) => r.kind === 'wait').map((r) => r.id)).toEqual([3])
  })

  it('TRANSMITTER_BUILDS_TRANSMITTER_STEPS and TRANSMITTER_BUILDS_OFFLINE_STEPS (story 18) each have 5 rows, ids 1..5 in order', () => {
    expect(TRANSMITTER_BUILDS_TRANSMITTER_STEPS.map((r) => r.id)).toEqual([1, 2, 3, 4, 5])
    expect(TRANSMITTER_BUILDS_OFFLINE_STEPS.map((r) => r.id)).toEqual([1, 2, 3, 4, 5])
    expect(TRANSMITTER_BUILDS_TRANSMITTER_STEPS.filter((r) => r.kind === 'wait').map((r) => r.id)).toEqual([3])
    expect(TRANSMITTER_BUILDS_OFFLINE_STEPS.filter((r) => r.kind === 'wait').map((r) => r.id)).toEqual([4])
    expect(TRANSMITTER_BUILDS_TRANSMITTER_STEPS.find((r) => r.id === 5)?.kind).toBe('terminal')
  })

  describe('rowStatusOf', () => {
    it('Done below now, Now at now, pending above', () => {
      expect(rowStatusOf(4, 2)).toBe('done')
      expect(rowStatusOf(4, 4)).toBe('now')
      expect(rowStatusOf(4, 5)).toBe('pending')
    })
  })

  describe('currentRowOf', () => {
    it('finds the row whose id equals now', () => {
      expect(currentRowOf(OFFLINE_STEPS, 3)?.words).toBe('Wait for the Transmitter to show the data to sign.')
    })
    it('is null once now has moved past every row (the Transmitter outcome)', () => {
      expect(currentRowOf(TRANSMITTER_STEPS, 6)).toBeNull()
    })
  })

  describe('isShowAgainAvailable (round-guide.md "Show again")', () => {
    it('row 2 ("Show the request") stays pressable at now 3 or 4, not at 5 or above', () => {
      expect(isShowAgainAvailable(OFFLINE_STEPS, 3, 2)).toBe(true)
      expect(isShowAgainAvailable(OFFLINE_STEPS, 4, 2)).toBe(true)
      expect(isShowAgainAvailable(OFFLINE_STEPS, 5, 2)).toBe(false)
      expect(isShowAgainAvailable(OFFLINE_STEPS, 8, 2)).toBe(false)
    })
    it('row 6 ("Show the signed transaction") and row 8 ("Record the result.") stay pressable for the rest of the round', () => {
      expect(isShowAgainAvailable(OFFLINE_STEPS, 7, 6)).toBe(true)
      expect(isShowAgainAvailable(OFFLINE_STEPS, 8, 6)).toBe(true)
    })
    it('row 1 ("Make the transaction.") is never pressable once Done', () => {
      expect(isShowAgainAvailable(OFFLINE_STEPS, 2, 1)).toBe(false)
      expect(isShowAgainAvailable(OFFLINE_STEPS, 8, 1)).toBe(false)
    })
    it('a Scan, Sign or Send row is never pressable once Done', () => {
      expect(isShowAgainAvailable(OFFLINE_STEPS, 5, 4)).toBe(false)
      expect(isShowAgainAvailable(OFFLINE_STEPS, 6, 5)).toBe(false)
      expect(isShowAgainAvailable(TRANSMITTER_STEPS, 5, 4)).toBe(false)
    })
    it('a waiting row is never "Show again", even once Done', () => {
      expect(isShowAgainAvailable(OFFLINE_STEPS, 4, 3)).toBe(false)
    })
    it('the current ("Now") row itself is not "Show again" (it is simply pressable)', () => {
      expect(isShowAgainAvailable(OFFLINE_STEPS, 2, 2)).toBe(false)
    })
    it('Transmitter row 2 ("Show the data to sign") stays pressable through now 3 and 4, retired at 5', () => {
      expect(isShowAgainAvailable(TRANSMITTER_STEPS, 4, 2)).toBe(true)
      expect(isShowAgainAvailable(TRANSMITTER_STEPS, 5, 2)).toBe(false)
    })
    it('story 18: Transmitter row 2 ("Show the unsigned transaction") stays pressable through now 3 and 4, retired at 5', () => {
      expect(isShowAgainAvailable(TRANSMITTER_BUILDS_TRANSMITTER_STEPS, 4, 2)).toBe(true)
      expect(isShowAgainAvailable(TRANSMITTER_BUILDS_TRANSMITTER_STEPS, 5, 2)).toBe(false)
    })
    it('story 18: offline row 3 ("Show the signed transaction") stays pressable for the rest of the round', () => {
      expect(isShowAgainAvailable(TRANSMITTER_BUILDS_OFFLINE_STEPS, 4, 3)).toBe(true)
      expect(isShowAgainAvailable(TRANSMITTER_BUILDS_OFFLINE_STEPS, 5, 3)).toBe(true)
    })
    it('story 18: offline row 1 ("Scan the unsigned transaction.") and row 2 ("Sign the transaction.") are never pressable once Done', () => {
      expect(isShowAgainAvailable(TRANSMITTER_BUILDS_OFFLINE_STEPS, 2, 1)).toBe(false)
      expect(isShowAgainAvailable(TRANSMITTER_BUILDS_OFFLINE_STEPS, 3, 2)).toBe(false)
    })
  })

  describe('currentRowLabel (P-77-style: P-68 minus the trailing period)', () => {
    it('an own row drops the trailing period', () => {
      expect(currentRowLabel(OFFLINE_STEPS[1])).toBe('Show the request')
      expect(currentRowLabel(OFFLINE_STEPS[3])).toBe('Scan the data to sign')
      expect(currentRowLabel(OFFLINE_STEPS[4])).toBe('Sign the transaction')
      expect(currentRowLabel(OFFLINE_STEPS[5])).toBe('Show the signed transaction')
      expect(currentRowLabel(TRANSMITTER_STEPS[4])).toBe('Send the transaction')
    })
    it('"Record the result." keeps its trailing period (confirmed in key-round-offline-starts.html)', () => {
      expect(currentRowLabel(OFFLINE_STEPS[7])).toBe('Record the result.')
    })
    it('a waiting row keeps its full words, period included', () => {
      expect(currentRowLabel(OFFLINE_STEPS[2])).toBe('Wait for the Transmitter to show the data to sign.')
    })
    it('story 18: "Show the unsigned transaction", "Sign the transaction" and "Show the signed transaction" drop the trailing period; "Record the result." keeps it', () => {
      expect(currentRowLabel(TRANSMITTER_BUILDS_TRANSMITTER_STEPS[1])).toBe('Show the unsigned transaction')
      expect(currentRowLabel(TRANSMITTER_BUILDS_OFFLINE_STEPS[1])).toBe('Sign the transaction')
      expect(currentRowLabel(TRANSMITTER_BUILDS_OFFLINE_STEPS[2])).toBe('Show the signed transaction')
      expect(currentRowLabel(TRANSMITTER_BUILDS_OFFLINE_STEPS[4])).toBe('Record the result.')
    })
  })
})
