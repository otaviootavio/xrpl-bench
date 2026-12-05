import { useId, useState, type ReactNode, type RefObject } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PayloadQr } from '@/components/wallet/PayloadQr'
import { useWakeLock } from '@/hooks/useWakeLock'
import { WRAPPING_KEYS } from '@/components/wallet/wrapping-keys'
import { BACK, COPIED_THE_TEXT, COPY_THE_TEXT, MAKE_THE_CODE_LARGER, QR_ALT, SCAN_COUNT, TEXT_VIEW_LINE, VIEW_SWITCH } from '@/lib/offline-round-words'
import { STILL_VALID_WARNING, TRANSACTION_HASH, fill } from '@/lib/transmit-words'
import { NETWORKS, type NetworkId } from '@/lib/xrpl/networks'

/**
 * The QR hand-off plate (DESIGN.md `qr-handoff-plate`, round-guide.md "Hand-off
 * plate", story 14): its heading, a row with the Network, the plate's own lines,
 * the QR / Text switch (P-70), the per-view line (P-64 for an animated code,
 * P-72 for the Text), the code (one still code or an animated QR, OS-FR-24) or
 * the raw text, "Make the code larger" (P-59, QR view only), the Signed plate's
 * hash, then Copy (P-71, Text view only; P-24 also under it on the Signed
 * plate). The screen stays awake while it is up. No auto-advance: the device
 * cannot know the other side scanned or read it.
 *
 * `heading` is the plate's title ("Data to sign needed", "Data to sign",
 * "Signed transaction"); it takes focus when the plate arrives (`headingRef`).
 * `lines` are the plate's own instruction lines (P-9, P-33, P-57, P-12), shown
 * between the Network row and the switch — never the screen-specific data
 * (checks, key state, warnings) that `children` still carries, now after Copy.
 * `scan` is the round's scan count, shown under the code ("Scan 1 of 3").
 * `signed` names the Signed plate only: its hash (shown after the code, in
 * both views) and the LastLedgerSequence P-24 is filled with after a copy.
 */
export function HandoffPlate({
  heading,
  headingRef,
  network,
  text,
  rawText,
  scan,
  payload,
  lines,
  signed,
  children,
}: {
  heading: string
  /** The payload's name in the QR's text alternative when the heading is not its title (the Unsigned plate, headed by P-33). */
  payload?: string
  scan?: 1 | 2 | 3
  headingRef?: RefObject<HTMLHeadingElement | null>
  network: NetworkId
  /** The QR's own `ur:` text. Unchanged by story 14: the QR view is still fountain codes. */
  text: string
  /** The Text view's raw JSON (story 14), never the QR's `ur:` encoding. */
  rawText: string
  lines?: ReactNode
  /** The Signed plate only. */
  signed?: { hash: string; lastLedgerSequence: number }
  children?: ReactNode
}) {
  const [large, setLarge] = useState(false)
  const [view, setView] = useState<'qr' | 'text'>('qr')
  const [copied, setCopied] = useState(false)
  useWakeLock(true)
  const label = NETWORKS[network].label
  const headingId = useId()
  const rawTextLineId = useId()
  const alt = fill(QR_ALT, payload ?? heading.toLowerCase(), label)

  async function copy() {
    try {
      await navigator.clipboard.writeText(rawText)
    } catch {
      // The status still shows regardless: the text is on screen either way
      // (the pattern `SignedTransactionReview`'s Copy already uses).
    } finally {
      setCopied(true)
    }
  }

  return (
    <section aria-labelledby={headingId} className={`panel-plate flex min-w-0 flex-col gap-3 rounded-md px-4 pb-4 pt-3 ${WRAPPING_KEYS}`}>
      <h2 id={headingId} ref={headingRef} tabIndex={-1} className="text-sm font-semibold [overflow-wrap:anywhere]">
        {heading}
      </h2>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-legend text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-foreground">{label}</span>
        {network === 'mainnet' && <Badge variant="warning">Real funds</Badge>}
        {network === 'devnet' && <Badge variant="warning">Not stable</Badge>}
      </div>
      {lines}
      <Tabs value={view} onValueChange={(v) => setView(v === 'text' ? 'text' : 'qr')}>
        <TabsList variant="switch">
          <TabsTrigger variant="switch" value="qr">
            {VIEW_SWITCH.qrCode}
          </TabsTrigger>
          <TabsTrigger variant="switch" value="text">
            {VIEW_SWITCH.text}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="qr" className="mt-3 flex min-w-0 flex-col gap-2">
          {/* An animated code's own P-64 caption sits directly above it, inside `PayloadQr`. */}
          <PayloadQr text={text} alt={alt} />
          {scan !== undefined && <p className="text-xs text-muted-foreground">{fill(SCAN_COUNT, scan)}</p>}
          <div>
            <Button type="button" variant="outline" size="sm" onClick={() => setLarge(true)}>
              {MAKE_THE_CODE_LARGER}
            </Button>
          </div>
        </TabsContent>
        <TabsContent value="text" className="mt-3 flex min-w-0 flex-col gap-2">
          <p id={rawTextLineId} className="text-sm">
            {TEXT_VIEW_LINE}
          </p>
          <pre
            tabIndex={0}
            aria-describedby={rawTextLineId}
            data-testid="raw-text"
            className="h-[12.5rem] overflow-y-auto whitespace-pre-wrap break-words rounded-sm border border-input bg-background px-2.5 pb-2 pt-2 font-data text-[0.8125rem] leading-[1.4] text-foreground shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.14)] [overflow-wrap:anywhere]"
          >
            {rawText}
          </pre>
        </TabsContent>
      </Tabs>
      {signed && (
        <dl className="grid min-w-0 gap-0.5">
          <dt className="panel-legend [overflow-wrap:anywhere]">{TRANSACTION_HASH}</dt>
          <dd className="font-data text-[0.8125rem] leading-relaxed tracking-tight [overflow-wrap:anywhere]">{signed.hash}</dd>
        </dl>
      )}
      {view === 'text' && (
        <div className="flex min-w-0 flex-col items-start gap-2">
          <Button type="button" variant="outline" onClick={() => void copy()}>
            {COPY_THE_TEXT}
          </Button>
          {/* Rendered from the start as an empty live region, so Copy's words are announced
              when they fill it rather than inserted unannounced; focus stays on Copy. */}
          <div role="status" aria-live="polite">
            {copied && <p className="text-sm">{COPIED_THE_TEXT}</p>}
            {copied && signed && (
              <Alert variant="warning" role="presentation">
                <AlertDescription>{fill(STILL_VALID_WARNING, signed.lastLedgerSequence)}</AlertDescription>
              </Alert>
            )}
          </div>
        </div>
      )}
      {children}
      {large && <LargeCode text={text} alt={alt} onBack={() => setLarge(false)} />}
    </section>
  )
}

/**
 * The code at the size of the screen (P-59); "Back" returns. Sized by CSS, so it
 * follows a rotation or a resize: the smaller of the viewport's width and height
 * less a reserve for the dialog's padding, its close control, an animated code's
 * keys and caption, and "Back". Drawn large once and scaled down.
 */
const LARGE_CODE_STYLE = { width: 'min(calc(100vw - 4rem), calc(100dvh - 17rem))', minWidth: '10rem', height: 'auto' } as const

function LargeCode({ text, alt, onBack }: { text: string; alt: string; onBack: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onBack()}>
      <DialogContent aria-describedby={undefined} className="max-w-[min(100vw,56rem)]">
        <DialogTitle className="sr-only">{MAKE_THE_CODE_LARGER}</DialogTitle>
        <div className="flex min-w-0 flex-col items-center gap-3 pt-6">
          {/* Below the close control, which would otherwise sit over a corner of the code. */}
          <PayloadQr text={text} size={720} alt={alt} imgStyle={LARGE_CODE_STYLE} />
          <Button type="button" variant="outline" onClick={onBack}>
            {BACK}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
