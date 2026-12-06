import type { MakeResult, TransmitterBuild } from '@/lib/transmitter-build'
import type { Ready, StepResult } from '@/lib/transmit-step'

/**
 * The Transmitter's own round guide state on the Transmitter-builds route (OS-FR-17,
 * round-guide.md "Each phone has its own list", story 18). Parallel to
 * `transmitter-round.ts`'s own store for the Offline-builds route's Transmitter list —
 * that one is scoped to *answer-a-request-then-relay*, this one to *build-it-myself*,
 * so they are two stores, never one reused (frozen Boundaries).
 *
 * `'building'`/`'making'` are pre-round and stay local `useState` in
 * `TransmitterNewTransaction.tsx`: the round is created only once `make()` succeeds.
 * The phase union below is written out with distinct names (never a single collapsed
 * name with optional fields), so `phase.name === 'result'` reliably tells the terminal
 * outcome apart from every other phase — the lazy-init-to-outcome fix, "Back to Wallet
 * clears a terminal round" and the wake-lock condition all depend on this.
 */

export type Made = Extract<MakeResult, { status: 'made' }>

export type TransmitterBuildsRoundPhase =
  | { name: 'unsigned'; made: Made }
  | { name: 'ready'; made: Made; ready: Ready }
  | { name: 'sending'; made: Made; ready: Ready }
  | { name: 'result'; made: Made; result: StepResult }

export interface TransmitterBuildsRound {
  lockId: string
  /** The round guide's single counter (`round-steps.ts` `rowStatusOf`/etc.): 1 to 5. */
  now: number
  /** The Synced address this round's Unsigned Transaction was made for. A defensive
   * backstop only: the real Sync-change erasure path is `WalletTab.tsx`'s `apply()`,
   * which calls `clearTransmitterBuildsRound` directly on a Sync change. */
  address: string
  /** Owner decision 2026-12-06: the typed/scanned values `make()` built this round's
   * Unsigned Transaction from, kept on the round record (not only in this screen's own
   * local `useState`) so "Change the transaction" can refill the build form even after
   * a tab switch remounted the screen — a local-only copy would be blank on return. */
  build: TransmitterBuild
  phase: TransmitterBuildsRoundPhase
}

const rounds = new Map<string, TransmitterBuildsRound>()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

export function transmitterBuildsRoundOf(walletId: string): TransmitterBuildsRound | null {
  return rounds.get(walletId) ?? null
}

export function setTransmitterBuildsRound(walletId: string, round: TransmitterBuildsRound): void {
  rounds.set(walletId, round)
  notify()
}

export function clearTransmitterBuildsRound(walletId: string): void {
  if (rounds.delete(walletId)) notify()
}

/** A lock closed: every Transmitter-builds round of a Wallet on it is gone (the same
 * rule as `offline-round.ts`/`transmitter-round.ts`'s own `erase*RoundsOfLocks`). */
export function eraseTransmitterBuildsRoundsOfLocks(lockIds: readonly string[]): void {
  let changed = false
  for (const [walletId, round] of rounds) {
    if (lockIds.includes(round.lockId)) {
      rounds.delete(walletId)
      changed = true
    }
  }
  if (changed) notify()
}

export function subscribeTransmitterBuildsRounds(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Test seam: no rounds. */
export function resetTransmitterBuildsRounds(): void {
  rounds.clear()
  notify()
}
