import { useEffect, useRef, useState } from 'react'
import { CameraIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { SCAN_COMPLETE, scanProgressWords } from '@/lib/animated-qr-words'
import { CODE_UNREADABLE, MAX_TEXT_LENGTH } from '@/lib/qr-codec'
import { SCANNER, VIEW_SWITCH } from '@/lib/offline-round-words'
import { fill } from '@/lib/transmit-words'
import { ScanSession, isPayloadText, quarterOf } from '@/lib/qr-scan-session'

/** The part of the browser's `BarcodeDetector` this uses (not in `lib.dom`). */
interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>
}
type DetectorCtor = new (options: { formats: string[] }) => Detector

function detectorCtor(): DetectorCtor | null {
  const ctor = (globalThis as { BarcodeDetector?: DetectorCtor }).BarcodeDetector
  return ctor && typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function' ? ctor : null
}

/** A frame of an animated code: `ur:<type>/<seqNum>-<seqLen>/…`. */
const isFrame = (t: string) => /^ur:[a-z0-9-]+\/[0-9]+-[0-9]+\//i.test(t)

/** Pasted frames read in one press, at most: a paste past this is not read at all. */
const MAX_PASTED_FRAMES = 1024

type Progress = { percent: number } | 'complete' | null

/**
 * Takes a payload (OS-FR-24) from the camera where the browser has
 * `BarcodeDetector` and `getUserMedia`, and always from pasted text. Both hand
 * the same string to `onPayload`; judging it is the codec's job. Holds no
 * payload after it is handed up, and stops the camera when it stops scanning
 * or unmounts.
 *
 * An animated QR (OS-FR-24) is read frame by frame into one `ScanSession`, from
 * the camera or from pasted frames, starting at any frame and surviving missed
 * ones; `onPayload` gets the whole payload once, only when its checksum is
 * right. The progress line (P-65) updates at each frame; screen readers hear it
 * at each quarter only.
 */
export function QrScanner({ onPayload, label }: { onPayload: (text: string) => void; label: string }) {
  const [scanning, setScanning] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [pasteError, setPasteError] = useState(false)
  const [progress, setProgress] = useState<Progress>(null)
  const [unreadable, setUnreadable] = useState(false)
  const session = useRef<ScanSession | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const pasteRef = useRef<HTMLTextAreaElement>(null)
  const canScan = detectorCtor() !== null
  // A browser with no camera support opens on Text: the QR view would otherwise
  // have no actionable control, only an explanatory paragraph.
  const [view, setView] = useState<'qr' | 'text'>(canScan ? 'qr' : 'text')
  const [hasPasted, setHasPasted] = useState(false)
  const handoff = useRef(onPayload)
  useEffect(() => {
    handoff.current = onPayload
  })

  /** One code read: true when it completed a payload (already handed up). */
  const take = useRef((text: string): boolean => {
    session.current ??= new ScanSession()
    const wasCollecting = session.current.collecting
    const step = session.current.receive(text)
    if (step.status === 'ignored') return false
    if (step.status === 'failed') {
      setProgress(null)
      setUnreadable(true)
      return false
    }
    setUnreadable(false)
    if (step.status === 'progress') {
      setProgress({ percent: step.percent })
      return false
    }
    setProgress(wasCollecting ? 'complete' : null)
    handoff.current(step.text)
    return true
  })

  useEffect(
    () => () => {
      // Nothing read is kept past the plate.
      session.current?.reset()
    },
    [],
  )

  useEffect(() => {
    if (!scanning) return
    const Ctor = detectorCtor()
    if (!Ctor) return
    let detector: Detector
    try {
      detector = new Ctor({ formats: ['qr_code'] })
    } catch {
      // Queued, not set here: the effect body does not set state synchronously.
      queueMicrotask(() => {
        setCameraError(SCANNER.cameraUnsupported)
        setScanning(false)
      })
      return
    }
    let stopped = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = () => {
      stopped = true
      if (timer) clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
    async function tick() {
      if (stopped) return
      const video = videoRef.current
      if (video) {
        try {
          const found = await detector.detect(video)
          for (const f of found) {
            if (stopped || !isPayloadText(f.rawValue)) continue
            // The camera stays on through the frames of an animated code; a whole payload stops it.
            if (take.current(f.rawValue)) {
              stop()
              setScanning(false)
              return
            }
          }
        } catch {
          // A frame that cannot be read is skipped.
        }
      }
      // No video element yet is a frame to wait for, not the end of the scan.
      if (!stopped) timer = setTimeout(() => void tick(), 250)
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        if (stopped) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        stream = s
        const video = videoRef.current
        if (video) {
          video.srcObject = s
          void video.play().catch(() => {})
        }
        void tick()
      })
      .catch(() => {
        // A rejection that lands after stop or unmount is not news.
        if (stopped) return
        setCameraError(SCANNER.cameraFailed)
        setScanning(false)
      })
    return stop
  }, [scanning])

  function toggle() {
    setCameraError(null)
    setScanning((s) => !s)
  }

  // Switching to Text while the camera is running stops it: the camera is never
  // left running behind a view the user is not looking at.
  function onViewChange(next: string) {
    const v = next === 'text' ? 'text' : 'qr'
    if (v === 'text' && scanning) setScanning(false)
    setView(v)
  }

  function usePasted() {
    const text = pasteRef.current?.value.trim() ?? ''
    if (!text) {
      setPasteError(true)
      return
    }
    setPasteError(false)
    if (pasteRef.current) pasteRef.current.value = ''
    setHasPasted(false)
    // A hand-up from a paste ends the scan: the camera must not hand the same payload up again.
    // It also resets the switch to the QR view (round-guide step 5), unconditional on the
    // outcome the parent screen judges the payload to be.
    const ended = () => {
      setScanning(false)
      // A browser with no camera support has no actionable control on the QR
      // panel (only the fallback paragraph): resetting there would strand a
      // refused paste. Same default as the initial mount.
      setView(canScan ? 'qr' : 'text')
      session.current?.reset()
    }
    // Pasted frames of an animated code (one or several) join the session; anything else is judged whole by the screen.
    const tokens = text.split(/\s+/)
    if (tokens.every(isFrame) && tokens.some(isPayloadText)) {
      if (text.length > MAX_TEXT_LENGTH || tokens.length > MAX_PASTED_FRAMES) {
        setUnreadable(true)
        return
      }
      for (const t of tokens) {
        if (take.current(t)) return ended()
      }
      return
    }
    ended()
    onPayload(text)
  }

  return (
    <div className="flex flex-col gap-2" data-testid="qr-scanner">
      <Tabs value={view} onValueChange={onViewChange}>
        <TabsList variant="switch" aria-label={fill(SCANNER.switchLabel, label)}>
          <TabsTrigger variant="switch" value="qr">
            {VIEW_SWITCH.qrCode}
          </TabsTrigger>
          <TabsTrigger variant="switch" value="text">
            {VIEW_SWITCH.text}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="qr" className="mt-3 flex min-w-0 flex-col gap-2">
          {canScan ? (
            <>
              {/* One stable element across the toggle (never two conditionally-rendered
                  subtrees): a remount on every press would drop a keyboard/screen-reader
                  user's focus to the body. `aria-label` and the tooltip apply only while
                  idle; scanning falls back to the button's own "Stop the camera" text as
                  its accessible name. */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant={scanning ? 'outline' : 'default'}
                    size={scanning ? 'sm' : undefined}
                    className={scanning ? undefined : 'h-16 w-16 p-0'}
                    aria-label={scanning ? undefined : fill(SCANNER.scanWithCamera, label)}
                    onClick={toggle}
                  >
                    {scanning ? SCANNER.stopTheCamera : <CameraIcon size={28} strokeWidth={1.75} />}
                  </Button>
                </TooltipTrigger>
                {!scanning && <TooltipContent>{fill(SCANNER.scanWithCamera, label)}</TooltipContent>}
              </Tooltip>
              {scanning && <video ref={videoRef} muted playsInline className="max-h-56 w-full rounded-md bg-black" />}
              {cameraError && <p role="status" className="text-xs">{cameraError}</p>}
            </>
          ) : (
            <p className="text-xs text-muted-foreground">{fill(SCANNER.cannotScanFallback, label)}</p>
          )}
        </TabsContent>
        <TabsContent value="text" forceMount className="mt-3 flex min-w-0 flex-col gap-2 data-[state=inactive]:hidden">
          <Label htmlFor="qr-paste">{fill(SCANNER.pasteTheTextOf, label)}</Label>
          <textarea
            id="qr-paste"
            ref={pasteRef}
            rows={3}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => setHasPasted(e.currentTarget.value.trim() !== '')}
            aria-invalid={pasteError ? true : undefined}
            aria-describedby={pasteError ? 'qr-paste-error' : undefined}
            className="w-full rounded-md border border-input bg-background px-2.5 py-1 font-data text-[0.8125rem] pointer-coarse:text-base shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.14)] aria-invalid:border-destructive"
          />
          {pasteError && <p id="qr-paste-error" className="text-xs">{SCANNER.pasteFirst}</p>}
          <Button type="button" variant={hasPasted ? 'default' : 'outline'} size="sm" onClick={usePasted}>
            {SCANNER.usePastedText}
          </Button>
        </TabsContent>
      </Tabs>
      {progress !== null && (
        <p aria-hidden="true" className="font-data text-xs" data-testid="scan-progress">
          {progress === 'complete' ? SCAN_COMPLETE : scanProgressWords(progress.percent)}
        </p>
      )}
      {/* Always mounted, so its first text is announced; it changes only when a quarter is passed, not every frame. */}
      <p role="status" className="sr-only" data-testid="scan-status">
        {progress === null ? '' : progress === 'complete' ? SCAN_COMPLETE : scanProgressWords(quarterOf(progress.percent))}
      </p>
      {unreadable && (
        <p role="alert" className="text-xs">
          {CODE_UNREADABLE}
        </p>
      )}
    </div>
  )
}
