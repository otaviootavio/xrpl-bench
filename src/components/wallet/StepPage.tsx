import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { BACK_TO_THE_STEPS, STEP_PAGE_LEGEND, YES, NO } from '@/lib/offline-round-words'
import { fill } from '@/lib/transmit-words'

/**
 * The round guide's step-page chrome (round-guide.md "Step pages", story 17):
 * P-75's small legend, then the step's own words as the page's one `<h1>` (with
 * its trailing period, P-68/P-87), which takes focus on arrival — the one focus
 * owner of this view (no nested business content takes focus here; see
 * `OfflineNewTransaction.tsx`/`TransmitScreen.tsx`, which no longer pass their
 * old `headingRef` into `HandoffPlate`/`SigningReview`/`ReadyView` while inside
 * a round view). Confirmed against `key-round-offline-starts.html`'s own
 * `stephead` markup: legend, then `<h1 class="steptitle" tabindex="-1">`.
 */
export function StepPage({ now, total, title, children }: { now: number; total: number; title: string; children: ReactNode }) {
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  // Refocus whenever the title changes too (e.g. the same step-5 page's content swaps between
  // the retry-higher interstitial and the ordinary signing review; both keep row 5 "Now").
  useEffect(() => {
    headingRef.current?.focus()
  }, [title])
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div>
        <p className="panel-legend text-readout-muted">{fill(STEP_PAGE_LEGEND, now, total)}</p>
        <h1 ref={headingRef} tabIndex={-1} className="text-base font-semibold [overflow-wrap:anywhere]">
          {title}
        </h1>
      </div>
      {children}
    </div>
  )
}

/** P-76, "Back to the steps" (round-guide.md "Moving between pages"). `apart`: not full width, apart
 * under a hairline — the Transmit, signing-review and result pages; omitted (full width) elsewhere. */
export function BackToSteps({ onBack, apart = false }: { onBack: () => void; apart?: boolean }) {
  return (
    <div className={apart ? 'border-t border-border pt-3' : ''}>
      <Button type="button" variant="outline" className={apart ? 'w-fit' : 'w-full'} onClick={onBack}>
        {BACK_TO_THE_STEPS}
      </Button>
    </div>
  )
}

/**
 * The round guide's waiting-step (question) page (round-guide.md "Waiting step
 * (question page)"): the step header (via `StepPage`), then the one P-89
 * question in a card plate, then P-90 "Yes" (filled) / "No" (outline), each
 * ≥5.5rem wide. "Yes" is the person's word, not a proof: the next own step
 * proves it. Confirmed against the mock's actual `section.plate` markup: no
 * line is restated between the header and the question.
 */
export function WaitStepPage({
  now,
  total,
  title,
  question,
  onYes,
  onNo,
}: {
  now: number
  total: number
  title: string
  question: string
  onYes: () => void
  onNo: () => void
}) {
  return (
    <StepPage now={now} total={total} title={title}>
      <div className="panel-plate rounded-md px-4 py-3">
        <p className="text-[1.0625rem] font-semibold [overflow-wrap:anywhere]">{question}</p>
      </div>
      <div role="group" className="flex flex-wrap gap-2">
        <Button type="button" className="min-w-[5.5rem]" onClick={onYes}>
          {YES}
        </Button>
        <Button type="button" variant="outline" className="min-w-[5.5rem]" onClick={onNo}>
          {NO}
        </Button>
      </div>
    </StepPage>
  )
}
