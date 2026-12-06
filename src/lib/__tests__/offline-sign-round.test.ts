import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearOfflineSignRound,
  eraseOfflineSignRoundsOfLocks,
  offlineSignRoundOf,
  resetOfflineSignRounds,
  setOfflineSignRound,
  subscribeOfflineSignRounds,
  type OfflineSignRound,
} from '../offline-sign-round'

/** A round of any shape: these tests exercise the store, not the business fields. */
const round = (over: Partial<OfflineSignRound> = {}): OfflineSignRound => ({
  lockId: 'L1',
  now: 2,
  phase: { name: 'review', judged: {} as never, warning: null, window: { ledgers: 150, longer: false } },
  ...over,
})

describe('offline-sign-round.ts (OS-FR-18, story 18)', () => {
  beforeEach(() => resetOfflineSignRounds())

  it('holds and clears a round per Wallet id', () => {
    expect(offlineSignRoundOf('w1')).toBeNull()
    setOfflineSignRound('w1', round())
    expect(offlineSignRoundOf('w1')).toMatchObject({ lockId: 'L1', now: 2 })
    clearOfflineSignRound('w1')
    expect(offlineSignRoundOf('w1')).toBeNull()
  })

  it('erases the rounds of the closed lock only', () => {
    setOfflineSignRound('w1', round({ lockId: 'L1' }))
    setOfflineSignRound('w2', round({ lockId: 'L2' }))
    eraseOfflineSignRoundsOfLocks(['L1'])
    expect(offlineSignRoundOf('w1')).toBeNull()
    expect(offlineSignRoundOf('w2')).not.toBeNull()
  })

  it('notifies subscribers on set, clear and lock erasure', () => {
    let calls = 0
    const unsubscribe = subscribeOfflineSignRounds(() => calls++)
    setOfflineSignRound('w1', round())
    clearOfflineSignRound('w1')
    setOfflineSignRound('w1', round({ lockId: 'L3' }))
    eraseOfflineSignRoundsOfLocks(['L3'])
    expect(calls).toBe(4)
    unsubscribe()
  })

  it('the \'signed\' phase carries `judged` as well as `signed`, unlike today\'s flat State type', () => {
    const judged = { tx: { TransactionType: 'Payment' } } as never
    const signed = { hash: 'H' } as never
    setOfflineSignRound('w1', round({ phase: { name: 'signed', judged, signed, window: 150 } }))
    const r = offlineSignRoundOf('w1')!
    expect(r.phase.name).toBe('signed')
    expect(r.phase.name === 'signed' && r.phase.judged).toBe(judged)
  })
})
