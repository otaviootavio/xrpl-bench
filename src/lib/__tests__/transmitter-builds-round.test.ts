import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearTransmitterBuildsRound,
  eraseTransmitterBuildsRoundsOfLocks,
  resetTransmitterBuildsRounds,
  setTransmitterBuildsRound,
  subscribeTransmitterBuildsRounds,
  transmitterBuildsRoundOf,
  type TransmitterBuildsRound,
} from '../transmitter-builds-round'

/** A round of any shape: these tests exercise the store, not the business fields. */
const round = (over: Partial<TransmitterBuildsRound> = {}): TransmitterBuildsRound => ({
  lockId: 'L1',
  now: 2,
  address: 'rAccount',
  build: {} as never,
  phase: { name: 'unsigned', made: {} as never },
  ...over,
})

describe('transmitter-builds-round.ts (OS-FR-17, story 18)', () => {
  beforeEach(() => resetTransmitterBuildsRounds())

  it('holds and clears a round per Wallet id', () => {
    expect(transmitterBuildsRoundOf('w1')).toBeNull()
    setTransmitterBuildsRound('w1', round())
    expect(transmitterBuildsRoundOf('w1')).toMatchObject({ lockId: 'L1', now: 2, address: 'rAccount' })
    clearTransmitterBuildsRound('w1')
    expect(transmitterBuildsRoundOf('w1')).toBeNull()
  })

  it('erases the rounds of the closed lock only', () => {
    setTransmitterBuildsRound('w1', round({ lockId: 'L1' }))
    setTransmitterBuildsRound('w2', round({ lockId: 'L2' }))
    eraseTransmitterBuildsRoundsOfLocks(['L1'])
    expect(transmitterBuildsRoundOf('w1')).toBeNull()
    expect(transmitterBuildsRoundOf('w2')).not.toBeNull()
  })

  it('notifies subscribers on set, clear and lock erasure', () => {
    let calls = 0
    const unsubscribe = subscribeTransmitterBuildsRounds(() => calls++)
    setTransmitterBuildsRound('w1', round())
    clearTransmitterBuildsRound('w1')
    setTransmitterBuildsRound('w1', round({ lockId: 'L3' }))
    eraseTransmitterBuildsRoundsOfLocks(['L3'])
    expect(calls).toBe(4)
    unsubscribe()
  })

  it('the phase union keeps distinct names, so `phase.name === \'result\'` tells the outcome apart from every other phase', () => {
    setTransmitterBuildsRound('w1', round({ phase: { name: 'result', made: {} as never, result: { kind: 'expired' } } }))
    const r = transmitterBuildsRoundOf('w1')!
    expect(r.phase.name).toBe('result')
    expect(r.phase.name !== 'unsigned' && r.phase.name !== 'ready' && r.phase.name !== 'sending').toBe(true)
  })
})
