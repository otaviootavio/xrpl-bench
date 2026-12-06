import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearTransmitterRound,
  eraseTransmitterRoundsOfLocks,
  resetTransmitterRounds,
  setTransmitterRound,
  subscribeTransmitterRounds,
  transmitterRoundOf,
  type TransmitterRound,
} from '../transmitter-round'

/** A round of any shape: these tests exercise the store, not the business fields. */
const round = (over: Partial<TransmitterRound> = {}): TransmitterRound => ({
  lockId: 'L1',
  now: 2,
  account: 'rAccount',
  phase: { name: 'answered', answer: {} as never },
  ...over,
})

describe('transmitter-round.ts (OS-FR-9, OS-FR-15, story 17)', () => {
  beforeEach(() => resetTransmitterRounds())

  it('holds and clears a round per Wallet id', () => {
    expect(transmitterRoundOf('w1')).toBeNull()
    setTransmitterRound('w1', round())
    expect(transmitterRoundOf('w1')).toMatchObject({ lockId: 'L1', now: 2, account: 'rAccount' })
    clearTransmitterRound('w1')
    expect(transmitterRoundOf('w1')).toBeNull()
  })

  it('erases the rounds of the closed lock only (same rule as offline-round.ts)', () => {
    setTransmitterRound('w1', round({ lockId: 'L1' }))
    setTransmitterRound('w2', round({ lockId: 'L2' }))
    eraseTransmitterRoundsOfLocks(['L1'])
    expect(transmitterRoundOf('w1')).toBeNull()
    expect(transmitterRoundOf('w2')).not.toBeNull()
  })

  it('notifies subscribers on set, clear and lock erasure', () => {
    let calls = 0
    const unsubscribe = subscribeTransmitterRounds(() => calls++)
    setTransmitterRound('w1', round())
    clearTransmitterRound('w1')
    setTransmitterRound('w1', round({ lockId: 'L3' }))
    eraseTransmitterRoundsOfLocks(['L3'])
    expect(calls).toBe(4)
    unsubscribe()
  })
})
