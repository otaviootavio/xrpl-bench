import { ASF_DISABLE_MASTER } from '@/lib/qr-codec'
import { masterOffToBlackHole } from '@/lib/key-warnings'
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { QrScanner } from '@/components/wallet/QrScanner'
import { usePrompts } from '@/hooks/usePrompts'
import type { TransmitterMeta } from '@/lib/crypto/keystore'
import { decodeRequest, payloadKindOf, type RequestPayload } from '@/lib/qr-codec'
import { answerRequest, type AnswerResult } from '@/lib/answer-request'
import { HandoffPlate } from '@/components/wallet/HandoffPlate'
import { KeyStateRows, KeyWarning } from '@/components/wallet/KeyStateRows'
import { ReadyView, ResultView } from '@/components/wallet/TransmitStep'
import { ValidityWindowStrip } from '@/components/wallet/ValidityWindowStrip'
import { readySigned, sendReady, type Ready, type StepResult } from '@/lib/transmit-step'
import { PAYLOAD_NAMES, replacesRegularKey } from '@/lib/offline-round'
import { WRAPPING_KEYS } from '@/components/wallet/wrapping-keys'
import { useWakeLock } from '@/hooks/useWakeLock'
import * as R from '@/lib/offline-round-words'
import { fill } from '@/lib/transmit-words'
import { UNSIGNED_ON_TRANSMIT, WRONG_KIND } from '@/lib/transmitter-words'
import { TRANSMITTER_SCREENS } from '@/lib/wallet-kind-words'
import { NETWORKS } from '@/lib/xrpl/networks'
import { forgetSyncedAddress } from '@/lib/teardown'
import { useAppStore } from '@/store/app-store'
import { KindScreenPlate } from './KindScreenPlate'
import { BackToSteps, StepPage, WaitStepPage } from '@/components/wallet/StepPage'
import { StepTable } from '@/components/wallet/StepTable'
import { TRANSMITTER_STEPS } from '@/lib/round-steps'
import { clearRoundFocus, setRoundFocus } from '@/store/round-focus'
import { SCAN_COMPLETE } from '@/lib/animated-qr-words'
import {
  clearTransmitterRound,
  setTransmitterRound,
  transmitterRoundOf,
  type TransmitterRound,
} from '@/lib/transmitter-round'
import { useTransmitterRound } from '@/hooks/useTransmitterRound'

type State =
  | { kind: 'idle' }
  | { kind: 'refused'; text: string }
  | { kind: 'ready'; ready: Ready }
  | { kind: 'sending'; ready: Ready }
  | Exclude<StepResult, { kind: 'refused' }>
  /** A Data-to-Sign Request is being checked (OS-FR-15). */
  | { kind: 'answering'; request: RequestPayload }
  | { kind: 'read-failed'; request: RequestPayload }

const STEP_WORDS_BY_ID = new Map(TRANSMITTER_STEPS.map((r) => [r.id, r.words]))
const READ_DWELL_MS = 900

/**
 * Transmit (OS-FR-9, OS-FR-10, EXPERIENCE "Transmit step"): one scanner. A Signed
 * Transaction is checked (P-25) with no ledger read, its fields are shown, and
 * only the orange Send hands it to the Transmit step, which runs every check
 * again with the window on a fresh read. The Network passed is the one the
 * signed envelope names (story 2), never this Wallet's own. An unsynced
 * Transmitter shows P-27: Send then confirms the blob's Account. An Unsigned
 * Transaction (or a Data to Sign, which is the offline wallet's too) gets P-36's
 * Transmit line. A Data-to-Sign Request is answered after the online pre-flight
 * checks (`answer-request.ts`, OS-FR-15): the Data to Sign QR, or the refusal in
 * online words, or P-28 on a failed read.
 *
 * Story 17 (round-guide.md, CAP-18): only a passing Request read starts the
 * round guide — `transmitter-round.ts`'s own module store, which survives this
 * screen unmounting (a tab switch, "Back to Wallet"). Before that, this is the
 * ordinary idle/refused screen below, with local `state` exactly as before; a
 * cold Signed/hex paste read here never creates or touches a round record. Once
 * a round exists, this screen renders `RoundView` instead, and `state` (idle
 * again, reset the moment the round was created) is simply not read.
 */
export function TransmitScreen({ wallet, onBack }: { wallet: TransmitterMeta; onBack: () => void }) {
  const [state, setState] = useState<State>({ kind: 'idle' })
  const prompts = usePrompts()
  const queryClient = useQueryClient()
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const network = NETWORKS[wallet.network].label
  const scannerRef = useRef<HTMLDivElement | null>(null)
  const round = useTransmitterRound(wallet.id)
  /** Every Account this screen ever answered a request for in this mount (route-checks "Transmit
   * step"), for the unmount cleanup below — independent of the round store, which only ever holds
   * the round currently in progress (or none). */
  const everAnsweredRef = useRef<Set<string>>(new Set())

  // Awake while a request is being checked, or while a round is up and has not reached its outcome.
  useWakeLock(state.kind === 'answering' || (round !== null && round.phase.name !== 'result'))

  // The request Accounts' reads do not outlive this screen (a lock unmounts it),
  // unless an open Wallet holds the address (story 6 review).
  useEffect(
    () => () => {
      for (const account of everAnsweredRef.current) {
        if (account !== wallet.address) forgetSyncedAddress(queryClient, wallet.id, wallet.network, account)
      }
    },
    [queryClient, wallet.id, wallet.network, wallet.address],
  )

  // A new state with a heading takes focus there, never on Send. A refusal and an
  // answer being read leave focus on the scanner, which stays ready.
  useEffect(() => {
    if (round) return
    if (state.kind === 'refused' || state.kind === 'answering') {
      scannerRef.current?.querySelector<HTMLElement>('button, textarea')?.focus()
      return
    }
    if (state.kind !== 'idle') headingRef.current?.focus()
  }, [state.kind, round])

  function onPayload(text: string) {
    // A scan while a send runs is ignored: the blob on screen is the one being sent.
    if (state.kind === 'sending' || state.kind === 'answering') return
    const kind = payloadKindOf(text)
    // Both are for the offline wallet: P-36's Transmit line says so.
    if (kind === 'u' || kind === 'd') return setState({ kind: 'refused', text: UNSIGNED_ON_TRANSMIT })
    if (kind === 'r') {
      const request = decodeRequest(text)
      if (!request.ok) return setState({ kind: 'refused', text: request.reason })
      return void answer(request.value)
    }
    // No round exists yet (this branch only renders then): a cold paste, never an expected Account.
    setState(readySigned(wallet, text))
  }

  async function answer(request: RequestPayload) {
    setState({ kind: 'answering', request })
    let result: AnswerResult
    try {
      result = await answerRequest(wallet, request, { queryClient })
    } catch {
      result = { status: 'read-failed' }
    }
    if (result.status === 'answered') {
      everAnsweredRef.current.add(result.account)
      // A lock that closed while this read was in flight must not resurrect a round under it
      // (story 18 drive-by fix: the same guard this story's own round-creating writes carry).
      if (!(wallet.lockId in useAppStore.getState().openLocks)) return
      // Round-guide.md "When a list starts": the Transmitter's round starts with `now` at 2
      // directly, row 1 Done — the passing read that creates this record is that same event.
      setTransmitterRound(wallet.id, { lockId: wallet.lockId, now: 2, account: result.account, phase: { name: 'answered', answer: result } })
      setState({ kind: 'idle' })
    } else if (result.status === 'refused') setState({ kind: 'refused', text: result.reason })
    else setState({ kind: 'read-failed', request })
  }

  async function send(ready: Ready) {
    setState({ kind: 'sending', ready })
    setState(await sendReady(wallet, ready, { prompts, queryClient }))
  }

  if (round) {
    return <RoundView wallet={wallet} round={round} onBack={onBack} />
  }

  const ready = state.kind === 'ready' || state.kind === 'sending' ? state.ready : null
  return (
    <KindScreenPlate title={TRANSMITTER_SCREENS.transmit.title}>
      <p className="text-sm">{R.SCAN_LINE.beforeScan}</p>
      <div ref={scannerRef}>
        <QrScanner onPayload={onPayload} label="a code" />
      </div>
      {/* Always mounted, so "Checking …" is announced while the answer is read. */}
      <div role="status" className="text-sm">
        {state.kind === 'answering' && fill(R.CHECKING, state.request.account, network)}
      </div>
      {/* Always mounted, so a refusal is announced when it arrives; focus stays on the scanner. */}
      <div role="alert">{state.kind === 'refused' && <p className="break-words text-sm text-text-destructive">{state.text}</p>}</div>
      {ready && (
        <ReadyView
          ready={ready}
          network={wallet.network}
          sending={state.kind === 'sending'}
          headingRef={headingRef}
          headingId="transmit-ready"
          onSend={() => void send(ready)}
          // A cold Signed/hex paste with no round (CAP-21's no-network-named path): the strip's
          // own sub-block never shows here (frozen Boundaries).
          showValidityWindow={false}
        />
      )}
      {state.kind === 'read-failed' && (
        <div className={`flex min-w-0 flex-col items-start gap-2 ${WRAPPING_KEYS}`}>
          <h2 ref={headingRef} tabIndex={-1} className="text-sm font-normal">
            {R.ANSWER_READ_FAILED}
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={() => void answer(state.request)}>
            {R.READ_AGAIN}
          </Button>
        </div>
      )}
      {(state.kind === 'declined' || state.kind === 'expired' || state.kind === 'unconfirmed' || state.kind === 'outcome') && (
        <ResultView result={state} headingRef={headingRef} />
      )}
    </KindScreenPlate>
  )
}

type Page = { kind: 'progress' } | { kind: 'step'; id: number } | { kind: 'wait'; id: number }

/** The round guide's own view for the Transmitter (round-guide.md, story 17: the Offline-builds
 * route's Transmitter list only — 5 steps). Opens on the progress page on an ordinary mount
 * (round-guide.md's browser check: "the Transmitter's table shows 5 rows" right after the first
 * passing read — unlike the offline phone's own "leave the review" case, there is no direct-open
 * exception there). The one exception: a round already at its outcome (`phase.name === 'result'`,
 * reached before this tab was switched away from without "Back to Wallet") opens straight back to
 * step 5's own page, which renders the outcome — never the step table, which the frozen Boundaries
 * says the outcome "replaces" with no way back into it. */
function RoundView({ wallet, round, onBack }: { wallet: TransmitterMeta; round: TransmitterRound; onBack: () => void }) {
  const [page, setPage] = useState<Page>(() => (round.phase.name === 'result' ? { kind: 'step', id: 5 } : { kind: 'progress' }))
  const onBackRef = useRef(onBack)
  const roundRef = useRef(round)
  useEffect(() => {
    onBackRef.current = onBack
    roundRef.current = round
  })

  useEffect(() => {
    setRoundFocus({
      onBack: () => {
        // The round has reached its outcome: "Back to Wallet" is the only way on from there
        // (round-guide.md "Outcome (Transmitter)"), and nothing else ever ends this round, so this
        // is where it is cleared — otherwise a later Request read has nowhere to land. Read via a
        // ref (kept current by the effect above), never the `round` this effect's own closure
        // captured on its one registration, which an in-round phase change would leave stale.
        if (roundRef.current.phase.name === 'result') clearTransmitterRound(wallet.id)
        onBackRef.current()
      },
    })
    return () => clearRoundFocus()
  }, [wallet.id])

  const openProgress = () => setPage({ kind: 'progress' })

  function onPressRow(id: number) {
    const row = TRANSMITTER_STEPS.find((r) => r.id === id)
    setPage(row?.kind === 'wait' ? { kind: 'wait', id } : { kind: 'step', id })
  }

  // Story 19 (CAP-23, round-guide.md): on the Offline-builds route the progress page shows the
  // strip only while `phase.name` is 'ready' or 'sending' (matching "only after the Transmitter
  // read the signed transaction... its step 5") — never while 'answered' (steps 1 to 3, before
  // the signed transaction comes back) and never on the terminal outcome.
  const lastLedgerSequence = round.phase.name === 'ready' || round.phase.name === 'sending' ? round.phase.ready.checked.lastLedgerSequence : null

  return (
    <div className={`flex min-w-0 flex-col gap-3 ${WRAPPING_KEYS}`}>
      {page.kind === 'progress' ? (
        <StepTable
          pageTitle={TRANSMITTER_SCREENS.transmit.title}
          table={TRANSMITTER_STEPS}
          now={round.now}
          onPressRow={onPressRow}
          beforeTable={
            lastLedgerSequence !== null && (
              <ValidityWindowStrip lastLedgerSequence={lastLedgerSequence} network={wallet.network} node={wallet.node} />
            )
          }
        />
      ) : page.kind === 'wait' ? (
        <WaitStepPage
          now={3}
          total={TRANSMITTER_STEPS.length}
          title={STEP_WORDS_BY_ID.get(3)!}
          question={R.WAIT_QUESTION.forSignedTransaction}
          onYes={() => {
            setTransmitterRound(wallet.id, { ...round, now: Math.max(round.now, 4) })
            openProgress()
          }}
          onNo={openProgress}
        />
      ) : page.id === 2 ? (
        <Step2DataToSign wallet={wallet} round={round} onBack={openProgress} />
      ) : page.id === 4 ? (
        <Step4ScanSigned wallet={wallet} round={round} onRead={openProgress} onBack={openProgress} />
      ) : (
        <Step5Send wallet={wallet} round={round} onBack={openProgress} />
      )}
    </div>
  )
}

/** Step 2's own page: the Data to Sign hand-off plate only. */
function Step2DataToSign({ wallet, round, onBack }: { wallet: TransmitterMeta; round: TransmitterRound; onBack: () => void }) {
  const phase = round.phase as Extract<TransmitterRound['phase'], { name: 'answered' }>
  const { answer } = phase
  const label = NETWORKS[wallet.network].label
  const { checks, tx } = answer
  return (
    <StepPage now={2} total={TRANSMITTER_STEPS.length} title={STEP_WORDS_BY_ID.get(2)!}>
      <HandoffPlate heading={R.DATA_TO_SIGN_TITLE} network={wallet.network} text={answer.text} rawText={answer.rawText} lines={<p className="text-sm">{R.DATA_PLATE_LINE}</p>}>
        <section aria-labelledby="answer-checked" className="flex min-w-0 flex-col gap-2">
          <h3 id="answer-checked" className="panel-legend">
            {fill(R.CHECKED_ON, label)}
          </h3>
          <dl className="grid min-w-0 gap-1 text-sm">
            {checks.type === 'payment' && checks.destinationExists && <CheckRow term={R.FIELD.destination} value={R.CHECK_RESULT.found} />}
            {checks.type === 'payment' && checks.tagSupplied && <CheckRow term={R.FIELD.destinationTag} value={R.CHECK_RESULT.supplied} />}
            {(checks.type === 'payment' || (checks.type === 'trust-line' && checks.spendable)) && (
              <CheckRow term={R.SHIPPED.spendable} value={R.CHECK_RESULT.sufficient} />
            )}
            <CheckRow term={R.FIELD.fee} value={R.CHECK_RESULT.underFeeLimit} />
          </dl>
        </section>
        {answer.keyState !== undefined && <KeyStateRows keyState={answer.keyState} />}
        {tx.TransactionType === 'SetRegularKey' && replacesRegularKey(tx.RegularKey, answer.keyState) && <KeyWarning words={R.W5_SENTENCE} />}
        {tx.TransactionType === 'AccountSet' && 'SetFlag' in tx && tx.SetFlag === ASF_DISABLE_MASTER && masterOffToBlackHole(answer.keyState) && <KeyWarning words={R.W2_SENTENCE} />}
        {tx.TransactionType === 'AccountSet' && 'SetFlag' in tx && tx.SetFlag === ASF_DISABLE_MASTER && <KeyWarning words={R.W4_SENTENCE} />}
      </HandoffPlate>
      <BackToSteps
        onBack={() => {
          setTransmitterRound(wallet.id, { ...round, now: Math.max(round.now, 3) })
          onBack()
        }}
      />
    </StepPage>
  )
}

/** Step 4's own page: the signed-transaction scanner only. */
function Step4ScanSigned({
  wallet,
  round,
  onRead,
  onBack,
}: {
  wallet: TransmitterMeta
  round: TransmitterRound
  onRead: () => void
  onBack: () => void
}) {
  const [refusal, setRefusal] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  // The dwell's own timer outlives a user who presses on past this page before it fires (e.g.
  // "Back to the steps", now already proven by the read): guarded so it never calls back once
  // this page is no longer the one on screen.
  const mountedRef = useRef(true)
  const dwellTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    // Written in the effect body too (not only its cleanup): StrictMode's dev-only double-invoke
    // of effects on mount runs this cleanup once before the final effect run, which would
    // otherwise leave `mountedRef.current` stuck at `false` for the rest of this mount (story 19
    // drive-by fix, matching story 18's own two new instances of this same guard).
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (dwellTimerRef.current) clearTimeout(dwellTimerRef.current)
    }
  }, [])

  function onPayload(text: string) {
    const kind = payloadKindOf(text)
    // Both are for the offline wallet (P-36's Transmit line); a fresh request read here is also
    // the wrong kind for this step's own scanner (it expects the signed transaction, not a
    // request) — this step's own "Back to the steps" is the way to answer a different request.
    if (kind === 'u' || kind === 'd') return setRefusal(UNSIGNED_ON_TRANSMIT)
    if (kind === 'r') {
      const request = decodeRequest(text)
      return setRefusal(request.ok ? fill(WRONG_KIND, PAYLOAD_NAMES.r, PAYLOAD_NAMES.s) : request.reason)
    }
    const result = readySigned(wallet, text, new Set([round.account]))
    if (result.kind === 'refused') {
      setRefusal(result.text)
      return
    }
    setRefusal(null)
    setTransmitterRound(wallet.id, { ...round, now: Math.max(round.now, 5), phase: { name: 'ready', ready: result.ready } })
    setReading(true)
    dwellTimerRef.current = setTimeout(() => {
      dwellTimerRef.current = null
      if (!mountedRef.current) return
      setReading(false)
      onRead()
    }, READ_DWELL_MS)
  }

  return (
    <StepPage now={4} total={TRANSMITTER_STEPS.length} title={STEP_WORDS_BY_ID.get(4)!}>
      <p className="text-sm">{R.SCAN_LINE.waitingForSigned}</p>
      <QrScanner onPayload={onPayload} label="a code" />
      <div role="status">{reading && <p className="text-sm">{SCAN_COMPLETE}</p>}</div>
      <div role="alert">{refusal !== null && <p className="break-words text-sm text-text-destructive">{refusal}</p>}</div>
      <BackToSteps onBack={onBack} />
    </StepPage>
  )
}

/** Step 5's own page: the Transmit (Send) page, then the outcome in place (round-guide.md
 * "Outcome (Transmitter)": "It replaces the list ... The only way on is the bar's 'Back to
 * Wallet'. There is no resend key."). Drive-by fix (story 18 investigation, confirmed against
 * this mock, `key-round-offline-starts.html`'s own "Transmitter wallet · Step 5 of 5 — Send the
 * transaction. [step page, Transmit]" frame): the ready view keeps "Back to the steps" apart
 * under the Send key; "no resend key" names the terminal outcome (after Send), not this page. */
function Step5Send({ wallet, round, onBack }: { wallet: TransmitterMeta; round: TransmitterRound; onBack: () => void }) {
  const prompts = usePrompts()
  const queryClient = useQueryClient()
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  // `StepPage`'s own title-keyed focus effect never re-fires here: this step's own title
  // ("Send the transaction.") is identical across the ready and result views, so React
  // swaps the DOM node under `headingRef` (the hash heading, then the outcome's own
  // heading) with nothing re-focusing it. `round.phase.name` does change across that
  // swap, so key on it directly — found live in the browser, where the outcome's own
  // heading never took focus even though the frozen spec says it must.
  useEffect(() => {
    headingRef.current?.focus()
  }, [round.phase.name])

  async function send(ready: Ready) {
    setTransmitterRound(wallet.id, { ...round, phase: { name: 'sending', ready } })
    const result = await sendReady(wallet, ready, { prompts, queryClient })
    // Story 18 drive-by fix: re-read the round fresh rather than trusting this closure's own
    // `round`, and bail if the lock closed meanwhile — the same guard every round-creating and
    // round-updating write in this story's own two new stores carries.
    const current = transmitterRoundOf(wallet.id)
    if (!current || !(wallet.lockId in useAppStore.getState().openLocks)) return
    if (result.kind === 'refused') {
      // A refused Send (never reached in practice here: Send re-checks what step 4 already
      // checked) stays on the ready view; nothing to persist differently.
      setTransmitterRound(wallet.id, { ...current, phase: { name: 'ready', ready } })
      return
    }
    setTransmitterRound(wallet.id, { ...current, phase: { name: 'result', result } })
  }

  if (round.phase.name === 'result') {
    return (
      <StepPage now={5} total={TRANSMITTER_STEPS.length} title={STEP_WORDS_BY_ID.get(5)!}>
        <ResultView result={round.phase.result} headingRef={headingRef} />
      </StepPage>
    )
  }
  const ready = round.phase.name === 'ready' || round.phase.name === 'sending' ? round.phase.ready : null
  if (!ready) return null
  return (
    <StepPage now={5} total={TRANSMITTER_STEPS.length} title={STEP_WORDS_BY_ID.get(5)!}>
      <ReadyView
        ready={ready}
        network={wallet.network}
        node={wallet.node}
        sending={round.phase.name === 'sending'}
        headingRef={headingRef}
        headingId="transmit-ready"
        onSend={() => void send(ready)}
        showValidityWindow
      />
      {/* Hidden while sending: pressing it mid-Send would leave the user on the progress
          table when the outcome lands, since nothing there watches the round's own phase
          to navigate forward — "the outcome replaces the table" only holds if this page
          stays put until the write settles. */}
      {round.phase.name !== 'sending' && <BackToSteps onBack={onBack} apart />}
    </StepPage>
  )
}

function CheckRow({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-wrap gap-x-2">
      <dt className="panel-legend self-center">{term}</dt>
      <dd>{value}</dd>
    </div>
  )
}
