import { ASF_DISABLE_MASTER } from '@/lib/qr-codec'
import { RegularKeyNotes } from '@/components/wallet/KeyWarnings'
import { blackHoleLockout, masterOffToBlackHole } from '@/lib/key-warnings'
import { useEffect, useRef, useState } from 'react'
import { isValidClassicAddress } from 'xrpl'
import { useQueryClient } from '@tanstack/react-query'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Radio } from '@/components/ui/radio'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AmountInput, validateAmountString } from '@/components/wallet/AmountInput'
import { HandoffPlate } from '@/components/wallet/HandoffPlate'
import { KeyStateRows, KeyWarning } from '@/components/wallet/KeyStateRows'
import { QrScanner } from '@/components/wallet/QrScanner'
import { ReadingValue } from '@/components/wallet/ReadingValue'
import { QueryErrorState } from '@/components/wallet/QueryErrorState'
import { TrustLineRow } from '@/components/wallet/TrustLineRow'
import { ReadyView, ResultView } from '@/components/wallet/TransmitStep'
import { ValidityWindowStrip } from '@/components/wallet/ValidityWindowStrip'
import { readySigned, sendReady, type Ready } from '@/lib/transmit-step'
import { WRAPPING_KEYS } from '@/components/wallet/wrapping-keys'
import { useAccountState } from '@/hooks/useAccountState'
import { useDestinationCheck } from '@/hooks/useDestinationCheck'
import { usePrompts } from '@/hooks/usePrompts'
import { useRecommendedFee } from '@/hooks/useRecommendedFee'
import { useServerReserves } from '@/hooks/useServerReserves'
import { useSignerList } from '@/hooks/useSignerList'
import { useSpendableBalance } from '@/hooks/useSpendableBalance'
import { useTrustLines } from '@/hooks/useTrustLines'
import { useWakeLock } from '@/hooks/useWakeLock'
import type { TransmitterMeta } from '@/lib/crypto/keystore'
import { canonicalLimit, PAYLOAD_NAMES, replacesRegularKey } from '@/lib/offline-round'
import { isCurrencyCode, payloadKindOf, type KeyState } from '@/lib/qr-codec'
import { readStateOf } from '@/lib/read-state'
import { makeUnsigned, signedIsMade, type MakeResult, type TransmitterBuild } from '@/lib/transmitter-build'
import { fieldValue } from '@/lib/tx-fields'
import * as W from '@/lib/offline-round-words'
import { LEDGER_UNREAD, NOT_SENT, fill } from '@/lib/transmit-words'
import { NONE, UNSIGNED_ON_TRANSMIT, WRONG_KIND } from '@/lib/transmitter-words'
import { TRANSMITTER_SCREENS } from '@/lib/wallet-kind-words'
import { checkFunds, heldTokenLines, selectedTokenLine, spendableReadState, tokenAssetKey } from '@/lib/xrpl/funds-check'
import { displayCurrencyCode, dropsToXrpString, formatXrp, xrpToDropsString } from '@/lib/xrpl/money'
import { NETWORKS } from '@/lib/xrpl/networks'
import { DESTINATION_CHECK_FRESHNESS_MS } from '@/lib/xrpl/query-reads'
import { useAppStore } from '@/store/app-store'
import { KindScreenPlate } from './KindScreenPlate'
import { BackToSteps, StepPage, WaitStepPage } from '@/components/wallet/StepPage'
import { StepTable } from '@/components/wallet/StepTable'
import { TRANSMITTER_BUILDS_TRANSMITTER_STEPS } from '@/lib/round-steps'
import { clearRoundFocus, setRoundFocus } from '@/store/round-focus'
import { SCAN_COMPLETE } from '@/lib/animated-qr-words'
import {
  clearTransmitterBuildsRound,
  setTransmitterBuildsRound,
  transmitterBuildsRoundOf,
  type Made,
  type TransmitterBuildsRound,
} from '@/lib/transmitter-builds-round'
import { useTransmitterBuildsRound } from '@/hooks/useTransmitterBuildsRound'

const MAX_DESTINATION_TAG = 4294967295
type HeadingRef = React.RefObject<HTMLHeadingElement | null>

/** The pre-round phase: no Unsigned Transaction made yet. The round (once `make()` succeeds) lives
 * in `transmitter-builds-round.ts` instead — it survives this screen unmounting, unlike this phase. */
type Phase = { name: 'building'; failure?: { kind: 'refused'; text: string } | { kind: 'read-failed' } } | { name: 'making' }

/** The round guide's step words (P-68/P-77), by id, for this route's 5 steps on the Transmitter
 * (`round-steps.ts`'s `TRANSMITTER_BUILDS_TRANSMITTER_STEPS`). */
const STEP_WORDS_BY_ID = new Map(TRANSMITTER_BUILDS_TRANSMITTER_STEPS.map((r) => [r.id, r.words]))
/** The signed-transaction scan's own dwell (round-guide.md "Moving between pages"), the same
 * guarded pattern as every other round-step dwell in this story. */
const READ_DWELL_MS = 900

/**
 * A Synced Transmitter's New transaction (OS-FR-17, EXPERIENCE "Transmitter-builds
 * round", round-guide.md, story 18): the type, then that type's online fields with
 * live reads of the Synced address; "Make the unsigned transaction" (P-38) runs the
 * online pre-flight on fresh reads and makes the Unsigned Transaction, which opens
 * the round guide's progress page. Its own step 2 shows the Unsigned plate alone;
 * the scanner for the signed code back lives on step 4's own page. Step 5 is the
 * Transmit step (checks, fields, Send) with the Synced address as the expected
 * Account, then the outcome, which replaces the table with no resend key.
 *
 * The round now survives leaving the screen: it is erased only by a lock (wired
 * into `useClearCacheOnLock.ts`), a Sync change (`WalletTab.tsx`'s `apply()`), or
 * "Back to Wallet" from the outcome page. A tab switch or "Back to Wallet" from any
 * earlier phase leaves it untouched.
 */
export function TransmitterNewTransaction({ wallet, address, onBack }: { wallet: TransmitterMeta; address: string; onBack: () => void }) {
  const [phase, setPhase] = useState<Phase>({ name: 'building' })
  const [build, setBuild] = useState<TransmitterBuild | null>(null)
  const queryClient = useQueryClient()
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const round = useTransmitterBuildsRound(wallet.id)

  // Awake while a build is being made, or a round is up and has not reached its outcome.
  useWakeLock(phase.name === 'making' || (round !== null && round.phase.name !== 'result'))

  // A new pre-round phase with a heading takes focus there (EXPERIENCE "Focus"); once a round
  // exists, StepPage's own heading-focus effect is the only one acting.
  //
  // `first` must be consumed on the very first effect run regardless of which branch it takes —
  // not only on the first run that happens to find `!round` — otherwise a mount that starts with
  // a round already present (e.g. this tab was reselected mid-round) never spends `first`, and the
  // first real `!round` run (a "Change the transaction" cancel) wrongly treats itself as the
  // initial mount and skips focusing. Found live while adding the cancel key, 2026-12-06.
  const first = useRef(true)
  useEffect(() => {
    const wasFirstRun = first.current
    first.current = false
    if (round) return
    if (wasFirstRun) return
    headingRef.current?.focus()
  }, [phase.name, round])

  async function make(next: TransmitterBuild) {
    setBuild(next)
    setPhase({ name: 'making' })
    let result: MakeResult
    try {
      result = await makeUnsigned({ ...wallet, address }, next, { queryClient })
    } catch {
      result = { status: 'read-failed' }
    }
    if (result.status === 'made') {
      // Every round-creating write checks the lock is still open immediately before it writes,
      // and that the Synced address this was made for is still the live one (a Sync change mid-
      // read must not resurrect a round under a now-stale address).
      const live = useAppStore.getState().wallets.find((w) => w.id === wallet.id)
      const liveAddress = live && live.kind === 'transmitter' ? live.address : null
      if (!(wallet.lockId in useAppStore.getState().openLocks) || liveAddress !== address) return
      setTransmitterBuildsRound(wallet.id, { lockId: wallet.lockId, now: 2, address, build: next, phase: { name: 'unsigned', made: result } })
      setPhase({ name: 'building' })
    } else {
      setPhase({ name: 'building', failure: result.status === 'refused' ? { kind: 'refused', text: result.reason } : { kind: 'read-failed' } })
    }
  }

  // Owner decision 2026-12-06: a cancel key for this route, reusing P-10's own wording
  // ("Change the transaction"). Reads `round.build` (not this screen's own local `build`
  // state, which a tab switch would have thrown away) so the form reliably refills either
  // way, then clears the round outright — `signedIsMade` on the next round's own step 4
  // refuses the old signed code, so nothing stale can ever be sent (`RoundView`'s own
  // Code Map comment names this as the money check).
  function changeTransaction() {
    if (!round) return
    setBuild(round.build)
    clearTransmitterBuildsRound(wallet.id)
  }

  if (round) return <RoundView wallet={wallet} round={round} onBack={onBack} onChangeTransaction={changeTransaction} />

  return (
    <KindScreenPlate title={TRANSMITTER_SCREENS.newTransaction.title}>
      <div className={`flex min-w-0 flex-col gap-3 ${WRAPPING_KEYS}`}>
        <BuildForm wallet={wallet} address={address} initial={build} busy={phase.name === 'making'} onMake={(b) => void make(b)} headingRef={headingRef} />
        <div role="alert">
          {phase.name === 'building' && phase.failure?.kind === 'refused' && <p className="break-words text-sm text-text-destructive">{phase.failure.text}</p>}
        </div>
        {phase.name === 'building' && phase.failure?.kind === 'read-failed' && build && (
          <div className="flex min-w-0 flex-col items-start gap-2">
            <p className="text-sm">{LEDGER_UNREAD}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void make(build)}>
              {W.READ_AGAIN}
            </Button>
          </div>
        )}
      </div>
    </KindScreenPlate>
  )
}

type Page = { kind: 'progress' } | { kind: 'step'; id: number } | { kind: 'wait'; id: number }

/** Story 19 (CAP-23): the `LastLedgerSequence` the validity-window strip needs, for every
 * phase but the terminal outcome (which never shows the strip). `made.tx` is a
 * `Record<string, unknown>` (`transmitter-build.ts`), so this is read behind a `typeof`
 * guard rather than asserted — `makeUnsigned` always sets it as a number, but the strip's
 * own display layer never trusts that without checking. */
function lastLedgerSequenceOf(phase: TransmitterBuildsRound['phase']): number | null {
  if (phase.name === 'result') return null
  if (phase.name === 'unsigned') return typeof phase.made.tx.LastLedgerSequence === 'number' ? phase.made.tx.LastLedgerSequence : null
  return phase.ready.checked.lastLedgerSequence
}

/**
 * The round guide's own view for the Transmitter (round-guide.md, story 18). Opens on the
 * progress page on an ordinary mount (round-guide.md's Story 18 browser check: "Its table shows 5
 * rows, with row 1 Done and row 2 … Now") — unlike story 17's offline-side "leave the Build
 * review" exception. The one exception here: a round already at its outcome
 * (`phase.name === 'result'`) opens straight back to step 5's own page, never the step table,
 * which the frozen Boundaries says the outcome "replaces" with no way back into it.
 */
function RoundView({
  wallet,
  round,
  onBack,
  onChangeTransaction,
}: {
  wallet: TransmitterMeta
  round: TransmitterBuildsRound
  onBack: () => void
  onChangeTransaction: () => void
}) {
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
        // The round has reached its outcome: "Back to Wallet" is the only way on from there, and
        // nothing else ever ends this round (no resend key, on any outcome), so this is where it
        // is cleared — otherwise a later Make would have nowhere to land. Read via a ref (kept
        // current by the effect above), never the `round` this effect's own closure captured on
        // its one registration, which an in-round phase change would leave stale.
        if (roundRef.current.phase.name === 'result') clearTransmitterBuildsRound(wallet.id)
        onBackRef.current()
      },
    })
    return () => clearRoundFocus()
  }, [wallet.id])

  const openProgress = () => setPage({ kind: 'progress' })

  function onPressRow(id: number) {
    const row = TRANSMITTER_BUILDS_TRANSMITTER_STEPS.find((r) => r.id === id)
    setPage(row?.kind === 'wait' ? { kind: 'wait', id } : { kind: 'step', id })
  }

  // Story 19 (CAP-23, round-guide.md): the progress page shows the strip from the moment the
  // round is created (`phase.name === 'unsigned'`, "from step 2") through 'ready'/'sending',
  // never on the terminal outcome.
  const lastLedgerSequence = round.phase.name === 'result' ? null : lastLedgerSequenceOf(round.phase)

  return (
    <div className={`flex min-w-0 flex-col gap-3 ${WRAPPING_KEYS}`}>
      {page.kind === 'progress' ? (
        <>
          <StepTable
            pageTitle={TRANSMITTER_SCREENS.newTransaction.title}
            table={TRANSMITTER_BUILDS_TRANSMITTER_STEPS}
            now={round.now}
            onPressRow={onPressRow}
            beforeTable={
              lastLedgerSequence !== null && (
                <ValidityWindowStrip lastLedgerSequence={lastLedgerSequence} network={wallet.network} node={wallet.node} />
              )
            }
          />
          {/* Owner decision 2026-12-06: before, there was no way to abandon a made but
              unsent transaction on this route short of locking the wallet (see the
              Design Notes this spec left open about that gap). Shown only before Send
              is pressed — `unsigned` or `ready` — never `sending`/`result`: nothing was
              sent in either of the first two, so cancelling is always safe. */}
          {(round.phase.name === 'unsigned' || round.phase.name === 'ready') && (
            <div className="flex min-w-0 flex-col items-start gap-1 border-t border-border pt-3">
              <Button type="button" variant="outline" size="sm" onClick={onChangeTransaction}>
                {W.CHANGE_THE_TRANSACTION}
              </Button>
              <p className="text-xs text-muted-foreground">{W.CHANGE_DROPS_THE_BUILD}</p>
            </div>
          )}
        </>
      ) : page.kind === 'wait' ? (
        <WaitStepPage
          now={3}
          total={TRANSMITTER_BUILDS_TRANSMITTER_STEPS.length}
          title={STEP_WORDS_BY_ID.get(3)!}
          question={W.WAIT_QUESTION.forSignedTransaction}
          onYes={() => {
            setTransmitterBuildsRound(wallet.id, { ...round, now: Math.max(round.now, 4) })
            openProgress()
          }}
          onNo={openProgress}
        />
      ) : page.id === 2 ? (
        <Step2Unsigned wallet={wallet} round={round} onBack={openProgress} />
      ) : page.id === 4 ? (
        <Step4ScanSigned wallet={wallet} round={round} onRead={openProgress} onBack={openProgress} />
      ) : (
        <Step5Send wallet={wallet} round={round} onBack={openProgress} />
      )}
    </div>
  )
}

/** Step 2's own page: the Unsigned hand-off plate only, no scanner — a "Show" step, so its own
 * "Back to the steps" advances `now` to 3. The scanner for the signed code back lives on step 4. */
function Step2Unsigned({ wallet, round, onBack }: { wallet: TransmitterMeta; round: TransmitterBuildsRound; onBack: () => void }) {
  const made = round.phase.made
  return (
    <StepPage now={2} total={TRANSMITTER_BUILDS_TRANSMITTER_STEPS.length} title={STEP_WORDS_BY_ID.get(2)!}>
      <UnsignedPlate made={made} wallet={wallet} />
      <BackToSteps
        onBack={() => {
          setTransmitterBuildsRound(wallet.id, { ...round, now: Math.max(round.now, 3) })
          onBack()
        }}
      />
    </StepPage>
  )
}

/** Step 4's own page: the signed-transaction scanner only. A scan step, not a "Show" step — its
 * own "Back to the steps" only navigates; only a passing scan advances `now`. */
function Step4ScanSigned({
  wallet,
  round,
  onRead,
  onBack,
}: {
  wallet: TransmitterMeta
  round: TransmitterBuildsRound
  onRead: () => void
  onBack: () => void
}) {
  const made = round.phase.made
  const [refusal, setRefusal] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const mountedRef = useRef(true)
  const dwellTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    // Written in the effect body too (not only its cleanup): StrictMode's dev-only double-invoke
    // of effects on mount runs this cleanup once before the final effect run, which would
    // otherwise leave `mountedRef.current` stuck at `false` for the rest of this mount.
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (dwellTimerRef.current) clearTimeout(dwellTimerRef.current)
    }
  }, [])

  function onPayload(text: string) {
    const kind = payloadKindOf(text)
    if (kind === 'u') return setRefusal(UNSIGNED_ON_TRANSMIT)
    if (kind !== null && kind !== 's') return setRefusal(fill(WRONG_KIND, PAYLOAD_NAMES[kind], PAYLOAD_NAMES.s))
    const r = readySigned({ ...wallet, address: round.address }, text)
    if (r.kind !== 'ready') return setRefusal(r.text)
    // Only the transaction this plate made is sent from here (round two): P-26's heading and P-17's request reason.
    if (!signedIsMade(r.ready.txBlob, made.tx)) return setRefusal(`${NOT_SENT} ${W.DATA_REFUSAL.request}`)
    setRefusal(null)
    // Re-read the store fresh: a lock or a Sync change mid-read must not resurrect it.
    const current = transmitterBuildsRoundOf(wallet.id)
    if (!current || current.address !== round.address || !(wallet.lockId in useAppStore.getState().openLocks)) return
    setTransmitterBuildsRound(wallet.id, { ...current, now: Math.max(current.now, 5), phase: { name: 'ready', made, ready: r.ready } })
    setReading(true)
    // A second passing read while the first's own dwell is still pending must not schedule a
    // second timer: that would fire `onRead()` twice (and leak the first, now-orphaned timer).
    if (dwellTimerRef.current) clearTimeout(dwellTimerRef.current)
    dwellTimerRef.current = setTimeout(() => {
      dwellTimerRef.current = null
      if (!mountedRef.current) return
      setReading(false)
      onRead()
    }, READ_DWELL_MS)
  }

  return (
    <StepPage now={4} total={TRANSMITTER_BUILDS_TRANSMITTER_STEPS.length} title={STEP_WORDS_BY_ID.get(4)!}>
      <p className="text-sm">{W.SCAN_LINE.waitingForSigned}</p>
      <QrScanner onPayload={onPayload} label="a code" />
      <div role="status">{reading && <p className="text-sm">{SCAN_COMPLETE}</p>}</div>
      <div role="alert">{refusal !== null && <p className="break-words text-sm text-text-destructive">{refusal}</p>}</div>
      <BackToSteps onBack={onBack} />
    </StepPage>
  )
}

/** Step 5's own page: the Transmit (Send) page, then the outcome in place (round-guide.md
 * "Outcome (Transmitter)": "It replaces the list ... The only way on is the bar's 'Back to
 * Wallet'. There is no resend key."). The mock's own ready-view frame ("Send the transaction.
 * [step page, Transmit]") keeps "Back to the steps" apart under the Send key; only the terminal
 * outcome (after Send) drops it — "no resend key" names the outcome, not this page. No "Change
 * the transaction" key anywhere in this round view. */
function Step5Send({ wallet, round, onBack }: { wallet: TransmitterMeta; round: TransmitterBuildsRound; onBack: () => void }) {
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
    const made = round.phase.made
    setTransmitterBuildsRound(wallet.id, { ...round, phase: { name: 'sending', made, ready } })
    const result = await sendReady({ ...wallet, address: round.address }, ready, { prompts, queryClient })
    // Re-read the store fresh rather than trusting this closure's own `round`, and bail if the
    // lock closed meanwhile — the same guard every write in this story's own stores carries.
    const current = transmitterBuildsRoundOf(wallet.id)
    if (!current || current.address !== round.address || !(wallet.lockId in useAppStore.getState().openLocks)) return
    if (result.kind === 'refused') {
      // A refused Send (never reached in practice here: Send re-checks what step 4 already
      // checked) stays on the ready view; nothing to persist differently. Mirrors
      // `TransmitScreen.tsx`'s own `Step5Send` idiom for the Offline-builds route.
      setTransmitterBuildsRound(wallet.id, { ...current, phase: { name: 'ready', made, ready } })
      return
    }
    setTransmitterBuildsRound(wallet.id, { ...current, phase: { name: 'result', made, result } })
  }

  if (round.phase.name === 'result') {
    return (
      <StepPage now={5} total={TRANSMITTER_BUILDS_TRANSMITTER_STEPS.length} title={STEP_WORDS_BY_ID.get(5)!}>
        <ResultView result={round.phase.result} headingRef={headingRef} />
      </StepPage>
    )
  }
  const ready = round.phase.name === 'ready' || round.phase.name === 'sending' ? round.phase.ready : null
  if (!ready) return null
  return (
    <StepPage now={5} total={TRANSMITTER_BUILDS_TRANSMITTER_STEPS.length} title={STEP_WORDS_BY_ID.get(5)!}>
      <ReadyView
        ready={ready}
        network={wallet.network}
        node={wallet.node}
        sending={round.phase.name === 'sending'}
        headingRef={headingRef}
        headingId="tx-ready"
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

/** The Unsigned plate: P-33 heads it (no title is approved), the code on this Wallet's Network, then what was made and checked. */
function UnsignedPlate({ made, wallet, headingRef }: { made: Made; wallet: TransmitterMeta; headingRef?: HeadingRef }) {
  const label = NETWORKS[wallet.network].label
  const { checks, tx } = made
  return (
    <HandoffPlate heading={W.UNSIGNED_LINE} payload={PAYLOAD_NAMES.u} headingRef={headingRef} network={wallet.network} text={made.text} rawText={made.rawText}>
      <dl className="grid min-w-0 gap-2">
        {Object.entries(tx).map(([name, value]) => (
          <div key={name} className="grid min-w-0 gap-0.5">
            <dt className="panel-legend [overflow-wrap:anywhere]">{name}</dt>
            <dd className="font-data text-[0.8125rem] leading-relaxed tracking-tight [overflow-wrap:anywhere]">{fieldValue(name, value, tx.TransactionType)}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="unsigned-checked" className="flex min-w-0 flex-col gap-2">
        <h3 id="unsigned-checked" className="panel-legend">
          {fill(W.CHECKED_ON, label)}
        </h3>
        <dl className="grid min-w-0 gap-1 text-sm">
          {(checks.type === 'payment' || checks.type === 'token-payment') && checks.destinationExists && <CheckRow term={W.FIELD.destination} value={W.CHECK_RESULT.found} />}
          {(checks.type === 'payment' || checks.type === 'token-payment') && checks.tagSupplied && <CheckRow term={W.FIELD.destinationTag} value={W.CHECK_RESULT.supplied} />}
          {(checks.type === 'payment' || checks.type === 'token-payment' || (checks.type === 'trust-line' && checks.spendable)) && (
            <CheckRow term={W.SHIPPED.spendable} value={W.CHECK_RESULT.sufficient} />
          )}
          <CheckRow term={W.FIELD.fee} value={W.CHECK_RESULT.underFeeLimit} />
        </dl>
      </section>
      {checks.type === 'token-payment' && checks.warnings.includes('destination-not-activated') && (
        <SendWarning title={W.SHIPPED_SEND.notActivatedTitle} line={W.SHIPPED_SEND.notActivatedLine} />
      )}
      {checks.type === 'token-payment' && checks.warnings.includes('no-trust-line') && <SendWarning title={W.SHIPPED_SEND.noTrustLineTitle} line={W.SHIPPED_SEND.noTrustLineLine} />}
      {made.keyState !== undefined && <KeyStateRows keyState={made.keyState} />}
      {tx.TransactionType === 'SetRegularKey' && typeof tx.RegularKey === 'string' && <RegularKeyNotes address={tx.RegularKey} />}
      {tx.TransactionType === 'SetRegularKey' && replacesRegularKey(tx.RegularKey as string | undefined, made.keyState) && <KeyWarning words={W.W5_SENTENCE} />}
      {tx.TransactionType === 'AccountSet' && tx.SetFlag === ASF_DISABLE_MASTER && masterOffToBlackHole(made.keyState) && <KeyWarning words={W.W2_SENTENCE} />}
      {tx.TransactionType === 'AccountSet' && tx.SetFlag === ASF_DISABLE_MASTER && <KeyWarning words={W.W4_SENTENCE} />}
    </HandoffPlate>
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

function SendWarning({ title, line }: { title: string; line: string }) {
  return (
    <Alert variant="warning" role="none">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{line}</AlertDescription>
    </Alert>
  )
}

type BuildType = 'payment' | 'trust-line' | 'regular-key' | 'master-key'
const TYPE_WORDS: Record<BuildType, string> = {
  payment: W.PAYMENT,
  'trust-line': W.TRUST_LINE,
  'regular-key': W.REGULAR_KEY_TYPE,
  'master-key': W.MASTER_KEY_TYPE,
}
const TYPES = Object.keys(TYPE_WORDS) as BuildType[]
const typeOf = (b: TransmitterBuild | null): BuildType => (!b ? 'payment' : b.type === 'token-payment' ? 'payment' : b.type)

interface FormProps {
  wallet: TransmitterMeta
  address: string
  busy: boolean
  onMake: (build: TransmitterBuild) => void
}

/**
 * "Type of transaction" over P-62's types. These four hold every write the online app
 * builds (a token is a Payment, as on online Send), so "Other transactions" would open
 * nothing and is not shown (story 9 Design Notes, OS-SM-2).
 */
function BuildForm({ initial, headingRef, ...props }: FormProps & { initial: TransmitterBuild | null; headingRef: HeadingRef }) {
  const [type, setType] = useState<BuildType>(typeOf(initial))
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <fieldset className="grid gap-1.5">
        <legend ref={headingRef as unknown as React.RefObject<HTMLLegendElement | null>} tabIndex={-1} className="panel-legend mb-1">
          {W.TYPE_OF_TRANSACTION}
        </legend>
        {TYPES.map((t) => (
          <label key={t} className="flex items-center gap-2 text-sm">
            <Radio name="tx-type" value={t} checked={type === t} onChange={() => setType(t)} />
            {TYPE_WORDS[t]}
          </label>
        ))}
      </fieldset>
      {type === 'payment' && <PaymentForm {...props} initial={initial?.type === 'payment' || initial?.type === 'token-payment' ? initial : undefined} />}
      {type === 'trust-line' && <TrustLineForm {...props} initial={initial?.type === 'trust-line' ? initial : undefined} />}
      {(type === 'regular-key' || type === 'master-key') && <KeyForm {...props} type={type} initial={initial?.type === type ? initial : undefined} />}
    </div>
  )
}

function MakeKey({ disabled, busy, onMake }: { disabled: boolean; busy: boolean; onMake: () => void }) {
  return (
    <Button type="button" className="w-fit" disabled={disabled || busy} onClick={onMake}>
      {W.MAKE_THE_UNSIGNED}
    </Button>
  )
}

/**
 * Payment: online Send's fields and reads for the Synced address (asset, destination with
 * its live check, tag, amount, Network fee, Spendable) and its funds check. The pre-flight
 * runs again on fresh reads when the Unsigned Transaction is made.
 */
function PaymentForm({ wallet, address, busy, onMake, initial }: FormProps & { initial?: Extract<TransmitterBuild, { type: 'payment' | 'token-payment' }> }) {
  const { network, node } = wallet
  const [destination, setDestination] = useState(initial?.destination ?? '')
  const [destTag, setDestTag] = useState(initial?.destinationTag !== undefined ? String(initial.destinationTag) : '')
  const [asset, setAsset] = useState(initial?.type === 'token-payment' ? tokenAssetKey({ currency: initial.currency, account: initial.issuer }) : 'XRP')
  const [amount, setAmount] = useState(initial ? (initial.type === 'payment' ? dropsToXrpString(initial.amountDrops) : initial.value) : '')
  const spendable = useSpendableBalance(network, address, node)
  const spendableState = spendableReadState(spendable)
  const fee = useRecommendedFee(network, node)
  const feeState = readStateOf(fee)
  const trustLines = useTrustLines(network, address, node)
  const trustLinesState = readStateOf(trustLines)
  const destCheck = useDestinationCheck(network, destination, asset, node)
  const destInfo = destCheck.info
  const heldTokens = heldTokenLines(trustLinesState)
  const selectedLine = selectedTokenLine(trustLinesState, asset)
  const isSelfSend = destination === address
  const amountValidation = validateAmountString(amount, asset === 'XRP' ? 'xrp' : 'issued')
  const tagValue = destTag ? Number(destTag) : undefined
  const tagValid = tagValue === undefined || (Number.isInteger(tagValue) && tagValue >= 0 && tagValue <= MAX_DESTINATION_TAG)
  const funds = checkFunds({ amount, amountValid: amountValidation.valid, asset, spendable: spendableState, fee: feeState, trustLines: trustLinesState })
  const canMake =
    destCheck.destinationValid && !isSelfSend && amountValidation.valid && !funds && tagValid && destCheck.ok && (!destInfo?.requireDestTag || destTag.length > 0)
  const tagLabel = destCheck.ok
    ? destInfo?.requireDestTag
      ? W.SHIPPED.tagRequired
      : W.SHIPPED_SEND.tagOptional
    : destCheck.destinationValid
      ? W.SHIPPED.destinationTagUnknown
      : W.SHIPPED_SEND.tagOptional

  function onMakeClick() {
    const tag = tagValue !== undefined ? { destinationTag: tagValue } : {}
    if (asset === 'XRP') return onMake({ type: 'payment', destination, amountDrops: xrpToDropsString(amount), ...tag })
    const [currency, issuer] = asset.split('|')
    onMake({ type: 'token-payment', destination, currency, issuer, value: amount, ...tag })
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="tx-dest">{W.SHIPPED.destinationAddress}</Label>
        <Input
          id="tx-dest"
          value={destination}
          onChange={(e) => setDestination(e.target.value.trim())}
          placeholder="r..."
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={destination.length > 0 && !destCheck.destinationValid}
          aria-describedby={destination.length > 0 && !destCheck.destinationValid ? 'tx-dest-error' : undefined}
        />
        {destination.length > 0 && !destCheck.destinationValid && (
          <p id="tx-dest-error" className="text-sm text-text-destructive">
            {W.SHIPPED.invalidAddress}
          </p>
        )}
        {isSelfSend && <p className="text-sm text-text-destructive">{W.SHIPPED.selfSend}</p>}
        {(destCheck.pending || destCheck.query.isFetching) && <p className="text-xs text-muted-foreground">{W.SHIPPED_SEND.checkingDestination}</p>}
      </div>
      {/* A failed or aged-out check is said, never a silently held key (online Send's words). */}
      {destCheck.query.isError && (
        <QueryErrorState title={W.SHIPPED_SEND.destFailedTitle} description={W.SHIPPED_SEND.destFailedLine} onRetry={() => destCheck.query.refetch()} />
      )}
      {destCheck.stale && (
        <Alert variant="warning">
          <AlertTitle>{W.SHIPPED_SEND.destStaleTitle}</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-2">
            <span>{fill(W.SHIPPED_SEND.destStaleLine, Math.round(DESTINATION_CHECK_FRESHNESS_MS / 1000))}</span>
            <Button size="sm" variant="outline" onClick={() => void destCheck.query.refetch()}>
              {W.SHIPPED_SEND.checkAgain}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {destCheck.ok && destInfo && !destInfo.exists && <SendWarning title={W.SHIPPED_SEND.notActivatedTitle} line={W.SHIPPED_SEND.notActivatedLine} />}
      {destCheck.ok && destInfo?.hasTrustLine === false && <SendWarning title={W.SHIPPED_SEND.noTrustLineTitle} line={W.SHIPPED_SEND.noTrustLineLine} />}
      <div className="grid gap-1.5">
        <Label htmlFor="tx-dtag">{tagLabel}</Label>
        <Input
          id="tx-dtag"
          inputMode="numeric"
          value={destTag}
          onChange={(e) => setDestTag(e.target.value.replace(/\D/g, ''))}
          aria-invalid={!tagValid}
          aria-describedby={!tagValid ? 'tx-dtag-error' : undefined}
        />
        {!tagValid && (
          <p id="tx-dtag-error" className="text-sm text-text-destructive">
            A destination tag must be between 0 and {MAX_DESTINATION_TAG}.
          </p>
        )}
      </div>
      {/* min-w-0: the trigger does not wrap, so at 320px with 200% text it would widen the column. */}
      <div className="grid min-w-0 gap-1.5">
        <Label>{W.SHIPPED_SEND.asset}</Label>
        <Select
          value={asset}
          onValueChange={(next) => {
            if (next !== asset) setAmount('')
            setAsset(next)
          }}
        >
          <SelectTrigger className="min-w-0">
            <SelectValue>{asset !== 'XRP' && !selectedLine ? displayCurrencyCode(asset.split('|')[0]) : undefined}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="XRP">{W.SHIPPED_SEND.xrp}</SelectItem>
            {heldTokens.map((l) => (
              <SelectItem key={`${l.account}-${l.currency}`} value={tokenAssetKey(l)}>
                {displayCurrencyCode(l.currency)} (balance {l.balance})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {/* Where the token list would be: a failed read is never an XRP-only list. */}
      {trustLinesState.status === 'failed' && (
        <QueryErrorState title={W.SHIPPED_SEND.linesFailedTitle} description={W.SHIPPED_SEND.linesFailedLine} onRetry={() => trustLines.refetch()} />
      )}
      <AmountInput
        id="tx-amount"
        label={W.SHIPPED.amount}
        value={amount}
        onChange={setAmount}
        kind={asset === 'XRP' ? 'xrp' : 'issued'}
        suffix={asset === 'XRP' ? 'XRP' : displayCurrencyCode(asset.split('|')[0])}
        error={amount.length > 0 ? (amountValidation.error ?? (funds?.pending ? undefined : funds?.reason)) : undefined}
        pending={amount.length > 0 && !amountValidation.error && funds?.pending ? funds.reason : undefined}
      />
      <dl className="panel-well flex flex-wrap gap-x-8 gap-y-2 rounded-md px-3 py-2.5">
        <div>
          <dt className="panel-legend text-readout-muted">{W.SHIPPED.networkFee}</dt>
          <ReadingValue state={feeState} format={formatXrp} />
        </div>
        {asset === 'XRP' && (
          <div>
            <dt className="panel-legend text-readout-muted">{W.SHIPPED.spendable}</dt>
            <ReadingValue state={spendableState.status === 'ok' ? spendableState : { status: 'failed' }} format={formatXrp} />
          </div>
        )}
      </dl>
      {feeState.status === 'failed' && <QueryErrorState title={W.SHIPPED_SEND.feeFailedTitle} description={W.SHIPPED_SEND.feeFailedLine} onRetry={() => fee.refetch()} />}
      <MakeKey disabled={!canMake} busy={busy} onMake={onMakeClick} />
    </div>
  )
}

type TrustAction = 'add' | 'edit' | 'close'

/** Trust line: the online trust-line screen's actions and fields, with the Synced address's lines, Owner reserve and Network fee read live. */
function TrustLineForm({ wallet, address, busy, onMake, initial }: FormProps & { initial?: Extract<TransmitterBuild, { type: 'trust-line' }> }) {
  const { network, node } = wallet
  const [action, setAction] = useState<TrustAction>(initial?.limit === '0' ? 'close' : 'add')
  const [issuer, setIssuer] = useState(initial?.issuer ?? '')
  const [currency, setCurrency] = useState(initial?.currency ?? '')
  const [limit, setLimit] = useState(initial && initial.limit !== '0' ? initial.limit : '1000000000')
  const lines = useTrustLines(network, address, node)
  const reserves = useServerReserves(network, node)
  const fee = useRecommendedFee(network, node)
  const issuerValid = isValidClassicAddress(issuer)
  const codeValid = isCurrencyCode(currency)
  const canonical = action === 'close' ? '0' : canonicalLimit(limit)
  const limitValid = canonical !== null && (action === 'close' || canonical !== '0')
  const K = W.SHIPPED_KEYS
  const ownerReserve = readStateOf(reserves.isError ? { isError: true } : { data: reserves.data?.ownerReserveDrops })
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section aria-label={K.trustLines} className="flex min-w-0 flex-col gap-2">
        <h3 className="panel-legend">{K.trustLines}</h3>
        {lines.isError ? (
          <QueryErrorState
            title="Token balances unavailable"
            description="The trust lines for this account could not be read from the ledger, so the app cannot say which tokens it holds."
            onRetry={() => lines.refetch()}
          />
        ) : lines.data && lines.data.length === 0 ? (
          <p className="text-sm">{NONE}</p>
        ) : (
          lines.data?.map((l) => <TrustLineRow key={`${l.account}-${l.currency}`} line={l} />)
        )}
      </section>
      <fieldset className="grid gap-1.5">
        <legend className="panel-legend mb-1">{W.TRUST_LINE}</legend>
        {(['add', 'edit', 'close'] as const).map((a) => (
          <label key={a} className="flex items-center gap-2 text-sm">
            <Radio name="tx-trust" checked={action === a} onChange={() => setAction(a)} />
            {a === 'add' ? K.addTrustLine : a === 'edit' ? K.editTrustLineLimit : K.closeTrustLine}
          </label>
        ))}
      </fieldset>
      {action === 'add' && <p className="text-sm">{K.addLine}</p>}
      <div className="grid gap-1.5">
        <Label htmlFor="tx-issuer">{K.issuerAddress}</Label>
        <Input
          id="tx-issuer"
          value={issuer}
          onChange={(e) => setIssuer(e.target.value.trim())}
          placeholder="r..."
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={issuer.length > 0 && !issuerValid}
          aria-describedby={issuer.length > 0 && !issuerValid ? 'tx-issuer-error' : undefined}
        />
        {issuer.length > 0 && !issuerValid && (
          <p id="tx-issuer-error" className="text-sm text-text-destructive">
            {W.SHIPPED.invalidAddress}
          </p>
        )}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="tx-currency">{K.currencyCode}</Label>
        <Input
          id="tx-currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value.trim())}
          placeholder="USD"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={currency.length > 0 && !codeValid}
          aria-describedby={currency.length > 0 && !codeValid ? 'tx-currency-error' : undefined}
        />
        {currency.length > 0 && !codeValid && (
          <p id="tx-currency-error" className="text-sm text-text-destructive">
            {K.currencyError}
          </p>
        )}
      </div>
      {action !== 'close' && (
        <div className="grid gap-1.5">
          <Label htmlFor="tx-limit">{action === 'add' ? K.trustLimit : K.newLimit}</Label>
          <Input id="tx-limit" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value.trim())} aria-invalid={limit.length > 0 && !limitValid} />
        </div>
      )}
      <dl className="panel-well flex flex-wrap gap-x-8 gap-y-2 rounded-md px-3 py-2.5">
        {action === 'add' && (
          <div>
            <dt className="panel-legend text-readout-muted">{K.ownerReserve}</dt>
            <ReadingValue state={ownerReserve} format={formatXrp} />
          </div>
        )}
        <div>
          <dt className="panel-legend text-readout-muted">{W.SHIPPED.networkFee}</dt>
          <ReadingValue state={readStateOf(fee)} format={formatXrp} />
        </div>
      </dl>
      <MakeKey
        disabled={!(issuerValid && codeValid && limitValid)}
        busy={busy}
        onMake={() => canonical !== null && onMake({ type: 'trust-line', currency, issuer, limit: canonical })}
      />
    </div>
  )
}

/**
 * Regular Key or Master key (P-47, P-48's line): the Account's key state read live (P-29
 * on a failed read), W5 when a set Regular Key is replaced, and before the master key goes
 * off "Test the Regular Key" (P-50: it points elsewhere) and W4's sentence. Warnings only:
 * the app refuses no key action (SPEC "Trust the user").
 */
function KeyForm({ wallet, address, busy, onMake, type, initial }: FormProps & { type: 'regular-key' | 'master-key'; initial?: TransmitterBuild }) {
  const { network, node } = wallet
  const account = useAccountState(network, address, node)
  const signers = useSignerList(network, address, node)
  const [remove, setRemove] = useState(initial?.type === 'regular-key' ? initial.regularKey === null : false)
  const [key, setKey] = useState(initial?.type === 'regular-key' ? (initial.regularKey ?? '') : '')
  const [enable, setEnable] = useState(initial?.type === 'master-key' ? initial.enable : false)
  const [testShown, setTestShown] = useState(false)
  const [phrase, setPhrase] = useState('')
  const valid = isValidClassicAddress(key)
  const state = account.isError ? null : account.data
  // While a read is in flight nothing is claimed: no rows until both have answered (a pending read is not a failed one).
  const signersSettled = signers.isError || signers.data !== undefined
  const keyState: KeyState | null = account.isError
    ? 'unknown'
    : state?.exists && signersSettled
      ? {
          regular_key: state.regularKey ?? null,
          master_key: state.disableMasterKey ? 'off' : 'on',
          signer_list: signers.isError ? 'unknown' : (signers.data ?? null),
        }
      : null
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-sm">{W.KEY_CHANGE_UNSIGNED}</p>
      {keyState !== null && <KeyStateRows keyState={keyState} />}
      {type === 'regular-key' ? (
        <>
          <fieldset className="grid gap-1.5">
            <legend className="panel-legend mb-1">{W.REGULAR_KEY_TYPE}</legend>
            <label className="flex items-center gap-2 text-sm">
              <Radio name="tx-regular" checked={!remove} onChange={() => setRemove(false)} />
              {W.SET_A_REGULAR_KEY}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Radio name="tx-regular" checked={remove} onChange={() => setRemove(true)} />
              {W.REMOVE_THE_REGULAR_KEY}
            </label>
          </fieldset>
          {!remove && (
            <div className="grid gap-1.5">
              <Label htmlFor="tx-regular-key">{W.SHIPPED_KEYS.regularKeyAddress}</Label>
              <Input
                id="tx-regular-key"
                value={key}
                onChange={(e) => setKey(e.target.value.trim())}
                placeholder="r..."
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={key.length > 0 && !valid}
                aria-describedby={key.length > 0 && !valid ? 'tx-regular-key-error' : undefined}
              />
              {key.length > 0 && !valid && (
                <p id="tx-regular-key-error" className="text-sm text-text-destructive">
                  {W.SHIPPED.invalidAddress}
                </p>
              )}
            </div>
          )}
          {/* Story 11: P-30 or W1 and W2 under the address; W5 also when the set key is removed. */}
          {!remove && valid && <RegularKeyNotes address={key} />}
          {(remove || valid) && replacesRegularKey(remove ? null : key, keyState) && <KeyWarning words={W.W5_SENTENCE} />}
          {/* Owner 2026-11-15: a black-hole key while the master key is known off and no signer list is irreversible-class: on Mainnet the typed phrase holds the Make key. */}
          {!remove && valid && network === 'mainnet' && blackHoleLockout(key, keyState) && (
            <div className="grid gap-1.5">
              <Label htmlFor="tx-lockout-phrase">{W.SHIPPED_KEYS.offPhraseLabel}</Label>
              <Input id="tx-lockout-phrase" value={phrase} onChange={(e) => setPhrase(e.target.value)} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            </div>
          )}
          <MakeKey
            disabled={(!remove && !valid) || (!remove && network === 'mainnet' && blackHoleLockout(key, keyState) && phrase.trim().replace(/\s+/g, ' ').toLowerCase() !== W.SHIPPED_KEYS.offPhrase)}
            busy={busy}
            onMake={() => onMake({ type: 'regular-key', regularKey: remove ? null : key })}
          />
        </>
      ) : (
        <>
          <fieldset className="grid gap-1.5">
            <legend className="panel-legend mb-1">{W.MASTER_KEY_TYPE}</legend>
            <label className="flex items-center gap-2 text-sm">
              <Radio name="tx-master" checked={!enable} onChange={() => setEnable(false)} />
              {W.TURN_OFF_THE_MASTER_KEY}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Radio name="tx-master" checked={enable} onChange={() => setEnable(true)} />
              {W.TURN_ON_THE_MASTER_KEY}
            </label>
          </fieldset>
          {!enable && (
            <div className="flex min-w-0 flex-col items-start gap-2">
              <Button type="button" variant="outline" size="sm" aria-expanded={testShown} onClick={() => setTestShown(true)}>
                {W.TEST_THE_REGULAR_KEY}
              </Button>
              <p role="status" className="text-sm">
                {testShown ? W.TEST_ELSEWHERE : ''}
              </p>
              {masterOffToBlackHole(keyState) && <KeyWarning words={W.W2_SENTENCE} />}
              <KeyWarning words={W.W4_SENTENCE} />
            </div>
          )}
          <MakeKey disabled={false} busy={busy} onMake={() => onMake({ type: 'master-key', enable })} />
        </>
      )}
    </div>
  )
}
