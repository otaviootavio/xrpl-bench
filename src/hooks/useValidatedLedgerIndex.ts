import { useQuery } from '@tanstack/react-query'
import { fetchValidatedLedgerIndex } from '@/lib/xrpl/reads'
import { queryKeys } from '@/lib/xrpl/query-keys'
import type { NetworkId } from '@/lib/xrpl/networks'

/**
 * The validated ledger index, polled every 4 seconds (CAP-23, round-guide.md
 * "Validity window", story 19): the Transmitter's own live read behind the
 * validity-window strip, mirroring `useRecommendedFee.ts`'s exact shape. Mounted,
 * and therefore polling, only while the strip itself is mounted — never app-wide
 * (`ValidityWindowStrip.tsx`'s own doc comment, `Main.tsx`'s updated exception).
 */
export function useValidatedLedgerIndex(network: NetworkId, node?: string) {
  return useQuery({
    queryKey: queryKeys.validatedLedgerIndex(network),
    queryFn: () => fetchValidatedLedgerIndex(network, node),
    staleTime: 4_000,
    refetchInterval: 4_000,
  })
}
