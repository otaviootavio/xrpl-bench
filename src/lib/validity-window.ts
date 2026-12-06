/**
 * The Transmitter's validity window (CAP-23, round-guide.md "Validity window", story 19):
 * how many ledgers remain before a transaction's own `LastLedgerSequence` passes, read
 * live while the Transmitter is online. One function computes this everywhere it is
 * shown — the progress pages and the Transmit page must never silently disagree by each
 * running their own subtraction.
 */

/**
 * Ledgers left until `lastLedgerSequence` passes: `lastLedgerSequence - lastValidatedLedger`,
 * exactly. No offset, and no flooring here — a negative result (the window already passed)
 * is a legitimate value this function returns unchanged. Flooring at 0 is a **display**
 * concern only (the rendered count and the bar's width), so it never happens inside this
 * function: a caller that wants the raw, possibly-negative value for some other purpose
 * must still be able to get it from here, the one place this subtraction is written.
 */
export function ledgersLeftOf(lastLedgerSequence: number, lastValidatedLedger: number): number {
  return lastLedgerSequence - lastValidatedLedger
}

/**
 * How long the strip trusts its last read of the validated ledger index before it calls
 * the read stale and drops everything but P-51 (round-guide.md: "A failed or stale read
 * keeps P-51 and drops the bar, P-80 and P-81"). A small multiple of the hook's own
 * `refetchInterval` (4000ms), so a stalled or offline poll is noticed within a few seconds
 * — round-guide.md's own Story 19 browser check ("Set the network to offline. Within a
 * few seconds the strip keeps only 'Valid until ledger {n}'").
 */
export const VALIDITY_WINDOW_FRESHNESS_MS = 10_000
