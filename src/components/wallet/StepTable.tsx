import { useEffect, useId, useRef, type ReactNode } from 'react'
import { ChevronRightIcon } from 'lucide-react'
import { currentRowLabel, currentRowOf, isShowAgainAvailable, rowStatusOf, type StepTable as StepTableData } from '@/lib/round-steps'
import { STEPS_TABLE_NAME, STEP_NUMBER_LABEL, STEP_STATUS } from '@/lib/offline-round-words'
import { fill } from '@/lib/transmit-words'

/**
 * The round guide's progress-page step table (round-guide.md "Progress page",
 * "Step table", story 17): `role="table"`, named by P-66 ("Steps"), one
 * `role="row"` per step with four fixed `role="cell"`s (number, `rowheader`,
 * status, action). The current row's press control is a real `<button>` inside
 * the `rowheader` cell (never a button wrapping the whole row: that would strip
 * the inner cell/rowheader roles and fail `aria-required-children`); its
 * `::after` reaches across the row for the hit area only, never for focus
 * styling — nothing here styles `:focus`/`:focus-visible`, and the button's own
 * reset touches only `background`, `border`, `padding`, `font` and
 * `text-align` (never `all: unset`, which would also clear `outline` and amount
 * to the banned outline removal utility; docs/agents/ui-and-design-system.md,
 * `docs/decisions.md` §6.3).
 *
 * This component owns the page's own visually-hidden `<h1>` (one per screen,
 * `Main.tsx`'s convention) and the visible "Steps" `<h2>` naming the table. It
 * also owns "focus goes to the current row's button on arrival and after every
 * move of `now`" (round-guide.md "Focus").
 */
export function StepTable({
  pageTitle,
  table,
  now,
  onPressRow,
  beforeTable,
}: {
  /** The screen's own hidden `<h1>` text (its existing tab title, e.g. "New transaction"). */
  pageTitle: string
  table: StepTableData
  now: number
  /** A row's own button was pressed: the current row (own or waiting), or an earlier Done
   * "Show …" row still pressable. */
  onPressRow: (id: number) => void
  /** Story 19 (CAP-23): the Transmitter's own validity-window strip, rendered between this
   * component's own sr-only `<h1>` and the "Steps" `<section>` — round-guide.md's own
   * "Top to bottom: the validity window, the step table" order. Keeps this component the
   * single owner of the progress page's heading structure, rather than each `RoundView`
   * rendering the strip as an out-of-band sibling above `<StepTable>`. Never passed on the
   * offline phone's own progress pages (`OfflineNewTransaction.tsx`), which have no strip. */
  beforeTable?: ReactNode
}) {
  const headingId = useId()
  const currentRef = useRef<HTMLButtonElement | null>(null)
  const current = currentRowOf(table, now)
  const total = table.length

  // Arrival and every move of `now` (including the very first render): the current row's button.
  useEffect(() => {
    currentRef.current?.focus()
  }, [now])

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h1 className="sr-only">{pageTitle}</h1>
      {beforeTable}
      <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2">
        <h2 id={headingId} className="panel-legend">
          {STEPS_TABLE_NAME}
        </h2>
        <div role="table" aria-labelledby={headingId} className="flex min-w-0 flex-col">
          {table.map((row) => {
            const status = rowStatusOf(now, row.id)
            const isCurrent = current?.id === row.id
            const showAgain = !isCurrent && isShowAgainAvailable(table, now, row.id)
            const pressable = isCurrent || showAgain
            return (
              <div
                key={row.id}
                role="row"
                aria-current={isCurrent ? 'step' : undefined}
                className={`relative flex min-w-0 items-center gap-2 border-b border-border py-2.5 last:border-b-0 ${
                  isCurrent ? 'rounded-md bg-primary px-2 text-primary-foreground' : ''
                }`}
              >
                <span role="cell" aria-label={fill(STEP_NUMBER_LABEL, row.id, total)} className="w-5 shrink-0 text-sm tabular-nums">
                  {row.id}
                </span>
                <span role="rowheader" className="min-w-0 flex-1">
                  {pressable ? (
                    <button
                      ref={isCurrent ? currentRef : undefined}
                      type="button"
                      className={`block w-full min-w-0 cursor-pointer border-0 bg-transparent p-0 text-start text-inherit after:absolute after:inset-0 ${
                        isCurrent ? 'font-semibold' : 'underline decoration-dotted underline-offset-2'
                      }`}
                      onClick={() => onPressRow(row.id)}
                    >
                      {isCurrent ? currentRowLabel(row) : row.words}
                    </button>
                  ) : (
                    row.words
                  )}
                </span>
                <span role="cell" className="w-10 shrink-0 text-end text-xs">
                  {status === 'done' ? STEP_STATUS.done : isCurrent ? STEP_STATUS.now : ''}
                </span>
                <span role="cell" className="flex w-4 shrink-0 items-center justify-center">
                  {pressable && <ChevronRightIcon aria-hidden="true" className={isCurrent ? 'size-4' : 'size-3.5 text-muted-foreground'} />}
                </span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
