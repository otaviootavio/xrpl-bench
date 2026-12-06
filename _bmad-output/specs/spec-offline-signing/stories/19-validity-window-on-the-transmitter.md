---
title: 'Validity window on the Transmitter'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context: []
baseline_commit: '2a7556c28d2504c2b145ee23af9f4562cc932a78'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** CAP-23. The last story in this spec. The Transmitter never shows
how much of a transaction's time limit is left while a round is in progress —
the only place `LastLedgerSequence` appears today is a static, one-time line
in the Transmit step's own check list ("Time limit: valid until ledger {n}",
`transmitter-words.ts`'s `CHECK_LIST.timeLimit`) and, on the Offline Wallet's
own signing review, a similarly static `VALID_UNTIL_LEDGER` line
(`offline-round-words.ts:42`, already shipped, reused here rather than
redefined). Neither live-updates, neither shows how many ledgers remain, and
neither ever appears on the Transmitter's own progress page at all.

**Approach:** Round-guide.md's own "Validity window (CAP-23)" rule (lines
199-209, more detailed and more authoritative than the Story 19 bullet) is
the binding text here:

> Transmitter only. On Transmitter-builds it shows from step 2. On
> Offline-builds it shows only after the Transmitter read the signed
> transaction (its step 5 and the Transmit page). It is never shown on the
> offline phone. It is a recessed strip with P-51 "Valid until ledger {n}", a
> bar (`aria-hidden`), the lamp beside P-81, then P-80. Ledgers left =
> LastLedgerSequence − last validated ledger, computed by one function in
> every place. The lamp is live while open and caution at 30 ledgers or
> fewer; the words do not change. A failed or stale read keeps P-51 and drops
> the bar, P-80 and P-81. Send's guard does not relax. It is plain text, not
> a live region, with one announcement when the lamp turns caution. On the
> Transmit page, the P-25 "Time limit" line is P-51.

Build one shared strip component, fed by one new "ledgers left" function and
one new live-polled, network-scoped query (through the key factory, per
`invoke_dev_with`'s own hint: "the read goes through the key factory and a
failed read is never shown as current"). Insert it in exactly three places:
both routes' own `RoundView` progress pages (gated on the round's own phase,
per the rule above) and the shared `ReadyView` (the Transmit page, used by
both routes' own Send step) behind a new opt-in prop — `ReadyView` is also
rendered by `TransmitScreen.tsx`'s own pre-round cold-paste flow (a Signed/hex
paste with no answered request and no round, CAP-21's own no-network-named
path), which must never show the strip.

**A genuine, narrow exception to an existing architecture rule, stated and
confirmed, not silently worked around.** `Main.tsx`'s own doc comment says:
"Transmit reads the ledger only when it answers a scanned request (story 6)
or when Send is pressed, never through a hook." This rule is about keeping
the Transmitter's own screens free of background network activity when nothing
is actively happening — it predates this story and was never about
account-scoping (OS-FR-4 is about an unsynced Transmitter's *account* reads,
a separate concern). CAP-23 is later-dated and explicitly requires a live,
background-polled read on exactly these screens. The two are reconciled by
scope, not by overriding one with the other: the new polling hook lives
*inside the strip component itself*, so it is mounted — and therefore
polling — only while the strip is actually shown (a round in progress on the
Transmitter-builds route from step 2, or on the Offline-builds route from
step 5 onward, or the Transmit page in either case). A Transmit screen with
no round and no ready view in progress still reads the ledger only on an
explicit scan or Send, exactly as the existing rule says. Update `Main.tsx`'s
doc comment (and any other doc comment stating this rule verbatim) to name
this one exception plainly, rather than leaving the rule's text silently
stale.

## Boundaries & Constraints

**Always:**

- **One new "ledgers left" function, used everywhere this story touches —
  never a second inline subtraction.** `ledgersLeftOf(lastLedgerSequence:
  number, lastValidatedLedger: number): number` returning
  `lastLedgerSequence - lastValidatedLedger` exactly, no offset, no
  flooring inside the function itself (round-guide.md: "computed by one
  function in every place" — the whole point is that the progress-page strip
  and the Transmit-page strip can never silently disagree by using two
  different formulas). Flooring at 0 happens only at the **display** layer
  (the rendered number and the bar's width), never inside this function,
  so the browser check's own assertion ("{n} − {m} = {k}" exactly) holds
  even if a caller later wants the raw, possibly-negative value for some
  other purpose. Neither `windowOf()` (`unsigned-judge.ts`) nor
  `ledgerJumpWarning()` (`offline-round.ts`) is the right fit — both model
  the *offline* device's own blind, time-extrapolated estimate of the
  current ledger, used precisely because that device has no live read; the
  Transmitter is always online here and uses an actual live-polled
  validated-ledger number instead. Put the new function next to the new
  P-80/P-81 words, not inside either existing ledger-math file.
- **New query key, read function and hook — network-scoped, not
  account-scoped, and read only while the strip is mounted.** Add to
  `src/lib/xrpl/query-keys.ts`'s existing "Network-scoped: an exception"
  section (beside `serverReserves`/`recommendedFee`, same shape):
  `validatedLedgerIndex: (network: NetworkId) => ['validatedLedgerIndex',
  network] as const`. Add `fetchValidatedLedgerIndex(network: NetworkId,
  node?: string): Promise<number>` to `src/lib/xrpl/reads.ts`, its own
  `server_state` call (a second one — do not fold this into
  `fetchServerReserves`, which is a different concern polled at a different,
  slower cadence; this codebase's own convention is one fetch function per
  read concern even where two concerns both call `server_state`, matching
  `fetchServerReserves`/`fetchRecommendedFeeDrops`'s own precedent of
  separate functions despite both being server-wide reads), reading
  `res.result.state.validated_ledger.seq` and throwing the same way
  `fetchServerReserves` does when the node has no validated ledger (`vl?.seq
  == null`) — a failed read is never shown as current (`invoke_dev_with`'s
  own words), so this throws rather than returning a stale/default number.
  A new hook, `useValidatedLedgerIndex(network, node?)` in `src/hooks/`,
  `useQuery` with `refetchInterval: 4000` (matching round-guide.md's own
  "{k} falls about every 4 seconds" browser-check cadence) — mirroring
  `useRecommendedFee.ts`'s own exact shape.
- **The strip's own freshness judgement is event-driven, not a ticking
  interval, mirroring `useDestinationCheck.ts`'s existing
  `observedNow`/`expiresAt` discipline — adapted, not copied verbatim,
  because that hook's own underlying read does not poll and this one
  must.** The strip component (not the query hook itself) tracks an
  `observedNow` state seeded at mount (`useState(Date.now)`), with a
  `useEffect` scheduling exactly one `setTimeout` to the moment the current
  read's freshness window would expire (`dataUpdatedAt +
  VALIDITY_WINDOW_FRESHNESS_MS`, re-scheduled whenever `dataUpdatedAt`
  changes because a fresh poll landed) plus the same `visibilitychange`
  catch-up `useDestinationCheck.ts` already uses — never a `setInterval`
  ticking on its own, and never `Date.now()` read directly during render.
  `VALIDITY_WINDOW_FRESHNESS_MS` is a small multiple of the 4000ms poll
  interval (e.g. 10000ms) so that "within a few seconds" of a stalled or
  offline poll (round-guide.md's own Story 19 browser-check item 4), the
  strip's live parts drop. `stale = !query.isError && observedNow >=
  (query.dataUpdatedAt + VALIDITY_WINDOW_FRESHNESS_MS)`; a failed read
  (`query.isError`) drops the live parts immediately, with no freshness
  window to wait out.
- **Stale or failed keeps only P-51; drops the bar, P-80 and P-81 —
  immediately, no partial/dimmed state.** `stale || query.isError` is the
  single gate for everything past the strip's own head line. "Send's guard
  does not relax" (round-guide.md's own words): nothing about this strip's
  own staleness ever loosens the Transmit step's existing checks or
  `writes.ts`'s guards — it is purely a display concern layered on top of
  data that was already being read and checked for other reasons.
- **The strip is plain text, not a live region — one sr-only announcement
  only on the live-to-caution transition, never on mount and never on every
  poll.** No `aria-live` anywhere on the strip's own visible markup (it
  re-renders silently roughly every 4 seconds; an `aria-live` region there
  would announce every tick). Instead, one always-mounted, visually-hidden
  `role="status"` region elsewhere on the same page, whose text is set only
  the instant the tone flips from `'live'` to `'caution'` (track the
  previous tone in a ref; set the announcement only on that one edge, clear
  it on the next tone change back to `'live'` so it can fire again on a
  second caution crossing within the same mount — e.g. if the read recovers
  from stale and the ledgers-left count had already crossed back above 30
  first). Never set on first mount even if the round is already past the
  caution threshold the moment the strip appears.
- **Exact arithmetic, exact words, never reworded.** `k =
  ledgersLeftOf(lastLedgerSequence, lastValidatedLedgerIndex)`, asserted
  exactly by the browser check ("{n} − {m} = {k}") — no fudge offset
  anywhere. The **displayed** count and the bar's width both clamp `k` at a
  floor of 0 (never a negative ledger count or a negative-width bar); the
  bar's width is `clamp(k / 150, 0, 1) * 100%` (`150` is
  `OFFLINE_LEDGER_WINDOW`, `src/lib/offline-window.ts` — reuse the existing
  constant, do not redeclare it), clamped defensively at 100% even though
  `k` should never normally exceed 150 under this story's own flows. P-81
  ("{n} ledgers until the time limit") is used **verbatim** via `fill()`
  even when `n` is 1 — this codebase's standing rule is that an approved
  string is never reworded for grammar (no singular-form special case), and
  round-guide.md's own browser check only ever shows plural counts anyway.
  Caution is `k <= 30` (not `< 30`), matching round-guide.md's own "30
  ledgers or fewer" wording exactly. Caution is conveyed by the lamp's tone
  **and** restated in the visible words via the one announcement above — the
  count/words themselves never change between live and caution (round-guide
  .md: "the words do not change"), so colour is never the sole carrier,
  consistent with this repo's own absolute rule.
- **`P-80`/`P-81` live beside the existing P-66–P-91 range, in
  `offline-round-words.ts`, covered by that file's existing words test —
  not in `transmitter-words.ts`.** Exact text (consequence-texts.md:
  141-142): `P-80 = 'Last validated ledger: {n}'`,
  `P-81 = '{n} ledgers until the time limit'`. `P-51` is already shipped
  (`offline-round-words.ts:42`, `VALID_UNTIL_LEDGER = 'Valid until ledger
  {n}'`) — reuse it directly, do not redefine it under a new name.
- **`CHECK_LIST.timeLimit` in `transmitter-words.ts` is deleted, not
  reworded — its one call site (`TransmitStep.tsx`'s `ReadyView`, the
  `<li>{fill(CHECK_LIST.timeLimit, ...)}</li>` line) switches to
  `VALID_UNTIL_LEDGER` directly.** This text change applies to this `<li>`
  unconditionally — whether or not the strip's own bar/lamp/count sub-block
  also renders beneath it (the pre-round cold-paste flow still shows this
  one line, just without the sub-block). **The one existing test that
  checks this line is `src/lib/__tests__/transmitter-words.test.ts`**,
  which asserts every `CHECK_LIST` field is found as a fragment of P-25's
  row text in EXPERIENCE.md (`['P-25', W.CHECK_LIST.timeLimit]`, matched
  against the spine's own still-current "Time limit: valid until ledger
  {n}" row, EXPERIENCE.md:228). That row is an approved string and must
  **not** be edited to match this story's change — instead, drop the
  `CHECK_LIST.timeLimit` case from that test entirely (with a comment
  citing round-guide.md's own later "the P-25 'Time limit' line is P-51"
  rule as the reason this one row is deliberately no longer checked against
  the P-25 line), and rely on `offline-round-words.ts`'s own existing test
  coverage of `VALID_UNTIL_LEDGER` against P-51's row instead.
- **`ReadyView` gets one new, explicit opt-in prop** (e.g.
  `showValidityWindow: boolean`) rather than inferring whether to show the
  strip from context, plus a new `node?: string` prop (it already receives
  `network`, confirmed by its existing signature, but not `node`, which
  `ValidityWindowStrip` also needs). `ReadyView` has **three** call sites
  today — `TransmitScreen.tsx`'s `Step5Send` (round view),
  `TransmitterNewTransaction.tsx`'s `Step5Send` (round view), and
  `TransmitScreen.tsx`'s own top-level pre-round rendering for a cold
  Signed/hex paste (confirmed by reading the file: `{ready && <ReadyView
  ready={ready} network={wallet.network} ... />}` outside any round, used by
  the CAP-21 no-network-named path). The two round-view call sites pass
  `showValidityWindow={true}` and `node={wallet.node}`; the pre-round
  cold-paste call site passes `showValidityWindow={false}` (or omits it,
  with a default of `false`) and need not pass `node` at all — a cold paste
  with no round is never described by CAP-23's own "from step 2"/"from
  step 5" language, so it must never show the sub-block.
- **Where the strip's own sub-block (bar/lamp/count, not the bare P-51
  line) renders, per route and phase — exact gating, read from the actual
  phase unions, not guessed:**
  - Transmitter-builds route (`TransmitterNewTransaction.tsx`'s `RoundView`,
    `TransmitterBuildsRoundPhase`): on the progress page, whenever
    `page.kind === 'progress'` (the strip sits above `<StepTable>`) **and**
    `round.phase.name !== 'result'` — i.e. from the moment the round is
    created (`phase.name === 'unsigned'`, matching "from step 2") through
    `'ready'`/`'sending'`, never on the terminal outcome. On the Transmit
    page (`Step5Send`'s ready-view branch, `ReadyView` with
    `showValidityWindow`), while `phase.name` is `'ready'` or `'sending'`
    (the outcome branch renders `ResultView` instead, never `ReadyView`, so
    no extra gate is needed there).
  - Offline-builds route (`TransmitScreen.tsx`'s `RoundView`,
    `TransmitterRoundPhase`): on the progress page, only while
    `round.phase.name` is `'ready'` or `'sending'` (matching "only after the
    Transmitter read the signed transaction... its step 5") — **never**
    while `phase.name === 'answered'` (steps 1 to 3, before the signed
    transaction comes back). On the Transmit page, same `ReadyView` opt-in,
    same two phase names.
  - Never on either offline-phone screen (`OfflineNewTransaction.tsx`,
    `OfflineSign.tsx`) — no changes to either file.
  - Never on a wait page, never on an own-step page other than the
    progress page itself, never on the outcome/result page.
- **`StepTable.tsx` gets one new, optional slot** (e.g. `beforeTable?:
  ReactNode`), rendered between its own sr-only `<h1>` and the `<section>`
  that holds the "Steps" `<h2>` and the table — matching round-guide.md's
  own "Progress page" order ("Top to bottom: the validity window... the
  step table..."). This keeps `StepTable.tsx` the single owner of the
  progress page's heading structure (its sr-only `<h1>` must still be the
  first thing in the DOM), rather than having each `RoundView` render the
  strip as an out-of-band sibling above `<StepTable>` with its own
  heading-order assumptions.
- **Drive-by fix, required for this story's own browser check to even be
  drivable in `bun run dev`:** the two pre-existing instances of the
  `mountedRef` dwell-timer guard that story 18's own patch round fixed in
  its *own* two new instances, but explicitly left untouched elsewhere —
  `OfflineNewTransaction.tsx`'s `Step4Scan` and `TransmitScreen.tsx`'s own
  `Step4ScanSigned` — both still lack `mountedRef.current = true` in the
  effect body (only the cleanup sets it, so React StrictMode's dev-only
  double-invoke of mount effects leaves it stuck `false` forever, and
  neither dwell ever navigates again in `bun run dev`). This story's own
  browser check runs round-guide.md's Story 19 item 2 against story 17's
  Offline-builds route live in dev, which would hit exactly this stuck
  state. Fix both (one line each, `mountedRef.current = true` added to the
  effect body, same as story 18's own fix), and flip the one still-open
  `deferred-work.md` entry from story 18 (which already covers both
  instances together) to `resolution`.
- **Money guards named here are untouched:** `writes.ts`'s signing/send
  checks, `previewSignedTransaction()`'s own `CheckedSignedTransaction`
  shape, the existing P-25 checks list's other three lines (signature,
  account, network), `makeUnsigned()`'s `LastLedgerSequence` computation.
  None of these move, change their checks, or change their refusal text as
  part of this story.

**Never:**
- Never compute "ledgers left" with a second, inline subtraction anywhere —
  always through `ledgersLeftOf`.
- Never poll the validated ledger index outside the strip component's own
  mount lifetime — no app-wide or Transmit-screen-wide background poll; the
  exception to "Transmit reads the ledger only on an explicit action" is
  scoped exactly to "while the strip itself is mounted," nothing wider.
- Never show the bar, P-80 or P-81 on a stale or failed read — P-51 alone
  is the floor state, always.
- Never relax any Send/signing guard based on this strip's own freshness or
  staleness.
- Never show the strip's sub-block on `ReadyView`'s pre-round cold-paste
  call site, and never show any part of it on either offline-phone screen.
- Never make the strip itself an `aria-live` region; never announce on
  mount or on every poll — only on the one live-to-caution edge.
- Never reword P-51/P-80/P-81 (no singular-form special-casing, no added
  punctuation or prefix).
- Never widen this story beyond CAP-23's own three screens (the two
  progress pages, the shared Transmit page) — no changes to the money-field
  lists, the existing P-25 checks' other lines, or any approved string
  besides the one named replacement (`CHECK_LIST.timeLimit` →
  `VALID_UNTIL_LEDGER`).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Transmitter-builds: round created | A passing Make (`phase.name === 'unsigned'`) | The progress page's strip appears above the step table: P-51 head, bar, P-81 lamp line, P-80 last-validated line | — |
| Transmitter-builds: round reaches outcome | `phase.name === 'result'` | The strip disappears entirely (the outcome replaces the table; no strip on the outcome page) | — |
| Offline-builds: round at steps 1-3 | `phase.name === 'answered'` | No strip on the Transmitter's own progress page | — |
| Offline-builds: Transmitter reads the signed transaction | `phase.name` becomes `'ready'` | The strip now appears on the progress page | — |
| Transmit page, either route | `ReadyView` rendered from a round view | The strip's sub-block renders beneath the P-25 check list's "Valid until ledger {n}" line | — |
| Transmit page, pre-round cold paste | `ReadyView` rendered from `TransmitScreen.tsx`'s own top-level cold-paste flow, no round | The "Valid until ledger {n}" line still shows (P-25's line, unconditionally renamed); no bar/lamp/count sub-block | — |
| Ledgers fall to 30 or fewer | `k <= 30` | The lamp turns caution; the words (P-81's count, P-80) do not change their text, only the lamp's tone; one sr-only announcement fires once, on this exact transition | A second crossing back above 30 then down to 30 again within the same mount re-announces |
| The validated-ledger read goes stale (no fresh poll within the freshness window) | `observedNow >= dataUpdatedAt + freshness window`, `query.isError` false | The strip keeps only "Valid until ledger {n}"; bar, P-80, P-81 all disappear within a few seconds | Recovering (a fresh poll lands) restores the full strip immediately |
| The validated-ledger read fails outright | `query.isError` | Same as stale: only P-51 remains | — |
| A signed transaction's time limit passes, then Send is pressed | — | The outcome is "Expired. Nothing was sent." — unchanged from today; this story does not touch Send's own guards | — |
| 320px width, 200% zoom | — | The strip's bar/lamp/count wrap without horizontal overflow, matching this codebase's existing money-field/readout conventions | — |

</frozen-after-approval>

## Code Map

**New files:**
- `src/hooks/useValidatedLedgerIndex.ts` — the network-scoped, 4000ms-polled
  query hook, mirroring `useRecommendedFee.ts`'s exact shape.
- A small new validity-window module (e.g. `src/lib/validity-window.ts`) —
  `ledgersLeftOf(lastLedgerSequence, lastValidatedLedger)`, and the
  freshness-window constant (`VALIDITY_WINDOW_FRESHNESS_MS`).
- `src/components/wallet/ValidityWindowStrip.tsx` — the shared strip
  component. Props: `lastLedgerSequence: number`, **`network: NetworkId`,
  `node?: string`** — the same network/node the round's own `sendReady`
  transmits on (confirmed directly in `transmit-step.ts`'s `sendReady`:
  `transmitSignedTransaction(wallet.network, ..., wallet.node, ...)`), never
  derived from the signed envelope's own named network or guessed —
  `useValidatedLedgerIndex(network, node)` cannot run without them, and
  reading the wrong network's ledger index would produce a nonsense `k`
  (Mainnet indexes run roughly 108M, Testnet roughly 22M). Owns
  `useValidatedLedgerIndex`, the `observedNow`/freshness tracking mirroring
  `useDestinationCheck.ts`'s discipline, the bar/lamp/P-80/P-81 markup using
  the existing `Lamp` component — a bare `Lamp` beside the P-81 sentence,
  not `StatusLegend`, since the sentence itself is the adjacent word this
  component's own doc comment calls for — and the one sr-only
  live-to-caution announcement region, **whose text is the same filled
  P-81 sentence shown visibly (e.g. "9 ledgers until the time limit"), no
  new wording** — confirmed directly in EXPERIENCE.md line 536: "One
  announcement only, when the lamp turns caution ([ASSUMPTION], words are
  P-81 as shown)."
- Unit tests for `ledgersLeftOf` (exact-subtraction edge cases, including a
  value above 150 and a negative value, confirming no internal flooring)
  and for `ValidityWindowStrip` (stale/failed drops the sub-block, the
  caution threshold at exactly 30, the one-time announcement fires P-81's
  own filled text verbatim, no `aria-live` anywhere on the visible strip).

**Modified files:**
- `src/lib/xrpl/query-keys.ts` — add `validatedLedgerIndex`.
- `src/lib/xrpl/reads.ts` — add `fetchValidatedLedgerIndex`.
- `src/lib/offline-round-words.ts` — add `P80_LAST_VALIDATED_LEDGER`,
  `P81_LEDGERS_UNTIL_TIME_LIMIT` (naming illustrative) beside the existing
  P-66–P-91 range; no change to the already-shipped `VALID_UNTIL_LEDGER`.
- `src/lib/transmitter-words.ts` — delete `CHECK_LIST.timeLimit`.
- `src/components/wallet/TransmitStep.tsx` — `ReadyView` gains
  `showValidityWindow: boolean`; its "Time limit" `<li>` uses
  `VALID_UNTIL_LEDGER` instead of the deleted `CHECK_LIST.timeLimit`, and
  renders `<ValidityWindowStrip lastLedgerSequence={...} />` beneath it
  when `showValidityWindow` is true.
- `src/pages/kind/TransmitterNewTransaction.tsx` — `RoundView`'s progress
  branch renders `<ValidityWindowStrip lastLedgerSequence={...}
  network={wallet.network} node={wallet.node} />` above `<StepTable>` (via
  its new `beforeTable` slot) while `phase.name !== 'result'`; `Step5Send`
  passes `showValidityWindow` and `node={wallet.node}` to `ReadyView`.
- `src/pages/kind/TransmitScreen.tsx` — `RoundView`'s progress branch does
  the same (`network={wallet.network} node={wallet.node}`), gated on
  `phase.name === 'ready' || phase.name === 'sending'`; `Step5Send` passes
  `showValidityWindow` and `node={wallet.node}` to `ReadyView`; its own
  top-level pre-round `ReadyView` call passes `showValidityWindow={false}`.
  Drive-by fix: `Step4ScanSigned`'s dwell guard gets `mountedRef.current =
  true` in the effect body.
- `src/pages/kind/OfflineNewTransaction.tsx` — drive-by fix only:
  `Step4Scan`'s dwell guard gets the same one-line fix.
- `src/components/wallet/StepTable.tsx` — add the optional `beforeTable`
  slot, rendered between the sr-only `<h1>` and the "Steps" `<section>`.
- `src/pages/Main.tsx` **and** `src/pages/kind/KindWallets.tsx` (`KindShell`'s
  own doc comment: "a Transmitter's Transmit asks for one only to answer a
  request or to send") — both state the same "never through a hook" rule
  in slightly different words; update both to name the one scoped
  exception, not just one of the two.
- `src/lib/__tests__/transmitter-words.test.ts` — drop the
  `['P-25', W.CHECK_LIST.timeLimit]` case (see the Boundaries bullet above
  for the exact reasoning; do not touch EXPERIENCE.md's own P-25 row).
- Confirm no existing test in `transmit-answer.test.tsx` or
  `transmitter-new-transaction.test.tsx` asserts anything about
  `getXrplClient` call counts for an unsynced Transmitter (grepped at spec
  time: none do), so the strip's own new polling cannot silently break such
  an assertion — re-confirm this at implementation time too, since new
  tests may have been added since.

## Tasks & Acceptance

1. `validity-window.ts` (`ledgersLeftOf` + the freshness constant) + its own
   unit tests; the new query key/read function/hook
   (`useValidatedLedgerIndex`). Gates green.
2. `ValidityWindowStrip.tsx` built and tested against a trivial fixture
   (not yet wired to a real screen): stale/failed gating, the caution
   threshold, the one-time announcement, no `aria-live`. Gates green.
3. The words/wiring changes: `P80`/`P81` added, `CHECK_LIST.timeLimit`
   deleted and its one call site + `transmitter-words.test.ts` updated
   (drop the `timeLimit` case, not edit EXPERIENCE.md), `ReadyView`'s new
   `showValidityWindow`/`node` props threaded through all three call sites
   (two with `showValidityWindow={true}` + `node`, one with
   `showValidityWindow={false}`). Gates green.
4. `StepTable.tsx`'s new `beforeTable` slot; both routes' `RoundView`
   progress branches wire the strip in with their own exact phase gating
   and `network`/`node` props. Gates green.
5. The two pre-existing `mountedRef` instances get the one-line fix
   (`OfflineNewTransaction.tsx`'s `Step4Scan`, `TransmitScreen.tsx`'s
   `Step4ScanSigned`); flip the one `deferred-work.md` entry that already
   covers both to `resolution`. Gates green.
6. `Main.tsx`'s doc comment updated to name the one scoped exception.
7. Full round-guide.md "Story 19" browser check, both routes, including
   waiting for the caution threshold (or simulating it by adjusting the
   built transaction's own `LastLedgerSequence` downward for a faster
   check, documented as a deliberate shortcut if taken), toggling
   DevTools' network offline/online, and 320px/200%-zoom. Gates green.

## Implementation Notes

Built per the frozen spec, task order 1 to 7, with a real-browser pass (task 7)
driven live against Testnet.

- **New files, exactly as specified.** `src/lib/validity-window.ts`
  (`ledgersLeftOf`, `VALIDITY_WINDOW_FRESHNESS_MS` — the function returns the
  raw, possibly-negative, possibly-above-150 subtraction with no internal
  flooring, per the frozen Boundaries); `src/hooks/useValidatedLedgerIndex.ts`
  (mirrors `useRecommendedFee.ts`'s shape exactly: `refetchInterval: 4000`);
  `src/components/wallet/ValidityWindowStrip.tsx`.
- **One disclosed deviation from the Code Map's own prop list: `headLine?:
  boolean` (default `true`) added to `ValidityWindowStrip`.** The Code Map
  (unfrozen) lists only `lastLedgerSequence`/`network`/`node`, but the frozen
  Design Notes describe the Transmit-page mock as having "no separate head
  line … just the sub-block under the existing `<li>`" — `TransmitStep.tsx`'s
  `ReadyView` already renders P-51 itself in the P-25 check list
  unconditionally, so the strip must not repeat it there. The two progress
  pages have no such existing line, so they need the strip's own head line.
  `ReadyView` passes `headLine={false}`; both `RoundView`s take the default.
  Confirmed live in the browser: the Transmit page shows "Valid until ledger
  {n}" exactly once (from the check list), with the bar/lamp/P-81/P-80
  sub-block directly beneath it — no duplicate line.
- **The announcement's state update happens during render, not inside a
  `useEffect`.** The frozen Boundaries only says "track the previous tone in a
  ref" and "set the announcement only on that one edge" — it does not mandate
  an effect. `oxlint`'s `react(set-state-in-effect)` rule (`bun run lint
  --deny-warnings`) flagged the first version (`setAnnouncement` called
  synchronously inside a `useEffect` body) as an unnecessary extra render.
  Rewritten using React's own documented "adjusting state when a prop
  changes" idiom: `prevTone`/`announcement` are both plain `useState`, and the
  comparison + `setState` calls happen directly in the component body,
  gated on `tone !== prevTone`. Same externally observable behavior (verified
  by the same unit tests), one fewer render per tone change, and it passes
  the lint rule it previously tripped.
- **`ledgersLeftOf` lives in the new `validity-window.ts`, per Task 1 and the
  Code Map — not "beside the words" as one Boundaries sentence suggests.**
  Boundaries says "put the new function next to the new P-80/P-81 words, not
  inside either existing ledger-math file"; the Code Map and Task 1 both name
  a separate `src/lib/validity-window.ts`. Followed the Code Map/Task
  (a new, small, focused file, consistent with this codebase's own
  convention for `offline-window.ts` itself), noted here as the one place the
  frozen Boundaries text and the (unfrozen) Code Map point slightly
  differently — not a conflict that changes behavior.
- **`CHECK_LIST.timeLimit` deleted; `transmitter-words.test.ts`'s
  `['P-25', W.CHECK_LIST.timeLimit]` case dropped**, with a comment citing
  round-guide.md's later rule, exactly as specified. EXPERIENCE.md's own P-25
  row was not touched.
- **Drive-by fixes, both applied and gates-confirmed:** `OfflineNewTransaction
  .tsx`'s `Step4Scan` and `TransmitScreen.tsx`'s own `Step4ScanSigned` dwell
  guards both gained `mountedRef.current = true` in the effect body (not only
  the cleanup), matching story 18's own fix for its two new instances. The
  one `deferred-work.md` entry that already covered both (story 18, lines
  830-833) flipped from `triage` to `resolution`.
- **Existing tests updated for the new text and the new mounted strip, not
  anticipated up front by the spec text alone:** `transmit-screen.test.tsx`'s
  one assertion of the old `'Time limit: valid until ledger 4321'` line
  updated to `'Valid until ledger 4321'` (the pre-round cold-paste ReadyView);
  `transmitter-new-transaction.test.tsx` and `transmit-answer.test.tsx` both
  gained a `vi.mock('@/hooks/useValidatedLedgerIndex', …)` (a stale/no-data
  fixture) since both suites now mount the round's progress page and/or
  Step5Send, which mount the strip and would otherwise poll a real Node from
  inside `jsdom`. Added one new test to each confirming the gating itself
  live against the real round store (Transmitter-builds: the strip's P-51
  line is present the moment `phase.name === 'unsigned'`, and gone once
  `phase.name === 'result'`; Offline-builds: absent while `'answered'`,
  present once `'ready'`).
- **New coverage added beyond the spec's own explicit list, for symmetry with
  existing conventions already covering the sibling functions:**
  `reads-node.test.ts` gained `fetchValidatedLedgerIndex` in its "every
  ledger read forwards the Wallet's Node" table (that describe block's own
  title would otherwise go stale) plus its own "never invents a ledger index"
  block, mirroring `fetchServerReserves`'s existing one; `query-keys.test.ts`
  gained `validatedLedgerIndex` in "network-scoped keys carries no address
  element"; `invalidateNetworkScoped`'s doc comment and body both updated to
  name the new key, so its own "marks every network-scoped entry stale" claim
  stays true.

## Spec Change Log

(none; no amendment was needed)

## Review Triage Log

Four parallel reviewers ran against the implementation diff, plus the
coordinator's own direct verification and a full re-run of all four gates. No
actual bug was found — a first for this spec's stories — but one real
test-coverage gap and two undisclosed-but-correct departures were flagged.

**Fixed:**
- Verification Gap Reviewer: both route test files mocked
  `useValidatedLedgerIndex` to a fixed stale literal
  (`{data: undefined, dataUpdatedAt: 0}`), so neither `Step5Send` call site's
  own `showValidityWindow`/`node` wiring was ever exercised by anything that
  could fail if it broke — a regression that flipped `showValidityWindow` to
  `false`, or dropped `node`, on either `Step5Send` would have passed every
  existing test silently, since `ValidityWindowStrip` rendered nothing
  observable there regardless (stale data drops the sub-block; `headLine`
  is already `false` on the Transmit page). Fixed in both
  `transmitter-new-transaction.test.tsx` and `transmit-answer.test.tsx`: the
  mock became a spy with a fresh (non-stale) default implementation, and
  each file gained one test that reaches Step5Send's own `ReadyView` with a
  Wallet carrying a distinct, asserted `node` value, checking both that the
  sub-block actually renders there and that the hook's last call matches
  `[network, node]` exactly — proving the wiring, not just the gating
  elsewhere. The existing "Make opens the progress page" test in each file
  also gained an assertion that the sub-block (not only the P-51 head line)
  renders on the progress page itself, now that the default mock is fresh.

**Disclosed, not fixed (by design, flagged for the product owner):**
- UI/Mobile Reviewer: the caution lamp's adjacent word is a live, declining
  ledger count, not a fixed state label the way this repo's other `Lamp`
  uses are ("Live", "Caution"). Round-guide.md is explicit that "the words
  do not change" between live and caution, so the only textual change at
  the crossing moment is the one-time sr-only announcement — a sighted,
  color-blind viewer who isn't present at that exact instant has only the
  declining number itself as the ongoing signal, which is a thinner reading
  of "colour never carries meaning alone" than this repo's other lamps
  give. Correct per the frozen spec; see Design Notes below for the line
  flagging this for the product owner's awareness.
- UI/Mobile Reviewer: the shipped strip stacks the lamp line and "Last
  validated ledger" as two separate vertical lines; the mock's own
  `.vw-marks` CSS lays them out side-by-side (`justify-content:
  space-between`) on wider viewports. Not disclosed as a deviation at
  implementation time the way `headLine` was. See Design Notes below.

## Design Notes

- This is the last story in the offline-signing spec (stories 1-19). Once
  this ships, the next step (per the user's own standing plan, carried
  since before this spec began) is to merge PR #66 into `dev` and open a
  `dev`→`stage` PR — both are deploy-triggering, shared actions that need
  explicit confirmation from the user before being taken, not something to
  do automatically under "approve and continue."
- The architecture-rule exception (`Main.tsx`'s "never through a hook")
  is deliberately narrow and explicit, not a silent override — worth a line
  at the completion summary, same as every other disclosed departure in
  this spec's prior stories.
- `AddressDisplay.tsx`'s relocated `groupsOf` (story 18) and this story's
  own `ledgersLeftOf`/`ValidityWindowStrip` are unrelated; no reuse between
  them beyond both living in small, focused `src/lib`/`src/components`
  files per this codebase's existing convention.
- The mock's own Transmit-page variant of the strip (`.tl` wrapper with no
  `.vw-head`, just the leading `<li>` text followed by the bar/marks
  sub-block) still shows the pre-decision wording ("Time limit: valid until
  ledger {n}") on that one check-list line — round-guide.md's later,
  binding rule ("the P-25 'Time limit' line is P-51") overrides the mock's
  own wording there; the mock's *structure* (no separate head line on the
  Transmit page, just the sub-block under the existing `<li>`) is still the
  right visual reference.
- EXPERIENCE.md's own validity-window passage says, for a failed/stale read,
  "No new words; the build's existing read-failure line applies" — read
  here as satisfied by round-guide.md's own later, more specific rule (keep
  P-51, drop everything else, no additional failure line invented), since
  round-guide.md's CAP-23 text is the binding spine for this story and does
  not itself mention a separate failure line. Written down explicitly so a
  reviewer does not flag "the read-failure line" as a missing requirement.
- **Resolved after the owner's review (2026-12-06):** flagged above as a
  thinner reading of "colour never carries meaning alone" than this repo's
  other `Lamp` uses — the owner asked for a persistent written caution
  marker. Added: the caution tone now renders `StatusLegend tone="caution"`
  ("Caution") in place of the bare `Lamp`, matching this repo's own other
  `Lamp`/`StatusLegend` pairings (`BalancesTab`'s "Live"). The live tone is
  unchanged (still a bare `Lamp`, no adjacent state word, since nothing
  needs flagging there). The P-81 sentence itself is still never reworded —
  "Caution" is a second, separate word next to it, not a replacement — and
  the sr-only announcement still fires P-81's own filled text verbatim,
  untouched by this change. Drops along with the rest of the sub-block on a
  stale/failed read, same as everything else past the P-51 head line. Two
  new tests in `validity-window-strip.test.tsx` cover both the live/caution
  distinction and the stale-drop case.
- **Disclosed layout departure from the mock, found in review round one:**
  the shipped strip stacks the lamp line ("{n} ledgers until the time
  limit") and "Last validated ledger: {n}" as two separate vertical lines.
  The mock's own `.vw-marks` CSS lays these out side-by-side
  (`justify-content: space-between`) on wider viewports. The stacked layout
  was not a deliberate choice stated anywhere at implementation time; it
  arguably reads better at narrow widths (confirmed in this story's own
  320px/200%-zoom check, where a side-by-side layout would have needed its
  own wrap rule), so it was left as shipped rather than changed to match the
  mock exactly — disclosed here the same way `headLine` was.

## Verification

**Gates (2026-12-06, re-verified independently after the Review Triage Log's
fixes, not taken from the implementer's own report):** `bun run lint` green
(oxlint + all seven repo-specific checks). `bun run build` green
(`tsc -b && vite build`). `bun run test` green (182 files, 2896 tests, up
from 2894 before the one patch round). `bun run check:contrast` green
(every token pair, light and dark, plus the four browser-surface literals).

**Browser check (2026-12-06), `bun run dev` against Testnet, one browser tab**
(both an Offline Wallet and a Transmitter Wallet created in the same profile —
the round-guide's "two devices" are simulated by hand-copying text between two
wallet entries in one app, the same way the automated component tests already
do it; a real testnet account funded via the public faucet API so a real
account existed for the Transmitter to build against):

1. **Transmitter-builds route, progress page (phase `unsigned`):** made a
   Master-key (`AccountSet`) unsigned transaction on a Synced Transmitter.
   The progress page showed the strip immediately above the step table: "Valid
   until ledger 271277", a bar, a green lamp beside "150 ledgers until the
   time limit", and "Last validated ledger: 271127" (271277 − 271127 = 150,
   the full window, confirming the exact subtraction). Waited ~9 seconds:
   the count fell to 146 and the last-validated figure advanced to 271131 —
   live polling confirmed against a real node, not a fixture.
2. **Offline phone, same round:** the Offline Wallet's own progress page (its
   step 1-5 list for signing this same transaction) showed no strip at all,
   at any step — confirmed by screenshot at the exact point the round was
   created.
3. **Signed the transaction on the Offline Wallet**, pasted the signed text
   back into the Transmitter's step 4 scanner: passed, dwelt, returned to the
   progress page at `now = 5`, phase `ready` — strip still present and
   live-updating (109 → 102 ledgers over the following steps).
4. **Transmit (Send) page (`ReadyView`, `showValidityWindow` true):** opened
   row 5. The P-25 check list showed "Signature: correct", "Account: …,
   correct", "Network: Testnet", "Valid until ledger 271277" (P-51, no "Time
   limit:" prefix — the renamed line), then the strip's own sub-block
   directly beneath with no duplicate head line: bar, lamp, "107 ledgers
   until the time limit", "Last validated ledger: 271170".
5. **320px/200%-zoom equivalent** (a 160 CSS-px-wide frame, the standard
   WCAG 1.4.10 reflow equivalent of 320px at 200% page zoom): re-ran the
   Transmitter-builds Make flow inside a narrow iframe. "Valid until ledger
   271370" wrapped across two lines, the bar filled the narrow track, "149
   ledgers until the time limit" wrapped under the lamp, and "Last validated
   ledger: 271221" wrapped — no horizontal overflow anywhere in the strip.
6. **Not independently re-verified live:** waiting for the real ~8-minute
   caution threshold, and toggling DevTools' network offline/online against
   a live poll. Both are exercised deterministically and repeatedly by
   `validity-window-strip.test.tsx`'s own fake-timer tests instead (exact
   `k <= 30` threshold, the stale-drop-and-recover cycle, the one-time
   announcement edge, and the before-first-read `dataUpdatedAt === 0` case) —
   documented here as the deliberate shortcut the story's own Process section
   allows. **A real gap the Verification Gap reviewer found, stated plainly
   rather than smoothed over:** those fake-timer tests mock
   `useValidatedLedgerIndex` outright, so they exercise the strip's own
   staleness/caution logic but never the real TanStack Query machinery
   underneath it (`isError`/`dataUpdatedAt` are hand-set, not produced by an
   actual failed `useQuery`) — the global `QueryClient`'s own `retry: 1`
   means a real offline toggle takes one retry-delay longer to surface
   `isError` than the unit tests assume, and the `visibilitychange`
   catch-up listener is never exercised by anything, live or unit-tested, in
   this pass. Neither is money-affecting (both sit entirely on the display
   side of an already-checked transaction), but both are real, named,
   untouched gaps for a future pass, not claimed as covered here
   (`deferred-work.md`).

**Impeccable design audit** (scoped to `ValidityWindowStrip.tsx`,
`TransmitStep.tsx`'s `ReadyView` wiring, and the `StepTable.tsx`
`beforeTable` slot): mechanical detector clean (zero findings). Manual
pass: Accessibility 4/4 (no `:focus`/`:focus-visible`/`outline-none`/
`all:unset` anywhere; the sr-only announcement region is correctly the
only `aria-live` carrier; `StepTable.tsx`'s heading order and `role="table"`
structure stay intact around the new slot), Performance 4/4 (one 4-second
poll, scoped to the strip's own mount lifetime only), Responsive 4/4
(confirmed no overflow at 320px/200%-zoom equivalent, both in the live
browser check and by direct source read of the wrapping/overflow-wrap
classes), Theming 4/4 (every color routes through an existing token, no
new hardcoded values), Implementation Integrity 4/4 (detector clean,
`Lamp` used correctly per its own documented guidance, `ledgersLeftOf`
genuinely the one subtraction site). No P0/P1 findings. One P3-equivalent
note, already disclosed above and in Design Notes: the caution state's
only ongoing textual signal is a declining number rather than a fixed
state word, which is correct per the frozen spec but thinner than this
repo's other `Lamp` uses — flagged for the product owner, not a defect.
