/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HandoffPlate } from '../HandoffPlate'
import { encodeSigned } from '@/lib/qr-codec'
import { BACK, COPIED_THE_TEXT, COPY_THE_TEXT, MAKE_THE_CODE_LARGER, TEXT_VIEW_LINE, VIEW_SWITCH } from '@/lib/offline-round-words'
import { fill, STILL_VALID_WARNING } from '@/lib/transmit-words'

/** The QR hand-off plate (story 6, story 14; EXPERIENCE "QR hand-off plate", "Round timing",
 * P-59; round-guide.md "Hand-off plate", P-70 to P-72). */
const TEXT = encodeSigned({ network: 'mainnet', txBlob: 'ABCD' }).text
const RAW_TEXT = '{\n  "TransactionType": "Payment"\n}'

afterEach(() => {
  cleanup()
  delete (navigator as { wakeLock?: unknown }).wakeLock
  vi.restoreAllMocks()
})

/** Radix Tabs selects a trigger on pointer-down (the repo's own tab tests all drive it this
 * way), not on `click`; arrow-key nav is covered by its own test below. */
function selectView(name: string) {
  fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 })
}

describe('HandoffPlate', () => {
  it('names its heading and the Network, with the Mainnet stamp, the scan count and the alt text; "QR code" is selected and there is no Copy key', async () => {
    render(<HandoffPlate heading="Data to sign needed" network="mainnet" text={TEXT} rawText={RAW_TEXT} scan={1} />)
    expect(screen.getByRole('heading', { name: 'Data to sign needed' })).toBeTruthy()
    // The plate is named by its heading (aria-labelledby), not by a copy of it.
    const region = screen.getByRole('region', { name: 'Data to sign needed' })
    expect(region.getAttribute('aria-label')).toBeNull()
    expect(screen.getByText('Scan 1 of 3')).toBeTruthy()
    expect(await screen.findByAltText('QR code: data to sign needed for Mainnet')).toBeTruthy()
    expect(screen.getByText('Mainnet')).toBeTruthy()
    expect(screen.getByText('Real funds')).toBeTruthy()
    expect(screen.getByRole('tab', { name: VIEW_SWITCH.qrCode, selected: true })).toBeTruthy()
    expect(screen.queryByRole('button', { name: COPY_THE_TEXT })).toBeNull()
  })

  it('Text shows the raw JSON above it (P-72), with "Copy the text"; no scan count in this view', () => {
    render(<HandoffPlate heading="Data to sign needed" network="testnet" text={TEXT} rawText={RAW_TEXT} scan={1} />)
    selectView(VIEW_SWITCH.text)
    expect(screen.getByText(TEXT_VIEW_LINE)).toBeTruthy()
    expect(screen.getByTestId('raw-text').textContent).toBe(RAW_TEXT)
    expect(screen.getByRole('button', { name: COPY_THE_TEXT })).toBeTruthy()
    expect(screen.queryByText('Scan 1 of 3')).toBeNull()
    expect(screen.queryByRole('button', { name: MAKE_THE_CODE_LARGER })).toBeNull()
  })

  it('Copy copies the exact raw text; the status shows and stays, even when the clipboard write rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    Object.assign(navigator, { clipboard: { writeText } })
    render(<HandoffPlate heading="x" network="testnet" text={TEXT} rawText={RAW_TEXT} />)
    selectView(VIEW_SWITCH.text)
    const copyButton = screen.getByRole('button', { name: COPY_THE_TEXT })
    // A real click focuses the button it lands on; jsdom's fireEvent.click does not simulate
    // that side effect, so it is set explicitly to prove the app itself never moves focus away.
    copyButton.focus()
    await act(async () => void fireEvent.click(copyButton))
    expect(writeText).toHaveBeenCalledWith(RAW_TEXT)
    const status = screen.getByRole('status')
    expect(status.textContent).toContain(COPIED_THE_TEXT)
    // Focus stays on Copy.
    expect(document.activeElement).toBe(copyButton)
  })

  it('on the Signed plate, Copy also shows P-24 under it, filled with the LastLedgerSequence, matching SignedTransactionReview\'s shape', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    render(
      <HandoffPlate heading="Signed transaction" network="testnet" text={TEXT} rawText={RAW_TEXT} signed={{ hash: 'HASH', lastLedgerSequence: 91204377 }} />,
    )
    selectView(VIEW_SWITCH.text)
    expect(screen.getByText('Transaction hash')).toBeTruthy()
    expect(screen.getByText('HASH')).toBeTruthy()
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: COPY_THE_TEXT })))
    expect(screen.getByText(fill(STILL_VALID_WARNING, 91204377))).toBeTruthy()
  })

  it('never shows P-24 on a plate with no signed prop (Request/Data-to-sign/Unsigned)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    render(<HandoffPlate heading="Data to sign needed" network="testnet" text={TEXT} rawText={RAW_TEXT} />)
    selectView(VIEW_SWITCH.text)
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: COPY_THE_TEXT })))
    expect(screen.queryByText(/WARNING/)).toBeNull()
  })

  it('keyboard: Tab to the switch, then arrow keys move between "QR code" and "Text"', async () => {
    render(<HandoffPlate heading="x" network="testnet" text={TEXT} rawText={RAW_TEXT} />)
    const tablist = screen.getByRole('tablist')
    const qrTab = screen.getByRole('tab', { name: VIEW_SWITCH.qrCode })
    const textTab = screen.getByRole('tab', { name: VIEW_SWITCH.text })
    // Tab lands on the switch (the tablist itself is the one tab stop on arrival, Radix's own
    // roving-tabindex mechanics), which redirects entry focus to the selected tab, "QR code".
    await act(async () => {
      tablist.focus()
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(document.activeElement).toBe(qrTab)
    // Radix moves focus inside a `setTimeout`, so the next tick must run before it is observed.
    await act(async () => {
      fireEvent.keyDown(qrTab, { key: 'ArrowRight' })
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(document.activeElement).toBe(textTab)
    expect(textTab.getAttribute('aria-selected')).toBe('true')
    await act(async () => {
      fireEvent.keyDown(textTab, { key: 'ArrowLeft' })
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(document.activeElement).toBe(qrTab)
    expect(qrTab.getAttribute('aria-selected')).toBe('true')
  })

  it('"Make the code larger" shows the code filling the screen; "Back" returns', async () => {
    render(<HandoffPlate heading="Data to sign needed" network="testnet" text={TEXT} rawText={RAW_TEXT} />)
    fireEvent.click(screen.getByRole('button', { name: MAKE_THE_CODE_LARGER }))
    const dialog = await screen.findByRole('dialog')
    // Sized by CSS to the viewport, not by a size read at render.
    const img = await waitFor(() => {
      const found = dialog.querySelector('img')
      if (!found) throw new Error('no image yet')
      return found
    })
    expect(img.style.width).toContain('100vw')
    expect(img.style.width).toContain('100dvh')
    fireEvent.click(screen.getByRole('button', { name: BACK }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('holds a screen wake lock while it is up, and releases it when it goes', async () => {
    const release = vi.fn(async () => {})
    const request = vi.fn(async () => ({ release }))
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
    const { unmount } = render(<HandoffPlate heading="x" network="testnet" text={TEXT} rawText={RAW_TEXT} />)
    await waitFor(() => expect(request).toHaveBeenCalledWith('screen'))
    await act(async () => unmount())
    expect(release).toHaveBeenCalled()
  })

  it('releases a wake lock that arrives after the plate is gone', async () => {
    const release = vi.fn(async () => {})
    let resolve: (s: unknown) => void = () => {}
    const request = vi.fn(() => new Promise((r) => (resolve = r)))
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
    const { unmount } = render(<HandoffPlate heading="x" network="testnet" text={TEXT} rawText={RAW_TEXT} />)
    unmount()
    await act(async () => resolve({ release, released: false }))
    expect(release).toHaveBeenCalled()
  })

  it('takes it again when the page comes back after the browser let it go; one request at a time', async () => {
    const sentinels: Array<{ released: boolean; release: () => Promise<void> }> = []
    const request = vi.fn(async () => {
      const s = { released: false, release: vi.fn(async () => {}) }
      sentinels.push(s)
      return s
    })
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
    render(<HandoffPlate heading="x" network="testnet" text={TEXT} rawText={RAW_TEXT} />)
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    // Visible again while still held: no second request.
    await act(async () => document.dispatchEvent(new Event('visibilitychange')))
    expect(request).toHaveBeenCalledTimes(1)
    // The browser let it go (page hidden), then the page is visible again.
    sentinels[0].released = true
    await act(async () => document.dispatchEvent(new Event('visibilitychange')))
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('changes nothing where the browser has no wake lock', () => {
    expect(() => render(<HandoffPlate heading="x" network="testnet" text={TEXT} rawText={RAW_TEXT} />)).not.toThrow()
  })
})
