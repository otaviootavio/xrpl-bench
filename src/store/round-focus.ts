import { useSyncExternalStore } from 'react'

/**
 * Focus mode (round-guide.md "Focus mode", story 17): a tiny, round-screen-owned
 * flag, read by `AppHeader` and `KindShell` through this one store rather than
 * threaded as props through either. Set by whichever round view (the Offline
 * Wallet's New transaction, the Transmitter's Transmit) is currently mounted and
 * showing its progress/step/question page chrome; cleared when that view
 * unmounts or leaves the round (Radix unmounts an inactive `TabsContent`, so a
 * tab switch already clears this without extra wiring — see `KindWallets.tsx`).
 *
 * `onBack` is "Back to Wallet": it leaves the round view without touching the
 * round's own data (`round-guide.md`: "'Back to Wallet' leaves the round. The
 * round stays on both phones while the Wallet is unlocked").
 */
export interface RoundFocus {
  onBack: () => void
}

let current: RoundFocus | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

export function setRoundFocus(next: RoundFocus): void {
  current = next
  notify()
}

export function clearRoundFocus(): void {
  if (current === null) return
  current = null
  notify()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useRoundFocus(): RoundFocus | null {
  return useSyncExternalStore(subscribe, () => current)
}
