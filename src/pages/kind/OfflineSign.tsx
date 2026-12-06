import { RegularKeyNotes } from '@/components/wallet/KeyWarnings'
import { useEffect, useRef, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { QrScanner } from '@/components/wallet/QrScanner'
import { HandoffPlate } from '@/components/wallet/HandoffPlate'
import { KeyWarning } from '@/components/wallet/KeyStateRows'
import { EarlierSigningRecord } from '@/components/wallet/EarlierSigningRecord'
import { WRAPPING_KEYS } from '@/components/wallet/wrapping-keys'
import { useSignedList } from '@/hooks/useSignedList'
import { usePrompts } from '@/hooks/usePrompts'
import { useWakeLock } from '@/hooks/useWakeLock'
import { ledgerSeenOf, noteLedgerSeen, noteSigned, SigningCheckError, type KeyWalletMeta } from '@/lib/crypto/keystore'
import { ledgerJumpWarning } from '@/lib/offline-round'
import { judgeUnsigned, recordOfJudged, signJudged, windowOf, type FieldRow, type JudgedUnsigned, type SignedUnsigned } from '@/lib/unsigned-judge'
import { latestSameBuild } from '@/lib/signed-list'
import { ASF_DISABLE_MASTER } from '@/lib/qr-codec'
import { fieldValue } from '@/lib/tx-fields'
import { groupsOf } from '@/lib/group-in-chunks'
import * as W from '@/lib/offline-round-words'
import { SIGN_KEY, fill } from '@/lib/transmit-words'
import { NONE } from '@/lib/transmitter-words'
import { OFFLINE_SCREENS } from '@/lib/wallet-kind-words'
import { useAppStore, useWalletOpenKey } from '@/store/app-store'
import { NETWORKS } from '@/lib/xrpl/networks'
import { KindScreenPlate } from './KindScreenPlate'
import { BackToSteps, StepPage, WaitStepPage } from '@/components/wallet/StepPage'
import { StepTable } from '@/components/wallet/StepTable'
import { TRANSMITTER_BUILDS_OFFLINE_STEPS } from '@/lib/round-steps'
import { clearRoundFocus, setRoundFocus } from '@/store/round-focus'
import { SCAN_COMPLETE } from '@/lib/animated-qr-words'
import {
  clearOfflineSignRound,
  offlineSignRoundOf,
  setOfflineSignRound,
  type OfflineSignRound,
} from '@/lib/offline-sign-round'
import { useOfflineSignRound } from '@/hooks/useOfflineSignRound'

/** The round guide's step words (P-68/P-87), by id, for this route's 5 steps on the offline wallet
 * (`round-steps.ts`'s `TRANSMITTER_BUILDS_OFFLINE_STEPS`). */
const STEP_WORDS_BY_ID = new Map(TRANSMITTER_BUILDS_OFFLINE_STEPS.map((r) => [r.id, r.words]))
/** How long a successful read's P-65 announcement stays on screen before the round is created and
 * the progress page replaces it (round-guide.md "Moving between pages"). */
const READ_DWELL_MS = 900

/** The pre-round state: no Unsigned Transaction read yet (`'scanning'`), or a passing read's own
 * P-65 dwell is playing on this same screen before the round is created (`'dwelling'`). Everything
 * past that — the review, the signed QR, the last step — lives in `offline-sign-round.ts` instead,
 * which survives this screen unmounting (a tab switch, "Back to Wallet"). */
type State = { kind: 'scanning'; refusal?: string; notSigned?: boolean } | { kind: 'dwelling' }

/**
 * The Offline Wallet's Sign screen (P-3; OS-FR-18, EXPERIENCE "Transmitter-builds
 * round", round-guide.md, story 18): it scans an Unsigned Transaction from the
 * Synced Transmitter, refuses in P-16/P-17 under the scanner what it cannot show
 * in words or must not sign, shows every field and flag with the Network in large
 * type, the window and the cautions, signs exactly what it showed, records the
 * signing in the signed list and shows the signed QR, then the last step's own
 * summary and result keys. It reads nothing from the ledger.
 *
 * The round now survives leaving the screen: it is erased only by a lock (wired
 * into `useClearCacheOnLock.ts`), the terminal keys named below (Do not sign, or
 * either last-step result key), or a Signs-for change (`teardown.ts`
 * `forgetSignsFor`). A tab switch or "Back to Wallet" leaves it untouched.
 */
export function OfflineSign({ wallet, onBack }: { wallet: KeyWalletMeta; onBack: () => void }) {
  const [state, setState] = useState<State>({ kind: 'scanning' })
  const round = useOfflineSignRound(wallet.id)
  const scannerRef = useRef<HTMLDivElement | null>(null)
  const open = useAppStore((s) => wallet.lockId in s.openLocks)
  const generation = useRef(0)
  // The dwell's own timer outlives a user who leaves this screen before it fires (a tab switch,
  // which unmounts this component while pre-round): guarded so it never creates a round once this
  // screen is no longer mounted, same pattern as every other round-step dwell in this story.
  const mountedRef = useRef(true)
  const dwellTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** A dwell is pending: a second payload read must be ignored (the round has not been created
   * yet, so the ordinary `state.kind !== 'scanning'` guard does not stop it on its own). Claimed
   * the instant a read passes judgement, before the `ledgerSeenOf` await, so a second scan arriving
   * during that await is ignored too. */
  const dwellPendingRef = useRef(false)
  useWakeLock(round !== null)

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

  // A lock drops the pre-round scan state (the round itself is erased by useClearCacheOnLock):
  // a same-component state adjustment during render, and a new generation so a signing or a read
  // that settles after the lock shows nothing.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) setState({ kind: 'scanning' })
  }
  useEffect(() => {
    if (!open) {
      generation.current += 1
      dwellPendingRef.current = false
    }
  }, [open])

  // A new pre-round state takes focus on the scanner when it carries a refusal (EXPERIENCE
  // "Focus"); once a round exists, StepPage's own heading-focus effect is the only one acting.
  useEffect(() => {
    if (round) return
    if (state.kind === 'scanning' && state.refusal) scannerRef.current?.querySelector<HTMLElement>('button, textarea')?.focus()
  }, [state, round])

  async function onPayload(text: string) {
    if (round || state.kind !== 'scanning' || dwellPendingRef.current) return
    const judged = judgeUnsigned(text, wallet)
    if (!judged.ok) return setState({ kind: 'scanning', refusal: judged.reason })
    dwellPendingRef.current = true
    const mine = generation.current
    let seen: { index: number; at: number } | null = null
    try {
      seen = await ledgerSeenOf(wallet.id)
    } catch {
      // A failed read compares with the Network's floor, never skips the check (round two).
    }
    if (generation.current !== mine) {
      dwellPendingRef.current = false
      return
    }
    const now = Date.now()
    // The same highest-seen check as the other route, from the envelope's index (P-14), and the
    // window against this device's own estimate of the current ledger (P-13, P-15). No index
    // named at all (story 15): nothing to compare against, so P-14 is skipped, never relaxed.
    const warning = judged.ledgerIndex === null ? null : ledgerJumpWarning(judged.ledgerIndex, seen, now, wallet.network)
    const window = windowOf(judged, seen, now, wallet.network)
    setState({ kind: 'dwelling' })
    dwellTimerRef.current = setTimeout(() => {
      dwellTimerRef.current = null
      dwellPendingRef.current = false
      if (!mountedRef.current) return
      // Every round-creating write checks the lock is still open immediately before it writes —
      // and, since a lock-then-unlock cycle can both happen inside this dwell window (trivial on
      // a "no authentication" wallet), the generation check too: a re-opened lock is a NEW
      // generation, and this dwell's own judged/warning/window are from before it, so they must
      // not become a round under the new generation.
      if (generation.current !== mine || !(wallet.lockId in useAppStore.getState().openLocks)) return
      setOfflineSignRound(wallet.id, { lockId: wallet.lockId, now: 2, phase: { name: 'review', judged, warning, window } })
    }, READ_DWELL_MS)
  }

  if (round) {
    return (
      <RoundView
        wallet={wallet}
        round={round}
        onBack={onBack}
        generation={generation}
        onDeclined={() => setState({ kind: 'scanning', notSigned: true })}
        onEnded={() => setState({ kind: 'scanning' })}
      />
    )
  }

  return (
    <KindScreenPlate title={OFFLINE_SCREENS.signFromTransmitter.title}>
      <div className={`flex min-w-0 flex-col gap-3 ${WRAPPING_KEYS}`}>
        <p className="text-sm">{W.SCAN_LINE.offlineSign}</p>
        <div ref={scannerRef}>
          <QrScanner onPayload={(t) => void onPayload(t)} label="a code" />
        </div>
        <div role="status">{state.kind === 'dwelling' && <p className="text-sm">{SCAN_COMPLETE}</p>}</div>
        <div role="alert">
          {state.kind === 'scanning' && state.refusal && (
            <div className="flex flex-col gap-1 text-sm text-text-destructive">
              <p>{W.NOT_SIGNED}</p>
              <p className="[overflow-wrap:anywhere]">{state.refusal}</p>
            </div>
          )}
        </div>
        <div role="status" className="text-sm">
          {state.kind === 'scanning' && state.notSigned && W.NOT_SIGNED}
        </div>
      </div>
    </KindScreenPlate>
  )
}

type Page = { kind: 'progress' } | { kind: 'step'; id: number } | { kind: 'wait'; id: number }

/**
 * The round guide's own view (round-guide.md, story 18): focus mode, the progress page, the 5
 * step/question pages. Opens on the progress page on an ordinary mount (round-guide.md's Story 18
 * browser check: "the table shows 5 rows, with row 1 Done and row 2 … Now") — unlike
 * `OfflineNewTransaction.tsx`'s own "leave the Build review" exception, there is no direct-open
 * case here, and no lazy-init-to-outcome exception either: this route's round never reaches a
 * terminal phase that persists in the store (the last step's own keys clear the round immediately).
 */
function RoundView({
  wallet,
  round,
  onBack,
  generation,
  onDeclined,
  onEnded,
}: {
  wallet: KeyWalletMeta
  round: OfflineSignRound
  onBack: () => void
  generation: React.RefObject<number>
  onDeclined: () => void
  onEnded: () => void
}) {
  const [page, setPage] = useState<Page>({ kind: 'progress' })
  const onBackRef = useRef(onBack)
  useEffect(() => {
    onBackRef.current = onBack
  })

  useEffect(() => {
    setRoundFocus({ onBack: () => onBackRef.current() })
    return () => clearRoundFocus()
  }, [])

  const openProgress = () => setPage({ kind: 'progress' })

  function onPressRow(id: number) {
    const row = TRANSMITTER_BUILDS_OFFLINE_STEPS.find((r) => r.id === id)
    setPage(row?.kind === 'wait' ? { kind: 'wait', id } : { kind: 'step', id })
  }

  return (
    <div className={`flex min-w-0 flex-col gap-3 ${WRAPPING_KEYS}`}>
      {page.kind === 'progress' ? (
        <StepTable pageTitle={OFFLINE_SCREENS.signFromTransmitter.title} table={TRANSMITTER_BUILDS_OFFLINE_STEPS} now={round.now} onPressRow={onPressRow} />
      ) : page.kind === 'wait' ? (
        <WaitStepPage
          now={4}
          total={TRANSMITTER_BUILDS_OFFLINE_STEPS.length}
          title={STEP_WORDS_BY_ID.get(4)!}
          question={W.WAIT_QUESTION.forResult}
          onYes={() => {
            setOfflineSignRound(wallet.id, { ...round, now: Math.max(round.now, 5) })
            openProgress()
          }}
          onNo={openProgress}
        />
      ) : page.id === 2 ? (
        <Step2Sign wallet={wallet} round={round} generation={generation} onSigned={() => setPage({ kind: 'step', id: 3 })} onBack={openProgress} onDeclined={onDeclined} />
      ) : page.id === 3 ? (
        <Step3Signed wallet={wallet} round={round} onBack={openProgress} />
      ) : (
        <Step5Record wallet={wallet} round={round} onEnded={onEnded} onBack={openProgress} />
      )}
    </div>
  )
}

/** Step 2's own page: the signing review (Sign / Do not sign), not a "Show" step — its own "Back
 * to the steps" never advances `now` (only Sign does, which opens step 3's own page directly). */
function Step2Sign({
  wallet,
  round,
  generation,
  onSigned,
  onBack,
  onDeclined,
}: {
  wallet: KeyWalletMeta
  round: OfflineSignRound
  generation: React.RefObject<number>
  onSigned: () => void
  onBack: () => void
  onDeclined: () => void
}) {
  // A signature (or a lock) can move `phase` to 'signed' one tick before `page` itself moves off
  // step 2 (`onSigned`/a remount is what moves it): render nothing for that one transient tick,
  // the same precedent `OfflineNewTransaction.tsx`'s own `Step5Sign` already established.
  if (round.phase.name !== 'review') return null
  const { judged, warning, window } = round.phase
  return (
    <StepPage now={2} total={TRANSMITTER_BUILDS_OFFLINE_STEPS.length} title={STEP_WORDS_BY_ID.get(2)!}>
      <SigningReview
        wallet={wallet}
        judged={judged}
        warning={warning}
        window={window}
        generation={generation}
        onDecline={() => {
          // EXPERIENCE.md's own "Transmitter-builds round" state table: "Do not sign … P-34, back
          // to the Sign screen" — it ends the round, it does not merely reset a step.
          clearOfflineSignRound(wallet.id)
          onDeclined()
        }}
        onSigned={(signed) => {
          setOfflineSignRound(wallet.id, { lockId: round.lockId, now: Math.max(round.now, 3), phase: { name: 'signed', judged, signed, window: window.ledgers } })
          onSigned()
        }}
      />
      <BackToSteps onBack={onBack} apart />
    </StepPage>
  )
}

/** Step 3's own page: the Signed hand-off plate only. A "Show" step — its own "Back to the steps"
 * advances `now` to 4, and this row stays pressable for the rest of the round. */
function Step3Signed({ wallet, round, onBack }: { wallet: KeyWalletMeta; round: OfflineSignRound; onBack: () => void }) {
  if (round.phase.name !== 'signed') return null
  const { signed, window } = round.phase
  const time = new Date(signed.signedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return (
    <StepPage now={3} total={TRANSMITTER_BUILDS_OFFLINE_STEPS.length} title={STEP_WORDS_BY_ID.get(3)!}>
      {/* No Send key anywhere (OS-FR-11): the last screen on this phone is the signed QR. */}
      <HandoffPlate
        heading={W.SIGNED_TRANSACTION_TITLE}
        network={wallet.network}
        text={signed.text}
        rawText={signed.rawText}
        signed={{ hash: signed.hash, lastLedgerSequence: signed.lastLedgerSequence }}
        lines={
          <>
            <p className="text-sm">{W.SIGNED_NOT_SENT}</p>
            <p className="text-sm">{fill(W.SIGNED_VALID_UNTIL, signed.lastLedgerSequence, W.windowMinutes(window), time)}</p>
          </>
        }
      />
      <BackToSteps
        onBack={() => {
          setOfflineSignRound(wallet.id, { ...round, now: Math.max(round.now, 4) })
          onBack()
        }}
      />
    </StepPage>
  )
}

/**
 * Step 5's own page: the summary with the hash (round-guide.md "Last step: Record the result.",
 * "The Transmitter starts (offline step 5)"). No P-18 plate, no P-61 and no retry key — both result
 * keys end the round with no question. A Payment build also shows Amount/Destination/
 * DestinationTag; a non-Payment build falls back to the same judged field rows shown on step 2's
 * own signing review.
 */
function Step5Record({ wallet, round, onEnded, onBack }: { wallet: KeyWalletMeta; round: OfflineSignRound; onEnded: () => void; onBack: () => void }) {
  if (round.phase.name !== 'signed') return null
  const { judged, signed } = round.phase
  const tx = judged.tx as unknown as Record<string, unknown>
  const isPayment = tx.TransactionType === 'Payment'
  const destination = isPayment ? (tx.Destination as string) : undefined
  const destinationTag = isPayment ? (tx.DestinationTag as number | undefined) : undefined

  function end() {
    clearOfflineSignRound(wallet.id)
    onEnded()
  }

  return (
    <StepPage now={5} total={TRANSMITTER_BUILDS_OFFLINE_STEPS.length} title={STEP_WORDS_BY_ID.get(5)!}>
      {isPayment ? (
        <dl className="grid min-w-0 gap-2">
          <div className="grid min-w-0 gap-0.5">
            <dt className="panel-legend">{W.SHIPPED.amount}</dt>
            <dd className="font-data text-[0.8125rem] leading-relaxed tracking-tight">{fieldValue('Amount', tx.Amount)}</dd>
          </div>
          <div className="grid min-w-0 gap-0.5">
            <dt className="panel-legend">{W.FIELD.destination}</dt>
            <dd className="flex min-w-0 flex-wrap gap-x-[0.45em] font-data text-[0.8125rem] leading-relaxed tracking-tight [overflow-wrap:anywhere]">
              {groupsOf(destination ?? '').map((g, i) => (
                <span key={`${i}-${g}`}>{g}</span>
              ))}
            </dd>
          </div>
          <div className="grid min-w-0 gap-0.5">
            <dt className="panel-legend">{W.FIELD.destinationTag}</dt>
            <dd className="font-data text-[0.8125rem] leading-relaxed tracking-tight">{destinationTag !== undefined ? destinationTag : NONE}</dd>
          </div>
        </dl>
      ) : (
        <FieldRows rows={judged.rows} txType={tx.TransactionType as string} />
      )}
      <div className="grid min-w-0 gap-0.5">
        <dt className="panel-legend">{W.RECORD_TERMS.hash}</dt>
        <dd className="flex min-w-0 flex-wrap gap-x-[0.45em] font-data text-[0.8125rem] leading-relaxed tracking-tight [overflow-wrap:anywhere]">
          {groupsOf(signed.hash, 8).map((g, i) => (
            <span key={`${i}-${g}`}>{g}</span>
          ))}
        </dd>
      </div>
      <p className="text-sm">{W.CHECK_THE_HASH_FIRST}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={end}>
          {W.RESULT_KEY.sent}
        </Button>
        <Button type="button" variant="outline" onClick={end}>
          {W.RESULT_KEY.notSent}
        </Button>
      </div>
      <BackToSteps onBack={onBack} apart />
    </StepPage>
  )
}

/**
 * The signing review (EXPERIENCE "Signing review", Transmitter-builds): the well with
 * the Network in large type, P-13 in ledgers and P-51; any Same Build record
 * (P-19); the field list of the transaction that will be signed, a P-53 caution under
 * each risky row, W3 directly above a new Regular Key and P-30 or W1 under it; the
 * signing key; P-15 and P-14 when they apply; W4's sentence and the Mainnet typed
 * phrase for master key off; then Sign and Do not sign. Inside a round view, `StepPage`'s own
 * `<h1>` is the sole focus owner, so the well's own heading no longer takes focus here.
 */
function SigningReview({
  wallet,
  judged,
  warning,
  window,
  generation,
  onDecline,
  onSigned,
}: {
  wallet: KeyWalletMeta
  judged: JudgedUnsigned
  warning: 'lower' | 'too-high' | null
  window: { ledgers: number; longer: boolean }
  generation: React.RefObject<number>
  onDecline: () => void
  onSigned: (signed: SignedUnsigned) => void
}) {
  const prompts = usePrompts()
  const openKey = useWalletOpenKey(wallet.id)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const label = NETWORKS[wallet.network].label
  const tx = judged.tx as unknown as Record<string, unknown>
  const turningOff = tx.TransactionType === 'AccountSet' && tx.SetFlag === ASF_DISABLE_MASTER
  const [phrase, setPhrase] = useState('')
  const held = turningOff && wallet.network === 'mainnet' && phrase.trim().replace(/\s+/g, ' ').toLowerCase() !== W.SHIPPED_KEYS.offPhrase
  const phraseId = `sign-off-phrase-${wallet.id}`
  // Nothing signs without a readable signed list (story 7): Sign only once it was read; P-16 stands alone when it cannot be.
  const listRead = useSignedList(wallet.id).status === 'ok'

  async function sign() {
    if (held) return
    setBusy(true)
    setFailure(null)
    const mine = generation.current
    const stillOpen = () => generation.current === mine && wallet.lockId in useAppStore.getState().openLocks
    // A lock mid-signing must not resurrect an erased round, and nothing else may have changed
    // which review this is (there is no other way to mutate it while `'review'` stands).
    const freshReview = () => {
      const fresh = offlineSignRoundOf(wallet.id)
      return fresh !== null && fresh.phase.name === 'review' && fresh.phase.judged === judged
    }
    try {
      const signed = await signJudged(wallet, judged, { openKey, prompts })
      // A lock during the Signing Check: the signed QR is not shown.
      if (!stillOpen() || !freshReview()) return
      // The signed list first (OS-FR-16): a signing it does not hold is never shown. A failed write drops the blob.
      try {
        await noteSigned(wallet.id, recordOfJudged(judged, signed))
      } catch {
        setFailure(W.NOT_SIGNED)
        setBusy(false)
        return
      }
      if (!stillOpen() || !freshReview()) return
      onSigned(signed)
      // Only an index actually signed with becomes the highest seen (P-14), and never one that
      // tripped "too high": it would make the next correct index read as lower (round two).
      // No index at all (story 15): nothing to record as seen.
      if (warning !== 'too-high' && judged.ledgerIndex !== null) await noteLedgerSeen(wallet.id, judged.ledgerIndex, signed.signedAt).catch(() => {})
    } catch (err) {
      setFailure(err instanceof SigningCheckError ? err.message : W.NOT_SIGNED)
      setBusy(false)
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* The signing-network well: the fixed string, one text node (display only; StepPage's own
          <h1> already took focus on arrival). */}
      <section className="panel-well flex min-w-0 flex-col gap-2 rounded-md px-4 pb-4 pt-3">
        <h2 className="font-data text-[clamp(1.75rem,9vw,3rem)] font-medium leading-[1.02] tracking-[-0.035em] [overflow-wrap:anywhere]">{fill(W.SIGNING_FOR, label)}</h2>
        <div className="flex flex-col gap-0.5 border-t border-white/15 pt-2 text-xs text-readout-muted">
          {/* No ledger index named (story 15): the duration line is dropped, never the P-15 guard below it. */}
          {judged.ledgerIndex !== null && <span>{fill(W.TIME_LIMIT_LEDGERS, window.ledgers)}</span>}
          <span className="font-data">{fill(W.VALID_UNTIL_LEDGER, judged.tx.LastLedgerSequence as number)}</span>
        </div>
      </section>
      <SameBuild walletId={wallet.id} buildHash={judged.buildHash} scope={{ account: wallet.address, keyAddress: wallet.keyAddress }} />
      {/* P-74 (Offline form, story 15, CAP-21): the payload names no Network at all — this
          Wallet's own is signed for instead, said above the field list. */}
      {!judged.networkNamed && <KeyWarning words={fill(W.NETWORK_NOT_NAMED, label)} />}
      <FieldRows rows={judged.rows} txType={tx.TransactionType as string} />
      {/* A removal of the Regular Key this device did not build: W5 (round two). */}
      {tx.TransactionType === 'SetRegularKey' && tx.RegularKey === undefined && <KeyWarning words={W.W5_SENTENCE} />}
      <dl className="grid min-w-0 gap-0.5">
        <dt className="panel-legend">{W.SIGNING_KEY}</dt>
        <dd className="font-data text-[0.8125rem] leading-relaxed tracking-tight [overflow-wrap:anywhere]">{wallet.keyAddress}</dd>
      </dl>
      {window.longer && <KeyWarning words={fill(W.LONGER_THAN_USUAL, window.ledgers)} />}
      {warning && (
        <Alert variant="warning" role="none">
          <AlertDescription className="flex flex-col gap-1">
            <span>{warning === 'lower' ? W.LEDGER_LOWER : W.LEDGER_TOO_HIGH}</span>
            <span>{W.CHECK_THE_TRANSMITTER}</span>
          </AlertDescription>
        </Alert>
      )}
      {turningOff && <KeyWarning words={W.W4_SENTENCE} />}
      {turningOff && wallet.network === 'mainnet' && (
        <div className="grid gap-1.5">
          <Label htmlFor={phraseId}>{W.SHIPPED_KEYS.offPhraseLabel}</Label>
          <Input id={phraseId} value={phrase} onChange={(e) => setPhrase(e.target.value)} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        </div>
      )}
      <div role="alert">{failure && <p className="text-sm text-text-destructive">{failure}</p>}</div>
      <div className="flex flex-wrap gap-2">
        {listRead && (
          <Button type="button" disabled={busy} aria-disabled={held ? true : undefined} aria-describedby={held ? phraseId : undefined} onClick={() => void sign()}>
            {SIGN_KEY}
          </Button>
        )}
        <Button type="button" variant="outline" disabled={busy} onClick={onDecline}>
          {W.DO_NOT_SIGN}
        </Button>
      </div>
    </div>
  )
}

/**
 * One row per field and flag in the ledger's words (P-52), each risky row's P-53
 * caution directly under it. A new Regular Key has W3 directly above it ("the key
 * below"), then whether it is a Wallet on this device: P-30, or W1 (route-checks).
 */
function FieldRows({ rows, txType }: { rows: FieldRow[]; txType: string }) {
  return (
    <dl className="grid min-w-0 gap-2">
      {rows.map((row, i) => {
        const newKey = txType === 'SetRegularKey' && row.name === 'RegularKey'
        return (
          <div key={`${row.name}-${i}`} className="grid min-w-0 gap-1.5">
            {newKey && <KeyWarning words={W.W3_SENTENCE} />}
            <div className="grid min-w-0 gap-0.5">
              <dt className="panel-legend [overflow-wrap:anywhere]">{row.name}</dt>
              <dd className="font-data text-[0.8125rem] leading-relaxed tracking-tight [overflow-wrap:anywhere]">{row.value}</dd>
            </div>
            {row.cautions.map((c, i) => (
              <KeyWarning key={i} words={c} />
            ))}
            {/* P-30 or W1, and W2 for a black-hole address (story 11). */}
            {newKey && <RegularKeyNotes address={row.value} />}
          </div>
        )
      })}
    </dl>
  )
}

/** P-19 and the earlier-signing record, when this Wallet signed the same transaction before by either route. A failed list read is P-16, never silence. */
function SameBuild({ walletId, buildHash, scope }: { walletId: string; buildHash: string; scope: { account: string; keyAddress: string } }) {
  const signed = useSignedList(walletId)
  if (signed.status === 'failed') {
    return (
      <Alert variant="destructive" role="none">
        <AlertDescription>{W.NOT_SIGNED}</AlertDescription>
      </Alert>
    )
  }
  const earlier = signed.status === 'ok' ? latestSameBuild(signed.list, buildHash, scope) : null
  if (!earlier) return null
  return (
    <Alert role="none">
      <AlertDescription className="flex min-w-0 flex-col gap-2">
        <p>{W.SIGNED_BEFORE}</p>
        <EarlierSigningRecord record={earlier} />
      </AlertDescription>
    </Alert>
  )
}
