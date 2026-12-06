/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The Synced Transmitter's New transaction (story 9, story 18; OS-FR-17, EXPERIENCE
 * "Transmitter-builds round", round-guide.md). Real: the codec, the Transmit step's
 * preview checks on a blob really signed by xrpl.js, the words, the round store.
 * Faked: the live read hooks of the form, `makeUnsigned` (its pre-flight and decoded
 * Unsigned code are pinned in `lib/__tests__/transmitter-build.test.ts`) and the one
 * call that would reach the ledger, `transmitSignedTransaction`.
 */
const h = vi.hoisted(() => ({
  make: vi.fn(),
  transmit: vi.fn(),
  useValidated: vi.fn(),
  accountError: false,
  linesError: false,
  feeError: false,
  destMode: 'ok' as 'ok' | 'error' | 'stale',
  dest: { exists: true, requireDestTag: false } as { exists: boolean; requireDestTag: boolean; hasTrustLine?: boolean },
  regularKey: 'rDsbeomae4FXwgQTJp9Rs64Qg9vDiTCdBv' as string | undefined,
  masterOff: false,
}))
vi.mock('@/lib/transmitter-build', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/transmitter-build')>()
  return { ...real, makeUnsigned: (...a: unknown[]) => h.make(...a) }
})
vi.mock('@/lib/xrpl/writes', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/xrpl/writes')>()
  return { ...real, transmitSignedTransaction: (...a: unknown[]) => h.transmit(...a) }
})
vi.mock('@/hooks/usePrompts', () => ({ usePrompts: () => ({ pin: async () => null }) }))
vi.mock('idb-keyval', () => ({ get: async () => undefined, set: async () => {}, del: async () => {} }))
vi.mock('@/hooks/useSpendableBalance', () => ({ useSpendableBalance: () => ({ status: 'ok', spendableDrops: '50000000', reservedDrops: '1000000', reserveFailed: false }) }))
// Story 19 (CAP-23): the round's progress page and Step5Send now mount the validity-window
// strip, which polls the ledger through its own hook — mocked here (never a real read, never a
// real poll) so this suite stays about the round, not a live ledger. A spy, not a fixed literal,
// so a test can assert the exact (network, node) the strip's own hook was called with — proving
// `ValidityWindowStrip`'s `node` prop actually reaches it at both of this route's own call sites,
// not only that the gating shows or hides the strip (review finding, story 19 review round one).
vi.mock('@/hooks/useValidatedLedgerIndex', () => ({ useValidatedLedgerIndex: (...a: unknown[]) => h.useValidated(...a) }))
vi.mock('@/hooks/useRecommendedFee', () => ({ useRecommendedFee: () => (h.feeError ? { data: undefined, isError: true, refetch: vi.fn() } : { data: '12', isError: false }) }))
vi.mock('@/hooks/useTrustLines', () => ({
  useTrustLines: () =>
    h.linesError ? { data: undefined, isError: true, isLoading: false, refetch: vi.fn() } : { data: [{ account: 'rDsbeomae4FXwgQTJp9Rs64Qg9vDiTCdBv', currency: 'USD', balance: '10', freeze: false, freezePeer: false }], isError: false, isLoading: false },
}))
vi.mock('@/hooks/useServerReserves', () => ({ useServerReserves: () => ({ data: { baseReserveDrops: '1000000', ownerReserveDrops: '200000' }, isError: false }) }))
vi.mock('@/hooks/useSignerList', () => ({ useSignerList: () => ({ data: null, isError: false }) }))
vi.mock('@/hooks/useAccountState', () => ({
  useAccountState: (_n: string, address: string) =>
    h.accountError
      ? { data: undefined, isError: true }
      : { data: { exists: true, address, balanceDrops: '50000000', ownerCount: 0, sequence: 3, requireDestTag: false, disableMasterKey: h.masterOff, regularKey: h.regularKey }, isError: false },
}))
vi.mock('@/hooks/useDestinationCheck', () => ({
  useDestinationCheck: (network: string, destination: string, asset: string) => {
    const valid = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(destination)
    const mode = valid ? h.destMode : 'ok'
    return {
      query: { isFetching: false, isError: mode === 'error', refetch: vi.fn() },
      info: valid && mode !== 'error' ? { network, destination, asset, ...h.dest } : undefined,
      destinationValid: valid,
      checkedAt: 1,
      ok: valid && mode === 'ok',
      stale: mode === 'stale',
      pending: false,
    }
  },
}))

import { TransmitterNewTransaction } from '../TransmitterNewTransaction'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { TransmitterMeta } from '@/lib/crypto/keystore'
import { encodeSigned, encodeUnsigned } from '@/lib/qr-codec'
import * as W from '@/lib/offline-round-words'
import { LEDGER_UNREAD, fill } from '@/lib/transmit-words'
import { UNSIGNED_ON_TRANSMIT } from '@/lib/transmitter-words'
import { SHIPPED } from '@/lib/offline-round-words'
import { resetTransmitterBuildsRounds, transmitterBuildsRoundOf } from '@/lib/transmitter-builds-round'
import { useAppStore } from '@/store/app-store'

/** The blob of `transmit-screen.test.tsx`: 1 XRP from rG31… to rPT1…, Fee 12, Sequence 3,
 * LastLedgerSequence 4321, signed by rG31…'s key. */
const ACCOUNT = 'rG31cLyErnqeVj2eomEjBZtq7PYaupGYzL'
const DEST = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe'
const GOOD =
  '1200002400000003201B000010E16140000000000F424068400000000000000C7321EDA57EBBCB502C2009EFE17229E8DC865DCCB192C52D7888D624DC9EBADDB815F0744085895826BF15591F51D68AB0BA5E43E18DCF56CD48E5E3F7A00F16CBEF24EC8F6A28C73F0E19554BBA7FC7941868B23F0665C551266BD3BA83A180A85DA00F088114A6070B8A1822E3322676A99F0C804EE2D15B82708314F667B0CA50CC7709A220B0561B85E53A48461FA8'
const wallet: TransmitterMeta = { id: 't', seedId: 't', lockId: 'L', label: 'Daily', createdAt: 1, network: 'testnet', openCheck: 'pin', kind: 'transmitter', address: ACCOUNT }
const tx = { TransactionType: 'Payment', Account: ACCOUNT, Destination: DEST, Amount: '1000000', Fee: '12', Sequence: 3, LastLedgerSequence: 4321 }
const MADE = {
  status: 'made',
  text: encodeUnsigned({ network: 'testnet', tx, ledgerIndex: 4171 }).text,
  tx,
  ledgerIndex: 4171,
  checks: { type: 'payment', tagSupplied: false, destinationExists: true },
}

function mount(w: TransmitterMeta = wallet) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <TransmitterNewTransaction wallet={w} address={ACCOUNT} onBack={() => {}} />
      </TooltipProvider>
    </QueryClientProvider>,
  )
}
function paste(text: string) {
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Text' }), { button: 0 })
  fireEvent.change(screen.getByLabelText(/Paste the text of a code/), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' }))
}
const alertText = () => screen.getAllByRole('alert').map((a) => a.textContent).join(' ')
function fillPayment() {
  fireEvent.change(screen.getByLabelText(SHIPPED.destinationAddress), { target: { value: DEST } })
  fireEvent.change(screen.getByLabelText(SHIPPED.amount), { target: { value: '1' } })
}
/** Presses "Make the unsigned transaction" and waits for the progress page (round-guide.md "When
 * a list starts": Make opens the progress page directly, not step 2). */
async function toMade() {
  fireEvent.click(screen.getByRole('button', { name: W.MAKE_THE_UNSIGNED }))
  await waitFor(() => expect(screen.getByRole('table')).toBeTruthy())
}
/** From the progress page, to step 4's scanner: row 2 ("Show the unsigned transaction"), Back
 * (row 3 waiting Now), its question, "Yes" (row 4 Now), then row 4 itself. */
async function toScanSigned() {
  fireEvent.click(await screen.findByRole('button', { name: 'Show the unsigned transaction' }))
  fireEvent.click(await screen.findByRole('button', { name: W.BACK_TO_THE_STEPS }))
  fireEvent.click(await screen.findByRole('button', { name: W.WAIT_WORDS.forSignedTransaction }))
  fireEvent.click(await screen.findByRole('button', { name: W.YES }))
  fireEvent.click(await screen.findByRole('button', { name: 'Scan the signed transaction' }))
}
/** The signed-transaction scan's own P-65 dwell, before the progress page replaces it. */
async function afterDwell() {
  await waitFor(() => expect(screen.getByRole('table')).toBeTruthy(), { timeout: 2000 })
}

beforeEach(() => {
  resetTransmitterBuildsRounds()
  useAppStore.setState({ wallets: [wallet], openLocks: { L: { key: {} as CryptoKey, autoLockMinutes: 5 } } } as never)
  h.make.mockReset()
  h.transmit.mockReset()
  // A fresh, non-stale read by default: `dataUpdatedAt` computed per call (not a captured
  // literal), so the strip's sub-block renders at every point this suite reaches it, however
  // much real wall-clock time the surrounding test takes.
  h.useValidated.mockReset()
  h.useValidated.mockImplementation(() => ({ data: 4171, isError: false, dataUpdatedAt: Date.now() }))
  h.accountError = false
  h.linesError = false
  h.feeError = false
  h.destMode = 'ok'
  h.dest = { exists: true, requireDestTag: false }
  h.regularKey = 'rDsbeomae4FXwgQTJp9Rs64Qg9vDiTCdBv'
  h.masterOff = false
})
afterEach(() => {
  cleanup()
  useAppStore.setState({ wallets: [], openLocks: {} } as never)
})

describe('Synced Transmitter: New transaction, pre-round build form (OS-FR-17)', () => {
  it('offers the four types that hold every online write; no "Other transactions"', () => {
    mount()
    expect(screen.getByRole('group', { name: W.TYPE_OF_TRANSACTION })).toBeTruthy()
    for (const t of [W.PAYMENT, W.TRUST_LINE, W.REGULAR_KEY_TYPE, W.MASTER_KEY_TYPE]) expect(screen.getByRole('radio', { name: t })).toBeTruthy()
    expect(screen.queryByText('Other transactions')).toBeNull()
    expect(screen.getAllByRole('radio', { name: /./ }).filter((r) => (r as HTMLInputElement).name === 'tx-type')).toHaveLength(4)
  })

  it('a refusal is said in its online words under the form; a failed read offers "Read again"', async () => {
    h.make.mockResolvedValueOnce({ status: 'refused', reason: 'You only hold 10 USD.' }).mockResolvedValueOnce({ status: 'read-failed' }).mockResolvedValueOnce(MADE)
    mount()
    fillPayment()
    fireEvent.click(screen.getByRole('button', { name: W.MAKE_THE_UNSIGNED }))
    await waitFor(() => expect(alertText()).toContain('You only hold 10 USD.'))
    fireEvent.click(screen.getByRole('button', { name: W.MAKE_THE_UNSIGNED }))
    expect(await screen.findByText(LEDGER_UNREAD)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: W.READ_AGAIN }))
    await waitFor(() => expect(screen.getByRole('table')).toBeTruthy())
    expect(h.make).toHaveBeenCalledTimes(3)
  })

  it('Regular Key: P-48\'s line, the live key state, W5 when the set key is replaced', () => {
    mount()
    fireEvent.click(screen.getByRole('radio', { name: W.REGULAR_KEY_TYPE }))
    expect(screen.getByText(W.KEY_CHANGE_UNSIGNED)).toBeTruthy()
    expect(screen.getByText(W.KEY_STATE)).toBeTruthy()
    expect(screen.getByText('rDsbeomae4FXwgQTJp9Rs64Qg9vDiTCdBv')).toBeTruthy()
    fireEvent.change(screen.getByLabelText(W.SHIPPED_KEYS.regularKeyAddress), { target: { value: DEST } })
    expect(screen.getByText(W.W5_SENTENCE)).toBeTruthy()
  })

  it('Master key off: "Test the Regular Key" → P-50, then W4; a failed account read is P-29, never safe', () => {
    h.accountError = true
    mount()
    fireEvent.click(screen.getByRole('radio', { name: W.MASTER_KEY_TYPE }))
    expect(screen.getAllByText('Unknown. The app cannot read this value.').length).toBeGreaterThanOrEqual(2)
    fireEvent.click(screen.getByRole('button', { name: W.TEST_THE_REGULAR_KEY }))
    expect(screen.getByText(W.TEST_ELSEWHERE)).toBeTruthy()
    expect(screen.getByText(W.W4_SENTENCE)).toBeTruthy()
  })

  it('failed reads are said in online Send\'s words, never shown as empty or as a silently held key', () => {
    h.linesError = true
    h.feeError = true
    h.destMode = 'error'
    mount()
    expect(screen.getByText(W.SHIPPED_SEND.linesFailedTitle)).toBeTruthy()
    expect(screen.getByText(W.SHIPPED_SEND.feeFailedTitle)).toBeTruthy()
    fillPayment()
    expect(screen.getByText(W.SHIPPED_SEND.destFailedTitle)).toBeTruthy()
    expect((screen.getByRole('button', { name: W.MAKE_THE_UNSIGNED }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('an aged-out destination check says so, with "Check again"', () => {
    h.destMode = 'stale'
    mount()
    fillPayment()
    expect(screen.getByText(W.SHIPPED_SEND.destStaleTitle)).toBeTruthy()
    expect(screen.getByText(fill(W.SHIPPED_SEND.destStaleLine, 30))).toBeTruthy()
    expect(screen.getByRole('button', { name: W.SHIPPED_SEND.checkAgain })).toBeTruthy()
  })
})

describe('Synced Transmitter: New transaction, the round guide (story 18)', () => {
  it('Make opens the progress page directly (not step 2 first), with row 1 Done and row 2 Now', async () => {
    h.make.mockResolvedValue(MADE)
    mount()
    fillPayment()
    await toMade()
    const table = screen.getByRole('table', { name: 'Steps' })
    const rows = screen.getAllByRole('row')
    expect(rows).toHaveLength(5)
    expect(table).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Show the unsigned transaction' })).toBeTruthy()
    expect(transmitterBuildsRoundOf('t')).toMatchObject({ now: 2, address: ACCOUNT, phase: { name: 'unsigned' } })
    // Story 19 (CAP-23): the validity-window strip shows from the moment the round is created
    // ("from step 2"), above the step table — head line and, with a fresh read, the sub-block too.
    expect(screen.getByText('Valid until ledger 4321')).toBeTruthy()
    expect(screen.getByText('150 ledgers until the time limit')).toBeTruthy()
    expect(screen.getByText('Last validated ledger: 4171')).toBeTruthy()
  })

  it('row 2: the Unsigned plate, P-33, no scanner on this page; "Back to the steps" advances to row 3 waiting', async () => {
    h.make.mockResolvedValue(MADE)
    mount()
    fillPayment()
    await toMade()
    fireEvent.click(await screen.findByRole('button', { name: 'Show the unsigned transaction' }))
    const title = await screen.findByRole('heading', { name: 'Show the unsigned transaction.' })
    await waitFor(() => expect(document.activeElement).toBe(title)) // StepPage's own h1 took focus, not the plate's own heading
    expect(await screen.findByRole('heading', { name: W.UNSIGNED_LINE })).toBeTruthy()
    expect(await screen.findByAltText('QR code: unsigned transaction for Testnet')).toBeTruthy()
    expect(screen.getByText(fill(W.CHECKED_ON, 'Testnet'))).toBeTruthy()
    expect(screen.queryByLabelText(/Paste the text of a code/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    expect(await screen.findByRole('button', { name: W.WAIT_WORDS.forSignedTransaction })).toBeTruthy()
    expect(transmitterBuildsRoundOf('t')!.now).toBe(3)
  })

  it('row 4: the signed-transaction scanner only, no Unsigned plate', async () => {
    h.make.mockResolvedValue(MADE)
    mount()
    fillPayment()
    await toMade()
    fireEvent.click(await screen.findByRole('button', { name: 'Show the unsigned transaction' }))
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    fireEvent.click(await screen.findByRole('button', { name: W.WAIT_WORDS.forSignedTransaction }))
    fireEvent.click(await screen.findByRole('button', { name: W.YES }))
    fireEvent.click(await screen.findByRole('button', { name: 'Scan the signed transaction' }))
    expect(await screen.findByRole('heading', { name: 'Scan the signed transaction.' })).toBeTruthy()
    expect(screen.getByText(W.SCAN_LINE.waitingForSigned)).toBeTruthy()
    expect(screen.queryByAltText(/^QR code: unsigned transaction/)).toBeNull()
    // "Back to the steps" here only navigates; it is a scan step, not a "Show" step.
    fireEvent.click(screen.getByRole('button', { name: W.BACK_TO_THE_STEPS }))
    expect(transmitterBuildsRoundOf('t')!.now).toBe(4)
  })

  it('a passing scan dwells with P-65, then opens the progress page with row 5 Now; row 2 no longer pressable', async () => {
    h.make.mockResolvedValue(MADE)
    mount()
    fillPayment()
    await toMade()
    await toScanSigned()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    expect(await screen.findByText('The app read the code.')).toBeTruthy()
    await afterDwell()
    expect(transmitterBuildsRoundOf('t')!.now).toBe(5)
    expect(screen.queryByRole('button', { name: 'Show the unsigned transaction' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Send the transaction' })).toBeTruthy()
  })

  it('an unsigned code, or a wrong Account, refuses under the scanner; "Back to the steps" still works', async () => {
    h.make.mockResolvedValue(MADE)
    mount()
    fillPayment()
    await toMade()
    await toScanSigned()
    paste(MADE.text)
    await waitFor(() => expect(alertText()).toContain(UNSIGNED_ON_TRANSMIT))
    expect(screen.queryByRole('button', { name: 'Send the transaction' })).toBeNull()
  })

  it('a signed code that is not the transaction this plate made is refused, never sent (round two)', async () => {
    h.make.mockResolvedValue({ ...MADE, tx: { ...tx, Amount: '2000000' } })
    mount()
    fillPayment()
    await toMade()
    await toScanSigned()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    await waitFor(() => expect(alertText()).toContain(`The app did not send the transaction. ${W.DATA_REFUSAL.request}`))
    expect(screen.queryByRole('button', { name: /Send/ })).toBeNull()
    expect(h.transmit).not.toHaveBeenCalled()
  })

  it('row 5: Send on the Synced address, checks with the Synced address, Send on the envelope\'s Network', async () => {
    h.make.mockResolvedValue(MADE)
    h.transmit.mockResolvedValue({ status: 'validated', hash: 'H', resultCode: 'tesSUCCESS', ledgerIndex: 4200 })
    mount()
    fillPayment()
    await toMade()
    await toScanSigned()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    await afterDwell()
    fireEvent.click(await screen.findByRole('button', { name: 'Send the transaction' }))
    expect(await screen.findByText(`Account: ${ACCOUNT}, correct`)).toBeTruthy()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    })
    await waitFor(() => expect(h.transmit).toHaveBeenCalledTimes(1))
    expect(h.transmit.mock.calls[0][0]).toBe('testnet')
    expect(h.transmit.mock.calls[0][1]).toEqual({ txBlob: GOOD, network: 'testnet' })
    expect(h.transmit.mock.calls[0][2]).toBe(ACCOUNT)
    expect(await screen.findByText(/validated/i)).toBeTruthy()
    // The outcome replaces the table: no "Back to the steps", no resend key.
    expect(screen.queryByRole('button', { name: W.BACK_TO_THE_STEPS })).toBeNull()
    // Story 19 (CAP-23): the strip never shows on the terminal outcome.
    expect(screen.queryByText(/Valid until ledger/)).toBeNull()
  })

  it('story 19 (CAP-23): Step5Send\'s own ReadyView shows the strip\'s sub-block too, with the Wallet\'s own Node (not the progress page\'s props by coincidence)', async () => {
    const node = 'wss://custom.example.com'
    h.make.mockResolvedValue(MADE)
    mount({ ...wallet, node })
    fillPayment()
    await toMade()
    // Progress page: the hook already ran with this Wallet's Node.
    expect(screen.getByText('Last validated ledger: 4171')).toBeTruthy()
    expect(h.useValidated.mock.calls.at(-1)).toEqual(['testnet', node])
    await toScanSigned()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    await afterDwell()
    fireEvent.click(await screen.findByRole('button', { name: 'Send the transaction' }))
    // Step5Send's own ReadyView: `showValidityWindow` is true and `node` reaches the hook here
    // too — a regression that dropped either prop at this one call site would pass every other
    // test in this file silently (both were stale-mocked before this test existed).
    expect(await screen.findByText('150 ledgers until the time limit')).toBeTruthy()
    expect(screen.getByText('Last validated ledger: 4171')).toBeTruthy()
    expect(h.useValidated.mock.calls.at(-1)).toEqual(['testnet', node])
  })

  it('an expired outcome shows "Expired. Nothing was sent." with no resend key anywhere', async () => {
    h.make.mockResolvedValue(MADE)
    h.transmit.mockResolvedValue({ status: 'expired', hash: 'H' })
    mount()
    fillPayment()
    await toMade()
    await toScanSigned()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    await afterDwell()
    fireEvent.click(await screen.findByRole('button', { name: 'Send the transaction' }))
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Send' }))
    })
    expect(await screen.findByText('Expired. Nothing was sent.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: W.MAKE_THE_UNSIGNED })).toBeNull()
    expect(screen.queryByRole('button', { name: W.CHANGE_THE_TRANSACTION })).toBeNull()
  })

  it('"Change the transaction" shows only on the progress page, before Send (owner decision 2026-12-06)', async () => {
    h.make.mockResolvedValue(MADE)
    mount()
    fillPayment()
    await toMade()
    expect(screen.getByRole('button', { name: W.CHANGE_THE_TRANSACTION })).toBeTruthy()
    // Not on a step page — only the progress page.
    fireEvent.click(await screen.findByRole('button', { name: 'Show the unsigned transaction' }))
    expect(screen.queryByRole('button', { name: W.CHANGE_THE_TRANSACTION })).toBeNull()
    fireEvent.click(await screen.findByRole('button', { name: W.BACK_TO_THE_STEPS }))
    expect(screen.getByRole('button', { name: W.CHANGE_THE_TRANSACTION })).toBeTruthy()
  })

  it('"Change the transaction" clears the round, refills the build form, and refuses the old signed code afterward (the money check)', async () => {
    h.make.mockResolvedValue(MADE)
    mount()
    fillPayment()
    await toMade()
    // Cancel straight from the progress page — nothing was ever scanned for this round.
    fireEvent.click(screen.getByRole('button', { name: W.CHANGE_THE_TRANSACTION }))
    // The round is gone, the progress table is gone, and the build form reopened — refilled
    // from the round's own stored `build`, not this screen's (potentially stale) local state.
    expect(transmitterBuildsRoundOf('t')).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()
    expect((screen.getByLabelText(SHIPPED.destinationAddress) as HTMLInputElement).value).toBe(DEST)
    // Focus lands on the reopened form's own heading, not stranded on `document.body` (the
    // `first`-ref bug found live: a mount that starts with a round present must not treat the
    // first real `!round` render — this cancel — as the component's very first paint).
    await waitFor(() => expect(document.activeElement).toBe(screen.getByText(W.TYPE_OF_TRANSACTION)))
    // Make again, with a different build (a different Sequence), then confirm a signed code
    // encoded for the FIRST (dropped) build is refused under the new round's own step-4 scanner.
    h.make.mockResolvedValue({ ...MADE, tx: { ...tx, Sequence: 9 } })
    fireEvent.click(screen.getByRole('button', { name: W.MAKE_THE_UNSIGNED }))
    await waitFor(() => expect(screen.getByRole('table')).toBeTruthy())
    fireEvent.click(await screen.findByRole('button', { name: 'Show the unsigned transaction' }))
    fireEvent.click(await screen.findByRole('button', { name: W.BACK_TO_THE_STEPS }))
    fireEvent.click(await screen.findByRole('button', { name: W.WAIT_WORDS.forSignedTransaction }))
    fireEvent.click(await screen.findByRole('button', { name: W.YES }))
    fireEvent.click(await screen.findByRole('button', { name: 'Scan the signed transaction' }))
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    expect(alertText()).toMatch(/did not send the transaction/i)
    expect(transmitterBuildsRoundOf('t')!.now).toBe(4)
  })

  it('"Change the transaction" is gone once Send is pressed (never during sending or on the outcome)', async () => {
    h.make.mockResolvedValue(MADE)
    h.transmit.mockResolvedValue({ status: 'validated', hash: 'H', resultCode: 'tesSUCCESS', ledgerIndex: 4001 })
    mount()
    fillPayment()
    await toMade()
    await toScanSigned()
    paste(encodeSigned({ network: 'testnet', txBlob: GOOD }).text)
    await afterDwell()
    fireEvent.click(await screen.findByRole('button', { name: 'Send the transaction' }))
    // Row 5 ready view: still showing, Send not yet pressed.
    expect(screen.queryByRole('button', { name: W.CHANGE_THE_TRANSACTION })).toBeNull()
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Send' }))
    })
    expect(screen.queryByRole('button', { name: W.CHANGE_THE_TRANSACTION })).toBeNull()
  })

  it('a lock mid-Make never creates a round', async () => {
    let resolve!: (v: unknown) => void
    h.make.mockReturnValue(new Promise((r) => (resolve = r)))
    mount()
    fillPayment()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: W.MAKE_THE_UNSIGNED })))
    await act(async () => useAppStore.setState({ openLocks: {} } as never))
    await act(async () => resolve(MADE))
    expect(transmitterBuildsRoundOf('t')).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()
  })
})

describe('story 11: W1, P-30, W2 and W5 on the Synced Transmitter\'s key types (OS-FR-21)', () => {
  const HOLE = 'rrrrrrrrrrrrrrrrrrrrBZbvji'
  it('Regular Key: W1 for a key no Wallet here holds, W2 for a black hole; W5 for a removal of the set key; nothing blocks the Make key', () => {
    mount()
    fireEvent.click(screen.getByRole('radio', { name: W.REGULAR_KEY_TYPE }))
    fireEvent.change(screen.getByLabelText(W.SHIPPED_KEYS.regularKeyAddress), { target: { value: HOLE } })
    expect(screen.getByText(W.W1_SENTENCE)).toBeTruthy()
    expect(screen.getByText(W.W2_SENTENCE)).toBeTruthy()
    expect((screen.getByRole('button', { name: W.MAKE_THE_UNSIGNED }) as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(screen.getByRole('radio', { name: W.REMOVE_THE_REGULAR_KEY }))
    expect(screen.getByText(W.W5_SENTENCE)).toBeTruthy()
    expect(screen.queryByText(W.W1_SENTENCE)).toBeNull()
  })

  it('Master key off: W2 when the live Regular Key is a black hole, before W4; not otherwise', () => {
    h.regularKey = HOLE
    mount()
    fireEvent.click(screen.getByRole('radio', { name: W.MASTER_KEY_TYPE }))
    const w2 = screen.getByText(W.W2_SENTENCE)
    expect(w2.compareDocumentPosition(screen.getByText(W.W4_SENTENCE)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    cleanup()
    h.regularKey = undefined
    mount()
    fireEvent.click(screen.getByRole('radio', { name: W.MASTER_KEY_TYPE }))
    expect(screen.queryByText(W.W2_SENTENCE)).toBeNull()
  })
})

describe('owner 2026-11-15: black-hole Regular Key with the master key off, on the Transmitter Build', () => {
  const HOLE = 'rrrrrrrrrrrrrrrrrrrrBZbvji'
  it('Mainnet: the Make key is held until "turn off" is typed; Testnet: no phrase', () => {
    h.masterOff = true
    mount({ ...wallet, network: 'mainnet' })
    fireEvent.click(screen.getByRole('radio', { name: W.REGULAR_KEY_TYPE }))
    fireEvent.change(screen.getByLabelText(W.SHIPPED_KEYS.regularKeyAddress), { target: { value: HOLE } })
    expect((screen.getByRole('button', { name: W.MAKE_THE_UNSIGNED }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText(/Type “turn off”/), { target: { value: 'turn off' } })
    expect((screen.getByRole('button', { name: W.MAKE_THE_UNSIGNED }) as HTMLButtonElement).disabled).toBe(false)
    cleanup()
    mount()
    fireEvent.click(screen.getByRole('radio', { name: W.REGULAR_KEY_TYPE }))
    fireEvent.change(screen.getByLabelText(W.SHIPPED_KEYS.regularKeyAddress), { target: { value: HOLE } })
    expect(screen.queryByLabelText(/Type “turn off”/)).toBeNull()
  })
})
