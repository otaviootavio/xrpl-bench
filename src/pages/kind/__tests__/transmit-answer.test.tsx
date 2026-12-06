/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The Transmitter answers a Data-to-Sign Request on Transmit (story 6, story 17;
 * OS-FR-15, EXPERIENCE "Transmitter answer", round-guide.md), then expects the
 * answered Account at the Transmit step (OS-FR-9). Real: the codec, the preview
 * checks on real signed blobs, the words, the round guide's step tables. Faked:
 * `answerRequest` (its reads are pinned in `answer-request.test.ts`) and the
 * ledger call `transmitSignedTransaction`.
 */
const h = vi.hoisted(() => ({ transmit: vi.fn(), answer: vi.fn(), useValidated: vi.fn() }))
vi.mock('@/lib/xrpl/writes', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/xrpl/writes')>()
  return { ...real, transmitSignedTransaction: (...a: unknown[]) => h.transmit(...a) }
})
vi.mock('@/lib/answer-request', () => ({ answerRequest: (...a: unknown[]) => h.answer(...a) }))
vi.mock('@/hooks/usePrompts', () => ({ usePrompts: () => ({ pin: async () => null }) }))
vi.mock('idb-keyval', () => ({ get: async () => undefined, set: async () => {}, del: async () => {} }))
// Story 19 (CAP-23): once the round reaches 'ready'/'sending' the progress page and Step5Send
// mount the validity-window strip, which polls the ledger through its own hook. A spy, not a
// fixed literal, so a test can assert the exact (network, node) the strip's own hook was called
// with — proving `ValidityWindowStrip`'s `node` prop actually reaches it at Step5Send's own call
// site, not only that the gating shows or hides the strip (review finding, story 19 review round
// one).
vi.mock('@/hooks/useValidatedLedgerIndex', () => ({ useValidatedLedgerIndex: (...a: unknown[]) => h.useValidated(...a) }))

import { TransmitScreen } from '../TransmitScreen'
import { TooltipProvider } from '@/components/ui/tooltip'
import { encodeDataToSign, encodeSigned } from '@/lib/qr-codec'
import { requestText } from '@/lib/offline-round'
import type { TransmitterMeta } from '@/lib/crypto/keystore'
import * as R from '@/lib/offline-round-words'
import { CONFIRM_ACCOUNT, UNSIGNED_ON_TRANSMIT } from '@/lib/transmitter-words'
import { queryKeys } from '@/lib/xrpl/query-keys'
import { clearTransmitterRound, resetTransmitterRounds, transmitterRoundOf } from '@/lib/transmitter-round'
import { useAppStore } from '@/store/app-store'

// Signed once in Node by xrpl.js (see transmit-screen.test.tsx): 1 XRP to DEST, LastLedgerSequence 4321.
const master = 'rG31cLyErnqeVj2eomEjBZtq7PYaupGYzL'
const other = 'rJZdUusLDtY9NEsGea7ijqhVrXv98rYBYN'
const DEST = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe'
const GOOD =
  '1200002400000003201B000010E16140000000000F424068400000000000000C7321EDA57EBBCB502C2009EFE17229E8DC865DCCB192C52D7888D624DC9EBADDB815F0744085895826BF15591F51D68AB0BA5E43E18DCF56CD48E5E3F7A00F16CBEF24EC8F6A28C73F0E19554BBA7FC7941868B23F0665C551266BD3BA83A180A85DA00F088114A6070B8A1822E3322676A99F0C804EE2D15B82708314F667B0CA50CC7709A220B0561B85E53A48461FA8'
const BY_OTHER =
  '1200002400000003201B000010E16140000000000F424068400000000000000C7321EDD3993CDC6647896C455F136648B7750723B011475547AF60691AA3D7438E021D7440FBFA388AC03A5BEF5884208B078D6E13B49F6BDCCE9E44211F29098406F27711FA6B655257006CBCDF42888F79D7CDED86B6464FEF009F0A622963DEA0CD3E048114C0A5ABEF242802EFED4B041E8F2D4A8CC86AE3D18314F667B0CA50CC7709A220B0561B85E53A48461FA8'

const unsynced: TransmitterMeta = { id: 't', seedId: 't', lockId: 'L', label: 'Carrier', createdAt: 1, network: 'testnet', openCheck: 'pin', kind: 'transmitter', address: null }
const REQUEST = requestText('testnet', { type: 'payment', account: master, destination: DEST, amountDrops: '1000000' }, 'a'.repeat(32))
const DATA = encodeDataToSign({ network: 'testnet', requestId: 'a'.repeat(32), buildHash: 'b'.repeat(64), sequence: 3, fee: '12', ledgerIndex: 4000 }).text
const answered = (over: Record<string, unknown> = {}) => ({
  status: 'answered',
  text: DATA,
  account: master,
  values: { sequence: 3, fee: '12', ledgerIndex: 4000 },
  checks: { type: 'payment', tagSupplied: false, destinationExists: true },
  tx: { TransactionType: 'Payment', Account: master, Destination: DEST, Amount: '1000000' },
  ...over,
})

function mount(wallet: TransmitterMeta = unsynced, client: QueryClient = new QueryClient()) {
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <TransmitScreen wallet={wallet} onBack={() => {}} />
      </TooltipProvider>
    </QueryClientProvider>,
  )
}
/** The Data to Sign plate shown alongside the scanner carries its own "QR code"/"Text" switch
 * (story 14), so the scanner's own is reached scoped to its `data-testid` (story 16). */
function paste(text: string) {
  const scanner = within(screen.getByTestId('qr-scanner'))
  fireEvent.mouseDown(scanner.getByRole('tab', { name: 'Text' }), { button: 0 })
  fireEvent.change(scanner.getByLabelText(/Paste the text of a code/), { target: { value: text } })
  fireEvent.click(scanner.getByRole('button', { name: 'Use the pasted text' }))
}
/** A passing request read starts the round (story 17) and opens the progress page; row 2
 * ("Show the data to sign") is pressed to see what the answer checked. */
async function openDataToSign() {
  fireEvent.click(await screen.findByRole('button', { name: R.SHOW_ROW_WORDS.dataToSign }))
}
/** From the progress page (row 2 Now, right after a passing request read), to step 4's
 * signed-transaction scanner: open row 2, back to the steps, the waiting question, "Yes", row 4. */
async function toSignedScanner() {
  await openDataToSign()
  fireEvent.click(await screen.findByRole('button', { name: R.BACK_TO_THE_STEPS }))
  fireEvent.click(await screen.findByRole('button', { name: R.WAIT_WORDS.forSignedTransaction }))
  fireEvent.click(await screen.findByRole('button', { name: R.YES }))
  fireEvent.click(await screen.findByRole('button', { name: 'Scan the signed transaction' }))
}
/** A signed-transaction read that passes dwells on step 4, then opens the progress page with
 * row 5 Now; this suite presses it to see the Transmit (Send) page. */
async function openSend() {
  await waitFor(() => expect(screen.getByRole('table')).toBeTruthy(), { timeout: 2000 })
  fireEvent.click(await screen.findByRole('button', { name: 'Send the transaction' }))
}

beforeEach(() => {
  h.transmit.mockReset()
  h.answer.mockReset()
  // A fresh, non-stale read by default: `dataUpdatedAt` computed per call (not a captured
  // literal), so the strip's sub-block renders at every point this suite reaches it, however
  // much real wall-clock time the surrounding test takes.
  h.useValidated.mockReset()
  h.useValidated.mockImplementation(() => ({ data: 4171, isError: false, dataUpdatedAt: Date.now() }))
  resetTransmitterRounds()
  // Story 18 drive-by fix: `answer()`/`Step5Send.send()` check the wallet's lock is still open
  // immediately before writing a round, matching this story's own new round-creating writes.
  useAppStore.setState({ wallets: [unsynced], openLocks: { L: { key: {} as CryptoKey, autoLockMinutes: 5 } } } as never)
})
afterEach(() => {
  cleanup()
  useAppStore.setState({ wallets: [], openLocks: {} } as never)
})

describe('Transmit answers a Data-to-Sign Request (OS-FR-15)', () => {
  it('shows what was checked on its Network, then the Data to Sign QR, its heading focused', async () => {
    h.answer.mockResolvedValue(answered())
    mount()
    expect(screen.getByText(R.SCAN_LINE.beforeScan)).toBeTruthy()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    // The step page's own h1 ("Show the data to sign.") takes focus, not the plate's own heading.
    const stepHeading = screen.getByRole('heading', { name: 'Show the data to sign.' })
    await waitFor(() => expect(document.activeElement).toBe(stepHeading))
    expect(screen.getByText('Checked on Testnet')).toBeTruthy()
    for (const v of [R.CHECK_RESULT.found, R.CHECK_RESULT.sufficient, R.CHECK_RESULT.underFeeLimit]) expect(screen.getByText(v)).toBeTruthy()
    expect(screen.queryByText(R.CHECK_RESULT.supplied)).toBeNull()
    expect(screen.getByRole('button', { name: R.MAKE_THE_CODE_LARGER })).toBeTruthy()
    // The request it answered is the decoded one, for this Wallet.
    expect(h.answer.mock.calls[0][0]).toBe(unsynced)
    expect(h.answer.mock.calls[0][1]).toMatchObject({ account: master, request_id: 'a'.repeat(32) })
  })

  it('a destination not on the ledger: no "found" row; the tag row when one was supplied; no scan-count caption (retired)', async () => {
    h.answer.mockResolvedValue(answered({ checks: { type: 'payment', tagSupplied: true, destinationExists: false } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.getByText(R.CHECK_RESULT.supplied)).toBeTruthy()
    expect(screen.queryByText(R.CHECK_RESULT.found)).toBeNull()
    expect(screen.queryByText(/Scan \d of \d/)).toBeNull()
    expect(await screen.findByAltText('QR code: data to sign for Testnet')).toBeTruthy()
  })

  it('announces "Checking {address} on {Network}" while it reads, with focus on the scanner', async () => {
    let finish: (v: unknown) => void = () => {}
    h.answer.mockImplementation(() => new Promise((r) => (finish = r)))
    mount()
    paste(REQUEST)
    await waitFor(() => expect(screen.getAllByRole('status').some((s) => s.textContent === `Checking ${master} on Testnet`)).toBe(true))
    // The switch reset to "QR code" on the hand-off, so that tab is the scanner's first control (story 16).
    expect(document.activeElement).toBe(within(screen.getByTestId('qr-scanner')).getByRole('tab', { name: 'QR code' }))
    finish(answered())
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.queryAllByRole('status').some((s) => s.textContent?.startsWith('Checking'))).toBe(false)
  })

  it('a refusal is an alert with no QR', async () => {
    h.answer.mockResolvedValue({ status: 'refused', reason: R.SHIPPED.tagRequired })
    mount()
    paste(REQUEST)
    await waitFor(() => expect(screen.getAllByRole('alert').some((a) => a.textContent === R.SHIPPED.tagRequired)).toBe(true))
    expect(screen.queryByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeNull()
    // Focus is on the scanner, which stays ready; the switch reset to "QR code" (story 16).
    expect(document.activeElement).toBe(within(screen.getByTestId('qr-scanner')).getByRole('tab', { name: 'QR code' }))
  })

  it('a failed read: P-28 and no QR; "Read again" asks again', async () => {
    h.answer.mockResolvedValueOnce({ status: 'read-failed' }).mockResolvedValueOnce(answered())
    mount()
    paste(REQUEST)
    expect(await screen.findByText(R.ANSWER_READ_FAILED)).toBeTruthy()
    expect(screen.queryByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: R.READ_AGAIN }))
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(h.answer).toHaveBeenCalledTimes(2)
  })

  it('a Data to Sign scanned here is the offline wallet\'s: P-36\'s Transmit line', async () => {
    mount()
    paste(DATA)
    await waitFor(() => expect(screen.getAllByRole('alert').some((a) => a.textContent === UNSIGNED_ON_TRANSMIT)).toBe(true))
    expect(h.answer).not.toHaveBeenCalled()
  })

  it('a lock closing while answer() is in flight never creates a round (story 18 drive-by fix)', async () => {
    let finish: (v: unknown) => void = () => {}
    h.answer.mockReturnValue(new Promise((r) => (finish = r)))
    mount()
    paste(REQUEST)
    await waitFor(() => expect(h.answer).toHaveBeenCalled())
    await act(async () => useAppStore.setState({ openLocks: {} } as never))
    await act(async () => finish(answered()))
    expect(transmitterRoundOf(unsynced.id)).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()
  })
})

describe('after an answer, the Transmit step expects the request\'s Account (OS-FR-9)', () => {
  it('an unsynced Transmitter shows the Account line, not P-27, and sends for that Account', async () => {
    h.answer.mockResolvedValue(answered())
    h.transmit.mockResolvedValue({ status: 'validated', hash: 'H', resultCode: 'tesSUCCESS', ledgerIndex: 4001 })
    mount()
    paste(REQUEST)
    await toSignedScanner()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    await openSend()
    expect(await screen.findByText(`Account: ${master}, correct`)).toBeTruthy()
    expect(screen.queryByText(CONFIRM_ACCOUNT.replace('{address}', master))).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(h.transmit).toHaveBeenCalled())
    expect(h.transmit.mock.calls[0][2]).toBe(master)
  })

  it('a signed code for an Account no request was answered for asks for P-27\'s confirm', async () => {
    h.answer.mockResolvedValue(answered())
    mount()
    paste(REQUEST)
    await toSignedScanner()
    paste(encodeSigned({ network: 'testnet', txBlob: BY_OTHER }).text)
    await openSend()
    expect(await screen.findByText(CONFIRM_ACCOUNT.replace('{address}', other))).toBeTruthy()
  })

  it('a refused signed-transaction read on step 4 stays on step 4 and does not move `now`', async () => {
    h.answer.mockResolvedValue(answered())
    mount()
    paste(REQUEST)
    await toSignedScanner()
    const nowBefore = transmitterRoundOf(unsynced.id)!.now
    // The envelope names Mainnet; this wallet sends on Testnet (same refusal as transmit-screen.test.tsx).
    paste(encodeSigned({ network: 'mainnet', txBlob: GOOD }).text)
    expect((await screen.findByRole('alert')).textContent).toBe('The app did not send the transaction. This transaction is for Mainnet. This wallet sends on Testnet.')
    expect(screen.getByRole('heading', { name: 'Scan the signed transaction.' })).toBeTruthy()
    // A refusal moves nothing (round-guide.md "When a step is Done": "A refusal moves nothing").
    expect(transmitterRoundOf(unsynced.id)!.now).toBe(nowBefore)
    expect(transmitterRoundOf(unsynced.id)!.phase.name).toBe('answered')
  })

  it('a refused answer does not add its Account', async () => {
    h.answer.mockResolvedValue({ status: 'refused', reason: R.SHIPPED.tagRequired })
    mount()
    paste(REQUEST)
    await waitFor(() => expect(h.answer).toHaveBeenCalled())
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    expect(await screen.findByText(CONFIRM_ACCOUNT.replace('{address}', master))).toBeTruthy()
  })

  it('the request Account\'s reads do not outlive the screen (a lock unmounts it, and erases its round)', async () => {
    const client = new QueryClient()
    client.setQueryData(queryKeys.accountState('testnet', master), { exists: true })
    h.answer.mockResolvedValue(answered())
    const first = mount(unsynced, client)
    paste(REQUEST)
    await openDataToSign()
    await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })
    first.unmount()
    // A lock unmounting this screen also erases its round (`useClearCacheOnLock.ts`); simulated
    // directly here, since this test does not mount the lock-close path itself.
    clearTransmitterRound(unsynced.id)
    expect(client.getQueryData(queryKeys.accountState('testnet', master))).toBeUndefined()
    mount(unsynced, client)
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    expect(await screen.findByText(CONFIRM_ACCOUNT.replace('{address}', master))).toBeTruthy()
  })

  // Story 8: trust lines and key changes (OS-FR-15, OS-FR-21).
  it('a trust-line change: only the fee row (no spendable check ran); a new line adds "Spendable sufficient"', async () => {
    const tx = { TransactionType: 'TrustSet', Account: master, LimitAmount: { currency: 'USD', issuer: DEST, value: '5' }, Flags: 131072 }
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'trust-line', spendable: false }, tx }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.getByText(R.CHECK_RESULT.underFeeLimit)).toBeTruthy()
    expect(screen.queryByText(R.CHECK_RESULT.sufficient)).toBeNull()
    expect(screen.queryByText(R.CHECK_RESULT.found)).toBeNull()
    cleanup()
    resetTransmitterRounds()
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'trust-line', spendable: true }, tx }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.getByText(R.CHECK_RESULT.sufficient)).toBeTruthy()
  })

  it('a Regular Key replaced: the key state inside the plate after its heading, then W5', async () => {
    const tx = { TransactionType: 'SetRegularKey', Account: master, RegularKey: other }
    h.answer.mockResolvedValue(answered({ checks: { type: 'key' }, tx, keyState: { regular_key: DEST, master_key: 'on', signer_list: null } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    const heading = await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })
    const plate = heading.closest('section')!
    expect(plate.textContent).toContain(R.REGULAR_KEY_TYPE)
    expect(plate.textContent).toContain(DEST)
    expect(plate.textContent).toContain(R.SHIPPED_KEYS.masterKeyOn)
    expect(plate.textContent).toContain(R.W5_SENTENCE)
    expect(plate.textContent).not.toContain(R.W4_SENTENCE)
    // Heading first: the warnings come after it in the plate (story 6 review #8).
    expect(heading.compareDocumentPosition(screen.getByText(R.W5_SENTENCE)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByText(R.CHECK_RESULT.sufficient)).toBeNull()
  })

  it('no W5 when no Regular Key is set ("None."), or when the same key is set again', async () => {
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'key' }, tx: { TransactionType: 'SetRegularKey', Account: master, RegularKey: other }, keyState: { regular_key: null, master_key: 'on', signer_list: null } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.getByText(R.REGULAR_KEY_TYPE).nextElementSibling?.textContent).toBe('None.')
    expect(screen.queryByText(R.W5_SENTENCE)).toBeNull()
    cleanup()
    resetTransmitterRounds()
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'key' }, tx: { TransactionType: 'SetRegularKey', Account: master, RegularKey: other }, keyState: { regular_key: other, master_key: 'on', signer_list: null } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.queryByText(R.W5_SENTENCE)).toBeNull()
  })

  it('master key off: W4\'s sentence on the answer; on: no W4; an unknown key state is P-29, never safe', async () => {
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'key' }, tx: { TransactionType: 'AccountSet', Account: master, SetFlag: 4 }, keyState: { regular_key: other, master_key: 'on', signer_list: null } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.getByText(R.W4_SENTENCE)).toBeTruthy()
    cleanup()
    resetTransmitterRounds()
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'key' }, tx: { TransactionType: 'AccountSet', Account: master, ClearFlag: 4 }, keyState: 'unknown' }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.queryByText(R.W4_SENTENCE)).toBeNull()
    expect(screen.getAllByText('Unknown. The app cannot read this value.')).toHaveLength(3)
  })

  it('the key state sits under "Key state" with its signer list (approved 2026-11-14); an unread list is P-29 alone', async () => {
    const tx = { TransactionType: 'SetRegularKey', Account: master, RegularKey: other }
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'key' }, tx, keyState: { regular_key: null, master_key: 'on', signer_list: { signers: 2, quorum: 2 } } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    const plate = (await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).closest('section')!
    expect(within(plate).getByRole('heading', { name: 'Key state' })).toBeTruthy()
    expect(within(plate).getByText('2 signers, quorum 2')).toBeTruthy()
    cleanup()
    resetTransmitterRounds()
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'key' }, tx, keyState: { regular_key: null, master_key: 'on', signer_list: 'unknown' } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.getByText('Signer list').nextElementSibling?.textContent).toBe('Unknown. The app cannot read this value.')
    expect(screen.getByText(R.SHIPPED_KEYS.masterKeyOn)).toBeTruthy()
  })

  it('story 11: a removal of the set key shows W5; master key off with a black-hole Regular Key shows W2 before W4', async () => {
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'key' }, tx: { TransactionType: 'SetRegularKey', Account: master }, keyState: { regular_key: DEST, master_key: 'on', signer_list: null } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByText(R.W5_SENTENCE)).toBeTruthy()
    cleanup()
    resetTransmitterRounds()
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'key' }, tx: { TransactionType: 'AccountSet', Account: master, SetFlag: 4 }, keyState: { regular_key: 'rrrrrrrrrrrrrrrrrrrrrhoLvTp', master_key: 'on', signer_list: null } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    const w2 = await screen.findByText(R.W2_SENTENCE)
    expect(w2.compareDocumentPosition(screen.getByText(R.W4_SENTENCE)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('story 11 review: W2 and W4 only for SetFlag asfDisableMaster, not another account flag', async () => {
    h.answer.mockResolvedValueOnce(answered({ checks: { type: 'key' }, tx: { TransactionType: 'AccountSet', Account: master, SetFlag: 6 }, keyState: { regular_key: 'rrrrrrrrrrrrrrrrrrrrrhoLvTp', master_key: 'on', signer_list: null } }))
    mount()
    paste(REQUEST)
    await openDataToSign()
    expect(await screen.findByRole('heading', { name: R.DATA_TO_SIGN_TITLE })).toBeTruthy()
    expect(screen.queryByText(R.W4_SENTENCE)).toBeNull()
    expect(screen.queryByText(R.W2_SENTENCE)).toBeNull()
  })

  it('a lock closing while Step5Send.send() is in flight never writes the round (story 18 drive-by fix)', async () => {
    let finish: (v: unknown) => void = () => {}
    h.answer.mockResolvedValue(answered())
    h.transmit.mockReturnValue(new Promise((r) => (finish = r)))
    mount()
    paste(REQUEST)
    await toSignedScanner()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    await openSend()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    })
    expect(transmitterRoundOf(unsynced.id)!.phase.name).toBe('sending')
    await act(async () => useAppStore.setState({ openLocks: {} } as never))
    await act(async () => finish({ status: 'validated', hash: 'H', resultCode: 'tesSUCCESS', ledgerIndex: 4001 }))
    // The write bailed: the round is never moved to 'result' (or anywhere else) after the lock closed.
    expect(transmitterRoundOf(unsynced.id)!.phase.name).toBe('sending')
  })

  it('story 19 (CAP-23): no strip on the progress page while the round is "answered" (steps 1 to 3); it appears once the round reaches "ready"', async () => {
    h.answer.mockResolvedValue(answered())
    mount()
    paste(REQUEST)
    await waitFor(() => expect(screen.getByRole('table')).toBeTruthy())
    expect(transmitterRoundOf(unsynced.id)?.phase.name).toBe('answered')
    expect(screen.queryByText(/Valid until ledger/)).toBeNull()

    await toSignedScanner()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    // The passing scan moves the round to 'ready' and dwells back to the progress page.
    await waitFor(() => expect(transmitterRoundOf(unsynced.id)?.phase.name).toBe('ready'), { timeout: 2000 })
    await waitFor(() => expect(screen.getByText('Valid until ledger 4321')).toBeTruthy())
    expect(screen.getByText('150 ledgers until the time limit')).toBeTruthy()
    expect(screen.getByText('Last validated ledger: 4171')).toBeTruthy()
  })

  it('story 19 (CAP-23): Step5Send\'s own ReadyView shows the strip\'s sub-block too, with the Wallet\'s own Node (not the progress page\'s props by coincidence)', async () => {
    const node = 'wss://custom.example.com'
    const wallet = { ...unsynced, node }
    h.answer.mockResolvedValue(answered())
    useAppStore.setState({ wallets: [wallet], openLocks: { L: { key: {} as CryptoKey, autoLockMinutes: 5 } } } as never)
    mount(wallet)
    paste(REQUEST)
    await toSignedScanner()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    // The dwell completes and the progress page replaces the scanner.
    await waitFor(() => expect(screen.getByRole('table')).toBeTruthy(), { timeout: 2000 })
    // Progress page: the hook already ran with this Wallet's Node.
    expect(screen.getByText('Last validated ledger: 4171')).toBeTruthy()
    expect(h.useValidated.mock.calls.at(-1)).toEqual(['testnet', node])
    fireEvent.click(await screen.findByRole('button', { name: 'Send the transaction' }))
    // Step5Send's own ReadyView: `showValidityWindow` is true and `node` reaches the hook here
    // too — a regression that dropped either prop at this one call site would pass every other
    // test in this file silently (both were stale-mocked before this test existed).
    expect(await screen.findByText('150 ledgers until the time limit')).toBeTruthy()
    expect(screen.getByText('Last validated ledger: 4171')).toBeTruthy()
    expect(h.useValidated.mock.calls.at(-1)).toEqual(['testnet', node])
  })
})
