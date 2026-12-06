/** @vitest-environment jsdom */
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The Transmitter-only validity window (CAP-23, round-guide.md "Validity window",
 * story 19), against a trivial fixture: `useValidatedLedgerIndex` is mocked so this
 * suite controls exactly what a "read" returns, without a real ledger or a real
 * TanStack Query cache. `VALIDITY_WINDOW_FRESHNESS_MS` (10000ms) is real.
 */
const h = vi.hoisted(() => ({ useValidated: vi.fn() }))
vi.mock('@/hooks/useValidatedLedgerIndex', () => ({ useValidatedLedgerIndex: (...a: unknown[]) => h.useValidated(...a) }))

import { ValidityWindowStrip } from '../ValidityWindowStrip'
import { VALIDITY_WINDOW_FRESHNESS_MS } from '@/lib/validity-window'

const NOW = 1_700_000_000_000

/** A query result shaped like `useQuery`'s — only the fields this component reads. */
function query(over: Partial<{ data: number | undefined; isError: boolean; dataUpdatedAt: number }> = {}) {
  return { data: undefined, isError: false, dataUpdatedAt: 0, ...over }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  h.useValidated.mockReset()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('ValidityWindowStrip (CAP-23, round-guide.md "Validity window")', () => {
  it('before the first read lands (dataUpdatedAt 0), shows P-51 only — never "0 ledgers" or NaN', () => {
    h.useValidated.mockReturnValue(query())
    render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" node="wss://node.example.com" />)
    expect(screen.getByText('Valid until ledger 4321')).toBeTruthy()
    expect(screen.queryByText(/ledgers until the time limit/)).toBeNull()
    expect(screen.queryByText(/Last validated ledger/)).toBeNull()
  })

  it('a fresh read shows the bar, the lamp beside P-81, and P-80, with the exact subtraction', () => {
    h.useValidated.mockReturnValue(query({ data: 4300, dataUpdatedAt: NOW }))
    render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByText('Valid until ledger 4321')).toBeTruthy()
    expect(screen.getByText('21 ledgers until the time limit')).toBeTruthy()
    expect(screen.getByText('Last validated ledger: 4300')).toBeTruthy()
  })

  it('a failed read drops the bar, P-80 and P-81 immediately, even with a fresh dataUpdatedAt', () => {
    h.useValidated.mockReturnValue(query({ data: 4300, dataUpdatedAt: NOW, isError: true }))
    render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByText('Valid until ledger 4321')).toBeTruthy()
    expect(screen.queryByText(/ledgers until the time limit/)).toBeNull()
    expect(screen.queryByText(/Last validated ledger/)).toBeNull()
  })

  it('a read older than the freshness window is stale: it drops the bar, P-80 and P-81 within a few seconds, and recovers immediately on a fresh poll', () => {
    h.useValidated.mockReturnValue(query({ data: 4300, dataUpdatedAt: NOW }))
    const { rerender } = render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByText('21 ledgers until the time limit')).toBeTruthy()

    act(() => {
      vi.advanceTimersByTime(VALIDITY_WINDOW_FRESHNESS_MS + 1)
    })
    expect(screen.queryByText(/ledgers until the time limit/)).toBeNull()
    expect(screen.getByText('Valid until ledger 4321')).toBeTruthy()

    // A fresh poll lands (a later dataUpdatedAt): the sub-block comes straight back.
    h.useValidated.mockReturnValue(query({ data: 4310, dataUpdatedAt: Date.now() }))
    rerender(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByText('11 ledgers until the time limit')).toBeTruthy()
  })

  it('caution is k <= 30, not k < 30: 31 ledgers left is live, 30 is caution', () => {
    h.useValidated.mockReturnValue(query({ data: 4290, dataUpdatedAt: NOW })) // 4321 - 4290 = 31
    const { rerender } = render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    const lamp = screen.getByText('31 ledgers until the time limit').previousSibling as HTMLElement
    expect(lamp.getAttribute('data-slot')).toBe('lamp')
    expect(document.querySelector('.text-text-warning')).toBeNull()

    h.useValidated.mockReturnValue(query({ data: 4291, dataUpdatedAt: NOW })) // 4321 - 4291 = 30
    rerender(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(document.querySelector('.text-text-warning')).toBeTruthy()
  })

  it('owner decision 2026-12-06: caution shows a persistent written "Caution" word, not only the lamp\'s colour — live shows no such word, and the P-81 sentence itself never changes either way', () => {
    h.useValidated.mockReturnValue(query({ data: 4290, dataUpdatedAt: NOW })) // k = 31, live
    const { rerender } = render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.queryByText('Caution')).toBeNull()
    expect(screen.getByText('31 ledgers until the time limit')).toBeTruthy()

    h.useValidated.mockReturnValue(query({ data: 4291, dataUpdatedAt: NOW })) // k = 30, caution
    rerender(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByText('Caution')).toBeTruthy()
    // The sentence itself is unchanged (still "30 ledgers…", not reworded) — only the word beside
    // the lamp is new. It now appears twice: once as the visible sentence, once as the sr-only
    // live-to-caution announcement (P-81, untouched by this change) — both are expected.
    expect(screen.getAllByText('30 ledgers until the time limit')).toHaveLength(2)
  })

  it('the written "Caution" word drops along with the rest of the sub-block on a stale or failed read', () => {
    h.useValidated.mockReturnValue(query({ data: 4291, dataUpdatedAt: NOW })) // k = 30, caution
    const { rerender } = render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByText('Caution')).toBeTruthy()
    h.useValidated.mockReturnValue(query({ isError: true }))
    rerender(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.queryByText('Caution')).toBeNull()
  })

  it('the bar is aria-hidden and its width is clamp(k / 150, 0, 1) * 100%', () => {
    h.useValidated.mockReturnValue(query({ data: 4246, dataUpdatedAt: NOW })) // k = 75, half the 150-ledger window
    render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    const bar = document.querySelector('[aria-hidden="true"] > div') as HTMLElement
    expect(bar.style.width).toBe('50%')
  })

  it('a negative k (the window already passed) floors the displayed count and the bar at 0, never negative', () => {
    h.useValidated.mockReturnValue(query({ data: 4350, dataUpdatedAt: NOW })) // 4321 - 4350 = -29
    render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByText('0 ledgers until the time limit')).toBeTruthy()
    const bar = document.querySelector('[aria-hidden="true"] > div') as HTMLElement
    expect(bar.style.width).toBe('0%')
  })

  it('never on mount, even already past the caution threshold: no announcement until a live-to-caution edge, which then fires P-81\'s own filled text verbatim', () => {
    h.useValidated.mockReturnValue(query({ data: 4295, dataUpdatedAt: NOW })) // k = 26, already caution
    const { rerender } = render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByRole('status', { hidden: true }).textContent).toBe('')

    // Back to live (k = 31), then down to caution (k = 30): the one real edge.
    h.useValidated.mockReturnValue(query({ data: 4290, dataUpdatedAt: NOW }))
    rerender(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByRole('status', { hidden: true }).textContent).toBe('')

    h.useValidated.mockReturnValue(query({ data: 4291, dataUpdatedAt: NOW }))
    rerender(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByRole('status', { hidden: true }).textContent).toBe('30 ledgers until the time limit')

    // Crossing back to live clears it, so a second crossing can re-fire.
    h.useValidated.mockReturnValue(query({ data: 4285, dataUpdatedAt: NOW }))
    rerender(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByRole('status', { hidden: true }).textContent).toBe('')

    h.useValidated.mockReturnValue(query({ data: 4291, dataUpdatedAt: NOW }))
    rerender(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    expect(screen.getByRole('status', { hidden: true }).textContent).toBe('30 ledgers until the time limit')
  })

  it('is plain text, not a live region: no aria-live anywhere on the visible strip', () => {
    h.useValidated.mockReturnValue(query({ data: 4290, dataUpdatedAt: NOW }))
    render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" />)
    for (const el of document.querySelectorAll('[aria-live]')) {
      expect(el.getAttribute('role')).toBe('status')
      expect(el.className).toContain('sr-only')
    }
  })

  it('headLine=false omits the P-51 head line (the Transmit page already shows it in the P-25 check list)', () => {
    h.useValidated.mockReturnValue(query({ data: 4300, dataUpdatedAt: NOW }))
    render(<ValidityWindowStrip lastLedgerSequence={4321} network="testnet" headLine={false} />)
    expect(screen.queryByText('Valid until ledger 4321')).toBeNull()
    expect(screen.getByText('21 ledgers until the time limit')).toBeTruthy()
  })
})
