/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The Offline Wallet's Sign screen (story 9, story 18; OS-FR-18, OS-FR-21 W1/W3/W4,
 * EXPERIENCE "Transmitter-builds round", round-guide.md). Real: the codec, the
 * judgement, the words, the round store. Faked: the keystore's record reads and
 * writes, and `signJudged`, whose real signature and decoded blob are pinned in
 * `lib/crypto/__tests__/transmitter-builds-sign.test.ts` (jsdom cannot run xrpl.js's
 * signer). No ledger client is ever asked for.
 */
import type { SignedRecord } from '@/lib/signed-list'
const h = vi.hoisted(() => ({
  sign: vi.fn(),
  seen: null as null | { index: number; at: number },
  seenFails: false,
  listGate: null as null | Promise<SignedRecord[]>,
  noted: [] as Array<[string, number]>,
  signed: [] as SignedRecord[] | null,
  written: [] as SignedRecord[],
  writeFails: false,
  getXrplClient: vi.fn(),
  holdXrplClient: vi.fn(),
}))
vi.mock('@/lib/xrpl/client', () => ({ getXrplClient: h.getXrplClient, holdXrplClient: h.holdXrplClient }))
vi.mock('@/lib/crypto/keystore', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/crypto/keystore')>()
  return {
    ...real,
    ledgerSeenOf: async () => {
      if (h.seenFails) throw new Error('unreadable')
      return h.seen
    },
    noteLedgerSeen: async (id: string, index: number) => void h.noted.push([id, index]),
    signedListOf: async () => {
      if (h.listGate) return h.listGate
      if (h.signed === null) throw new Error('unreadable')
      return [...h.signed]
    },
    noteSigned: async (_id: string, record: SignedRecord) => {
      if (h.writeFails) throw new Error('quota')
      h.written.push(record)
      h.signed?.push(record)
    },
  }
})
vi.mock('@/lib/unsigned-judge', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/unsigned-judge')>()
  return { ...real, signJudged: (...a: unknown[]) => h.sign(...a) }
})
vi.mock('idb-keyval', () => ({ get: async () => undefined, set: async () => {}, del: async () => {} }))
vi.mock('@/hooks/usePrompts', () => ({ usePrompts: () => ({ pin: async () => null }) }))

import { OfflineSign } from '../OfflineSign'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { KeyWalletMeta } from '@/lib/crypto/keystore'
import { SigningCheckError } from '@/lib/crypto/keystore'
import * as W from '@/lib/offline-round-words'
import { fill } from '@/lib/transmit-words'
import { encodeSigned, encodeUnsigned } from '@/lib/qr-codec'
import { buildHashOf } from '@/lib/offline-round'
import { LEDGER_FLOORS } from '@/lib/offline-window'
import { useAppStore } from '@/store/app-store'
import { AccountSetAsfFlags } from 'xrpl'
import { clearOfflineSignRound, offlineSignRoundOf, resetOfflineSignRounds } from '@/lib/offline-sign-round'

const ACCOUNT = 'rG31cLyErnqeVj2eomEjBZtq7PYaupGYzL'
const DEST = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe'
const OTHER_KEY = 'rDsbeomae4FXwgQTJp9Rs64Qg9vDiTCdBv'
const wallet: KeyWalletMeta = {
  id: 'off',
  seedId: 'off',
  lockId: 'L',
  label: 'Savings',
  createdAt: 1,
  network: 'testnet',
  openCheck: 'pin',
  kind: 'offline',
  address: ACCOUNT,
  keyAddress: ACCOUNT,
  algorithm: 'ed25519',
  seedMethod: 'stored',
  signingCheck: 'standard',
}
const INDEX = LEDGER_FLOORS.testnet.index + 10
const base = { Account: ACCOUNT, Fee: '12', Sequence: 41, LastLedgerSequence: INDEX + 150 }
const payment = { TransactionType: 'Payment', ...base, Destination: DEST, Amount: '3000000' }
const unsigned = (tx: Record<string, unknown>, over: { network?: 'testnet' | 'mainnet'; ledgerIndex?: number } = {}) =>
  encodeUnsigned({ network: over.network ?? 'testnet', tx, ledgerIndex: over.ledgerIndex ?? INDEX }).text

function mount(w: KeyWalletMeta = wallet) {
  return render(
    <TooltipProvider>
      <OfflineSign wallet={w} onBack={() => {}} />
    </TooltipProvider>,
  )
}
function paste(text: string) {
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Text' }), { button: 0 })
  fireEvent.change(screen.getByLabelText(/Paste the text of a code/), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' }))
}
/** The pre-round read's own P-65 dwell, before the round is created and the progress page opens. */
async function afterDwell() {
  await waitFor(() => expect(screen.getByRole('table')).toBeTruthy(), { timeout: 2000 })
}
/** From the progress page, to the signing review: row 2 ("Sign the transaction"). */
async function toReview() {
  fireEvent.click(await screen.findByRole('button', { name: 'Sign the transaction' }))
}
/** Presses Sign and waits for step 3's own page (the Signed hand-off plate) to replace step 2's —
 * a bare click-then-click-again races Sign's own async flow against a stale "Back to the steps"
 * button still on step 2's page at the moment of the next query. */
async function signAndWaitForStep3() {
  fireEvent.click(await screen.findByRole('button', { name: 'Sign' }))
  await screen.findByRole('heading', { name: 'Show the signed transaction.' })
}
const alertText = () => screen.getAllByRole('alert').map((a) => a.textContent).join(' ')
const signedResult = (over: Partial<{ sequence: number; lastLedgerSequence: number }> = {}) => ({
  text: encodeSigned({ network: 'testnet', txBlob: 'ABCD' }).text,
  hash: 'A'.repeat(64),
  sequence: 41,
  fee: '12',
  lastLedgerSequence: INDEX + 150,
  signedAt: 1_700_000_000_000,
  ...over,
})

beforeEach(() => {
  resetOfflineSignRounds()
  h.sign.mockReset()
  h.seen = null
  h.seenFails = false
  h.listGate = null
  h.noted = []
  h.signed = []
  h.written = []
  h.writeFails = false
  h.getXrplClient.mockReset()
  h.holdXrplClient.mockReset()
  useAppStore.setState({ wallets: [wallet], openLocks: { L: { key: {} as CryptoKey, autoLockMinutes: 5 } } } as never)
})
afterEach(() => {
  cleanup()
  useAppStore.setState({ wallets: [], openLocks: {} } as never)
})

describe('Offline Sign screen: pre-round scanning (OS-FR-18)', () => {
  it('has P-3 as its title and a scanner; reads nothing from the ledger', () => {
    mount()
    expect(screen.getByRole('heading', { name: 'Sign a transaction from your Transmitter wallet' })).toBeTruthy()
    // P-73 (story 16, CAP-22): its own scan plate line, above the scanner, no collision with P-3.
    expect(screen.getByText(W.SCAN_LINE.offlineSign)).toBeTruthy()
    expect(screen.getByLabelText(/Paste the text of a code/)).toBeTruthy()
    expect(h.getXrplClient).not.toHaveBeenCalled()
    expect(h.holdXrplClient).not.toHaveBeenCalled()
  })
})

describe('Offline Sign screen: the round guide, progress page then the signing review (story 18)', () => {
  it('a passing read dwells with P-65, then opens the progress page directly (not step 2 first), row 1 Done and row 2 Now', async () => {
    mount()
    paste(unsigned(payment))
    expect(await screen.findByText('The app read the code.')).toBeTruthy()
    await afterDwell()
    const rows = screen.getAllByRole('row')
    expect(rows).toHaveLength(5)
    expect(screen.getByRole('button', { name: 'Sign the transaction' })).toBeTruthy()
    expect(offlineSignRoundOf('off')).toMatchObject({ now: 2, phase: { name: 'review' } })
  })

  it('shows the Network large, the window in ledgers, P-51, every field, the signing key', async () => {
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    const well = await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    await waitFor(() => expect(document.activeElement).not.toBe(well)) // StepPage's own h1 took focus, not the well
    expect(screen.getByText(fill(W.TIME_LIMIT_LEDGERS, 150))).toBeTruthy()
    expect(screen.getByText(fill(W.VALID_UNTIL_LEDGER, INDEX + 150))).toBeTruthy()
    for (const name of ['TransactionType', 'Account', 'Destination', 'Amount', 'Fee', 'Sequence', 'LastLedgerSequence']) expect(screen.getByText(name)).toBeTruthy()
    expect(screen.getByText('3 XRP')).toBeTruthy()
    expect(screen.getByText(W.SIGNING_KEY)).toBeTruthy()
    expect(screen.queryByText(/more time than usual/)).toBeNull()
    expect(screen.queryByText(W.LEDGER_LOWER)).toBeNull()
    expect(h.getXrplClient).not.toHaveBeenCalled()
  })

  it('"Back to the steps" on step 2 (the signing review) leaves `now` unchanged, never marking Sign Done', async () => {
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    expect(await screen.findByRole('table')).toBeTruthy()
    expect(offlineSignRoundOf('off')!.now).toBe(2)
    expect(screen.getByRole('button', { name: 'Sign the transaction' })).toBeTruthy()
  })

  it('Sign opens step 3 directly with the signed QR, no Send key', async () => {
    h.sign.mockResolvedValue(signedResult())
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    fireEvent.click(await screen.findByRole('button', { name: 'Sign' }))
    const title = await screen.findByRole('heading', { name: 'Show the signed transaction.' })
    await waitFor(() => expect(document.activeElement).toBe(title))
    expect(screen.getByText(W.SIGNED_NOT_SENT)).toBeTruthy()
    expect(offlineSignRoundOf('off')!.now).toBe(3)
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
  })

  it('step 3 "Back to the steps" advances to row 4 (waiting), and stays pressable for the rest of the round', async () => {
    h.sign.mockResolvedValue(signedResult())
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    await signAndWaitForStep3()
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    expect(offlineSignRoundOf('off')!.now).toBe(4)
    // Done but still pressable, and not the current row: the period is kept (StepTable's own fix).
    expect(screen.getByRole('button', { name: 'Show the signed transaction.' })).toBeTruthy()
  })

  it('waiting step 4 "Yes" opens the progress page with row 5 Now (not step 5 directly)', async () => {
    h.sign.mockResolvedValue(signedResult())
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    await signAndWaitForStep3()
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    fireEvent.click(await screen.findByRole('button', { name: W.WAIT_WORDS.forResult }))
    fireEvent.click(await screen.findByRole('button', { name: W.YES }))
    expect(offlineSignRoundOf('off')!.now).toBe(5)
    expect(await screen.findByRole('table')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Record the result.' })).toBeTruthy()
  })

  it('step 5 shows the summary with the hash, P-85, and two keys — no P-18 plate, no retry key, no question', async () => {
    h.sign.mockResolvedValue(signedResult())
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    await signAndWaitForStep3()
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    fireEvent.click(await screen.findByRole('button', { name: W.WAIT_WORDS.forResult }))
    fireEvent.click(await screen.findByRole('button', { name: W.YES }))
    fireEvent.click(await screen.findByRole('button', { name: 'Record the result.' }))
    expect(await screen.findByRole('heading', { name: 'Record the result.' })).toBeTruthy()
    expect(screen.queryByText(W.KEPT_TITLE)).toBeNull()
    expect(screen.queryByText(W.START_THE_REQUEST_AGAIN)).toBeNull()
    expect(screen.getByText(W.CHECK_THE_HASH_FIRST)).toBeTruthy()
    expect(screen.getByText(W.FIELD.destination)).toBeTruthy()
    expect(screen.getByText('3 XRP')).toBeTruthy()
    expect(screen.getByRole('button', { name: W.RESULT_KEY.sent })).toBeTruthy()
    const notSent = screen.getByRole('button', { name: W.RESULT_KEY.notSent })
    expect(notSent.getAttribute('data-slot')).toBe('button')
  })

  it('"The transaction was sent" ends the round with no question; the scanner is ready again', async () => {
    h.sign.mockResolvedValue(signedResult())
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    await signAndWaitForStep3()
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    fireEvent.click(await screen.findByRole('button', { name: W.WAIT_WORDS.forResult }))
    fireEvent.click(await screen.findByRole('button', { name: W.YES }))
    fireEvent.click(await screen.findByRole('button', { name: 'Record the result.' }))
    fireEvent.click(await screen.findByRole('button', { name: W.RESULT_KEY.sent }))
    expect(offlineSignRoundOf('off')).toBeNull()
    expect(screen.getByLabelText(/Paste the text of a code/)).toBeTruthy()
    expect(screen.queryByText(W.NOT_SIGNED)).toBeNull()
  })

  it('"The transaction was not sent" also ends the round with no question (no P-61 on this route)', async () => {
    h.sign.mockResolvedValue(signedResult())
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    await signAndWaitForStep3()
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    fireEvent.click(await screen.findByRole('button', { name: W.WAIT_WORDS.forResult }))
    fireEvent.click(await screen.findByRole('button', { name: W.YES }))
    fireEvent.click(await screen.findByRole('button', { name: 'Record the result.' }))
    fireEvent.click(await screen.findByRole('button', { name: W.RESULT_KEY.notSent }))
    expect(screen.queryByText(/Erase the kept transaction/)).toBeNull()
    expect(offlineSignRoundOf('off')).toBeNull()
    expect(screen.getByLabelText(/Paste the text of a code/)).toBeTruthy()
  })

  it('a non-Payment build (a trust line) falls back to the field rows on the last step, not a Payment summary', async () => {
    const trustLine = { TransactionType: 'TrustSet', ...base, LimitAmount: { currency: 'USD', issuer: DEST, value: '100' }, Flags: 0x00020000 }
    h.sign.mockResolvedValue(signedResult())
    mount()
    paste(unsigned(trustLine))
    await afterDwell()
    await toReview()
    await signAndWaitForStep3()
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    fireEvent.click(await screen.findByRole('button', { name: W.WAIT_WORDS.forResult }))
    fireEvent.click(await screen.findByRole('button', { name: W.YES }))
    fireEvent.click(await screen.findByRole('button', { name: 'Record the result.' }))
    expect(await screen.findByText('LimitAmount')).toBeTruthy()
    expect(screen.queryByText(W.FIELD.destinationTag)).toBeNull()
  })

  it('Do not sign ends the round, back to the ordinary scanner, with P-34\'s status line', async () => {
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    fireEvent.click(await screen.findByRole('button', { name: W.DO_NOT_SIGN }))
    expect(offlineSignRoundOf('off')).toBeNull()
    expect(screen.getAllByRole('status').some((s) => s.textContent === W.NOT_SIGNED)).toBe(true)
    expect(screen.getByLabelText(/Paste the text of a code/)).toBeTruthy()
    expect(h.sign).not.toHaveBeenCalled()
  })

  it('a second payload read while the dwell is pending is ignored', async () => {
    mount()
    paste(unsigned(payment))
    // A second scan arrives before the 900ms dwell completes.
    paste(unsigned({ ...payment, Amount: '5000000' }))
    await afterDwell()
    await toReview()
    expect(screen.getByText('3 XRP')).toBeTruthy()
    expect(screen.queryByText('5 XRP')).toBeNull()
  })

  it('a lock after a passing read, before the dwell fires, never creates a round', async () => {
    mount()
    paste(unsigned(payment))
    await waitFor(() => expect(screen.getByText('The app read the code.')).toBeTruthy())
    await act(async () => useAppStore.setState({ openLocks: {} } as never))
    await new Promise((r) => setTimeout(r, 950))
    expect(offlineSignRoundOf('off')).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()
  })
})

describe('Offline Sign screen: refusals, pre-round (OS-FR-18)', () => {
  it.each([
    ['another Network', unsigned(payment, { network: 'mainnet' }), fill(W.DATA_REFUSAL.network, 'Mainnet', 'Testnet')],
    ['a pre-set signature', unsigned({ ...payment, TxnSignature: 'AB' }), W.SIGN_REFUSAL.presigned],
    ['a partial payment', unsigned({ ...payment, Flags: 0x00020000 }), W.SIGN_REFUSAL.partialPayment],
    ['a type it cannot show', unsigned({ TransactionType: 'OfferCreate', ...base, TakerGets: '1', TakerPays: '1' }), fill(W.SIGN_REFUSAL.cannotShow, 'OfferCreate')],
    ['a signed code', encodeSigned({ network: 'testnet', txBlob: 'AB' }).text, 'This code is a signed transaction. This screen needs a unsigned transaction.'],
  ])('%s: P-16 and P-17 under the scanner, no review, nothing signed', async (_n, text, reason) => {
    mount()
    paste(text)
    await waitFor(() => expect(alertText()).toContain(reason))
    expect(alertText()).toContain(W.NOT_SIGNED)
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByLabelText(/Paste the text of a code/)).toBeTruthy()
    expect(h.sign).not.toHaveBeenCalled()
  })
})

describe('a pasted transaction naming no network or no ledger index (story 15, CAP-21)', () => {
  it('a bare Unsigned JSON (no xrplBench) shows the offline P-74 warning above the fields, and no "Time limit: {n} ledgers" duration line', async () => {
    h.sign.mockResolvedValue(signedResult())
    mount()
    paste(JSON.stringify(payment))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    expect(screen.getByText(fill(W.NETWORK_NOT_NAMED, 'Testnet'))).toBeTruthy()
    expect(screen.getByText(fill(W.VALID_UNTIL_LEDGER, payment.LastLedgerSequence))).toBeTruthy()
    expect(screen.queryByText(/Time limit:/)).toBeNull()
    for (const name of ['TransactionType', 'Account', 'Destination', 'Amount']) expect(screen.getByText(name)).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: 'Sign' }))
    await screen.findByRole('heading', { name: W.SIGNED_TRANSACTION_TITLE })
    await new Promise((r) => setTimeout(r, 20))
    expect(h.noted).toEqual([])
  })

  it('a bare Unsigned JSON whose LastLedgerSequence has already passed the Network\'s floor is still refused, never signable with zero warning', async () => {
    mount()
    paste(JSON.stringify({ ...payment, LastLedgerSequence: 1 }))
    await waitFor(() => expect(alertText()).toContain(W.DATA_REFUSAL.malformed))
    expect(screen.queryByRole('table')).toBeNull()
    expect(h.sign).not.toHaveBeenCalled()
  })
})

describe('Offline Sign screen: sign, lock (OS-FR-18, OS-FR-16)', () => {
  it('Sign: record first, then the signed QR with P-12 and the window in minutes; the highest seen after', async () => {
    h.sign.mockResolvedValue(signedResult())
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    fireEvent.click(await screen.findByRole('button', { name: 'Sign' }))
    await screen.findByRole('heading', { name: 'Show the signed transaction.' })
    expect(screen.getByText(new RegExp(`valid until ledger ${INDEX + 150}\\. That is approximately 10 minutes after`))).toBeTruthy()
    expect(h.written).toEqual([
      { buildHash: buildHashOf({ type: 'payment', account: ACCOUNT, destination: DEST, amountDrops: '3000000' }), sequence: 41, hash: 'A'.repeat(64), lastLedgerSequence: INDEX + 150, ledgerIndex: INDEX, signedAt: 1_700_000_000_000, account: ACCOUNT },
    ])
    await waitFor(() => expect(h.noted).toEqual([['off', INDEX]]))
    expect(h.sign.mock.calls[0][1].tx).toMatchObject({ ...payment })
  })

  it('a failed record write drops the blob: P-16, no QR', async () => {
    h.sign.mockResolvedValue(signedResult())
    h.writeFails = true
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    fireEvent.click(await screen.findByRole('button', { name: 'Sign' }))
    await waitFor(() => expect(alertText()).toContain(W.NOT_SIGNED))
    expect(screen.queryByRole('heading', { name: W.SIGNED_TRANSACTION_TITLE })).toBeNull()
    expect(h.noted).toEqual([])
  })

  it('a dismissed Signing Check signs nothing and says so in the check\'s words', async () => {
    const err = new SigningCheckError({ status: 'cancelled' })
    h.sign.mockRejectedValue(err)
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    fireEvent.click(await screen.findByRole('button', { name: 'Sign' }))
    await waitFor(() => expect(alertText()).toContain(err.message))
    expect(h.written).toEqual([])
    expect(screen.getByRole('button', { name: 'Sign' })).toBeTruthy()
  })

  it('a lock mid-signing: a signing that settles after shows nothing, and never resurrects the round in its own write', async () => {
    let resolve!: (v: unknown) => void
    h.sign.mockReturnValue(new Promise((r) => (resolve = r)))
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    const sign = await screen.findByRole('button', { name: 'Sign' })
    await act(async () => fireEvent.click(sign))
    await act(async () => useAppStore.setState({ openLocks: {} } as never))
    await act(async () => resolve(signedResult()))
    expect(screen.queryByRole('heading', { name: W.SIGNED_TRANSACTION_TITLE })).toBeNull()
    expect(h.written).toEqual([])
    // Erasing the round itself on a lock is `useClearCacheOnLock`'s own job (not mounted in this
    // isolated render): this assertion is that `sign()`'s own write never moves the stale 'review'
    // phase to 'signed' once the lock has closed.
    expect(offlineSignRoundOf('off')).toMatchObject({ phase: { name: 'review' } })
  })

  it('a shifted index on a fresh wallet: the window from this device\'s estimate and P-15, never "150 ledgers" (round two)', async () => {
    const shifted = INDEX + 10_000_000
    mount()
    paste(unsigned({ ...payment, LastLedgerSequence: shifted + 150 }, { ledgerIndex: shifted }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    expect(screen.queryByText(fill(W.TIME_LIMIT_LEDGERS, 150))).toBeNull()
    expect(screen.getByText(/more time than usual/)).toBeTruthy()
    expect(screen.getByText(W.LEDGER_TOO_HIGH)).toBeTruthy()
    h.sign.mockResolvedValue(signedResult({ lastLedgerSequence: shifted + 150 }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sign' }))
    await screen.findByRole('heading', { name: 'Show the signed transaction.' })
    await new Promise((r) => setTimeout(r, 20))
    expect(h.noted).toEqual([])
  })

  it('Sign shows only once the signed list was read', async () => {
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    const list = h.signed
    h.signed = null
    h.listGate = gate.then(() => list as SignedRecord[])
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    expect(screen.queryByRole('button', { name: 'Sign' })).toBeNull()
    await act(async () => release())
    expect(await screen.findByRole('button', { name: 'Sign' })).toBeTruthy()
  })

  it('master key off on Mainnet: W4\'s sentence, and Sign is held until "turn off" is typed', async () => {
    const mainnet = { ...wallet, network: 'mainnet' as const }
    useAppStore.setState({ wallets: [mainnet] } as never)
    h.sign.mockResolvedValue(signedResult())
    mount(mainnet)
    paste(unsigned({ TransactionType: 'AccountSet', ...base, LastLedgerSequence: LEDGER_FLOORS.mainnet.index + 160, SetFlag: AccountSetAsfFlags.asfDisableMaster }, { network: 'mainnet', ledgerIndex: LEDGER_FLOORS.mainnet.index + 10 }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Mainnet') })
    expect(screen.getByText(W.W4_SENTENCE)).toBeTruthy()
    const sign = await screen.findByRole('button', { name: 'Sign' })
    expect(sign.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(sign)
    expect(h.sign).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText(W.SHIPPED_KEYS.offPhraseLabel), { target: { value: 'turn off' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign' }))
    await waitFor(() => expect(h.sign).toHaveBeenCalledTimes(1))
  })

  it('an unreadable signed list: P-16 stands alone, no Sign key', async () => {
    h.signed = null
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Sign' })).toBeNull())
    expect(screen.getByText(W.NOT_SIGNED)).toBeTruthy()
  })

  it('P-19 and the record when the same payment was signed before by the other route', async () => {
    h.signed = [{ buildHash: buildHashOf({ type: 'payment', account: ACCOUNT, destination: DEST, amountDrops: '3000000' }), sequence: 30, hash: 'B'.repeat(64), lastLedgerSequence: 99, ledgerIndex: 1, signedAt: 1 }]
    mount()
    paste(unsigned(payment))
    await afterDwell()
    await toReview()
    expect(await screen.findByText(W.SIGNED_BEFORE)).toBeTruthy()
    expect(screen.getByText('B'.repeat(64))).toBeTruthy()
  })

  it('a memo shows P-53 under the Memos row', async () => {
    mount()
    paste(unsigned({ ...payment, Memos: [{ Memo: { MemoData: '72656E74' } }] }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    expect(screen.getByText('MemoData')).toBeTruthy()
    expect(screen.getByText('This transaction has a memo. All persons can read the memo on the ledger: rent.')).toBeTruthy()
  })

  it('a SetRegularKey it did not build: W3 above the new key; W1 when no Wallet here holds it, P-30 when one does', async () => {
    const view = mount()
    paste(unsigned({ TransactionType: 'SetRegularKey', ...base, RegularKey: OTHER_KEY }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    const w3 = screen.getByText(W.W3_SENTENCE)
    const keyRow = screen.getByText('RegularKey')
    expect(w3.compareDocumentPosition(keyRow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByText(W.W1_SENTENCE)).toBeTruthy()
    view.unmount()
    // The round survives this screen unmounting (story 18's own point) — a fresh scan for this
    // test's second part needs a fresh round, same as "Back to Wallet" would leave this one intact.
    clearOfflineSignRound(wallet.id)
    useAppStore.setState({ wallets: [wallet, { ...wallet, id: 'k', label: 'Spare key', address: OTHER_KEY, keyAddress: OTHER_KEY, kind: 'online' }] } as never)
    mount()
    paste(unsigned({ TransactionType: 'SetRegularKey', ...base, RegularKey: OTHER_KEY }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    expect(screen.getByText(fill(W.KEY_IS_WALLET_HERE, 'Spare key'))).toBeTruthy()
    expect(screen.queryByText(W.W1_SENTENCE)).toBeNull()
  })

  it('a removal of the Regular Key it did not build shows W5', async () => {
    mount()
    paste(unsigned({ TransactionType: 'SetRegularKey', ...base }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    expect(screen.getByText(W.W5_SENTENCE)).toBeTruthy()
    expect(screen.queryByText(W.W3_SENTENCE)).toBeNull()
  })

  it('story 11: a SetRegularKey to a black-hole address shows W3 above the row, then W1 and W2 under it', async () => {
    mount()
    paste(unsigned({ TransactionType: 'SetRegularKey', ...base, RegularKey: 'rrrrrrrrrrrrrrrrrrrrBZbvji' }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    const keyRow = screen.getByText('RegularKey')
    expect(screen.getByText(W.W3_SENTENCE).compareDocumentPosition(keyRow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(keyRow.compareDocumentPosition(screen.getByText(W.W1_SENTENCE)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(keyRow.compareDocumentPosition(screen.getByText(W.W2_SENTENCE)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Sign' })).toBeTruthy()
  })

  it('P-15 from one ledger above the usual 150, at the current index (OS-FR-18)', async () => {
    h.seen = { index: INDEX, at: Date.now() }
    mount()
    paste(unsigned({ ...payment, LastLedgerSequence: INDEX + 151 }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    expect(screen.getByText(fill(W.TIME_LIMIT_LEDGERS, 151))).toBeTruthy()
    expect(screen.getByText(fill(W.LONGER_THAN_USUAL, 151))).toBeTruthy()
  })

  it('P-15 for a window longer than usual; P-14 for an index below the highest seen', async () => {
    h.seen = { index: INDEX + 1000, at: Date.now() }
    mount()
    paste(unsigned({ ...payment, LastLedgerSequence: INDEX + 900 }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    expect(screen.getByText(fill(W.LONGER_THAN_USUAL, 900))).toBeTruthy()
    expect(screen.getByText(fill(W.TIME_LIMIT_LEDGERS, 900))).toBeTruthy()
    expect(screen.getByText(W.LEDGER_LOWER)).toBeTruthy()
    expect(screen.getByText(W.CHECK_THE_TRANSMITTER)).toBeTruthy()
  })

  it('a failed read of the highest seen compares with the floor: P-14 still shows', async () => {
    h.seenFails = true
    mount()
    paste(unsigned({ ...payment, LastLedgerSequence: 150 }, { ledgerIndex: 1 }))
    await afterDwell()
    await toReview()
    await screen.findByRole('heading', { name: fill(W.SIGNING_FOR, 'Testnet') })
    expect(screen.getByText(W.LEDGER_LOWER)).toBeTruthy()
  })
})
