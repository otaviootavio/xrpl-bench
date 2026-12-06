import type { AnswerResult } from '@/lib/answer-request'
import type { Ready, StepResult } from '@/lib/transmit-step'

/**
 * The Transmitter's own round guide state (OS-FR-9, OS-FR-15, round-guide.md
 * "Each phone has its own list", story 17: the Offline-builds route's
 * Transmitter list only — 5 steps, `round-steps.ts`'s `TRANSMITTER_STEPS`).
 * Parallel to `offline-round.ts`'s `rounds` Map: a module-level store, erased by
 * the same lock-close path (`useClearCacheOnLock.ts`), never persisted past a
 * lock. Only the round-in-progress data lives here: `TransmitScreen.tsx`'s
 * pre-round `idle`/`refused` states (and mid-read `answering`/`read-failed`,
 * and a signed-read's own `refused`) stay ordinary local `useState`, exactly as
 * today — a cold Signed/hex paste or a refused read never creates or touches a
 * record here (frozen Boundaries: "Only a request read starts a Transmitter
 * round").
 */

/** The round's one business-data phase, mirroring `TransmitScreen.tsx`'s own `State` from the
 * moment a request is answered (the round's step 1+2) onward. `now` (not this) is the single
 * source of step Done-ness; this is still what the screen renders. */
export type TransmitterRoundPhase =
  | { name: 'answered'; answer: Extract<AnswerResult, { status: 'answered' }> }
  | { name: 'ready'; ready: Ready }
  | { name: 'sending'; ready: Ready }
  /** Step 5's result: a decline, the expiry, an unconfirmed submit, or the outcome. Never 'refused':
   * a refused signed-code read stays a local, per-attempt state on step 4's own page. */
  | { name: 'result'; result: Exclude<StepResult, { kind: 'refused' }> }

export interface TransmitterRound {
  lockId: string
  phase: TransmitterRoundPhase
  /** The round guide's single counter (`round-steps.ts` `rowStatusOf`/etc.): 1 to 5. Starts at 2
   * directly, the same instant `phase` first becomes `'answered'` (round-guide.md "When a list
   * starts": "On the other phone, it starts after its first read whose checks pass"). */
  now: number
  /** The Account this round answered a request for (route-checks "Transmit step"): the signed
   * read that follows expects this Account, replacing the old whole-mount `answered` Set (which
   * did not survive "Back to Wallet" unmounting this screen). */
  account: string
}

const rounds = new Map<string, TransmitterRound>()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

export function transmitterRoundOf(walletId: string): TransmitterRound | null {
  return rounds.get(walletId) ?? null
}

export function setTransmitterRound(walletId: string, round: TransmitterRound): void {
  rounds.set(walletId, round)
  notify()
}

export function clearTransmitterRound(walletId: string): void {
  if (rounds.delete(walletId)) notify()
}

/** A lock closed: every Transmitter round of a Wallet on it is gone (same rule as the offline
 * round's `eraseRoundsOfLocks`: "The round stays on both phones while the Wallet is unlocked
 * ... A lock erases the round on both phones. The lock rules do not change."). Applies
 * uniformly whether or not this Transmitter's own `openCheck` is `'none'`: lock open/close
 * bookkeeping (`openLocks`) is tracked for every wallet regardless of whether its header shows
 * a Lock button. */
export function eraseTransmitterRoundsOfLocks(lockIds: readonly string[]): void {
  let changed = false
  for (const [walletId, round] of rounds) {
    if (lockIds.includes(round.lockId)) {
      rounds.delete(walletId)
      changed = true
    }
  }
  if (changed) notify()
}

export function subscribeTransmitterRounds(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Test seam: no rounds. */
export function resetTransmitterRounds(): void {
  rounds.clear()
  notify()
}
