import { useEffect, useState } from 'react'
import { Lamp, StatusLegend, type LampTone } from '@/components/ui/lamp'
import { useValidatedLedgerIndex } from '@/hooks/useValidatedLedgerIndex'
import { ledgersLeftOf, VALIDITY_WINDOW_FRESHNESS_MS } from '@/lib/validity-window'
import { LAST_VALIDATED_LEDGER, LEDGERS_UNTIL_TIME_LIMIT, VALID_UNTIL_LEDGER } from '@/lib/offline-round-words'
import { fill } from '@/lib/transmit-words'
import { OFFLINE_LEDGER_WINDOW } from '@/lib/offline-window'
import type { NetworkId } from '@/lib/xrpl/networks'

/**
 * The Transmitter-only validity window (CAP-23, round-guide.md "Validity window",
 * story 19): P-51 ("Valid until ledger {n}"), an `aria-hidden` bar, the lamp beside
 * P-81 ("{n} ledgers until the time limit"), then P-80 ("Last validated ledger:
 * {n}"). Ledgers left is `ledgersLeftOf(lastLedgerSequence, lastValidatedLedger)`
 * — one function, never a second inline subtraction, so the progress-page strip
 * and the Transmit-page strip can never silently disagree.
 *
 * `network`/`node` are the exact pair `sendReady` transmits on
 * (`transmit-step.ts`: `transmitSignedTransaction(wallet.network, ..., wallet.node, ...)`),
 * never the signed envelope's own named network — reading the wrong network's
 * ledger index would produce a nonsense count (Mainnet indexes run roughly 108M,
 * Testnet roughly 22M).
 *
 * Mounts `useValidatedLedgerIndex`, which polls every 4 seconds. This is the one,
 * narrowly-scoped exception to "Transmit reads the ledger only on an explicit
 * action, never through a hook" (`Main.tsx`, `KindWallets.tsx`'s `KindShell`): the
 * poll runs only while this component itself is mounted, which is only while a
 * round is in progress past the points round-guide.md names, or on the Transmit
 * page — never app-wide, never Transmit-screen-wide.
 *
 * `headLine` is a disclosed addition beyond the spec's own Code Map (which named
 * only `lastLedgerSequence`/`network`/`node`): round-guide.md's own Design Notes
 * describe the Transmit-page mock as "no separate head line … just the sub-block
 * under the existing `<li>`", because `TransmitStep.tsx`'s `ReadyView` already
 * renders P-51 itself in the P-25 check list, unconditionally. The two progress
 * pages have no such existing line, so they need this component's own P-51 head.
 * `headLine` (default `true`) is how one shared component serves both: `ReadyView`
 * passes `false`, both `RoundView`s take the default.
 *
 * A stale read (no fresh poll within `VALIDITY_WINDOW_FRESHNESS_MS`) or a failed
 * one drops everything but the head line — P-51 alone is the floor state, always;
 * Send's own guards never relax on this. Before the very first read lands, the
 * same freshness formula already reads as stale (`dataUpdatedAt` of 0), so no
 * separate "no data yet" branch is needed.
 *
 * Plain text throughout: no `aria-live` anywhere on the visible markup (it
 * re-renders roughly every 4 seconds; a live region there would announce every
 * tick). The one sr-only `role="status"` region is always mounted and is set only
 * on the exact live-to-caution edge, with the same filled P-81 sentence shown
 * visibly — never on mount, never on every poll.
 */
export function ValidityWindowStrip({
  lastLedgerSequence,
  network,
  node,
  headLine = true,
}: {
  lastLedgerSequence: number
  network: NetworkId
  node?: string
  headLine?: boolean
}) {
  const query = useValidatedLedgerIndex(network, node)

  /** Mirrors `useDestinationCheck.ts`'s `observedNow` discipline, adapted (not
   * copied verbatim) because that hook's own read never polls and this one must:
   * event-driven, never a ticking `setInterval`, never `Date.now()` read directly
   * during render. */
  const [observedNow, setObservedNow] = useState(Date.now)

  useEffect(() => {
    const expiresAt = query.dataUpdatedAt + VALIDITY_WINDOW_FRESHNESS_MS
    const timer = setTimeout(
      () => setObservedNow((prev) => Math.max(prev, expiresAt, Date.now())),
      Math.max(0, expiresAt - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [query.dataUpdatedAt])

  // The other way the clock moves: the tab coming back into view (see `useDestinationCheck.ts`
  // for the full reasoning — a hidden/throttled tab can outlive the freshness window).
  useEffect(() => {
    function readClockOnReturn() {
      if (document.visibilityState !== 'visible') return
      setObservedNow((prev) => Math.max(prev, Date.now()))
    }
    document.addEventListener('visibilitychange', readClockOnReturn)
    return () => document.removeEventListener('visibilitychange', readClockOnReturn)
  }, [])

  const lastValidatedLedger = typeof query.data === 'number' ? query.data : null
  const stale = !query.isError && observedNow >= query.dataUpdatedAt + VALIDITY_WINDOW_FRESHNESS_MS
  const dropSubBlock = stale || query.isError || lastValidatedLedger === null

  // Exact arithmetic (no fudge offset); flooring for the rendered count and the bar's width
  // happens below, never inside `ledgersLeftOf` itself.
  const k = lastValidatedLedger === null ? null : ledgersLeftOf(lastLedgerSequence, lastValidatedLedger)
  const displayK = k === null ? 0 : Math.max(k, 0)
  const barRatio = Math.min(Math.max((k ?? 0) / OFFLINE_LEDGER_WINDOW, 0), 1)
  const tone: LampTone = k !== null && k <= 30 ? 'caution' : 'live'

  // One sr-only announcement, only on the exact live-to-caution edge (never on mount, never on
  // every poll). React's own "adjusting state when a prop changes" pattern (setState during
  // render, not inside an effect — an effect here would fire an extra, unnecessary render):
  // `prevTone` remembers the last tone this component actually showed, and is updated only when
  // it changes; the announcement is set in that same render. Frozen while the sub-block itself
  // is dropped, so a stale blip never fabricates an edge.
  const [prevTone, setPrevTone] = useState<LampTone | null>(null)
  const [announcement, setAnnouncement] = useState('')
  if (!dropSubBlock && tone !== prevTone) {
    if (prevTone === 'live' && tone === 'caution') setAnnouncement(fill(LEDGERS_UNTIL_TIME_LIMIT, displayK))
    else if (tone === 'live') setAnnouncement('')
    setPrevTone(tone)
  }

  return (
    <div className={headLine ? 'panel-well flex min-w-0 flex-col gap-2 rounded-md px-3 py-2.5' : 'flex min-w-0 flex-col gap-2'}>
      {headLine && <p className="text-sm">{fill(VALID_UNTIL_LEDGER, lastLedgerSequence)}</p>}
      {!dropSubBlock && (
        <>
          <div aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-border">
            <div className="h-full rounded-full bg-primary" style={{ width: `${barRatio * 100}%` }} />
          </div>
          <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
            {/* Owner decision 2026-12-06 (round-guide.md's own frozen "the words do not change"
                rule did not provide a persistent written caution marker beyond the lamp's colour
                and the one-time announcement — the owner asked for one). One lamp, not two:
                `StatusLegend` already renders its own `Lamp` internally, so the bare `Lamp` below
                is used only for the live tone, never alongside this. The P-81 sentence itself is
                still never reworded — this adds a separate word next to it, it does not replace
                it, and the announcement stays P-81 verbatim (`LEDGERS_UNTIL_TIME_LIMIT`), not this
                word. `text-readout-muted` only on the dark readout well (the progress pages,
                `headLine` true), matching `BalancesTab`'s own "Live" precedent — the plate ground
                (the Transmit page) keeps the tone's own warning-text token. */}
            {tone === 'caution' ? (
              <StatusLegend tone="caution" className={headLine ? 'text-readout-muted' : undefined}>
                Caution
              </StatusLegend>
            ) : (
              <Lamp tone={tone} />
            )}
            <span>{fill(LEDGERS_UNTIL_TIME_LIMIT, displayK)}</span>
          </p>
          {/* `text-readout-muted` only inside the strip's own `panel-well` (the progress pages);
              `text-muted-foreground` on the Transmit page, where this sits on the plate, under
              the P-25 check list, not inside a readout well. */}
          <p className={`text-sm ${headLine ? 'text-readout-muted' : 'text-muted-foreground'}`}>{fill(LAST_VALIDATED_LEDGER, lastValidatedLedger)}</p>
        </>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}
