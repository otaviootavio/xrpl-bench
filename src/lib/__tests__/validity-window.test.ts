import { describe, expect, it } from 'vitest'
import { ledgersLeftOf, VALIDITY_WINDOW_FRESHNESS_MS } from '../validity-window'

describe('ledgersLeftOf (CAP-23, round-guide.md "Validity window")', () => {
  it('subtracts exactly, with no offset', () => {
    expect(ledgersLeftOf(4321, 4300)).toBe(21)
  })

  it('never floors internally: a value above 150 is returned unchanged', () => {
    // A Transmitter-builds window is 150 ledgers wide; right after the Unsigned
    // Transaction is made, ledgers left is the full window, never clamped here.
    expect(ledgersLeftOf(4321, 4171)).toBe(150)
    expect(ledgersLeftOf(5000, 4000)).toBe(1000)
  })

  it('never floors internally: a negative result (the window already passed) is returned unchanged', () => {
    expect(ledgersLeftOf(100, 150)).toBe(-50)
  })

  it('zero ledgers left is exactly zero, not treated as negative or floored away', () => {
    expect(ledgersLeftOf(100, 100)).toBe(0)
  })
})

describe('VALIDITY_WINDOW_FRESHNESS_MS', () => {
  it('is a small multiple of the 4000ms poll interval', () => {
    expect(VALIDITY_WINDOW_FRESHNESS_MS).toBeGreaterThan(4000)
    expect(VALIDITY_WINDOW_FRESHNESS_MS).toBeLessThanOrEqual(20_000)
  })
})
