import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { StatusLegend } from '@/components/ui/lamp'
import { TxLink } from '@/components/wallet/AddressLink'
import { TxStatusBadge } from '@/components/wallet/TxStatusBadge'
import { SignedFieldList } from '@/components/wallet/SignedTransactionReview'
import { SignsForOffer } from '@/components/wallet/SignsForOffer'
import { ValidityWindowStrip } from '@/components/wallet/ValidityWindowStrip'
import * as R from '@/lib/offline-round-words'
import { EXPIRED_NOTHING_SENT, NETWORK_NOT_NAMED, SEND_KEY, TRANSACTION_HASH, fill } from '@/lib/transmit-words'
import { CHECK_LIST, CONFIRM_ACCOUNT } from '@/lib/transmitter-words'
import { NETWORKS, type NetworkId } from '@/lib/xrpl/networks'
import { describeResultCode, UNCONFIRMED_SUBMIT_WORDS, UNKNOWN_OUTCOME_WORDS } from '@/lib/xrpl/result-codes'
import type { TransmitOutcome } from '@/lib/xrpl/writes'
import type { Ready, StepResult } from '@/lib/transmit-step'

/**
 * The Transmit step's screen part for a scanned Signed Transaction (OS-FR-9,
 * OS-FR-10, EXPERIENCE "Transmit step"), shared by Transmit and by the Synced
 * Transmitter's New transaction (story 9): the P-25 checks, the fields, the one
 * orange Send, then the outcome in today's words (`lib/transmit-step.ts` does the work).
 */

/** The checks (P-25), P-27 when no Account is expected, the hash (focused), the fields and the one orange Send. */
export function ReadyView({
  ready,
  network,
  node,
  sending,
  headingRef,
  headingId,
  onSend,
  showValidityWindow,
}: {
  ready: Ready
  network: NetworkId
  /** The Wallet's own Node, the same one `sendReady` transmits on (`transmit-step.ts`'s
   * `sendReady`) — `ValidityWindowStrip` needs it alongside `network`. Unused when
   * `showValidityWindow` is false (the pre-round cold-paste call site need not pass it). */
  node?: string
  sending: boolean
  headingRef: React.RefObject<HTMLHeadingElement | null>
  headingId: string
  onSend: () => void
  /** Story 19 (CAP-23): an explicit opt-in, never inferred from context. `true` on both
   * routes' own round views (the Transmit page, from their own Step5Send); `false` on
   * this component's third call site, `TransmitScreen.tsx`'s pre-round cold-paste
   * rendering (a Signed/hex paste with no round, CAP-21's no-network-named path), which
   * must never show the strip's own sub-block. */
  showValidityWindow: boolean
}) {
  const label = NETWORKS[network].label
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3 border-t border-border pt-3">
      {/* P-74 (story 15, CAP-21): the payload names no Network at all — this Wallet's own is
          assumed, not checked, and P-82 replaces the check list's network line below. */}
      {!ready.checked.networkNamed && (
        <Alert variant="warning" role="status">
          <AlertTitle>Caution</AlertTitle>
          <AlertDescription>{fill(NETWORK_NOT_NAMED, label)}</AlertDescription>
        </Alert>
      )}
      <ul className="flex flex-col gap-1 text-sm">
        <li>{CHECK_LIST.signature}</li>
        {ready.expected !== null && <li className="[overflow-wrap:anywhere]">{fill(CHECK_LIST.account, ready.checked.account)}</li>}
        <li>{ready.checked.networkNamed ? fill(CHECK_LIST.network, label) : fill(CHECK_LIST.networkNotChecked, label)}</li>
        {/* Story 19 (CAP-23, round-guide.md): the P-25 "Time limit" line is P-51 — this text
            change applies here unconditionally, whether or not the strip's own sub-block
            (bar/lamp/count) also renders beneath it. */}
        <li>{fill(R.VALID_UNTIL_LEDGER, ready.checked.lastLedgerSequence)}</li>
      </ul>
      {showValidityWindow && (
        <ValidityWindowStrip lastLedgerSequence={ready.checked.lastLedgerSequence} network={network} node={node} headLine={false} />
      )}
      {ready.expected === null && (
        <Alert variant="warning" role="none">
          <AlertDescription className="[overflow-wrap:anywhere]">{fill(CONFIRM_ACCOUNT, ready.checked.account)}</AlertDescription>
        </Alert>
      )}
      <div className="grid min-w-0 gap-1">
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className="panel-legend">
          {TRANSACTION_HASH}
        </h2>
        <p className="font-data text-[0.8125rem] leading-relaxed tracking-tight [overflow-wrap:anywhere]">{ready.checked.hash}</p>
      </div>
      <SignedFieldList txBlob={ready.txBlob} />
      {/* The one key here that moves funds (commit). */}
      <Button type="button" variant="commit" className="w-fit" disabled={sending} onClick={onSend}>
        {SEND_KEY}
      </Button>
    </section>
  )
}

/** After Send: a decline (P-24 caution), the expiry, an unconfirmed submit, or the outcome. A refusal is the caller's alert. */
export function ResultView({
  result,
  headingRef,
  breakableCode,
}: {
  result: StepResult
  headingRef: React.RefObject<HTMLHeadingElement | null>
  /** A narrow place (the Online key plate): the result code may break inside itself (`TxStatusBadge`). */
  breakableCode?: boolean
}) {
  switch (result.kind) {
    case 'declined':
      return (
        <div role="status">
          <Alert variant="warning" role="presentation">
            <AlertDescription>{result.text}</AlertDescription>
          </Alert>
        </div>
      )
    case 'expired':
      return (
        <h2 ref={headingRef} tabIndex={-1} className="text-sm font-semibold">
          {EXPIRED_NOTHING_SENT}
        </h2>
      )
    case 'unconfirmed':
      return (
        <h2 ref={headingRef} tabIndex={-1} className="text-sm font-normal">
          {UNCONFIRMED_SUBMIT_WORDS}
        </h2>
      )
    case 'outcome':
      return (
        <>
          <Outcome outcome={result.outcome} headingRef={headingRef} breakableCode={breakableCode} />
          {/* P-54 (OS-FR-20): after a validated Regular Key change. */}
          {result.regularKeySet && <SignsForOffer set={result.regularKeySet} />}
        </>
      )
    default:
      return null
  }
}

function Outcome({ outcome, headingRef, breakableCode }: { outcome: TransmitOutcome; headingRef: React.RefObject<HTMLHeadingElement | null>; breakableCode?: boolean }) {
  // P-23: the ledger used this Sequence; never "Failed", and nothing offers to send again.
  // No link to this blob's hash: it is never on the ledger, and "not found" would read as "not sent".
  if (outcome.status === 'sent-before') {
    return (
      <div className="panel-plate flex min-w-0 flex-col gap-2 rounded-md p-3">
        <h2 ref={headingRef} tabIndex={-1} className="flex min-w-0 flex-wrap items-center gap-2">
          <StatusLegend tone="caution">{R.PROBABLY_SENT_BEFORE}</StatusLegend>
        </h2>
        <p className="text-sm">{R.PROBABLY_SENT_BEFORE_LINE}</p>
      </div>
    )
  }
  return (
    <div className="panel-plate flex min-w-0 flex-col gap-2 rounded-md p-3">
      <h2 ref={headingRef} tabIndex={-1} className="flex min-w-0 flex-wrap items-center gap-2">
        <TxStatusBadge resultCode={outcome.status === 'unknown' || outcome.status === 'expired' ? outcome.status : outcome.resultCode} validated breakableCode={breakableCode} />
        <TxLink hash={outcome.hash} />
      </h2>
      {outcome.status === 'unknown' && <p className="text-sm">{UNKNOWN_OUTCOME_WORDS}</p>}
      {(outcome.status === 'failed' || outcome.status === 'claimed') && (
        <p className="text-sm text-text-destructive">
          {describeResultCode(outcome.resultCode)}
          {/* P-31 (story 11): its codes take its approved claimed sentence verbatim; other codes keep the shipped one. */}
          {outcome.status === 'claimed' && (outcome.resultCode in R.LEDGER_REFUSAL ? ' The network fee was still charged.' : ' The network fee was still charged for this attempt.')}
        </p>
      )}
    </div>
  )
}
