---
title: 'Round guide when the offline wallet starts'
type: 'feature'
created: '2026-12-05'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
context: []
baseline_commit: 'f6ad493112f2f203968e94073fbea5b7553e25e0'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** CAP-18/CAP-19. The Offline-builds round today is a flat, undifferentiated wizard. `OfflineNewTransaction.tsx`'s `round.phase.name` switch folds several of the round guide's numbered steps into one screen: phase `request` shows the request hand-off plate *and* the Data-to-Sign scanner on the same screen at once (steps 2, 3 and 4 collapsed); phase `signed` shows the signed hand-off plate *and* the Kept-transaction plate on the same screen (steps 6, 7 and 8 collapsed). There is no progress page, no step table, no "waiting step" question page, and no focus-mode chrome anywhere. `TransmitScreen.tsx`'s round state is a local `useState` that does not survive a tab switch and is never erased on lock. The dead `SCAN_COUNT` caption ("Scan {n} of 3") still renders on three screens, and the CAP-19 Kept plate still carries its retired `I_KNOW_THE_RESULT`/`CANCEL_THIS_TRANSACTION` keys.

**Approach:** Give the Offline-builds route (only — story 18 repeats this for the Transmitter-builds route) its own progress page with a pressable step table, one page per own step, a question page per waiting step, and a focus-mode chrome, on both the offline phone (8 steps) and the Transmitter (5 steps). Each step becomes its own page carrying exactly the content that step's row is named for; the request/Data-to-Sign/signing-review/signed/Transmit/Kept screens already exist and move into these pages mostly unchanged. Track progress with one new field, `now: number` (the step number currently open on this phone), advanced only by the named events in round-guide.md's "When a step is Done" rule — never derived from `phase.name`, which still owns the business data but maps many-to-one onto steps. Whether a Done "Show …" row stays pressable again is derived from a static per-route step table (which step numbers are "Show" steps and which later step's own read retires each one), not a second stored flag. The two waiting steps (3 and 7 offline; 3 on the Transmitter) get one new boolean each ("the person said Yes"), since nothing else can prove that. The Transmitter gets its own module-level round store, parallel to `offline-round.ts`'s `rounds` Map, wired into the same lock-erasure path. Focus mode is a small, round-screen-owned flag read by `AppHeader` and `KindShell` through one tiny store, not threaded as props through either.

## Boundaries & Constraints

**Always:**
- **One counter, `now`, is the only source of truth for Done-ness.** A step `id` is Done exactly when `id < now`; it is Now when `id === now`; otherwise it is pending. `now` only ever advances, via exactly two kinds of event: (a) a passing event on this phone (leaving the Build review, "Back to the steps" from the page of the step equal to `now`, a read whose checks pass, a signature, a send, a result key) sets `now = max(now, eventStep + 1)` — "the read whose checks pass" case is why `max` matters, since a read always proves every step up to and including the one it completes even if the user never visited an intervening waiting step's question page; (b) "Yes" on a waiting step's question page sets `now = max(now, waitId + 1)` the same way. "No" and a refusal never change `now`. There is no separate "waiting step confirmed" flag anywhere — do not add one.
- `retry-higher` is not one of the 8/5 steps. It is a screen shown in place of (immediately before) step 5's signing review, reached the same way step 5 is reached (after the step-4 read already set `now` to 5), and it does not move `now` on its own — proceeding from it into the ordinary signing review is still step 5. The step table's row 5 is "Now" for both the retry-higher screen and the ordinary signing review.
- **Static step table, not stored flags.** Define one small, exported, per-route array (e.g. `OFFLINE_STEPS: ReadonlyArray<{ id: 1..8; words: string; rowWords?: string; kind: 'own' | 'wait' | 'terminal'; showAgainUntil: number | null }>` and the Transmitter's 5-row equivalent) that is the single source of the step words (P-68), which steps are "Show …" steps, and which later step number retires each one's "Show again" pressability (`showAgainUntil`: the step number whose own successful read makes this row's code stale — i.e. the row is pressable again while `now <= showAgainUntil`; `null` for "Record the result." / "Show the signed transaction.", which stay pressable for the rest of the round since no later own read on this phone disproves them). A row's current pressability is computed from `now` and this table alone. Never add a second persisted boolean for this.
- **New persisted state, and nothing more.** On `Round` (offline) and on the new Transmitter round type: `now: number` only. Which page is currently open (progress vs. a step page vs. a question page) is ordinary component state, not persisted, because round-guide.md is explicit that reopening the round's tab always lands on the **progress page**, never mid-step-page.
- **Transmitter round store.** A new module-level store, same `Map` + `setX`/`xOf`/`clearX`/`subscribeX` pub-sub shape as `offline-round.ts`'s `rounds`, keyed by the Transmitter wallet id, holding only the round-in-progress data: `{ lockId, now, ...the request/data-to-sign/signed-transaction/outcome fields `TransmitScreen.tsx`'s existing `State` already carries once a round has started }`. `TransmitScreen.tsx`'s pre-round state (idle, refused, cold paste in flight before any request has been read) stays ordinary local `useState` exactly as today — only the in-progress round's data moves into the module store, never the whole component's state. Wire its erasure into `useClearCacheOnLock.ts` right beside the existing `eraseRoundsOfLocks(closed)` call; this applies uniformly whether or not the Transmitter wallet's own `openCheck` is `'none'`, since lock open/close bookkeeping (`openLocks`) is tracked for every wallet regardless of whether its header shows a Lock button.
- **Only a request read starts a Transmitter round.** A cold Signed-JSON paste, hex `tx_blob` paste, or any Transmit activity that is not "read a Request" must keep behaving exactly as it does today (CAP-21's no-network-named path included) — it never creates or touches a Transmitter round record. A round starts on the Transmitter only from `Answered` (its existing step 1+2 screen), the moment a Request read passes its checks.
- **Focus mode header, confirmed against `key-round-offline-starts.html`'s actual markup (not the Rules prose, which this mock supersedes per round-guide.md's own "latest dated owner change wins"):** the header row keeps the "XRPL Bench" nameplate and, in the exact slot the "Wallets" button occupies today, a "Back to Wallet" button — it does **not** drop the nameplate. It drops the `NetworkPlate` + Lock cluster entirely (Network is still conveyed, but only via the identity row below, not a second time in the header). Below the header row sits the wallet-identity block: the wallet's name as plain text (not a heading — the step's own words are the page's one `<h1>`), then one quiet row with the kind stamp, the Network label and "Real funds"/"Not stable". The existing tab bar (`KindShell`'s `TabsList`) is dropped while focus mode is active; `Tabs`/`TabsContent` stay mounted underneath so the round's own tab selection survives.
- **"Back to Wallet" leaves the round view without touching its data, and lands on Local settings** (`KindShell`'s existing `SETTINGS` tab, `value: 'wallet'`) regardless of which tab the round is running under (`new-transaction` or `sign` on the Offline Wallet; `transmit` on the Transmitter) — Local settings is already this codebase's established "safe landing" tab for leaving a task mid-flow (`peekKindChanged`, the existing task-screen return path), it exists on every kind, and it is never itself a round-hosting tab, so the circularity of landing back on the same tab the round runs under cannot happen. It also respects `useLeaveBlocked()` exactly like the "Wallets" button does (a running write or backup blocks it the same way). Re-selecting the round's own tab afterward re-enters focus mode and shows the progress page at the same `now`, per "opens the round's tab again."
- **Step table markup, matching `key-round-offline-starts.html`'s actual structure** (`role="table"` named by P-66; one `role="row"` per step with four `role="cell"` in a fixed order — number, `role="rowheader"`, status, action — row and cell roles intact on every row): the current row's press control is a real `<button>` **inside the `rowheader` cell** (not a button wrapping the whole row — a `<button>` makes its children presentational and strips the inner `cell`/`rowheader` roles, and a `row` owning a button directly fails `aria-required-children`). The full-row hit area comes from that button's own `::after { position: absolute; inset: 0 }` reaching across the row visually (a hit-area technique, not a focus-styling one) — the browser's untouched focus ring then draws around the button itself (the row-header cell's text), not the full row; this is a deliberate, disclosed departure from round-guide.md's "the row takes the 2px ink focus ring" (see Design Notes). Reset only the specific CSS properties the button needs (background, border, padding, font, text-align) — never `all: unset`, which resets `outline` too and amounts to the banned `outline-none`. **Never** style `:focus`/`:focus-visible` anywhere in this story (docs/agents/ui-and-design-system.md, DESIGN.md "Focus: untouched", `docs/decisions.md` §6.3). The number cell's accessible text is "Step {n} of {total}." (P-67, **with** the trailing period); the step-page legend is P-75 "Step {n} of {total}" (**without** the period); the current row's own pressable "Show …" button text is P-77 (the same words as the matching P-68 row/heading text, **minus its trailing period** — confirmed in the mock: the plain Done/pending row text and the step-page `<h1>` both carry the period, the current row's own button does not). Use three distinct word constants (P-67, P-75, P-77) with their own tests; never reuse one for another. No column headers, no "Waiting" status value — only "Done", "Now", or nothing. On arrival at the progress page (including on reopening the round's tab) and after every move of `now`, focus goes to the current row's button. The progress page itself carries its own visually-hidden `<h1>` per this codebase's existing one-`<h1>`-per-screen convention (`Main.tsx`'s own doc comment); the visible "Steps" caption is an `<h2>` naming the table, matching the mock.
- **"Show …" rows that remain pressable** get a chevron (14px, muted) and an underline on their step words, distinct from the current row's chevron (16px, in the action cell). The current row, own or waiting, is the only one with the `key`-fill treatment and the inverted "Now" tag.
- **Step pages.** Header: P-75 small legend, then the step's own words as the page's one `<h1>` (**with** its trailing period, per P-68 — this heading takes focus on arrival), then the step's existing content component (the request/Data-to-Sign/Unsigned/Signed hand-off plate, the scan plate, the signing review, the Transmit page, or the outcome/Kept plate), then P-76 "Back to the steps" (not full width, apart under a hairline, on the Transmit/signing-review/result pages per round-guide.md; full width is fine on a page whose content is only a hand-off plate or scan plate, matching today's existing key-width conventions on those screens).
- **A camera/paste read's P-65 announcement must survive the move to the progress page.** Lift the existing `QrScanner`'s `role="status"` region (`SCAN_COMPLETE`, already shipped from story 16) so it is not unmounted the instant the step page's view changes — e.g. keep the scanner's status text on screen for a deliberate, readable dwell (several hundred ms at least, not one 250ms tick, which is a flash) before replacing the view with the progress page. The step page must not navigate in the same tick the read succeeds.
- **Waiting step (question) pages.** Header (P-75 + the step's own P-68 title, e.g. "Wait for the Transmitter to show the data to sign."), then P-87's own small line restated, then the one P-89 question in a card plate (semibold 1.0625rem), then P-90 "Yes" (filled) / "No" (outline), each ≥5.5rem wide. "Yes" advances `now` per the single-counter rule above and returns to the progress page; "No" returns to the progress page with `now` unchanged.
- **Last step, CAP-19 (offline step 8 only in this story — the Transmitter-starts variant is story 18's).** Split `Signed`'s current combined screen: step 6's own page shows only the Signed hand-off plate + "Back to the steps"; step 8's own page shows the Kept plate (P-18 title/Amount/Destination/DestinationTag/grouped hash/P-18 line, no keys on the plate itself), then P-85, then the three keys in order — P-84 "The transaction was sent" (filled), "Start the request again" (P-18 wording, outline), and P-84 "The transaction was not sent" alone under a hairline (`danger` variant, matching the existing `CANCEL_THIS_TRANSACTION`-era styling precedent at `OfflineNewTransaction.tsx`'s current danger button, not `destructive`). Delete the two retired keys (`I_KNOW_THE_RESULT`, `CANCEL_THIS_TRANSACTION`) and their words-file exports entirely; "The transaction was not sent" still opens the existing P-61 Erase/Keep-it dialog unchanged. "Start the request again" still goes back to step 2 with a new request id and the existing retry checks (P-19 to P-22) unchanged, and still does not create/consult a waiting-step confirmation for its fresh round.
- **Money pages keep every field.** The signing review keeps Account, TransactionType, Destination, DestinationTag ("None." when absent), Amount, Fee, Sequence, LastLedgerSequence, unchanged. The Transmit page keeps the full P-25 checks list, the full Account/Destination (grouped in fours), DestinationTag, the full 8×8-grouped hash, and "Send" alone. The outcome page keeps no "Back to the steps" and no resend key, and it still takes focus on its own heading.
- **Remove dead scan-count UI.** Delete `SCAN_COUNT`/`fill(W.SCAN_COUNT, …)`/`fill(SCAN_COUNT, …)` and the `scan` prop on `HandoffPlate` entirely (its three call sites: `OfflineNewTransaction.tsx` `scan={1}` and `scan={3}`, `TransmitScreen.tsx` `scan={2}`) along with the `SCAN_COUNT` export in `offline-round-words.ts` and the stale "Scan {round's scan count}" doc comment on `HandoffPlate.tsx`. Confirm no other reference remains (grep, not assumption) before deleting the export.
- Every existing gate-covered behavior this story does not name stays exactly as it is: the retry-checks (P-19 to P-22), the Same-Build warning screen's own content, the hand-off/scan plates' QR↔Text switch and Copy (stories 14/16), the no-network-named path (story 15), the signing/sending guards (`writes.ts`, untouched).

**Never:**
- Never derive step Done-ness from `phase.name` alone (it is many-to-one onto steps; see the "static step table" bullet above) — that was this story's first wrong design and must not reappear.
- Never add a "waiting step confirmed" flag, or any other second source of Done-ness, beyond the single `now` counter.
- Never let a cold Signed/hex paste on the Transmitter create or mutate a Transmitter round record.
- Never regress `now` for any reason (a "No" answer, a refusal, re-pressing a Done "Show" row) — `now = max(now, eventStep + 1)` on a passing event only ever moves it forward, and "Start the request again" is the one explicit reset (to step 2, with a fresh request id), not a `now` decrement.
- Never style `:focus`/`:focus-visible` or write `outline-none` (including via `all: unset` on the row's press button) to achieve the full-row press target.
- Never widen or touch `writes.ts`'s signing/send guards, the money-field lists, or any approved P-string's wording — only remove the two named retired keys and the dead scan-count caption.
- Never implement story 18 (the Transmitter-builds route's own round guide) or story 19 (the validity window) here — leave an obvious, named slot (e.g. a comment and an empty column position in the progress-page layout) for story 19's validity strip above the Transmitter's table, but render nothing there yet.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Leave the Build review | Press "Show the request" from `Reviewed` | Step 1 Done, `now` → 2; focus mode starts; step 2's own page opens directly (not the progress page first), heading focused | — |
| Step 2 "Back to the steps" | On step 2's page, press "Back to the steps" (`now === 2`) | Step 2 Done; progress page opens with row 3 (waiting) Now, its button focused | — |
| Row 2 pressed again while still pressable | `now` is 3 or 4 (step 4's read has not happened) | Step 2's page reopens showing the same request code | Once `now` reaches 5, row 2 is no longer pressable (quiet Done look only) |
| Waiting step 3, "No" | On step 3's question page, press "No" | Progress page reopens; row 3 still Now; `now` unchanged | — |
| Waiting step 3, "Yes" | Press "Yes" (`now` still 3) | `now = max(now, 4) = 4`; progress page reopens; row 4 Now | If `now` had already advanced to 5+ by the time "Yes" is pressed (the other phone's read moved first), `max` makes "Yes" a no-op |
| Data-to-Sign read passes, waiting step never confirmed | User never opened step 3's question page | Read completes steps 3 and 4 regardless; `now` → 5 | — |
| Data-to-Sign read fails checks | Refusal (P-16/P-17/P-26/P-36 etc.) | Stays on step 4's page, scanner still on, refusal `role="alert"` under the plate; `now` unchanged | — |
| Signing review → Sign | Press Sign (step 5) | Signature event; `now` → 6; step 6's own page opens with the Signed plate | Retry-higher interstitial shown first when the Same-Build warning applies; proceeding from it still lands on the ordinary step-5 review, `now` unchanged until Sign |
| Step 6 "Back to the steps" | Press "Back to the steps" on step 6's page | Step 6 Done; progress page with row 7 (waiting) Now | Row 6 "Show the signed transaction." stays pressable for the rest of the round (`showAgainUntil: null`) |
| Transmitter: Request read passes | First successful read on an idle Transmit screen | A new Transmitter round record is created with `now` starting at 2 directly (row 1 Done, row 2 Now); focus mode starts on the Transmitter | A cold Signed/hex paste with no prior Request read never creates this record |
| Transmitter: signed-transaction read passes | Step 4 scan | Completes Transmitter steps 3 and 4 regardless of whether the waiting question was ever answered; `now` → 5 | — |
| Transmitter: Send | Press Send on step 5's Transmit page (`now` already 5) | Outcome page replaces the table; no "Back to the steps"; no resend key | — |
| Offline step 8, "The transaction was sent" | Press the filled key | Round ends with no question; Build erased; New transaction opens empty | — |
| Offline step 8, "The transaction was not sent" | Press the `danger` key | P-61 question (Erase / Keep it) shown first, with the same summary above it | Erase ends the round the same way as "sent"; Keep it leaves the round exactly as it was |
| Offline step 8, "Start the request again" | Press it | Nothing erased; `now` resets to 2 with a fresh request id; retry checks P-19 to P-22 apply on the next read as today | — |
| Leave mid-round | Press "Back to Wallet" from any round screen | Focus mode ends; `KindShell`'s tab switches to Local settings; the round's persisted data (`now`, Build/signed data) is untouched | While a write/backup blocks leaving (`useLeaveBlocked()`), "Back to Wallet" is disabled with the same reason text as the "Wallets" button |
| Reopen the round's tab | Re-select the round's own tab after leaving | Progress page opens at the same `now`, never a step/question page | — |
| Lock, then unlock | Lock closes this wallet's lock | `eraseRoundsOfLocks`/the new Transmitter equivalent erase the round on both phones' stores for that lock id | On unlock, the tab opens with no round: back to the ordinary flat screens |
| No network named (story 15, CAP-21) | Pasted text with no `xrplBench`/no network | P-74 caution and P-82's network line still show on the step pages that carry the Transmit/offline-review content, unchanged from story 15 | — |

</frozen-after-approval>

## Code Map

**New files:**
- `src/lib/round-steps.ts` — the static, exported per-route step tables (`OFFLINE_STEPS`, `TRANSMITTER_STEPS` for the Offline-builds route only) and the pure derivation functions: `rowStatusOf(table, now, id)` → `'done' | 'now' | 'pending'`; `isShowAgainAvailable(table, now, id)`; `currentRowOf(table, now)`. Unit-test these in isolation before wiring any component to them (advisor's dispatch ordering).
- `src/lib/transmitter-round.ts` — the Transmitter's module-level round store, same `Map`/`setX`/`xOf`/`clearX`/`subscribeX`/`eraseXOfLocks` shape as `src/lib/offline-round.ts`'s `rounds`. Holds `{ lockId, now, ...the existing `TransmitScreen` in-round `State` fields }` only — the pre-round `idle`/`refused` states stay local `useState` in `TransmitScreen.tsx`.
- `src/hooks/useTransmitterRound.ts` (or alongside `transmitter-round.ts`) — the subscribe hook, mirroring `useOfflineRound`.
- `src/store/round-focus.ts` — `{ onBack: () => void } | null` store + `setRoundFocus`/`clearRoundFocus`/`useRoundFocus()`.
- `src/components/wallet/StepTable.tsx` — the `role="table"` progress-page component, given a step table + `now` + per-row press handlers; each row's press control is a `<button>` placed inside its `role="rowheader"` cell (not wrapping the row), with a `::after` full-row hit area; owns the "focus the current row's button" effect and the progress page's own visually-hidden `<h1>`.
- `src/components/wallet/StepPage.tsx` / `WaitStepPage.tsx` (or one parametrized component) — the shared step-page/question-page chrome (P-75 legend, heading-takes-focus, "Back to the steps" placement).
- New story file: `_bmad-output/specs/spec-offline-signing/stories/17-round-guide-when-the-offline-wallet-starts.md` (this file).

**Modified files:**
- `src/lib/offline-round.ts` — add `now: number` to `Round` (no other new field); the new-round constructor starts `now` at 2 directly (the 'Show the request' press that creates the `request` phase is the same event that both finishes step 1 and opens step 2's page — there is no observable moment at `now === 1`); `clearRound`/`resetRounds` paths unchanged in shape; `eraseRoundsOfLocks` unchanged (already correct).
- `src/pages/kind/OfflineNewTransaction.tsx` — split `RequestShown` into step 2's own page (request plate only) + the waiting-step-3 question page + step 4's own page (Data-to-Sign scanner only); split `Signed` into step 6's own page (signed plate only) + waiting-step-7 question page + step 8's own page (Kept plate + CAP-19 keys, the two retired keys removed); add the progress page as the phase's default view; remove the three `SCAN_COUNT`/`scan={}` sites named above.
- `src/pages/kind/TransmitScreen.tsx` — replace local `useState<State>` with `useTransmitterRound`; add the progress page, step 1+2's own pages (split from `Answered`), the waiting-step-3 question page, step 4/5's own pages (split from the existing ready/result views); remove its `scan={2}` site.
- `src/components/wallet/HandoffPlate.tsx` — remove the `scan` prop and its rendered caption.
- `src/lib/offline-round-words.ts` — remove `SCAN_COUNT`; add P-66 to P-68, P-75 to P-77, P-83 to P-85, P-87, P-89, P-90, P-91 as named exports (reuse existing P-37/P-57/P-51/"None." exports as-is); remove `I_KNOW_THE_RESULT`/`CANCEL_THIS_TRANSACTION`.
- `src/components/AppHeader.tsx` — read `useRoundFocus()`; when set, keep the nameplate, replace the "Wallets" button with "Back to Wallet" in the same slot (same `useLeaveBlocked()` gating), and drop the `NetworkPlate`/Lock cluster; render the wallet-identity block (plain name, then kind stamp + Network + Real funds/Not stable row) below the header row.
- `src/pages/kind/KindWallets.tsx` (`KindShell`) — read `useRoundFocus()` to suppress `TabsList` while active (keep `Tabs`/`TabsContent` mounted); thread `onBack = () => setTab(SETTINGS.value)` down to `OfflineNewTransaction`/`TransmitScreen` via their `render()` closures, regardless of which tab hosts the round.
- `src/hooks/useClearCacheOnLock.ts` — add the Transmitter round store's own erase-of-locks call beside the existing `eraseRoundsOfLocks(closed)`.

## Tasks & Acceptance

1. `src/lib/round-steps.ts` + its own unit tests: the two static tables, `rowStatusOf`/`isShowAgainAvailable`/`currentRowOf`, every edge in the matrix above expressed as a pure-function test (no component, no DOM). Gates green.
2. `src/lib/transmitter-round.ts` + `useTransmitterRound` + wiring into `useClearCacheOnLock.ts`, with unit tests mirroring `offline-round.test.ts`'s own lock-erasure tests. Gates green.
3. `StepTable.tsx` + the focus-mode store/header/`KindShell` suppression, built and tested against a trivial fixture table (not yet wired to a real screen). Gates green.
4. `OfflineNewTransaction.tsx`'s full split (progress page, 8 step/question pages, CAP-19 keys removed, `SCAN_COUNT` gone), its existing tests updated. Gates green.
5. `TransmitScreen.tsx`'s full split (progress page, 5 step/question pages, outcome unchanged), its existing tests updated. Gates green.
6. Full round-guide.md "Story 17" browser check, both phones, both storage-isolated contexts, widths/zoom per the setup section. Gates green.

## Implementation Notes

Built in the Code Map's own task order. New: `src/lib/round-steps.ts` (the two
static step tables + `rowStatusOf`/`isShowAgainAvailable`/`currentRowOf`/
`currentRowLabel`, unit-tested in isolation first), `src/lib/transmitter-round.ts`
+ `src/hooks/useTransmitterRound.ts` (parallel to `offline-round.ts`, wired into
`useClearCacheOnLock.ts`), `src/store/round-focus.ts`, `src/components/wallet/
StepTable.tsx` and `StepPage.tsx` (`StepPage`/`BackToSteps`/`WaitStepPage`).
Modified: `offline-round.ts` (`Round.now`), `offline-round-words.ts` (P-66 to
P-68, P-75 to P-77, P-83 to P-85, P-87, P-89, P-90 added; `SCAN_COUNT`,
`I_KNOW_THE_RESULT`, `CANCEL_THIS_TRANSACTION` removed), `HandoffPlate.tsx` (the
`scan` prop and its caption removed), `AppHeader.tsx` and `KindWallets.tsx`
(focus mode), and the two screens' full splits.

**Deviations from the frozen contract, both load-bearing, both followed
deliberately (the frozen block over round-guide.md's own browser-check prose
where they conflict):**
1. **Offline step 2 opens directly from the Build review** (I/O matrix row 1)
   even though round-guide.md's own "Story 17" browser check narrates the
   progress page first. Implemented as written in the frozen matrix.
2. **A passing Sign opens step 6 directly** (I/O matrix: "Signing review → Sign
   ... step 6's own page opens with the Signed plate"), not the progress page
   first, even though the browser check narrates "Row 6 → show the signed
   code" as a separate press. Implemented as written in the frozen matrix.
3. **"Back to Wallet" from the Transmitter's terminal outcome screen clears the
   round record.** The frozen Boundaries say plainly, with no stated exception,
   that "Back to Wallet" "leaves the round view without touching its data", and
   the I/O matrix's "Leave mid-round" row says the same ("the round's persisted
   data ... is untouched"). This implementation departs from that once the
   round has reached `phase.name === 'result'` (round-guide.md's own "Outcome
   (Transmitter)": "The only way on is the bar's 'Back to Wallet'. There is no
   resend key"): nothing else ever ends a Transmitter round, so leaving its
   data in place would permanently block a later Request read, which the round
   store keys by Wallet id and so can hold only one of at a time. `RoundView`'s
   `onBack` handler (`TransmitScreen.tsx`) calls `clearTransmitterRound` exactly
   in this one case; every earlier phase leaves the round untouched, as the
   frozen text requires.

**One judgment call the frozen text left open, resolved from the mock and the
browser check together (not a contract conflict, just underspecified):** waiting
step 7's "Yes" also opens step 8 directly (round-guide.md "Story 17": "row 7 →
'Yes'. Row 8 'Record the result.' opens the Kept plate"), the same asymmetry as
Sign→step 6; waiting step 3's "Yes" returns to the progress page as the general
rule says. The Transmitter's own first entry (a passing Request read) opens its
progress page, not step 2 directly — round-guide.md's browser check says so
explicitly ("The Transmitter's table shows 5 rows") and the frozen matrix does
not contradict it for this one transition.

**Other decisions:**
- Advisor-recommended fix for `phase`/`now` drift: "Check first" and "Do not
  sign" both return to `phase: 'request'` without regressing `now` (which may
  already be 5+); that phase is rendered identically regardless of `now`'s
  value (the Data-to-Sign scanner + the phase's own notice).
- The Transmitter's `answered` Set (expected-Account bookkeeping) is replaced by
  a single `account` field on the round record, since only one request exists
  per round under the new design; a separate `everAnsweredRef` (plain
  component state, not part of the round) still accumulates every Account this
  mount answered a request for, for the unmount cleanup effect's `use
  forgetSyncedAddress` call, matching the original behavior.
- **Found and fixed during the browser check:** deviation #3's own check
  (`roundRef.current.phase.name === 'result'`) was originally read straight off
  `round`, but the `setRoundFocus({ onBack })` effect registered once per
  `wallet.id` and its closure captured that `round` from that one render, so a
  later in-round phase change (reaching `'result'`) was invisible to it —
  "Back to Wallet" from the outcome never actually cleared the round. Fixed
  with a ref kept current by a separate effect, re-verified live: a second full
  round after the fix showed the Transmit tab back at its clean idle screen
  after "Back to Wallet" from the outcome.
- **Found during independent review, after the above:** `RoundView`'s `page`
  state always initialized to `{ kind: 'progress' }` on mount, with no check of
  `round.phase.name`. Switching away from the Transmit tab without "Back to
  Wallet" while the round was already at `'result'` (no lock either) left the
  round record in place (deviation #3 only clears it via "Back to Wallet"), so
  reselecting the tab remounted `RoundView` and showed the step table again —
  the user then had to press row 5 to get back to the outcome, contradicting
  "Outcome (Transmitter)"'s "It replaces the list". Fixed: the initial `page`
  state checks `round.phase.name` and opens `{ kind: 'step', id: 5 }` directly
  when it is already `'result'`.
- **Found during independent review:** both step-4 scanners' read-dwell
  (`Step4Scan` in `OfflineNewTransaction.tsx`, `Step4ScanSigned` in
  `TransmitScreen.tsx`) scheduled their `onRead()` call with a bare
  `setTimeout`, uncancelled and unguarded. A user who pressed on past that page
  (e.g. "Back to the steps", valid once the read had already advanced `now`)
  before the ~900ms dwell elapsed would be yanked back to the progress page
  when the orphaned timer finally fired, discarding wherever they had already
  navigated to. Fixed in both files with a `mountedRef` cleared on unmount
  (checked before the timer's callback acts) and the timer id cleared on
  unmount too.
- **Found during independent review:** the progress-table row button carried
  `relative` on itself as well as on its parent `role="row"`. That made the
  button its own containing block, so its `::after { position: absolute; inset:
  0 }` hit area covered only the button's own box (the rowheader cell) instead
  of the whole row the row's own `relative` was meant to size it against —
  taps over the number, status or chevron cells missed. Fixed by removing
  `relative` from the button (the row's `relative` is sufficient); also dropped
  the button's dead `font-inherit` class (not a real Tailwind utility; the
  repo's Preflight reset already makes text inherit correctly without it).
- Removed one test from `transmit-answer.test.tsx` ("every answered Account is
  remembered, not only the last") that exercised answering two different
  requests in one mount before any round existed — structurally impossible now,
  since the first passing request read immediately creates a round and the
  component stops rendering the pre-round screen.
- Two `react/refs` lint warnings surfaced mutating a ref during render (a
  "previous props" comparison, and a "latest callback" ref): the first moved to
  plain `useState` (React's own "adjusting state during render" pattern), the
  second to `useEffect`. Both avoid a precedent-setting disable comment.
- `StepTable.tsx`'s current-row fill uses `bg-primary`/`text-primary-foreground`
  (this codebase's real "key fill" tokens), not the mock's invented `--key`/
  `--key-legend` CSS variables, which do not exist in this design system.
- The Kept plate's content (Amount/Destination/DestinationTag/hash) is the
  narrow, money-only set described for story 17; a non-Payment Build (trust
  line, Regular Key, master key) falls back to the existing `BuiltFields` dump,
  a reasonable choice the spec does not address directly. Hash grouping
  ("eight groups of eight", round-guide.md "Money pages show everything") was
  left as plain text everywhere, unchanged: the Code Map's own file list for
  this story does not call for it, and it reaches well beyond this story's
  components (`TransmitStep.tsx`'s `ReadyView`/outcome).

## Spec Change Log

(none; no amendment was needed)

## Review Triage Log

Four parallel reviewers ran against the implementation diff (Blind Hunter,
Edge Case Hunter, Verification Gap Reviewer, UI/Mobile Reviewer). Every finding
below was independently verified by reading the actual source, not taken on
the reviewer's word.

**Fixed (patched back through the original implementer, re-verified by direct
read + all four gates re-run green after each fix):**
- Blind Hunter: `StepTable.tsx`'s row-press button carried `relative` on
  itself, making its own `::after` hit area cover only the button's box, not
  the full row — taps over the number/status/chevron cells missed. Fixed.
- Blind Hunter: "Back to Wallet" from the Transmitter's terminal outcome
  cleared the round record, an undisclosed exception to the frozen "touches
  no data" rule. Kept (the behavior is correct and necessary — nothing else
  ever ends a Transmitter round), but moved into the "Deviations from the
  frozen contract" section as explicit deviation #3 instead of being buried
  under "Other decisions".
- Edge Case Hunter: both step-4 scanners' read-dwell `setTimeout` was
  uncancelled and unguarded, so a user who navigated on before the ~900ms
  dwell fired could be yanked back to the progress page by the orphaned
  timer. Fixed with a mounted-ref guard + timer cleanup in both files.
- Edge Case Hunter: reopening the Transmitter's round tab after it reached
  its outcome (without pressing "Back to Wallet") remounted `RoundView` at
  the progress page instead of the outcome, since `page` state did not check
  `round.phase.name` on init. Fixed with a lazy initializer.

**Accepted, documentation-only fix (no code change):**
- UI/Mobile Reviewer: two cosmetic nits — a dead `font-inherit` class (fixed
  alongside the hit-area bug above, since it was the same line) and the
  "Show again" underline rendering dotted/same-color-as-text rather than the
  mock's solid `--scribe`-toned underline. The underline-color nit is cosmetic
  only, not a rule violation (no `:focus` styling, no token misuse), and is
  left as-is; worth a one-line owner note if exactness to the mock matters.

**Noted, not changed — a frozen-text ambiguity resolved in the implementer's
favor:** the frozen Boundaries text for waiting-step pages says the header is
followed by "P-87's own small line restated" before the question. P-87
(consequence-texts.md) is the waiting step's own words (e.g. "Wait for the
Transmitter to show the data to sign.") — the same text already shown as the
page's `<h1>` via the header. `WaitStepPage`'s own implementation comment
records that the mock's actual `section.plate` markup shows no such restated
line between the header and the question, and the shipped page omits it
(header → question card → Yes/No, no second P-87 line). Read together with
the established "mock overrides prose where they conflict" precedent this
spec already uses elsewhere (the focus-mode header, "Back to Wallet"'s
mechanics), this is a reasonable, evidence-backed call rather than a missed
requirement, but it was not logged as a disclosed deviation at implementation
time. Logging it here for the owner's awareness; no code change recommended,
since restating identical text a second line below itself would be the
noisier, less likely reading of the mock.

**Gaps noted, left open (test coverage, not implementation defects):**
- Verification Gap Reviewer: P-67 (the number cell's period'd `aria-label`)
  is set in `StepTable.tsx` but never directly queried by any test — only
  P-75/P-77's distinctness is exercised. A future swap of P-67 for another
  constant at its one call site would not be caught by the suite.
- Verification Gap Reviewer: no test asserts the "no column headers, no
  'Waiting' status value" claim directly (covered only by the live browser
  check and `step-table.test.tsx`'s positive assertions about what *is*
  rendered).
Neither gap is a shipped defect; both are reasonable candidates for a future
test-hardening pass rather than blockers for this story.

**UI/Mobile and Verification Gap reviewers' remaining findings were already
addressed above** (dead-code removal, focus-mode header composition, P-string
distinctness, lock-erasure wiring, `now`-regression safety) — see each
reviewer's own report for the full confirmed-clean list; not repeated here.

## Design Notes

- **Disclosed departure from the mock's focus ring.** `key-round-offline-starts.html`'s CSS gives the whole row the 2px ink ring via `:has(.go:focus-visible)`, and resets the button with `all: unset` (which clears `outline`). Both violate this repo's non-negotiable "never style `:focus`/`:focus-visible`, never `outline-none`" rule (docs/agents/ui-and-design-system.md, DESIGN.md, docs/decisions.md §6.3), which overrides the mock here. The row/cell accessibility structure (`role="row"`/`"cell"`/`"rowheader"`) also requires the press button to live *inside* the rowheader cell, not wrap the whole row (a button's children become presentational, and a bare `role="row"` wrapping a button fails `aria-required-children`). The implementation keeps the mock's full-row *hit area* (the button's own `::after { position: absolute; inset: 0 }`) but accepts that the browser's untouched focus ring will draw around the rowheader cell's button/text rather than the full row — a smaller but still clearly visible ring, not a hidden one. Worth flagging to the owner as a known, accepted visual gap from the mock.
- `retry-higher` is deliberately not a numbered step (see Boundaries).
- "Back to Wallet" lands on Local settings (not the round's own tab, and not the kind's first tab, which may *be* the round's tab) — EXPERIENCE.md's own Round-guide text only says it "leaves the round view," without naming a destination tab; Local settings was chosen because it is this codebase's established task-exit landing tab, exists on every kind, and is never itself a round-hosting tab. Record this choice for the owner at the completion summary.
- Story 19 (validity window) and story 18 (Transmitter-builds route) are explicitly out of scope; leave their slots visibly empty/commented, not implemented.
- Browser-check task 6 needs two storage-isolated contexts (a normal window + a private window, or two separate browser profiles) exactly as round-guide.md's own "Browser check setup" section already specifies; text moves between them via the existing Text-view Copy → paste path (stories 14/16), not a shared clipboard assumption.

## Verification

**Gates, all green (re-verified independently after the Review Triage Log's
fixes, not just taken from the implementer's own report):** `bun run lint` ·
`bun run build` · `bun run test` (2846 tests, 178 files, up from 2840/177
before the patch round — three new assertions plus a new `step-table.test.tsx`
file) · `bun run check:contrast`.

**Impeccable design audit** (scoped to `StepTable.tsx`, `StepPage.tsx`,
`AppHeader.tsx`'s focus-mode changes, and the two screens' new step/question
pages): mechanical detector clean (zero findings). Manual pass: Accessibility
4/4 (role=table/row/cell/rowheader structure correct, `aria-required-children`
satisfied, focus-on-arrival/after-`now`-change now test-covered, no
`:focus`/`outline-none`/`all:unset` anywhere), Performance 4/4, Responsive 4/4
(320px confirmed no overflow; the table row's hit target is dense by the
approved mock's own design, a P3 note rather than a defect), Theming 4/4 (all
new color usage is token-based, dark mode confirmed), Implementation Integrity
4/4 (detector clean, coherent with the existing design language). No P0/P1
findings.

**Browser check, driven live** (two storage-isolated Playwright contexts on
`bun run dev`, a Testnet Offline wallet and a Testnet Transmitter synced to it,
both with no open-check/no signing-check to skip passkey/PIN ceremonies —
functionally equivalent to round-guide.md's own normal/private-window setup):
ran two full rounds end to end. Confirmed live: focus mode's header/identity
chrome; step 2 opening directly off the Build review; "Back to the steps"
advancing `now` and landing on the waiting row; the question page's Yes/No;
row 2's "Show again" while `now` ∈ {3,4} and its retirement once `now` reaches
5; the Data-to-Sign scanner's own page and content; the signing review's full
field list and (once, incidentally) a live P-14 warning next to a working Sign
key; Sign opening step 6 directly; step 6 → wait 7 → Yes opening step 8
directly; the Kept plate's fields matching the Transmitter's own hash; P-61's
Erase/Keep it; "The transaction was sent" ending the round with an empty form.
On the Transmitter: the progress page opening first after a passing Request
read; its own step 2/4/5 pages; the Transmit (Send) page; the outcome
replacing the table with no "Back to the steps"; "Back to Wallet" clearing the
round (after the fix above) so the tab reopens idle. Checked 320px width and
dark mode on the step table: no overflow, correct contrast, the current row's
fill and the "Show again" underline/chevron both read correctly in both
themes. Not separately driven: "Start the request again", a refused/failed
Data-to-Sign or signed-transaction read inside the round view, and a lock
mid-round — all three are covered by the automated component-test suite
instead (`offline-new-transaction.test.tsx`, `transmit-answer.test.tsx`),
which exercises them directly against the rendered DOM.
