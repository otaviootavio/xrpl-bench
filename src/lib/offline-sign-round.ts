import type { JudgedUnsigned, SignedUnsigned } from '@/lib/unsigned-judge'

/**
 * The Offline Wallet's own round guide state on the Transmitter-builds route (OS-FR-18,
 * round-guide.md "Each phone has its own list", story 18). The offline wallet never
 * builds anything on this route, it only signs an Unsigned Transaction someone else
 * made, so neither existing store (`offline-round.ts`'s own hash-retry machinery,
 * `transmitter-round.ts`'s answer-and-relay shape) fits; this is a third, dedicated
 * store (frozen Boundaries: "Two new round stores, neither existing one reused").
 *
 * `'scanning'` (the pre-round state: no Unsigned Transaction read yet) stays local
 * `useState` in `OfflineSign.tsx`. The round is created only once a passing read's own
 * P-65 dwell completes. The `'signed'` phase carries `judged` alongside `signed` —
 * unlike today's flat `State` type, which drops the judged transaction once signing
 * succeeds — because the last step's own summary needs `judged.tx` (Amount,
 * Destination, DestinationTag for a Payment) and the non-Payment fallback needs
 * `judged.rows`, neither available if `judged` were dropped.
 */

export type OfflineSignRoundPhase =
  | { name: 'review'; judged: JudgedUnsigned; warning: 'lower' | 'too-high' | null; window: { ledgers: number; longer: boolean } }
  | { name: 'signed'; judged: JudgedUnsigned; signed: SignedUnsigned; window: number }

export interface OfflineSignRound {
  lockId: string
  /** The round guide's single counter (`round-steps.ts` `rowStatusOf`/etc.): 1 to 5.
   * Starts at 2 directly, the same instant the round is created. */
  now: number
  phase: OfflineSignRoundPhase
}

const rounds = new Map<string, OfflineSignRound>()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

export function offlineSignRoundOf(walletId: string): OfflineSignRound | null {
  return rounds.get(walletId) ?? null
}

export function setOfflineSignRound(walletId: string, round: OfflineSignRound): void {
  rounds.set(walletId, round)
  notify()
}

export function clearOfflineSignRound(walletId: string): void {
  if (rounds.delete(walletId)) notify()
}

/** A lock closed: every round of a Wallet on it is gone (the same rule as the other
 * three round stores' own `erase*RoundsOfLocks`). */
export function eraseOfflineSignRoundsOfLocks(lockIds: readonly string[]): void {
  let changed = false
  for (const [walletId, round] of rounds) {
    if (lockIds.includes(round.lockId)) {
      rounds.delete(walletId)
      changed = true
    }
  }
  if (changed) notify()
}

export function subscribeOfflineSignRounds(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Test seam: no rounds. */
export function resetOfflineSignRounds(): void {
  rounds.clear()
  notify()
}
