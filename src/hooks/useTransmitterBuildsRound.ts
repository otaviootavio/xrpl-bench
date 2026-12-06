import { useSyncExternalStore } from 'react'
import { subscribeTransmitterBuildsRounds, transmitterBuildsRoundOf, type TransmitterBuildsRound } from '@/lib/transmitter-builds-round'

/** The kept round of one Transmitter Wallet on the Transmitter-builds route (OS-FR-17,
 * story 18), from the in-memory store: `null` when none. */
export function useTransmitterBuildsRound(walletId: string): TransmitterBuildsRound | null {
  return useSyncExternalStore(subscribeTransmitterBuildsRounds, () => transmitterBuildsRoundOf(walletId))
}
