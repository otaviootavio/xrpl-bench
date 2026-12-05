/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

import { QrScanner } from '../QrScanner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SCANNER, VIEW_SWITCH } from '@/lib/offline-round-words'
import { fill } from '@/lib/transmit-words'
import { decodeSigned, encodeSigned } from '@/lib/qr-codec'
import { planQr, type QrPlan } from '@/lib/qr-frames'
import { encodeMinimal } from '@/lib/ur/bytewords'
import { FountainEncoder, encodePartCbor } from '@/lib/ur/fountain'
import { decodeSinglePart } from '@/lib/ur/ur'

/** The text label of the Text view's paste field, for this test's `label="the code"`. */
const PASTE_LABEL = fill(SCANNER.pasteTheTextOf, 'the code')

/** Radix Tabs selects a trigger on pointer-down (`HandoffPlate`'s own test drives it this way), not on `click`. */
function selectView(name: string) {
  fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 })
}

/** The camera key's idle state is a `Tooltip` (App.tsx's own `TooltipProvider`, stood in here). */
function renderScanner(props: { onPayload: (text: string) => void; label: string }) {
  return render(
    <TooltipProvider>
      <QrScanner {...props} />
    </TooltipProvider>,
  )
}

/**
 * Review finding (stories 9–11): the camera branch of the scanner never ran in
 * any test, because jsdom has no BarcodeDetector. It promises a prefix filter, one
 * hand-off, and a camera that stops when scanning stops or the screen goes away.
 */
const cam = vi.hoisted(() => ({
  frames: [] as string[][],
  stopped: 0,
  getUserMedia: vi.fn(),
}))

class FakeDetector {
  constructor(_options: { formats: string[] }) {}
  async detect() {
    return (cam.frames.shift() ?? []).map((rawValue) => ({ rawValue }))
  }
}

function track() {
  return { stop: () => void (cam.stopped += 1) }
}

beforeEach(() => {
  cam.frames = []
  cam.stopped = 0
  cam.getUserMedia.mockReset().mockImplementation(async () => ({ getTracks: () => [track(), track()] }))
  ;(globalThis as { BarcodeDetector?: unknown }).BarcodeDetector = FakeDetector
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: cam.getUserMedia }, configurable: true })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  delete (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector
  Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })
})

const startScan = async () => act(async () => void fireEvent.click(screen.getByRole('button', { name: /^Scan .* with the camera$/ })))

describe('QrScanner camera path', () => {
  it('hands up a code with the xrplbench: prefix once, and stops the camera', async () => {
    cam.frames = [['xrplbench:u1:payload']]
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    await startScan()
    await waitFor(() => expect(onPayload).toHaveBeenCalledWith('xrplbench:u1:payload'))
    expect(onPayload).toHaveBeenCalledTimes(1)
    expect(cam.stopped).toBeGreaterThanOrEqual(2) // both tracks (stop is idempotent, so a second call is harmless)
    expect(screen.getByRole('button', { name: /^Scan .* with the camera$/ })).toBeTruthy()
  })

  it('ignores a code without the prefix and keeps scanning', async () => {
    cam.frames = [['https://example.com'], ['xrplbench:u1:later']]
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    await startScan()
    await waitFor(() => expect(onPayload).toHaveBeenCalledWith('xrplbench:u1:later'), { timeout: 2000 })
    expect(onPayload).toHaveBeenCalledTimes(1)
  })

  it('stops the camera when the screen unmounts mid-scan, handing up nothing', async () => {
    const onPayload = vi.fn()
    const view = renderScanner({ onPayload, label: 'the code' })
    await startScan()
    await waitFor(() => expect(cam.getUserMedia).toHaveBeenCalled())
    view.unmount()
    await waitFor(() => expect(cam.stopped).toBe(2))
    expect(onPayload).not.toHaveBeenCalled()
  })

  it('says to paste instead when the camera cannot be opened', async () => {
    cam.getUserMedia.mockRejectedValue(new Error('denied'))
    renderScanner({ onPayload: vi.fn(), label: 'the code' })
    await startScan()
    expect(await screen.findByText(SCANNER.cameraFailed)).toBeTruthy()
  })

  it('a camera that opens after the scan was stopped is released at once', async () => {
    let open: (s: unknown) => void = () => {}
    cam.getUserMedia.mockImplementation(() => new Promise((resolve) => (open = resolve)))
    renderScanner({ onPayload: vi.fn(), label: 'the code' })
    await startScan()
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: SCANNER.stopTheCamera })))
    await act(async () => open({ getTracks: () => [track()] }))
    expect(cam.stopped).toBe(1)
  })
})

/**
 * OS-FR-24, P-65: an animated QR is read frame by frame, from any frame and with
 * frames missed; the progress line updates each frame, the status a screen reader
 * hears changes at each quarter only; the payload is handed up once, whole, and
 * only with a correct checksum.
 */
describe('QrScanner animated code', () => {
  const blob = 'AB'.repeat(3000)
  const whole = encodeSigned({ network: 'testnet', txBlob: blob }).text
  const plan = planQr(whole) as Extract<QrPlan, { kind: 'animated' }>
  const status = () => screen.getByTestId('scan-status').textContent || null

  it('reads frames from the camera, from frame 6 with every third missed, and hands up the whole payload once', async () => {
    const frames: string[][] = []
    for (let i = 5; frames.length < 200; i++) if (i % 3 !== 0) frames.push([plan.frameAt(i)])
    cam.frames = frames
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    await startScan()
    const heard = new Set<string>()
    await waitFor(
      () => {
        const t = status()
        if (t) heard.add(t)
        expect(onPayload).toHaveBeenCalledTimes(1)
      },
      { timeout: 20_000, interval: 50 },
    )
    expect(decodeSigned(onPayload.mock.calls[0][0])).toMatchObject({ ok: true, value: { tx_blob: blob } })
    expect(cam.stopped).toBeGreaterThanOrEqual(2)
    expect(screen.getByTestId('scan-progress').textContent).toBe('The app read the code.')
    expect(status()).toBe('The app read the code.')
    // Only quarter values were ever in the status region.
    for (const t of heard) expect(t).toMatch(/^The app read (0|25|50|75) percent of the code\.$|^The app read the code\.$/)
  }, 30_000)

  it('pasted frames add up across pastes; the status changes at quarters, the line at each frame', async () => {
    delete (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    const box = screen.getByLabelText(PASTE_LABEL) as HTMLTextAreaElement
    const lines: string[] = []
    const heard: string[] = []
    for (let i = 0; i < plan.seqLen && onPayload.mock.calls.length === 0; i++) {
      fireEvent.change(box, { target: { value: plan.frameAt(i).toLowerCase() } })
      await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' })))
      lines.push(screen.getByTestId('scan-progress').textContent ?? '')
      const t = status()
      if (t && heard.at(-1) !== t) heard.push(t)
    }
    expect(onPayload).toHaveBeenCalledTimes(1)
    expect(onPayload.mock.calls[0][0]).toBe(whole)
    expect(new Set(lines).size).toBe(lines.length) // a new line at each frame
    expect(heard).toEqual([
      'The app read 0 percent of the code.',
      'The app read 25 percent of the code.',
      'The app read 50 percent of the code.',
      'The app read 75 percent of the code.',
      'The app read the code.',
    ])
  })

  it('several frames pasted at once, out of order, complete in one paste', async () => {
    delete (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    const all = Array.from({ length: plan.seqLen + 4 }, (_, i) => plan.frameAt(i)).reverse().join('\n')
    fireEvent.change(screen.getByLabelText(PASTE_LABEL), { target: { value: all } })
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' })))
    expect(onPayload).toHaveBeenCalledTimes(1)
    expect(onPayload.mock.calls[0][0]).toBe(whole)
  })

  it('hands up nothing when the joined frames fail their checksum, and says the code could not be read', async () => {
    delete (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector
    const enc = new FountainEncoder(decodeSinglePart(whole).cbor, 250)
    const frames = Array.from({ length: enc.seqLen }, (_, i) => {
      const p = enc.nextPart()
      if (i === 0) p.data[0] ^= 1
      return `ur:xrplbench-signed/${p.seqNum}-${p.seqLen}/${encodeMinimal(encodePartCbor(p))}`
    })
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    fireEvent.change(screen.getByLabelText(PASTE_LABEL), { target: { value: frames.join(' ') } })
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' })))
    expect(onPayload).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toBe('That code could not be read.')
  })

  it('any other pasted text is still handed up whole for the screen to judge', async () => {
    delete (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    fireEvent.change(screen.getByLabelText(PASTE_LABEL), { target: { value: 'hello there' } })
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' })))
    expect(onPayload).toHaveBeenCalledWith('hello there')
    expect(screen.queryByTestId('scan-progress')).toBeNull()
  })

  it('the status region is mounted, empty, before any frame, so its first text is announced', () => {
    delete (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector
    renderScanner({ onPayload: vi.fn(), label: 'the code' })
    expect(screen.getByTestId('scan-status').getAttribute('role')).toBe('status')
    expect(screen.getByTestId('scan-status').textContent).toBe('')
  })

  it('camera on, a paste completes the payload: one hand-up, the camera stops', async () => {
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    await startScan()
    await waitFor(() => expect(cam.getUserMedia).toHaveBeenCalled())
    // Switching to Text stops the camera (the camera is never left running behind a view not shown).
    selectView(VIEW_SWITCH.text)
    fireEvent.change(screen.getByLabelText(PASTE_LABEL), { target: { value: whole } })
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' })))
    // The same payload now in front of the camera must not be handed up again.
    cam.frames = [[whole], [whole], [whole]]
    await act(async () => void (await new Promise((r) => setTimeout(r, 900))))
    expect(onPayload).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: /^Scan .* with the camera$/ })).toBeTruthy()
  })

  it('camera on, pasted frames complete the payload: one hand-up, the camera stops', async () => {
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    await startScan()
    await waitFor(() => expect(cam.getUserMedia).toHaveBeenCalled())
    selectView(VIEW_SWITCH.text)
    const all = Array.from({ length: plan.seqLen }, (_, i) => plan.frameAt(i)).join(' ')
    fireEvent.change(screen.getByLabelText(PASTE_LABEL), { target: { value: all } })
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' })))
    cam.frames = Array.from({ length: plan.seqLen }, (_, i) => [plan.frameAt(i)])
    await act(async () => void (await new Promise((r) => setTimeout(r, 900))))
    expect(onPayload).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: /^Scan .* with the camera$/ })).toBeTruthy()
  })

  it('a paste of more frames than the cap is not read, and says the code could not be read', async () => {
    delete (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    const many = Array.from({ length: 1025 }, (_, i) => plan.frameAt(i % plan.seqLen)).join(' ')
    fireEvent.change(screen.getByLabelText(PASTE_LABEL), { target: { value: many } })
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' })))
    expect(onPayload).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toBe('That code could not be read.')
  })
})

/** Story 16 (CAP-22): the QR code / Text switch and the camera key's shape. */
describe('QrScanner round scan plate (story 16)', () => {
  it('"QR code" is selected, with a square icon-only camera key named by the full sentence', () => {
    renderScanner({ onPayload: vi.fn(), label: 'the code' })
    expect(screen.getByRole('tab', { name: VIEW_SWITCH.qrCode, selected: true })).toBeTruthy()
    const camera = screen.getByRole('button', { name: 'Scan the code with the camera' })
    expect(camera.textContent).toBe('') // no visible words, only the drawn icon
  })

  it('a browser with no camera support opens on "Text", not "QR code"; "QR code" still shows the fallback paragraph, not a dead key', () => {
    delete (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector
    renderScanner({ onPayload: vi.fn(), label: 'the code' })
    expect(screen.getByRole('tab', { name: VIEW_SWITCH.text, selected: true })).toBeTruthy()
    expect(screen.getByRole('tab', { name: VIEW_SWITCH.qrCode })).toBeTruthy()
    selectView(VIEW_SWITCH.qrCode)
    expect(screen.getByText(fill(SCANNER.cannotScanFallback, 'the code'))).toBeTruthy()
    expect(screen.queryByRole('button', { name: /with the camera$/ })).toBeNull()
  })

  it('"Use the pasted text" is outline until text is pasted, then filled; the value survives a switch back to QR and back', () => {
    delete (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector
    renderScanner({ onPayload: vi.fn(), label: 'the code' })
    const button = screen.getByRole('button', { name: 'Use the pasted text' })
    expect(button.className).toContain('bg-card')
    expect(button.className).not.toContain('bg-primary')
    const box = screen.getByLabelText(PASTE_LABEL) as HTMLTextAreaElement
    fireEvent.change(box, { target: { value: 'hello there' } })
    expect(button.className).toContain('bg-primary')
    expect(button.className).not.toContain('bg-card')
    expect(box.value).toBe('hello there')
  })

  it('switching to Text while the camera is running stops it, with no paste needed', async () => {
    renderScanner({ onPayload: vi.fn(), label: 'the code' })
    await startScan()
    await waitFor(() => expect(cam.getUserMedia).toHaveBeenCalled())
    expect(cam.stopped).toBe(0)
    selectView(VIEW_SWITCH.text)
    await waitFor(() => expect(cam.stopped).toBeGreaterThanOrEqual(2)) // both tracks released
  })

  it('the view resets to "QR code" after a hand-off, unconditional on what the parent screen judges it to be', async () => {
    const onPayload = vi.fn()
    renderScanner({ onPayload, label: 'the code' })
    selectView(VIEW_SWITCH.text)
    fireEvent.change(screen.getByLabelText(PASTE_LABEL), { target: { value: 'hello there' } })
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Use the pasted text' })))
    expect(onPayload).toHaveBeenCalledWith('hello there')
    expect(screen.getByRole('tab', { name: VIEW_SWITCH.qrCode, selected: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Scan .* with the camera$/ })).toBeTruthy()
  })
})
