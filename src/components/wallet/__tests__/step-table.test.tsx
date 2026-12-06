/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { StepTable } from '../StepTable'
import type { StepTable as StepTableData } from '@/lib/round-steps'

/** A trivial 3-row fixture (round-steps.ts's own shape), not a real route's table: one "Show …"
 * own row (id 2, show-again until step 3), one waiting row (id 3). */
const TABLE: StepTableData = [
  { id: 1, words: 'Make the thing.', kind: 'own', showAgainUntil: 1 },
  { id: 2, words: 'Show the thing.', kind: 'own', showAgainUntil: 3 },
  { id: 3, words: 'Wait for the other side.', kind: 'wait', showAgainUntil: 3 },
]

afterEach(cleanup)

describe('StepTable (round-guide.md "Progress page", "Step table", story 17)', () => {
  it('is a role="table" named "Steps", with one role="row" per step and the four fixed cells, row 1 first and not pressable once Done', () => {
    render(<StepTable pageTitle="New transaction" table={TABLE} now={2} onPressRow={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'New transaction', level: 1 })).toBeTruthy()
    const table = screen.getByRole('table', { name: 'Steps' })
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(3)
    for (const row of rows) {
      expect(within(row).getAllByRole('cell').length).toBeGreaterThanOrEqual(3)
      expect(within(row).getByRole('rowheader')).toBeTruthy()
    }
    // Row 1: Done, never pressable again (no button, plain text).
    const row1 = rows[0]
    expect(within(row1).getByRole('cell', { name: 'Step 1 of 3.' })).toBeTruthy()
    expect(within(row1).queryByRole('button')).toBeNull()
    expect(within(row1).getByRole('rowheader').textContent).toBe('Make the thing.')
    expect(within(row1).getByText('Done')).toBeTruthy()
  })

  it('the current row has aria-current="step", a pressable button, and no status text on a pending row', () => {
    render(<StepTable pageTitle="New transaction" table={TABLE} now={2} onPressRow={vi.fn()} />)
    const table = screen.getByRole('table', { name: 'Steps' })
    const rows = within(table).getAllByRole('row')
    expect(rows[1].getAttribute('aria-current')).toBe('step')
    expect(within(rows[1]).getByRole('button', { name: 'Show the thing' })).toBeTruthy()
    expect(rows[2].getAttribute('aria-current')).toBeNull()
    expect(within(rows[2]).queryByRole('button')).toBeNull()
  })

  it('a Done "Show …" row stays pressable while `now` is within its showAgainUntil, with its own button', () => {
    const onPressRow = vi.fn()
    render(<StepTable pageTitle="New transaction" table={TABLE} now={3} onPressRow={onPressRow} />)
    const table = screen.getByRole('table', { name: 'Steps' })
    const rows = within(table).getAllByRole('row')
    // Row 2 (id 2) is Done at now=3, and showAgainUntil=3, so still pressable. A Done-but-pressable
    // row keeps its trailing period (only the current row's own button drops it).
    const row2 = rows[1]
    const button = within(row2).getByRole('button', { name: 'Show the thing.' })
    expect(within(row2).getByText('Done')).toBeTruthy()
    fireEvent.click(button)
    expect(onPressRow).toHaveBeenCalledWith(2)
  })

  it('pressing the current row\'s own button calls onPressRow with its id', () => {
    const onPressRow = vi.fn()
    render(<StepTable pageTitle="New transaction" table={TABLE} now={3} onPressRow={onPressRow} />)
    fireEvent.click(screen.getByRole('button', { name: 'Wait for the other side.' }))
    expect(onPressRow).toHaveBeenCalledWith(3)
  })

  it('focuses the current row\'s button on arrival, and moves focus to the new current row\'s button after `now` changes', async () => {
    const { rerender } = render(<StepTable pageTitle="New transaction" table={TABLE} now={2} onPressRow={vi.fn()} />)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Show the thing' })))
    rerender(<StepTable pageTitle="New transaction" table={TABLE} now={3} onPressRow={vi.fn()} />)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Wait for the other side.' })))
  })
})
