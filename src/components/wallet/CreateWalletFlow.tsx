import { flushSync } from 'react-dom'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createConsequence, importMainnetFact } from '@/components/wallet/check-words'
import { RENAME_ERRORS } from '@/components/wallet/rename-copy'
import {
  NameAndNetworkStep,
  PathChoice,
  ReviewPlate,
  ReviewStep,
  type PathChoiceProps,
  type WalletQuestionsProps,
} from '@/components/wallet/WalletQuestions'
import { answerRows, formatNetwork, walkQuestions } from '@/components/wallet/walk-questions'
import { defaultSigning, NETWORK_RESET_NOTE, preselection } from '@/components/wallet/network-reset'
import { QuizShell, type QuizStep } from '@/components/wallet/QuizShell'
import { AcknowledgedWarning, KindChoice, type NewWalletKind } from '@/components/wallet/KindChoice'
import { ONE_SEED_ONE_NETWORK, READ_EACH_WARNING, TEXT_E } from '@/lib/offline-wallet-words'
import { SeedReveal } from '@/components/wallet/SeedReveal'
import { WrittenSeedConfirm } from '@/components/wallet/WrittenSeedConfirm'
import { signsForDraftState, signsForIds } from '@/lib/signs-for'
import { transmitterSyncedTo } from '@/lib/same-address'
import { SAME_ADDRESS_TRANSMITTER_HERE } from '@/lib/transmitter-words'
import { WarningSentence } from '@/components/wallet/WarningSentence'
import { createDerivedWallet, createStoredWallet, describeCheckFailure, importStoredWallet, listWallets, type WalletMeta } from '@/lib/crypto/keystore'
import { hasAppPin, startLockSession } from '@/lib/crypto/lock'
import { triesRemaining } from '@/lib/crypto/pin'
import {
  describeOptions,
  type NewOpenCheck,
  type PasskeyCapability,
  type SeedMethod,
  type SigningKind,
} from '@/lib/crypto/policy'
import { detectPrfSupport, getRpId } from '@/lib/crypto/webauthn'
import { verifyNode } from '@/lib/xrpl/client'
import { normalizeWalletName, uniqueDefaultName, validateWalletName } from '@/lib/wallet-name'
import type { NetworkId } from '@/lib/xrpl/networks'
import { useAppStore } from '@/store/app-store'

/**
 * The creation flow (FR-60): one question per axis, in this order — Network and
 * Node, Seed Method, signature type, Open Check with auto-lock, Signing Check —
 * each with a pre-selected answer, then a Review of every answer.
 *
 * This component only RENDERS. Which answers are legal, and why one is not, come
 * from `describeOptions` in `lib/crypto/policy.ts` (AD-28); creation calls the
 * same policy and refuses before any write. An unavailable answer is
 * `aria-disabled` with its reason as visible text — never hidden, never colour
 * alone.
 *
 * Secrets: the generated Seed is held in a ref for the backup screen and cleared
 * with it; a typed PIN is in an uncontrolled input, read once and cleared. The
 * store is committed only after the backup step (Gate switches to Main the
 * moment a Wallet exists).
 */
/**
 * Import mode (AD-40): the same questions, PIN entry and written-Seed confirmation,
 * with the Seed supplied by the host instead of generated. The host owns the Seed
 * field and its ref; the flow asks for the Seed once, at the moment of writing,
 * holds it only as an argument to `importStoredWallet`, and calls `clear` in
 * `finally` on every exit. Seed Method and signature type are not asked (the Seed
 * fixes the algorithm).
 */
export interface ImportSource {
  /** The Seed field, rendered on step 1. `busy` freezes it; `reason` is text to show beside it. */
  field: (busy: boolean, reason: string | null) => ReactNode
  /** Only a boolean: is anything typed in the Seed field. Never the Seed. Step 1 Next waits on it. */
  seedTyped: boolean
  /** Parse, duplicate probe, master-key check and its warning, in that order. A refusal
   * with `at: 'seed'` is about the typed Seed itself: the flow returns to the field. */
  acquire: (choice: AcquireChoice) => Promise<{ status: 'ok'; seed: string } | { status: 'refused'; reason: string; at?: 'seed' } | { status: 'cancelled' }>
  /** Drops the Seed from the host's ref and field. */
  clear: () => void
}

/** What `acquire` is told: `offline` makes no ledger read (an Offline Wallet never reads, OS-FR-2). */
export type AcquireChoice = { network: NetworkId; node?: string; offline?: boolean; signsFor?: string }

export interface CreateWalletFlowProps {
  /** Present: this flow imports a Seed instead of generating one. */
  importSource?: ImportSource
  /** Called once the Wallet is committed to the store, after its backup. */
  onDone?: (meta: WalletMeta) => void
  /** True from the moment a Wallet is being written until it is committed:
   * a host dialog should not close in between. */
  onInProgressChange?: (inProgress: boolean) => void
  defaultLabel?: string
  /** Render Create wallet in a `ScreenFooter` portalled into this element, a
   * direct child of the routed screen. A sticky footer cannot leave the box of
   * its parent, so left inside the form it stayed below the fold until the
   * form itself scrolled into view. */
  actionHost?: HTMLElement | null
  /** Present (Add wallet): step 1 asks Create or Import first. Absent (Onboarding): it does not. */
  pathChoice?: PathChoiceProps
}

/** `confirm-seed`: the Seed is shown and three groups of it typed back, BEFORE
 * anything is written (FR-72). `finish`: a confirmed Stored Wallet is written and
 * only needs its lock opened. */
type Step = 'questions' | 'confirm-seed' | 'finish' | 'backup'

/** What a Passkey-Derived creation leaves for the backup step. All public: the
 * ordinal rebuilds the Wallet on a new device, and is shown once here. */
interface DerivedBackup {
  ordinal: string
  label: string
  /** `undefined`: the authenticator did not say (or an existing passkey was used). */
  backupEligible?: boolean
}

/** The consequence of the passkey's kind, in plain words (FR-71). */
function kindStatement(backupEligible: boolean | undefined): { title: string; body: string } {
  const synced = 'Access to your passkey provider account (for example your Apple, Google or password-manager account) opens this wallet.'
  const bound = 'If you lose this device, the wallet can be recovered only with a written Seed or a Controlling Wallet.'
  if (backupEligible === true) return { title: 'This passkey is synced', body: synced }
  if (backupEligible === false) return { title: 'This passkey is device-bound', body: bound }
  return {
    title: 'We could not tell whether this passkey is synced or device-bound',
    body: `If it is synced: ${synced.charAt(0).toLowerCase()}${synced.slice(1)} If it is device-bound: ${bound.charAt(0).toLowerCase()}${bound.slice(1)}`,
  }
}

const MAX_PIN_FIELD_HINT = 'The App PIN must be at least 6 digits.'

export function CreateWalletFlow(props: CreateWalletFlowProps) {
  const [capability, setCapability] = useState<PasskeyCapability | null>(null)

  useEffect(() => {
    let cancelled = false
    detectPrfSupport()
      .then((found) => !cancelled && setCapability(found))
      .catch(() => !cancelled && setCapability('unknown'))
    return () => {
      cancelled = true
    }
  }, [])

  if (capability === null) return <p role="status" className="text-sm text-muted-foreground">Checking what this device supports…</p>
  return <CreateWalletForm capability={capability} {...props} />
}

function CreateWalletForm({ capability, onDone, onInProgressChange, defaultLabel = 'My Wallet', actionHost = null, importSource, pathChoice }: CreateWalletFlowProps & { capability: PasskeyCapability }) {
  const group = useId()
  const [step, setStep] = useState<Step>('questions')
  const [quizIndex, setQuizIndex] = useState(0)
  // Set by a Change on the Review: the next forward move goes back to the Review.
  const [returnToReview, setReturnToReview] = useState(false)
  // What the last Network change reset, shown under Network on step 1 only.
  const [resetNote, setResetNote] = useState<string | null>(null)
  // True once a later step has ever been reached: only then does a Network change
  // actually restart anything, so only then is the reset note shown.
  const leftStep1 = useRef(false)
  useEffect(() => {
    if (quizIndex !== 0) leftStep1.current = true
  }, [quizIndex])
  const [label, setLabel] = useState(defaultLabel)
  const [network, setNewWalletNetwork] = useState<NetworkId>('testnet')
  const [nodeMode, setNodeMode] = useState<'builtin' | 'custom'>('builtin')
  const [nodeDraft, setNodeDraft] = useState('')
  const [verifiedNode, setVerifiedNode] = useState<string | null>(null)
  const [nodeReason, setNodeReason] = useState<string | null>(null)
  const [nodeBusy, setNodeBusy] = useState(false)
  const [seedMethod, setSeedMethod] = useState<SeedMethod>(() => preselection('testnet', capability).seedMethod)
  const [algorithm, setAlgorithm] = useState<'ed25519' | 'secp256k1'>('ed25519')
  const [openCheck, setOpenCheck] = useState<NewOpenCheck>(() => preselection('testnet', capability).openCheck)
  const [autoLockMinutes, setAutoLockMinutes] = useState(() => preselection('testnet', capability).autoLockMinutes)
  const [signing, setSigning] = useState<SigningKind>(() => preselection('testnet', capability).signing)
  const [appPin, setAppPin] = useState<{ exists: boolean; tries: number } | null>(null)
  // A failed read is its own state: never rendered as "no App PIN yet".
  const [pinReadFailed, setPinReadFailed] = useState(false)
  const networkRef = useRef<NetworkId>('testnet')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Bumped on every refusal so the same message pressed twice still refocuses.
  const [errorTick, setErrorTick] = useState(0)
  // Why the typed Import Seed was refused: shown beside its field on step 1. Text only.
  const [seedError, setSeedError] = useState<string | null>(null)
  // Why the App PIN was refused, shown beside the field at fault. Text only, never the PIN.
  const [pinError, setPinError] = useState<{ field: 'pin' | 'confirm'; text: string } | null>(null)
  const [backedUp, setBackedUp] = useState(false)
  const [passkeyChoice, setPasskeyChoice] = useState<'new' | 'existing'>('new')
  // The optional Signs-for step (OS-FR-20): the box and the typed Account.
  const [signsForOn, setSignsForOn] = useState(false)
  const [signsForDraft, setSignsForDraft] = useState('')
  const signsForState = signsForDraftState(signsForDraft)
  // A ticked box needs an address that checks before Next or Create.
  const signsForBlocked = signsForOn && signsForState !== 'valid'
  const signsFor = signsForOn && signsForState === 'valid' ? signsForDraft.trim() : undefined
  // Step 1's kind (OS-FR-2). No default: the consequences are read before a choice.
  const [kind, setKind] = useState<NewWalletKind | null>(null)
  // The P-6 ticks under Text B and Text E. A kind change clears both.
  const [textBRead, setTextBRead] = useState(false)
  const [textERead, setTextERead] = useState(false)
  const [ticksReset, setTicksReset] = useState(false)
  const offline = kind === 'offline'
  // Every WARNING on step 1 needs its own tick: Text B for Offline, and Text E as well on an Import.
  const warningsUnread = offline && (!textBRead || (!!importSource && !textERead))
  const [derivedBackup, setDerivedBackup] = useState<DerivedBackup | null>(null)
  // The host the build's rpId is bound to: the one the domain warning names and
  // the Mainnet rule reads. Never read from the page's location here. When it
  // cannot be determined it stays undefined, and policy refuses Mainnet.
  const origin = useMemo(() => {
    try {
      return getRpId()
    } catch {
      return undefined
    }
  }, [])

  // Secrets and the key: refs only, never state.
  const pinRef = useRef<HTMLInputElement | null>(null)
  const errorRef = useRef<HTMLDivElement | null>(null)
  const pinConfirmRef = useRef<HTMLInputElement | null>(null)
  const seedRef = useRef<string | null>(null)
  // The pending written-Seed confirmation: resolved by the step's buttons, or
  // `false` if the flow is left. Answers live in uncontrolled inputs, never state.
  const confirmResolveRef = useRef<((ok: boolean) => void) | null>(null)
  const pendingRef = useRef<{ meta: WalletMeta; key: CryptoKey; autoLockMinutes: number } | null>(null)

  // A failed Create: move focus to the error and scroll it clear of the sticky footer.
  useEffect(() => {
    if (!error) return
    errorRef.current?.focus()
    errorRef.current?.scrollIntoView?.({ block: 'center' })
  }, [error, errorTick])
  const getSeed = useCallback(() => seedRef.current, [])

  const setWallets = useAppStore((s) => s.setWallets)
  const storedWallets = useAppStore((s) => s.wallets)
  const openLock = useAppStore((s) => s.openLock)

  const needsPin = openCheck === 'pin' || signing === 'pin'

  // One name per Seed (AD-42): sibling views share a name and never collide with each other.
  const otherNames = useMemo(() => {
    const bySeed = new Map<string, string>()
    for (const w of storedWallets) bySeed.set(w.seedId, w.label)
    return [...bySeed.values()]
  }, [storedWallets])
  // An empty label is the auto-suffixed default; only a typed one is judged.
  const typedVerdict = normalizeWalletName(label) === '' ? null : validateWalletName(label, otherNames)
  const labelError = typedVerdict && !typedVerdict.ok ? RENAME_ERRORS[typedVerdict.reason] : null

  const refreshAppPin = useCallback(async () => {
    try {
      const [exists, tries] = await Promise.all([hasAppPin(), triesRemaining()])
      setAppPin({ exists, tries })
      setPinReadFailed(false)
    } catch {
      setAppPin(null)
      setPinReadFailed(true)
    }
  }, [])
  useEffect(() => {
    let cancelled = false
    Promise.all([hasAppPin(), triesRemaining()])
      .then(([exists, tries]) => {
        if (cancelled) return
        setAppPin({ exists, tries })
        setPinReadFailed(false)
      })
      .catch(() => !cancelled && setPinReadFailed(true))
    return () => {
      cancelled = true
    }
  }, [])
  useEffect(
    () => () => {
      // Leaving the flow drops the Seed and the key with it.
      seedRef.current = null
      pendingRef.current = null
      confirmResolveRef.current?.(false)
      confirmResolveRef.current = null
    },
    [],
  )

  const options = describeOptions({
    network,
    // An Offline Wallet always uses a Stored Seed (OS-FR-8); the same policy otherwise, so
    // the Mainnet safeguards are exactly the Online ones.
    seedMethod: offline ? 'stored' : seedMethod,
    openCheck,
    autoLockMinutes,
    signing,
    passkey: capability,
    origin,
    // This flow asks for the written Seed itself (the `confirm-seed` step).
    canConfirmWrittenSeed: true,
    ...(importSource ? { imported: true } : {}),
  })

  /** The pre-write callback the keystore calls with the new Seed (FR-72): shows
   * the step and resolves once the person confirms or cancels. */
  function confirmWrittenSeed(seed: string): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      seedRef.current = seed
      confirmResolveRef.current = resolve
      setStep('confirm-seed')
    })
  }

  function settleConfirmation(ok: boolean) {
    if (!confirmResolveRef.current) return
    const resolve = confirmResolveRef.current
    confirmResolveRef.current = null
    // The Seed leaves this component the moment the step ends: the keystore has it.
    seedRef.current = null
    resolve(ok)
    if (!ok) setStep('questions')
  }

  function changeNetwork(next: NetworkId) {
    if (next === network) return
    setNewWalletNetwork(next)
    networkRef.current = next
    // Network is chosen on step 1 only: a change starts every later answer again.
    const pre = preselection(next, capability)
    setSeedMethod(pre.seedMethod)
    setOpenCheck(pre.openCheck)
    setAutoLockMinutes(pre.autoLockMinutes)
    setSigning(pre.signing)
    setAlgorithm('ed25519')
    setPasskeyChoice('new')
    setNodeDraft('')
    // A Node was proven for the network it was tested on, and only that one.
    setNodeMode('builtin')
    setVerifiedNode(null)
    setNodeReason(null)
    setSignsForOn(false)
    setSignsForDraft('')
    // Nothing is shown the first time Network is picked on step 1: nothing has
    // started yet to start again.
    if (leftStep1.current) setResetNote(NETWORK_RESET_NOTE)
    // The reset answers were never walked: Next goes step by step, not back to the Review.
    setReturnToReview(false)
    setError(null)
  }

  /** Step 1's kind. The text below the radios changes, so its ticks start again (P-60).
   * Answers only an Online Wallet has go back to what an Offline one uses, and the
   * next forward move walks the steps rather than returning to the Review: a walk
   * that gained Node and Seed Method must ask them. */
  function changeKind(next: NewWalletKind) {
    if (next === kind) return
    // Remembered until the boxes are ticked again; shown only where there are boxes (Offline).
    if (textBRead || textERead) setTicksReset(true)
    setTextBRead(false)
    setTextERead(false)
    setKind(next)
    setReturnToReview(false)
    setError(null)
    if (next === 'offline') {
      if (seedMethod !== 'stored') {
        setSeedMethod('stored')
        setSigning(defaultSigning(network, capability))
      }
      setNodeMode('builtin')
      setNodeDraft('')
      setVerifiedNode(null)
      setNodeReason(null)
    }
  }

  /** P-60 stays until every box the current step needs is ticked again. */
  function readWarning(which: 'b' | 'e') {
    return (read: boolean) => {
      ;(which === 'b' ? setTextBRead : setTextERead)(read)
      const b = which === 'b' ? read : textBRead
      const e = which === 'e' ? read : textERead
      if (b && (!importSource || e)) setTicksReset(false)
    }
  }

  async function testNode() {
    setNodeBusy(true)
    setNodeReason(null)
    setVerifiedNode(null)
    const testedFor = network
    try {
      await verifyNode(network, nodeDraft.trim())
      // A result for a network that is no longer the chosen one proves nothing.
      if (networkRef.current === testedFor) setVerifiedNode(nodeDraft.trim())
    } catch (err: unknown) {
      if (networkRef.current !== testedFor) return
      // The flow keeps the built-in choice: nothing is stored.
      setNodeMode('builtin')
      setNodeReason(err instanceof Error ? err.message : 'This Node could not be checked.')
    } finally {
      setNodeBusy(false)
    }
  }

  function clearPinFields() {
    if (pinRef.current) pinRef.current.value = ''
    if (pinConfirmRef.current) pinConfirmRef.current.value = ''
  }

  /** A refused PIN: the reason shows beside its field and focus goes there. */
  function refusePin(field: 'pin' | 'confirm', text: string) {
    // Commit the error first so aria-invalid and aria-describedby are on the field when it takes focus.
    flushSync(() => setPinError({ field, text }))
    ;(field === 'confirm' ? pinConfirmRef : pinRef).current?.focus()
    // The sticky footer can cover the reason under the field (200% zoom): bring it clear of it.
    document.getElementById(`${group}-pin-error`)?.scrollIntoView?.({ block: 'center' })
  }

  async function handleCreate() {
    if (busy || !options.combination.ok || labelError || kind === null || warningsUnread || signsForBlocked) return
    setError(null)
    setSeedError(null)
    setPinError(null)
    const newName = normalizeWalletName(label) === '' ? uniqueDefaultName('Wallet', otherNames) : label
    if (needsPin && pinReadFailed) {
      setError('Could not read the App PIN state. Retry before creating.')
      setErrorTick((t) => t + 1)
      return
    }
    if (!offline && nodeMode === 'custom' && !verifiedNode) {
      setError('Test the custom Node first, or use the built-in Nodes.')
      setErrorTick((t) => t + 1)
      return
    }
    let pin: string | undefined
    if (needsPin) {
      const typed = pinRef.current?.value ?? ''
      if (appPin?.exists) {
        if (typed === '') {
          refusePin('pin', 'Enter your App PIN.')
          return
        }
      } else {
        if (typed.length < 6) {
          refusePin('pin', MAX_PIN_FIELD_HINT)
          return
        }
        if (typed !== (pinConfirmRef.current?.value ?? '')) {
          refusePin('confirm', "The two PINs don't match.")
          return
        }
      }
      pin = typed
    }
    setBusy(true)
    onInProgressChange?.(true)
    let created = false
    const nothingDone = importSource ? 'Nothing was imported.' : 'Nothing was created.'
    try {
      // Never for an Offline Wallet: it always uses a Stored Seed (OS-FR-8).
      if (!importSource && !offline && seedMethod === 'passkey-derived') {
        const derived = await createDerivedWallet(
          {
            label: newName,
            network,
            ...(nodeMode === 'custom' && verifiedNode ? { node: verifiedNode } : {}),
            algorithm,
            openCheck,
            autoLockMinutes,
            passkeyChoice,
            passkey: capability,
            ...(signsFor ? { signsFor } : {}),
          },
          { pin, confirmWrittenSeed, appPinExpected: appPin?.exists === true },
        )
        if (derived.status === 'ok') {
          pendingRef.current = { meta: derived.value.meta, key: derived.value.openKey, autoLockMinutes }
          setDerivedBackup({
            ordinal: derived.value.ordinal,
            label: derived.value.meta.label,
            ...(derived.value.backupEligible === undefined ? {} : { backupEligible: derived.value.backupEligible }),
          })
          created = true
          setStep('backup')
        } else if (derived.status === 'refused') {
          setError(derived.reason)
        } else if (derived.status === 'cancelled') {
          setError('Cancelled. Nothing was created.')
        } else if (derived.status === 'unsupported') {
          setError('This device or browser could not use a passkey for this wallet. Nothing was created.')
        } else {
          setError(`${describeCheckFailure(derived)} Nothing was created.`)
        }
        return
      }
      // An Offline Wallet has no Node (OS-FR-2): nothing Node-shaped is passed for it.
      const nodeChoice = !offline && nodeMode === 'custom' && verifiedNode ? { node: verifiedNode } : {}
      const kindChoice = { ...(offline ? { kind: 'offline' as const } : {}), ...(signsFor ? { signsFor } : {}) }
      const ctx = { pin, confirmWrittenSeed, appPinExpected: appPin?.exists === true }
      let result: Awaited<ReturnType<typeof createStoredWallet>> | Awaited<ReturnType<typeof importStoredWallet>>
      if (importSource) {
        // Order (AD-39): parse, duplicate probe, master-key check, then the keystore.
        const got = await importSource.acquire({ network, ...nodeChoice, ...(offline ? { offline: true } : {}), ...(signsFor ? { signsFor } : {}) })
        if (got.status !== 'ok') {
          if (got.status === 'refused' && got.at === 'seed') {
            // The reason shows beside the Seed field, which is on step 1.
            setSeedError(got.reason)
            setQuizIndex(0)
          } else if (got.status === 'refused') setError(got.reason)
          else setError('Cancelled. Nothing was imported.')
          return
        }
        result = await importStoredWallet({ label: newName, network, ...nodeChoice, openCheck, autoLockMinutes, signing, seed: got.seed, passkey: capability, ...kindChoice }, ctx)
      } else {
        result = await createStoredWallet({ label: newName, network, ...nodeChoice, algorithm, openCheck, autoLockMinutes, signing, passkey: capability, ...kindChoice }, ctx)
      }
      switch (result.status) {
        case 'ok':
          pendingRef.current = { meta: result.value.meta, key: result.value.openKey, autoLockMinutes }
          created = true
          if (importSource || options.writtenSeedRequired) {
            // An import was typed in by the person; a required confirmation already
            // happened before anything was stored: no second backup screen, and
            // the Seed is not kept.
            setStep('finish')
            await finishBackup(true)
          } else if ('seed' in result.value) {
            seedRef.current = result.value.seed
            setStep('backup')
          } else {
            setError('Could not finish this wallet. Open it from the Wallets list.')
          }
          break
        case 'refused':
          setError(result.reason)
          break
        case 'cancelled':
          setError(`Cancelled. ${nothingDone}`)
          break
        case 'unsupported':
          setError(`This device or browser could not use a passkey for this wallet. ${nothingDone}`)
          break
        case 'wrong-credential':
          setError(`${describeCheckFailure(result)} ${nothingDone}`)
          break
        case 'locked-out':
          setError(`${describeCheckFailure(result)} ${nothingDone}`)
          break
      }
    } catch {
      // An import never shows a library message: it is not ours to promise it holds no Seed.
      // Never a thrown message: it is developer text (OfflineWalletNodeError, a storage error), not approved words.
      setError(importSource ? 'Could not import the wallet. Nothing was imported.' : 'Could not create the wallet. Nothing was created.')
    } finally {
      importSource?.clear()
      clearPinFields()
      setBusy(false)
      if (!created) {
        onInProgressChange?.(false)
        // A written-Seed step the person passed leaves the screen on the Seed, with
        // its buttons inert and no place for the error: back to the questions, where
        // the reason shows and they can try again.
        setStep('questions')
      }
      void refreshAppPin().catch(() => {})
    }
  }

  async function finishBackup(fromCreate = false) {
    const pending = pendingRef.current
    if (!pending || (busy && !fromCreate)) return
    setBusy(true)
    try {
      await startLockSession(pending.meta.lockId, pending.key, pending.autoLockMinutes)
      // The lock first: Gate shows Main the moment a Wallet is listed, and a
      // Wallet whose lock is not yet open would flash its locked view.
      openLock(pending.meta.lockId, pending.key, pending.autoLockMinutes)
      setWallets(await listWallets())
      // Creation never selects: the caller decides (Onboarding sets its first wallet, Add wallet sets nothing).
      seedRef.current = null
      pendingRef.current = null
      setDerivedBackup(null)
      onInProgressChange?.(false)
      onDone?.(pending.meta)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not open the wallet.')
    } finally {
      setBusy(false)
    }
  }

  if (step === 'confirm-seed') {
    return <WrittenSeedConfirm getSeed={getSeed} network={network} onSettle={settleConfirmation} />
  }

  if (step === 'finish') {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm text-muted-foreground">
          {error ? 'The wallet was created but could not be opened.' : 'Opening your wallet…'}
        </p>
        {error && (
          <p role="alert" className="text-sm text-text-destructive">
            {error}
          </p>
        )}
        {error && (
          <Button disabled={busy} onClick={() => void finishBackup()}>
            Try again
          </Button>
        )}
      </div>
    )
  }

  if (step === 'backup' && derivedBackup) {
    const kind = kindStatement(derivedBackup.backupEligible)
    return (
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="panel-legend">Write down your ordinal</h2>
          <p className="text-sm text-muted-foreground">
            This wallet has no Seed stored anywhere. Your passkey plus this number rebuild the wallet. This version has no restore screen yet. The number is shown only now.
          </p>
        </div>
        <div className="panel-well px-3 py-2">
          <p className="text-xs text-muted-foreground">Ordinal for “{derivedBackup.label}”</p>
          <p className="font-mono text-lg tracking-widest" aria-label={`Ordinal ${derivedBackup.ordinal.split('').join(' ')}`}>
            {derivedBackup.ordinal}
          </p>
        </div>
        <div className="text-sm">
          <p className="font-medium">{kind.title}</p>
          <p className="text-muted-foreground">{kind.body}</p>
        </div>
        <label className="flex items-center gap-2 text-sm pointer-coarse:min-h-11">
          <Checkbox checked={backedUp} onCheckedChange={(v) => setBackedUp(v === true)} />
          I've written down the ordinal with this wallet's name.
        </label>
        {error && (
          <p role="alert" className="text-sm text-text-destructive">
            {error}
          </p>
        )}
        <Button disabled={!backedUp || busy} onClick={() => void finishBackup()}>
          Continue to my wallet
        </Button>
      </div>
    )
  }

  if (step === 'backup') {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="panel-legend">Back up your seed</h2>
          <p className="text-sm text-muted-foreground">Write it down: it is how you recover this wallet.</p>
        </div>
        <SeedReveal getSeed={getSeed} />
        <label className="flex items-center gap-2 text-sm pointer-coarse:min-h-11">
          <Checkbox checked={backedUp} onCheckedChange={(v) => setBackedUp(v === true)} />
          I've written down my seed and stored it somewhere safe.
        </label>
        {error && (
          <p role="alert" className="text-sm text-text-destructive">
            {error}
          </p>
        )}
        <Button disabled={!backedUp || busy} onClick={() => void finishBackup()}>
          Continue to my wallet
        </Button>
      </div>
    )
  }

  const verdict = options.combination

  const createButton = (
    <Button type="button" aria-disabled={!verdict.ok || labelError || (needsPin && pinReadFailed) || kind === null || warningsUnread || signsForBlocked ? true : undefined} aria-describedby={!verdict.ok ? `${group}-blocked` : labelError ? `${group}-label-error` : network === 'mainnet' ? `${group}-consequence` : undefined} disabled={busy} onClick={() => void handleCreate()}>
      {busy ? (importSource ? 'Importing…' : 'Creating…') : importSource ? 'Import wallet' : 'Create wallet'}
    </Button>
  )

  const questionProps: WalletQuestionsProps = {
    imported: !!importSource,
    group,
    options,
    busy,
    origin,
    label,
    onLabelChange: setLabel,
    labelError,
    network,
    onNetworkChange: changeNetwork,
    nodeMode,
    onNodeMode: setNodeMode,
    nodeDraft,
    onNodeDraft: (draft) => {
      setNodeDraft(draft)
      setVerifiedNode(null)
    },
    verifiedNode,
    nodeReason,
    nodeBusy,
    onTestNode: () => void testNode(),
    seedMethod,
    onSelectStored: () => {
      setSeedMethod('stored')
      setSigning(defaultSigning(network, capability))
    },
    onSelectDerived: () => {
      setSeedMethod('passkey-derived')
      // Its only Signing Check is its passkey (FR-67).
      setSigning('passkey')
    },
    passkeyChoice,
    onPasskeyChoice: setPasskeyChoice,
    algorithm,
    onAlgorithm: setAlgorithm,
    openCheck,
    onOpenCheck: setOpenCheck,
    autoLockMinutes,
    onAutoLockMinutes: setAutoLockMinutes,
    signing,
    onSigning: (kind) => {
      setSigning(kind)
    },
    signsForOn,
    onSignsForOn: setSignsForOn,
    signsForDraft,
    onSignsForDraft: setSignsForDraft,
  }

  const walk = walkQuestions(!!importSource, kind)
  const kindLegendId = `${group}-kind-legend`
  const unreadId = `${group}-unread`
  const quizSteps: QuizStep[] = [
    {
      id: 'name-network',
      title: pathChoice ? 'Create or import' : 'Name and network',
      blocked: !!labelError || (!!importSource && !importSource.seedTyped) || kind === null || warningsUnread,
      // The reason Next points at: the unanswered question itself, then P-7.
      ...(kind === null ? { blockedReasonId: kindLegendId } : warningsUnread ? { blockedReasonId: unreadId } : {}),
    },
    ...walk.map((q) =>
      q.id === 'signs-for'
        ? // Next points at the visible reason: the shipped words for a bad address, else the field's own note (P-40).
          { id: q.id, title: q.title, blocked: signsForBlocked, ...(signsForBlocked ? { blockedReasonId: signsForState === 'invalid' ? signsForIds(group).error : signsForIds(group).note } : {}) }
        : { id: q.id, title: q.title },
    ),
    { id: 'review', title: 'Review' },
  ]
  const reviewIndex = quizSteps.length - 1

  /** The one place a forward move is decided. After a Change the next forward move
   * lands on the Review, not the next question; Back always goes one step back and
   * drops the return, so it can never skip questions later. */
  function goToIndex(next: number) {
    setSeedError(null)
    setResetNote(null)
    setPinError(null)
    const target = returnToReview && next > quizIndex ? reviewIndex : next
    if (target === reviewIndex || next < quizIndex) setReturnToReview(false)
    setQuizIndex(target)
  }

  function changeAnswer(stepId: string) {
    const at = quizSteps.findIndex((q) => q.id === stepId)
    if (at < 0) return
    setReturnToReview(true)
    setResetNote(null)
    setPinError(null)
    setQuizIndex(at)
  }

  const walkQuestion = quizIndex >= 1 ? walk[quizIndex - 1] : undefined
  // The PIN is used where Create wallet is: the Review, the last step.
  const showPin = quizIndex === reviewIndex
  const pinFieldProps = (field: 'pin' | 'confirm') => {
    const mine = pinError?.field === field
    return {
      'aria-invalid': mine ? true : undefined,
      'aria-describedby': mine ? `${group}-pin-error` : undefined,
      onChange: () => setPinError((e) => (e?.field === field ? null : e)),
    }
  }
  const blockedAlert = (
    <Alert variant="warning" id={`${group}-blocked`}>
      <AlertTitle>This wallet cannot be created yet</AlertTitle>
      <AlertDescription>
        {!verdict.ok && <span>{verdict.reason}</span>}
        {quizIndex === reviewIndex && <span> Use a Change button below to fix it, or go Back to step 1 to change the network.</span>}
      </AlertDescription>
    </Alert>
  )
  const pinReason = pinError && (
    <p id={`${group}-pin-error`} className="text-sm text-text-destructive">
      {pinError.text}
    </p>
  )

  const fact = importMainnetFact(network, !!importSource)

  return (
    <QuizShell steps={quizSteps} index={quizIndex} onIndex={goToIndex} busy={busy} actionHost={actionHost} finalAction={createButton}>
      {pathChoice && quizIndex === 0 && <PathChoice group={group} path={{ ...pathChoice, disabled: pathChoice.disabled || busy }} />}
      {quizIndex === 0 && (
        <KindChoice
          group={group}
          kind={kind}
          onKind={changeKind}
          legendId={kindLegendId}
          warningRead={textBRead}
          onWarningRead={readWarning('b')}
          ticksReset={ticksReset && offline}
          disabled={busy}
        />
      )}
      {/* Text E sits directly above the Seed field (OS-FR-7). */}
      {importSource && offline && quizIndex === 0 && <AcknowledgedWarning warning={TEXT_E.warning} read={textERead} onRead={readWarning('e')} disabled={busy} />}
      {/* Mounted once and only hidden elsewhere: unmounting would clear a typed Seed. */}
      {importSource && <div hidden={quizIndex !== 0} onChange={() => setSeedError(null)}>{importSource.field(busy, seedError)}</div>}
      {quizIndex === 0 && <NameAndNetworkStep {...questionProps} resetNote={resetNote} />}
      {quizIndex === 0 && warningsUnread && (
        <p id={unreadId} className="text-sm text-text-warning">
          {READ_EACH_WARNING}
        </p>
      )}
      {walkQuestion && network === 'mainnet' && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="warning">Real funds</Badge>
          Network: {formatNetwork(network)}
        </p>
      )}
      {walkQuestion?.render(questionProps)}

      {quizIndex === reviewIndex && !verdict.ok && blockedAlert}

      {quizIndex === reviewIndex && (
        <ReviewStep
          rows={answerRows(questionProps, pathChoice?.value, kind)}
          onChange={changeAnswer}
          disabled={busy}
          footer={
            <>
              <p id={`${group}-consequence`} className={network === 'mainnet' ? 'flex flex-wrap items-center gap-2 text-base font-semibold' : 'flex flex-wrap items-center gap-2 text-sm'}>
                {network === 'mainnet' && <Badge variant="warning">Real funds</Badge>}
                {createConsequence(network, !!importSource)}
              </p>
              {fact && <p className="text-sm text-muted-foreground">{fact}</p>}
              <OneSeedOneNetwork />
              {/* P-8, second form (OS-FR-3, OS-FR-20): an Offline create that signs for an Account a
                  Transmitter here is synced to. Warned, never refused. An import warns in its own step. */}
              {offline && !importSource && signsFor && transmitterSyncedTo(storedWallets, signsFor) && <WarningSentence words={SAME_ADDRESS_TRANSMITTER_HERE} />}
            </>
          }
        />
      )}

      {/* Mounted once and only hidden before the Review: a typed PIN survives a step change.
          It is the last plate, directly above the footer, so it is on screen at 320px. */}
      <div hidden={!showPin} className="contents">
        {needsPin && !pinReadFailed && !appPin && (
          <ReviewPlate legend="App PIN">
            <p role="status" className="text-sm text-muted-foreground">Checking App PIN…</p>
          </ReviewPlate>
        )}
        {needsPin && (pinReadFailed || appPin) && (
          <ReviewPlate legend="App PIN">
            <p className="text-sm text-muted-foreground">{appPin?.exists ? 'Enter your App PIN to confirm.' : 'Choose an App PIN to protect this device.'}</p>
            {pinReadFailed ? (
              <div role="alert" className="grid gap-1.5 text-sm">
                <p className="text-text-destructive">Could not read the App PIN state on this device.</p>
                <Button type="button" size="sm" variant="outline" className="w-fit" onClick={() => void refreshAppPin()}>
                  Retry
                </Button>
              </div>
            ) : (
              appPin && (
                <div className="grid gap-1.5">
                  {appPin.exists ? (
                    <>
                      <Label htmlFor={`${group}-pin`}>Your App PIN</Label>
                      <Input id={`${group}-pin`} ref={pinRef} type="password" inputMode="numeric" autoComplete="off" disabled={busy} {...pinFieldProps('pin')} />
                      {pinError?.field === 'pin' && pinReason}
                      <p className="text-xs text-muted-foreground">
                        {appPin.tries} {appPin.tries === 1 ? 'try' : 'tries'} remaining. A wrong PIN counts; cancelling does not.
                      </p>
                    </>
                  ) : (
                    <>
                      <Label htmlFor={`${group}-pin`}>Choose an App PIN (at least 6 digits)</Label>
                      <Input id={`${group}-pin`} ref={pinRef} type="password" inputMode="numeric" autoComplete="new-password" disabled={busy} {...pinFieldProps('pin')} />
                      {pinError?.field === 'pin' && pinReason}
                      <Label htmlFor={`${group}-pin-confirm`}>Confirm the App PIN</Label>
                      <Input id={`${group}-pin-confirm`} ref={pinConfirmRef} type="password" inputMode="numeric" autoComplete="new-password" disabled={busy} {...pinFieldProps('confirm')} />
                      {pinError?.field === 'confirm' && pinReason}
                      <p className="text-xs text-muted-foreground">One App PIN serves every wallet on this device that uses it.</p>
                    </>
                  )}
                </div>
              )
            )}
          </ReviewPlate>
        )}
      </div>

      {!verdict.ok && quizIndex !== 0 && quizIndex !== reviewIndex && blockedAlert}
      {error && (
        <div ref={errorRef} tabIndex={-1} className="scroll-mb-32">
          <Alert variant="warning">
            <AlertTitle>{importSource ? 'The wallet was not imported' : 'The wallet was not created'}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}
    </QuizShell>
  )
}

/** OS-FR-23, on the Review for every kind that holds a Seed, before the Seed is
 * saved. A caution Alert; its first sentence is the lit legend, the words unchanged. */
function OneSeedOneNetwork() {
  const split = ONE_SEED_ONE_NETWORK.indexOf('. ') + 1
  return (
    <Alert variant="warning" role="none">
      <AlertTitle className="max-w-full [overflow-wrap:break-word]">
        <span className="min-w-0">{ONE_SEED_ONE_NETWORK.slice(0, split)}</span>
      </AlertTitle>
      <AlertDescription className="break-words">{ONE_SEED_ONE_NETWORK.slice(split + 1)}</AlertDescription>
    </Alert>
  )
}
