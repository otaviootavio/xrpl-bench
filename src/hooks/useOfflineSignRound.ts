import { useSyncExternalStore } from 'react'
import { offlineSignRoundOf, subscribeOfflineSignRounds, type OfflineSignRound } from '@/lib/offline-sign-round'

/** The kept round of one Offline Wallet's Sign tab (OS-FR-18, story 18), from the
 * in-memory store: `null` when none. */
export function useOfflineSignRound(walletId: string): OfflineSignRound | null {
  return useSyncExternalStore(subscribeOfflineSignRounds, () => offlineSignRoundOf(walletId))
}
