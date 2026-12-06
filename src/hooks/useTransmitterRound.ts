import { useSyncExternalStore } from 'react'
import { subscribeTransmitterRounds, transmitterRoundOf, type TransmitterRound } from '@/lib/transmitter-round'

/** The kept round of one Transmitter Wallet, from the in-memory store (OS-FR-9, OS-FR-15):
 * `null` when none (mirrors `useOfflineRound`). */
export function useTransmitterRound(walletId: string): TransmitterRound | null {
  return useSyncExternalStore(subscribeTransmitterRounds, () => transmitterRoundOf(walletId))
}
