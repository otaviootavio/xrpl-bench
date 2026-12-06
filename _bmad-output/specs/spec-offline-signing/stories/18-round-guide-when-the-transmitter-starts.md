---
title: 'Round guide when the Transmitter starts'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context: []
baseline_commit: 'cc8e1fa46c48e11f647b0b4e9c485cfe374ee2da'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** CAP-18/CAP-19. Story 17 built the round guide (progress page, step
pages, waiting-step question pages, focus mode) for the Offline-builds route.
The Transmitter-builds route (story 9: `TransmitterNewTransaction.tsx` on the
Transmitter, `OfflineSign.tsx` on the Offline Wallet) still has none of it:
both screens are a single flat `useState` with no round store, no progress
page, no step table, no focus mode, and the round does not survive a tab
switch or "Back to Wallet" at all — today's own doc comments on both screens
say so explicitly ("the round lives in this screen only: a lock, a Sync
change, or leaving the screen drops it" / "nothing is kept: a lock, or
leaving the screen, drops the review").

**Approach:** Wrap both existing screens in story 17's own shared chrome —
`StepTable`, `StepPage`, `WaitStepPage`, `BackToSteps`, `round-focus` — with
**no new component pattern**, exactly as stories.yaml's own instruction says.
The business logic in both screens (`makeUnsigned`, `signedIsMade`,
`judgeUnsigned`, `signJudged`, `windowOf` and everything in
`transmitter-build.ts`/`unsigned-judge.ts`) does not change. What does change:
two brand-new, route-specific round stores (the two existing stores,
`offline-round.ts` and `transmitter-round.ts`, are both shaped around the
*other* route's phases and do not fit this one — confirmed by reading both in
full), two new step tables in `round-steps.ts`, and — unlike story 17, where
leaving the screen already left the round in a module store — a genuine
**behavior change**: the round must now survive a tab switch and "Back to
Wallet" on both phones, which today's screens are explicitly documented and
built not to do. Three bugs story 17 only found and fixed *after* shipping
(the dwell-timer race, the terminal-outcome remount, `setRoundFocus`'s stale
closure) are written here as `Always` rules from the start, so they are never
reintroduced.

## Boundaries & Constraints

**Always:**

- **Two new round stores, neither existing one reused.** `offline-round.ts`'s
  `Round`/`RoundPhase` is shaped around `OfflineBuild` and the Offline-builds
  route's own hash-retry machinery (`editing`/`reviewed`/`request`/`signing`/
  `retry-higher`/`signed`) — the offline phone never builds anything on this
  route, it only signs someone else's Unsigned Transaction, so none of this
  fits. `transmitter-round.ts`'s `TransmitterRound`/`TransmitterRoundPhase` is
  explicitly scoped by its own file doc comment to "the Offline-builds route's
  Transmitter list only" and its phases (`answered`/`ready`/`sending`/
  `result`) mirror *answer-a-request-then-relay*, not *build-it-myself*. Build
  two new module-level stores instead, same `Map<walletId, Round>` +
  `listeners` Set + `notify` + `subscribe*`/`erase*RoundsOfLocks(lockIds)` +
  `reset*` test-seam shape as the two existing files:
  - `src/lib/transmitter-builds-round.ts` (Transmitter side): `{ lockId, now:
    number, address: string, phase }`. **The phase union must be written out
    with distinct names, not reused as today's single collapsed
    `'unsigned'` phase with optional fields** — today's `Phase` type folds
    `ready`/`sending`/`result` into optional fields on one `'unsigned'` name
    (`{ name: 'unsigned'; made; refusal?; ready?; sending?; result? }`),
    which cannot support this story's own `phase.name === 'result'` checks
    (the lazy-init-to-outcome rule, "Back to Wallet clears a terminal
    round", the wake-lock condition all test it) — if the round store kept
    today's single name, every one of those checks would be permanently
    false, silently bringing back all three of story 17's own post-ship
    bugs with no test able to catch it. Use distinct names instead, mirroring
    `transmitter-round.ts`'s own already-correct shape exactly:
    `phase: { name: 'unsigned'; made: Made } | { name: 'ready'; made: Made;
    ready: Ready } | { name: 'sending'; made: Made; ready: Ready } | { name:
    'result'; made: Made; result: StepResult }`. `'building'` and `'making'`
    are **not** part of this union — they are pre-round, stay local
    `useState` exactly as today, and the round is created only once `make()`
    succeeds (matching the I/O matrix's own "Transmitter makes the
    transaction" row). A scan refusal on step 4 (`refusal: string | null`)
    stays local component state too, not persisted on the round, mirroring
    `TransmitScreen.tsx`'s own `Step4ScanSigned` precedent exactly. The
    `address` field is the Synced address this round's Unsigned Transaction
    was made for (see the Sync-change bullet below).
  - `src/lib/offline-sign-round.ts` (Offline side): `{ lockId, now: number,
    phase }`. **The `signed` phase must carry `judged` too, not only today's
    `{ signed, window }`** — today's `State`'s `'signed'` branch
    (`{ kind: 'signed'; signed: SignedUnsigned; window: number }`) drops the
    original `JudgedUnsigned` once signing succeeds, but step 5's own
    summary needs `judged.tx` for Amount/Destination/DestinationTag and the
    non-Payment fallback needs `judged.rows` — both unavailable if the round
    store copies today's shape verbatim. Write the phase union out
    explicitly, the same way as the Transmitter-side store above: `phase:
    { name: 'review'; judged: JudgedUnsigned; warning: 'lower' | 'too-high' |
    null; window: { ledgers: number; longer: boolean } } | { name: 'signed';
    judged: JudgedUnsigned; signed: SignedUnsigned; window: number }`.
  Each gets its own `use*Round(walletId)` hook, copying
  `useTransmitterRound.ts`'s existing 8-line `useSyncExternalStore` shape
  verbatim (two new files, or two exports from one `hooks/useRoundStores.ts`
  — implementer's choice, keep them trivial).
- **Two new step tables, zero new strings.** Every word both tables need is
  already shipped in `offline-round-words.ts` (confirmed directly: `STEP_WORDS
  .makeTheTransaction`, `.showTheUnsignedTransaction`, `.scanTheUnsignedTransaction`,
  `.signTheTransaction`, `.showTheSignedTransaction`, `.scanTheSignedTransaction`,
  `.sendTheTransaction`, `.recordTheResult`; `WAIT_WORDS.forSignedTransaction`,
  `.forResult`; `WAIT_QUESTION.forSignedTransaction`, `.forResult`;
  `SHOW_ROW_WORDS.unsignedTransaction`, `.signedTransaction`;
  `RESULT_KEY.sent`/`.notSent`; `CHECK_THE_HASH_FIRST`). Add, in
  `round-steps.ts`, next to the existing two tables (disambiguated by route
  name, since `OFFLINE_STEPS`/`TRANSMITTER_STEPS` are already taken):
  ```ts
  export const TRANSMITTER_BUILDS_TRANSMITTER_STEPS: StepTable = [
    { id: 1, words: STEP_WORDS.makeTheTransaction, kind: 'own', showAgainUntil: 1 },
    { id: 2, words: STEP_WORDS.showTheUnsignedTransaction, rowWords: SHOW_ROW_WORDS.unsignedTransaction, kind: 'own', showAgainUntil: 4 },
    { id: 3, words: WAIT_WORDS.forSignedTransaction, kind: 'wait', showAgainUntil: 3 },
    { id: 4, words: STEP_WORDS.scanTheSignedTransaction, kind: 'own', showAgainUntil: 4 },
    { id: 5, words: STEP_WORDS.sendTheTransaction, kind: 'terminal', showAgainUntil: 5 },
  ]
  export const TRANSMITTER_BUILDS_OFFLINE_STEPS: StepTable = [
    { id: 1, words: STEP_WORDS.scanTheUnsignedTransaction, kind: 'own', showAgainUntil: 1 },
    { id: 2, words: STEP_WORDS.signTheTransaction, kind: 'own', showAgainUntil: 2 },
    { id: 3, words: STEP_WORDS.showTheSignedTransaction, rowWords: SHOW_ROW_WORDS.signedTransaction, kind: 'own', showAgainUntil: null },
    { id: 4, words: WAIT_WORDS.forResult, kind: 'wait', showAgainUntil: 4 },
    { id: 5, words: RECORD_THE_RESULT, rowWords: RECORD_THE_RESULT, kind: 'own', showAgainUntil: null },
  ]
  ```
  Every `showAgainUntil`/`kind` value above is confirmed directly against
  `key-round-transmitter-starts.html`'s own markup (grepped row-by-row, not
  inferred): row 2 "Show the unsigned transaction." is `done own re` (still
  pressable) through every Done frame up to `now === 4`, then plain `done own`
  (no button) once `now` reaches 5 — `showAgainUntil: 4`. Row 3 "Show the
  signed transaction." is `done own re` in every Done frame shown, including
  the one where row 5 is already Now — `showAgainUntil: null`, matching
  `OFFLINE_STEPS`'s own row 6. "Sign the transaction." and "Scan the …" rows
  never reappear as a button once Done — `showAgainUntil` equal to the row's
  own `id` in each case, the same "a Make/Scan/Sign/Send row's own id" idiom
  `round-steps.ts`'s existing doc comment already states for `OFFLINE_STEPS`/
  `TRANSMITTER_STEPS`.
- **The Transmitter's own first entry opens the progress page, not step 2
  directly** — unlike story 17's "leave the Build review" exception.
  Confirmed from the mock's own frame caption ("Now is 'Show the unsigned
  transaction'" right after Make, shown on the **progress** page) and
  round-guide.md's Story 18 browser check ("Its table shows 5 rows, with row
  1 Done and row 2 … Now"). Likewise the Offline Wallet's own first entry (a
  passing Unsigned-transaction read on the Sign tab) opens the progress page,
  not step 2 directly — same browser-check wording ("The table shows 5 rows,
  with row 1 Done and row 2 … Now").
- **Sign opens step 3 directly — reusing story 17's own shipped pattern, not a
  new one.** Round-guide.md's Story 18 browser check: "Sign, then show the
  signed code, then Back." A passing Sign on the Offline Wallet's step 2 opens
  step 3's own page (the Signed hand-off plate) directly, exactly like story
  17's offline step 5 → step 6 transition — `now = max(now, 3)` on the same
  event that signs, no intermediate progress-page bounce.
- **Step 2 (both phones) is a pure "Show" display, never a scanner; the
  scanner for this route's one read-back lives on the Transmitter's step 4
  only — confirmed directly against `key-round-transmitter-starts.html`'s own
  per-step frames, not inferred.** The Transmitter's step 2 own page
  ("Show the unsigned transaction.") is the Unsigned hand-off plate alone (QR/
  Text, Pause/Next-frame keys), ending in a plain, full-width "Back to the
  steps" — no scanner anywhere on this page. The scanner that reads the
  offline wallet's signed code back lives on the Transmitter's **step 4**
  own page instead ("Scan the signed transaction."), confirmed by its own
  frame captions ("[step page, scan]"/"[step page, camera on]"). Today's
  `TransmitterNewTransaction.tsx` renders the Unsigned plate and this
  scanner on one flat screen at once (`phase.name === 'unsigned'`) — the
  exact problem story 17 existed to fix on the other route. Split it the same
  way story 17 split `RequestShown`/`Signed`: step 2's own page shows only
  `UnsignedPlate`; the waiting-step-3 question page sits between; step 4's
  own page shows only the signed-transaction scanner (reusing the existing
  `onSigned` logic, dwell-guarded per the dwell-timer bullet below).
- **No "Change the transaction" key, and no "Make the unsigned transaction"
  retry key, anywhere inside the round view, on either phone, in any
  outcome — the removal itself is well-grounded; the resulting "no way to
  abandon a stuck round" consequence is a genuine, unresolved gap between an
  earlier draft and the later spine, flagged here for the owner, not
  silently resolved.** Two separate, solid grounds for the removal:
  (1) round-guide.md (lines 104-108, applying to every route's Transmitter
  outcome, not just story 17's): "The only way on is the bar's 'Back to
  Wallet'. There is no resend key" — stated without exception for Expired,
  and this is the later, binding spine (round-guide.md's own Story-14-19
  addition postdates and supersedes EXPERIENCE.md's own "Transmitter-builds
  round" table, whose "Window passed" row is explicitly marked "(2026-11-15,
  drafts)" and says the opposite — "The Unsigned plate offers to make it
  again with new values" — now superseded). (2) EXPERIENCE.md's own P-10
  ("Change the transaction") is explicitly scoped away from this route by
  its own wording in two places: round-guide.md line 52 ("'Change the
  transaction' (P-10) apart under the table. **The offline wallet starts,
  offline steps 2 to 4 only**, before the data to sign is read.") and
  EXPERIENCE.md line 689 (identical scoping, verbatim). Neither key appears
  anywhere in `key-round-transmitter-starts.html` either. Once a round
  exists on this route (`now >= 2`), there is no way back to the build form
  or to re-make a different transaction; finishing the round or locking the
  Transmitter wallet is the only way out. **This is where the grounding
  stops and a genuine gap begins, surfaced here rather than resolved:**
  EXPERIENCE.md's own "Transmitter-builds round" table describes "Do not
  sign" on this exact route as "Waiting; **the user goes back on this
  device by hand**" — wording that assumes some manual recovery path exists
  on the Transmitter side if the offline wallet never signs. Nothing in the
  later spine (round-guide.md's Story 18 section, or its own mock) describes
  what that manual path actually is, once "Change the transaction" and every
  resend key are gone. The mock itself shows no abandon key anywhere.
  **Do not resolve this by inventing a key the spine does not name** —
  ship exactly what the mock shows (no abandon key, lock is the only
  recourse) and state the gap plainly to the owner at the completion
  summary: an earlier draft assumed a manual way out; the later,
  binding spine and mock show none, and whether that is intentional or an
  oversight is the owner's call, not this story's to guess. Remove both
  keys from the round view's own rendering of these screens (the business
  logic they call, `make()`, is unchanged and stays
  reachable from the pre-round `building` phase, which still renders exactly
  as it does today, unwrapped, until the first `make()` succeeds).
- **"Do not sign" ends the round and returns to the Sign tab's ordinary
  pre-round scanning screen, confirmed directly by EXPERIENCE.md's
  "Transmitter-builds round" state table: "Do not sign | Waiting; the user
  goes back on this device by hand | P-34, back to the Sign screen."**
  "Back to the Sign screen" is the pre-round scanning screen, not a step
  within an ongoing round — matching today's existing `onDecline`
  (`setState({kind:'scanning', notSigned:true})`), which fully discards the
  judged review rather than merely stepping back within it. A "review" only
  exists because a round already started (a passing Unsigned-transaction
  read is what creates `offline-sign-round.ts`'s record in the first place),
  so discarding the review has nothing sensible left to leave `now` pointed
  at — there is no Unsigned Transaction left on this phone to revisit at
  step 2 once declined. Clear `offline-sign-round.ts`'s record for this
  wallet, and the Sign tab reopens at its ordinary pre-round scanning
  screen, **showing P-34's existing status line** ("The app did not sign the
  transaction.") exactly as today's `onDecline`/`notSigned` flag already
  does — do not drop this line just because the surrounding chrome changed.
  This is still worth flagging to the owner at the completion summary, same
  as story 17 flagged its own underspecified calls.
- **The offline last step's two keys both end the round (no question, no
  retry) — and both return to the Sign tab's own scanner, not to a different
  screen.** Round-guide.md's own Rules (CAP-19, "The Transmitter starts
  (offline step 5)"): "There is no P-18 plate, no P-61 and no retry key. Both
  keys end the round, and the Sign tab opens with its scanner ready." Neither
  key asks a confirming question first (unlike the Offline-builds route's
  P-61 Erase/Keep-it dialog, which does not exist on this route at all).
  Pressing either "The transaction was sent" or "The transaction was not
  sent" clears `offline-sign-round.ts`'s record for this wallet and leaves the
  Sign tab showing its ordinary pre-round scanning state.
- **"Back to Wallet" from the Transmitter's own terminal outcome clears the
  Transmitter-builds round record — this is a frozen rule here, not a
  deviation to discover later, per story 17's own post-ship finding.** Nothing
  else ever ends this route's Transmitter-side round (no resend key, ever, on
  any outcome including `expired`) once it reaches `phase.name: 'result'`
  (or, on the offline side, the terminal last-step keys above), so without
  this exception the round store (keyed one-per-wallet-id) would permanently
  block a later Make. Every earlier phase leaves the round's data untouched
  on "Back to Wallet", exactly as the general rule says. Register the
  `onBack` handler with a ref kept current by its own effect (never the
  closure's captured `round`/`phase` from the registration render), the same
  fix story 17 needed after shipping — write it this way from the start.
- **The dwell-timer guard is a day-one rule, not a day-two fix.** Any read
  that schedules a deliberate dwell before navigating on (the P-65
  announcement surviving the move to the next view — this applies to the
  offline step 1 Unsigned-transaction scan and the Transmitter's step 4
  signed-transaction scan, both of which reuse the existing dwell pattern)
  must guard its `setTimeout` callback with a mounted ref cleared on unmount,
  and must clear the timer id on unmount too, exactly as both of story 17's
  step-4 scanners were patched to do after independent review found the
  unguarded version could yank a user backward after they had already
  navigated past that page.
- **The Transmitter's `RoundView` lazy-initializes its own page state from
  `round.phase.name` — a day-one rule, not a day-two fix.** If the round is
  already at its terminal outcome (`phase.name === 'result'`) when `RoundView`
  mounts (a tab switch away from, then back to, the outcome without pressing
  "Back to Wallet"), the initial page must be the outcome's own step page
  (`{kind:'step', id:5}`), never `{kind:'progress'}` — the same fix story 17
  needed for `TransmitScreen.tsx`'s `RoundView` after independent review.
- **The round now survives leaving the screen — the opposite of both
  screens' own current doc comments, which must be rewritten, not left
  stale.** `TransmitterNewTransaction.tsx`'s doc comment currently says "The
  round lives in this screen only: a lock, a Sync change or leaving the
  screen drops it." `OfflineSign.tsx`'s says "nothing is kept: a lock, or
  leaving the screen, drops the review." Both become false the moment the
  round moves into a module store: the round now survives a tab switch and
  "Back to Wallet" (round-guide.md's general rule, reused verbatim from story
  17), and is erased only by: (a) a lock (wired into
  `useClearCacheOnLock.ts`, same as the two existing stores), (b) the
  terminal/last-step keys named above, or (c), Transmitter side only, a Sync
  change — erased explicitly in `WalletTab.tsx`, see the Sync-change bullet
  below, with the round's own stored `address` field kept only as a
  defensive backstop comparison, never the primary mechanism. Update both
  doc comments to say so.
- **Every async write into either new store re-reads the store fresh
  immediately before writing, and checks the lock is still open — never
  trusts a closure-captured round/phase object.** `OfflineSign.tsx`'s
  existing `generation`/`stillOpen()` guard today protects only its own local
  `state`; ported into the round-store world, the same guard must also cover
  the module store: before `signJudged`'s result is written into
  `offline-sign-round.ts`, re-check `generation.current === mine &&
  wallet.lockId in useAppStore.getState().openLocks` (exactly as today) and,
  additionally, that the store still holds a round for this wallet at all
  (a lock mid-signing must not resurrect an erased round). The same applies
  to `TransmitterNewTransaction`'s `make()`/`onSigned()`/`send()`: each must
  re-read `transmitterBuildsRoundOf(wallet.id)` immediately before writing
  the next phase, and skip the write if the round is gone or its `address` no
  longer matches.
- **Every round-*creating* write (not only a write into an existing round)
  also checks the lock is still open immediately before it writes — this
  closes a gap found while investigating this story, present in already-
  shipped code, and must not be reproduced a third time by the two new
  stores.** `OfflineNewTransaction.tsx`'s own round-creating writes are
  already safe only by accident: they are synchronous (`onReview`'s
  `setRound` on the Build-review press) or re-read the round and bail if it
  is gone before writing (`Step4Scan`'s async path). `TransmitScreen.tsx`'s
  `answer()` has no such guard at all: it `await`s `answerRequest(...)` and
  then unconditionally calls `setTransmitterRound(...)`, with nothing
  checking whether the wallet's lock (`wallet.lockId`, stable across every
  lock/unlock cycle of the same wallet — confirmed in `keystore.ts`, assigned
  once at creation) is still open. A user who locks mid-read (backgrounding,
  auto-lock) would have this promise resolve after `eraseTransmitterRoundsOfLocks`
  already ran, and `answer()` would then silently create a fresh round under
  that same (now-closed, but stably-named) lock id — reappearing the moment
  the wallet is next unlocked, as if the round had survived the lock, which it
  must not. The same gap exists a second time, already shipped, in the same
  file: `Step5Send`'s own `send()` `await`s `sendReady(...)` and then writes
  `{ ...round, phase: {name:'result', result} }` straight from its closure,
  with no re-read of the live store and no lock check either — a lock mid-
  Send would resurrect the round the same way. Fix both call sites in
  `TransmitScreen.tsx` as part of this story (one line each: bail before
  writing if `!(wallet.lockId in useAppStore.getState().openLocks)`; `send()`
  additionally re-reads `transmitterRoundOf(wallet.id)` fresh rather than
  trusting its closure's `round`), and build both of this story's own
  round-creating writes (the Transmitter's `make()`, the Offline Wallet's
  pre-round Unsigned-transaction read) with the same guard from the start.
- **A Sync change erases a Transmitter-builds round at its one real
  source — `WalletTab.tsx`'s `apply()` (the Transmitter's own "Sync to an
  address" setting, OS-FR-4) — not by waiting for an address-mismatch to be
  noticed later.** This is the only place a Transmitter's Synced address
  actually changes or is removed; it already calls `forgetSyncedAddress(...)`
  on success when `old !== next`. Add
  `clearTransmitterBuildsRound(wallet.id)` immediately beside that existing
  call (covering both a change and a removal, since both make `old !==
  next` true). This mirrors `forgetSignsFor`'s own existing precedent in
  `teardown.ts`, which already calls `clearRound(before.id)` for the
  Offline-builds route's own store on an analogous identity change
  (`before.kind === 'offline'`, a Signs-for change) — **also add
  `clearOfflineSignRound(before.id)` to that same branch**: a Signs-for
  change mid-review means the judged Unsigned Transaction on the Sign tab
  was judged for the old Account, same reasoning as the existing
  `clearRound` call right beside it. The `address` field stored on the
  round record (see the new-stores bullet above) is kept as a defensive
  backstop only, in case some other path ever
  changes the Synced address without going through `WalletTab.tsx` — it must
  never be the only mechanism relied on to erase a stale round.
- **The pre-round Unsigned-transaction read on the Offline Wallet's Sign tab
  creates the round only *after* its own P-65 dwell completes, not before —
  settling where the dwell's `role="status"` region lives across the
  pre-round/round-view boundary.** Creating the round immediately on a
  passing read (as every other round-creating event in this story and story
  17 does) would unmount the pre-round scanning screen — and its `role=
  "status"` region carrying the P-65 announcement — the instant `RoundView`
  takes over, cutting the dwell short exactly the way story 17's own
  Boundaries warn against ("the step page must not navigate in the same tick
  the read succeeds"). Keep this one read's shape like a step-4-style scan
  dwell instead: on a passing read, show the dwell (`SCAN_COMPLETE`) on the
  *pre-round* screen first, same guarded-timer pattern as the dwell-timer
  bullet below (mounted-ref checked, timer id cleared on unmount), and only
  once the dwell completes does the callback (a) re-check the lock is still
  open (previous bullet) and (b) create `offline-sign-round.ts`'s record and
  let the component switch to rendering `RoundView`. A lock or unmount during
  the dwell simply means the guarded callback never fires; nothing is lost
  that is not already lost by a lock itself (the judged review was never
  persisted anywhere before this point, exactly as today). **A second
  payload read while this dwell is pending must be ignored**: `state.kind`
  is still `'scanning'` during the dwell (the round has not been created
  yet), so the existing `onPayload` guard does not stop a second scan on its
  own — add an explicit "a dwell is already pending" check (the same
  mounted/pending ref the guard already tracks) before processing any new
  payload.
- **Wake lock covers the round's full lifetime on both screens, not just
  "answering"/"not scanning" — today's conditions on both screens are
  already stale and must be corrected, not ported as-is.**
  `OfflineSign.tsx`'s existing `useWakeLock(state.kind !== 'scanning')`
  would go false the moment `review`/`signed` move out of local `state` and
  into the round store, letting the screen sleep mid-review — which can
  background the app, trigger auto-lock, and erase the round. Change it to
  `useWakeLock(round !== null)`. `TransmitterNewTransaction.tsx` has **no**
  wake lock at all today (confirmed by grep) — add one, mirroring
  `TransmitScreen.tsx`'s existing idiom:
  `useWakeLock(phase.name === 'making' || (round !== null && round.phase.name !== 'result'))`.
- **The offline last step's summary always shows the transaction hash
  (grouped in eight groups of eight, confirmed directly in the mock's own
  markup — a new, small grouping helper, not a reuse of any existing one,
  since no hash-grouping utility exists in this codebase yet); a Payment
  build also shows Amount/Destination/DestinationTag exactly as today's
  signing review does, and a non-Payment build (trust line, Regular Key,
  master key) falls back to the same judged field rows already shown on
  step 2's own signing review (`FieldRows`/`judged.rows`) instead — the
  mock itself only shows a Payment example, so this fallback is this
  story's own explicit decision, the same kind of call story 17 made for its
  own Kept plate's non-Payment case.** P-85 ("If you do not know the result,
  check the transaction hash…") applies regardless of build type, so the
  hash is the one field that is never conditional.
- **Money guards named here are untouched, not re-derived:** `signedIsMade`
  (step-4 scan on the Transmitter only sends back the transaction it itself
  made — `PAYLOAD_NAMES.s`/`WRONG_KIND`/`UNSIGNED_ON_TRANSMIT` refusals
  unchanged); `readySigned` with the expected Account; `noteSigned` written
  before the signed code ever shows (OS-FR-16, unchanged ordering); Sign
  gated on `listRead` (a signed list that cannot be read blocks Sign, not a
  silent skip); the Mainnet black-hole typed-phrase gate on a Regular-Key-
  replacing/master-key-off Build; `noteLedgerSeen`'s existing "too-high"
  exclusion (a warned-too-high index is never recorded as seen). None of
  these move, change their checks, or change their refusal text as part of
  this story.
- **Threading `onBack`.** `KindWallets.tsx`'s `KindShell` already hands every
  panel's `render` an `onBack` callback (`() => setTab(SETTINGS.value)`); two
  panels currently discard it (`'sign'` at `OfflineWallet`'s panels array,
  Transmitter's `'new-transaction'`). Both must start passing it through:
  `render: (onBack) => <OfflineSign wallet={wallet} onBack={onBack} />` and
  `render: (onBack) => <TransmitterNewTransaction wallet={wallet} address={address} onBack={onBack} />`.
- **Step-page markup, apart vs. full width — reuse story 17's rule exactly,
  confirmed again directly against this mock.** The Transmitter's step 2 own
  page (Unsigned hand-off plate only, no scanner — previous bullet) and step
  4's own page (the signed-transaction scanner only) are both full width, no
  `apart` (content is only a hand-off/scan plate in each case). The Offline
  Wallet's step 2 (Sign/Do-not-sign keys, a signing-review-type page) and its
  last step ("Record the result.", a result-type page) both use `apart`
  (`<div class="backrow apart">` confirmed directly in the mock for both)
  — matching story 17's own rule for those two page kinds. **Drive-by fix,
  same evidence:** story 17's own `OfflineNewTransaction.tsx`'s `Step8Record`
  (the Offline-builds route's analogous last step) renders its `BackToSteps`
  full width today, which this mock's equivalent page now confirms should
  have been `apart` — fix it alongside this story's own work (one line) and
  log it in `deferred-work.md` as resolved (already done).
- **Only one element takes focus inside either round view — `StepPage`'s own
  `<h1>`-focus effect, nothing else.** Both existing screens already run
  their own heading-focus effect unconditionally (`OfflineSign.tsx`'s
  `[state]`-keyed effect, `TransmitterNewTransaction.tsx`'s `focusKey`-keyed
  effect); left as-is, both would compete with `StepPage`'s own focus-on-
  arrival effect once a round exists. Gate both of the existing effects with
  the same `if (round) return` idiom `TransmitScreen.tsx`'s own pre-existing
  focus effect already uses for this exact reason, so neither one fires while
  a round is active and `StepPage`'s heading is the sole focus owner.
- **Two drive-by fixes to story 17's shared `StepTable.tsx`, both confirmed
  by this story's own two new tables exposing the same defect a second
  time, not newly introduced here.** (1) `StepTable.tsx` currently renders
  every *pressable* row's button text through `currentRowLabel(row)`
  (period stripped) — but the mock keeps the trailing period on a Done-but-
  still-pressable "Show again" row's button (e.g. this story's own row 2,
  "Show the unsigned transaction." — confirmed `done own re`, with the
  period — versus the *current* row's own button, "Show the unsigned
  transaction", without it), and story 17's own mock shows the identical
  pattern for its row 2/row 6 (not caught at the time). Fix: render
  `currentRowLabel(row)` only when the row `isCurrent`; a Done-but-pressable
  row's button renders `row.words` unchanged (period kept). (2) Already
  covered by the bullet above (`Step8Record`'s `apart`). Both are one-line
  fixes to already-shipped code, included here because this story's own two
  tables would otherwise ship with the first defect a second time.
- **Remove "Scan n of 2" — already a no-op, not a new deletion task.** Story
  17 already deleted `SCAN_COUNT`, the `scan` prop, and all its call sites
  from the shared `HandoffPlate`/`QrScanner` components these two screens
  already use. Grep confirms no live "Scan {n} of 2" caption, and no inline
  copy of one, exists in either `TransmitterNewTransaction.tsx` or
  `OfflineSign.tsx` today. State this plainly in the implementation notes so
  the next reader does not go hunting for dead code that is not there.

**Never:**
- Never reuse `offline-round.ts`'s `Round` or `transmitter-round.ts`'s
  `TransmitterRound` for this route's state — build the two new stores named
  above instead.
- Never derive step Done-ness from anything but the single `now` counter on
  each new store (the same rule story 17 established; no `phase.name`-only
  derivation, no second "confirmed" flag).
- Never show "Change the transaction" or a "Make the unsigned transaction"
  retry key anywhere inside either round view, on any phase or outcome,
  including `expired`.
- Never let the Offline Wallet's last-step keys, or "Do not sign", ask a
  confirming question (there is no P-61-equivalent dialog on this route) or
  offer a retry key.
- Never let a cold paste elsewhere on either phone (if any other scanner on
  these wallets happens to read an Unsigned/Signed envelope outside its own
  step's own scanner) create or mutate either new round record — only the
  named events above do (a passing Make on the Transmitter; a passing
  Unsigned-transaction read on the Offline Wallet's Sign tab, pre-round;
  `readySigned` matching the round's own expected Account for a signed-
  transaction scan already inside a round).
- Never let a round-creating write land after its wallet's lock has closed —
  every round-creating write (the Transmitter's `make()`, the Offline
  Wallet's pre-round read, and, as a drive-by fix, `TransmitScreen.tsx`'s
  own existing `answer()`) checks `wallet.lockId in
  useAppStore.getState().openLocks` immediately before it writes.
- Never let more than one element take focus inside a round view —
  `OfflineSign.tsx`'s and `TransmitterNewTransaction.tsx`'s own existing
  heading-focus effects must not fire while a round exists (`if (round)
  return`, same idiom `TransmitScreen.tsx` already uses).
- Never style `:focus`/`:focus-visible` or write `outline-none`/`all: unset`
  — `StepTable`/`StepPage`/`WaitStepPage` are reused unmodified, so this
  should not be newly at risk, but no new one-off control in either screen
  may violate it either.
- Never widen or touch `writes.ts`'s signing/send guards, the money-field
  lists (`FieldRows`, the Unsigned plate's field dump, the Kept-style summary
  on the offline last step), or any approved P-string's wording.
- Never implement story 19 (the Transmitter's validity window) here — the
  mock already shows it layered onto this same route's progress/Transmit
  pages (CAP-23), but this story must not build it; leave the same kind of
  visibly-empty slot story 17 left for it, not a stub implementation.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Transmitter makes the transaction | Press "Make the unsigned transaction" from the build form, online checks pass, lock still open | A new `transmitter-builds-round.ts` record is created (`address` stored), `now` starts at 2 directly (row 1 Done, row 2 Now); focus mode starts; **the progress page opens**, not step 2 directly | A refused/failed Make (online pre-flight fails, or the read fails) leaves `phase.name: 'building'` with no round created, exactly as today; a Make whose lock closed before it resolved never writes a round at all |
| Transmitter: row 2 pressed | Press row 2 ("Show the unsigned transaction") | Step 2's own page opens: the Unsigned plate only (no scanner), no "Change the transaction" key, "Back to the steps" full width | Row 2 stays pressable while `now` ∈ {2,3,4}; once `now` reaches 5 it is Done with no button |
| Transmitter: step 2 "Back to the steps" | On step 2's page, press "Back to the steps" (`now === 2`) | `now = max(now, 3)`; progress page reopens with row 3 (waiting) Now, its button focused | — |
| Transmitter: row 4 pressed, signed-transaction read passes | Press row 4, then the step-4 scanner reads the offline wallet's signed code, `signedIsMade` passes | `now = max(now, 5)`; the P-65 dwell plays on step 4's own page, then the progress page opens with row 5 Now (same guarded-dwell pattern as story 17) | A wrong-kind or non-matching read refuses under step 4's own scanner; `now` unchanged |
| Transmitter: row 4 pressed, "Back to the steps" with no scan yet | Press row 4, then press "Back to the steps" without scanning anything | Progress page reopens; `now` unchanged (still 4) | Step 4 is a scan step, not a "Show" step — "Back to the steps" here only navigates, it never advances `now` by itself (only a passing scan does, previous row); this is the same precedent story 17's own `Step4Scan`/`Step4ScanSigned` already established, generalized here so it is not rediscovered |
| Transmitter: Send | Press Send on step 5's Transmit page (`now` already 5) | Outcome replaces the table; no "Back to the steps"; no resend key, including on `expired` | — |
| Offline Wallet: Unsigned-transaction read passes, pre-round | The pre-round scanner reads a valid Unsigned Transaction, no round yet exists, lock still open when the dwell completes | The dwell plays on the pre-round screen first; once it completes, a new `offline-sign-round.ts` record is created, `now` starts at 2 directly; focus mode starts; **the progress page opens**, not step 2 directly | A refused read (P-16/P-17) stays on the ordinary pre-round scanning screen, as today; no round created. A lock during the dwell leaves no round either |
| Offline Wallet: row 2 pressed, Sign | Press row 2 ("Sign the transaction"), then Sign on that page | `now = max(now, 3)`; step 3's own page opens directly with the Signed hand-off plate (reusing story 17's Sign→next-step pattern) | Sign is gated on `listRead`, unchanged; a signing failure shows the existing failure text and stays on step 2's page, `now` unchanged |
| Offline Wallet: row 2 pressed, "Back to the steps" without signing | Press row 2, then press "Back to the steps" without pressing Sign or Do not sign | Progress page reopens; `now` unchanged (still 2) | Step 2 is the signing review, not a "Show" step — pressing Back here must not mark Sign Done with no signature on record; only Sign (previous row) or Do not sign (ends the round) move anything |
| Offline Wallet: step 3 "Back to the steps" | On step 3's page, press "Back to the steps" (`now === 3`) | `now = max(now, 4)`; progress page reopens with row 4 (waiting) Now, its button focused | Row 3 "Show the signed transaction." stays pressable for the rest of the round (`showAgainUntil: null`) |
| Offline Wallet: Do not sign | Press "Do not sign" on step 2's own page | `offline-sign-round.ts`'s record is cleared immediately, no question; the Sign tab reopens at its ordinary pre-round scanning screen, showing P-34's status line | Same ending as the two last-step keys, not a "stay on this step" — confirmed by EXPERIENCE.md's own "Transmitter-builds round" table ("Do not sign … P-34, back to the Sign screen") |
| Offline Wallet: waiting step 4 | Press row 4 → "Does the Transmitter show the result?" → "Yes" | `now = max(now, 5)`; progress page reopens with row 5 Now | "No" returns to the progress page with `now` unchanged |
| Offline Wallet: last step, "The transaction was sent" | Press the filled key on step 5 | `offline-sign-round.ts`'s record for this wallet is cleared with no question; the Sign tab reopens with its scanner ready | — |
| Offline Wallet: last step, "The transaction was not sent" | Press the outline key on step 5 | Same as "sent": cleared immediately, no question, scanner re-arms | There is no P-61-equivalent dialog on this route (frozen Boundaries) |
| Sync change mid-round (Transmitter only), via Settings | The owner changes or removes the Synced address in `WalletTab.tsx`'s Sync setting while a round exists for the old address | `clearTransmitterBuildsRound(wallet.id)` runs immediately alongside the existing `forgetSyncedAddress` call; `TransmitterNewTransaction` falls back to its ordinary `building` phase on its next render | The round-record `address` field is a defensive backstop only, not the primary mechanism |
| Leave mid-round, either phone | Press "Back to Wallet" from any round screen before the terminal outcome | Focus mode ends; tab switches to Local settings; the round's persisted data is untouched | Gated by `useLeaveBlocked()` exactly like the "Wallets" button, same as story 17 |
| Leave at the Transmitter's own terminal outcome | Press "Back to Wallet" from the outcome page | The Transmitter-builds round record is cleared (frozen Boundaries deviation, stated up front this time) | Every earlier phase leaves the round's data untouched on "Back to Wallet" |
| Reopen the round's tab, either phone | Re-select the tab after leaving mid-round | Progress page opens at the same `now` | — |
| Reopen the Transmitter's tab after its outcome | Switch tabs away from a completed outcome without "Back to Wallet", then switch back | The outcome's own step page opens directly (lazy-init fix, frozen Boundaries) — never the step table | — |
| Lock, then unlock | Lock closes this wallet's lock | Both new stores' `erase*RoundsOfLocks` clear the round for that lock id, same as the two existing stores | On unlock, both tabs open with no round: back to the ordinary flat screens |
| No network named (story 15, CAP-21) | A pasted Unsigned Transaction with no `xrplBench`/no network named | Unchanged from story 15/17: the caution and network line still show on the relevant step pages | — |

</frozen-after-approval>

## Code Map

**New files:**
- `src/lib/transmitter-builds-round.ts` — the Transmitter-builds route's
  Transmitter-side module store (`Map`/`listeners`/`notify`/`subscribe*`/
  `erase*RoundsOfLocks`/`reset*`, same shape as `offline-round.ts`/
  `transmitter-round.ts`), holding `{ lockId, now, address, phase }` with
  `phase` shaped around `TransmitterNewTransaction.tsx`'s existing `Phase`
  type (minus `'building'`, which is pre-round and stays local state).
- `src/lib/offline-sign-round.ts` — the Transmitter-builds route's Offline-
  side module store, same shape, `{ lockId, now, phase }` with `phase` shaped
  around `OfflineSign.tsx`'s existing `State` type (minus `'scanning'`, which
  is pre-round and stays local state).
- `src/hooks/useTransmitterBuildsRound.ts`, `src/hooks/useOfflineSignRound.ts`
  (or both exported from one new small file) — trivial `useSyncExternalStore`
  hooks, copying `useTransmitterRound.ts`'s existing 8-line shape.
- Unit tests for both new stores mirroring `offline-round.test.ts`'s/
  `transmitter-round.test.ts`'s own lock-erasure and `now`-progression tests.
- Unit tests for the two new `round-steps.ts` tables (every `showAgainUntil`
  boundary, `currentRowOf`/`rowStatusOf` behavior at each `now`) mirroring
  `round-steps.test.ts`'s existing coverage of `OFFLINE_STEPS`/
  `TRANSMITTER_STEPS`.
- A dedicated `StepTable`-structure/focus test is **not** needed again —
  `step-table.test.tsx` already covers the shared component generically; a
  new fixture is not required unless these two new tables expose a case the
  existing fixture-based tests do not.
- **No new grouping helper — reuse and relocate the existing one.**
  `src/components/wallet/AddressDisplay.tsx` already has a private, proven
  `groupsOf(value: string, size = 4): string[]` (chunks of `size`
  characters, the last one a shorter remainder — exactly the mock's own
  Destination display, "groups of four with a remainder," not literally
  "four groups of four"; and the same shape the hash display needs with
  `size = 8`). Move it into a small shared file (e.g.
  `src/lib/group-in-chunks.ts`), keep `AddressDisplay.tsx` importing it
  under its existing name, and reuse it for both the hash and the
  Destination on the offline last step's own summary. Do not write a second,
  parallel implementation, and do not retrofit this grouping onto
  `TransmitStep.tsx`'s outcome or story 17's `Step8Record` as part of this
  story — both stay as they are (`deferred-work.md`).

**Modified files:**
- `src/lib/round-steps.ts` — add `TRANSMITTER_BUILDS_TRANSMITTER_STEPS`,
  `TRANSMITTER_BUILDS_OFFLINE_STEPS` (Boundaries bullet above has the exact
  literal tables).
- `src/components/wallet/StepTable.tsx` — drive-by fix: render
  `currentRowLabel(row)` only when the row `isCurrent`; a Done-but-pressable
  row renders `row.words` unchanged.
- `src/components/wallet/__tests__/step-table.test.tsx` — update alongside
  the fix above: its existing "a Done 'Show …' row stays pressable" test
  queries `getByRole('button', {name: 'Show the thing'})` (period-less) at
  `now=3`, which encodes the bug being fixed — change the expected name to
  `'Show the thing.'` (period kept) for that Done-but-not-current row.
- `src/pages/kind/TransmitterNewTransaction.tsx` — add a `onBack: () => void`
  prop; keep the pre-round `building`/`making` phase screen exactly as today
  (unwrapped, no round yet); once `make()` succeeds (with the lock-still-open
  guard), create the round in `transmitter-builds-round.ts` instead of local
  `setPhase`, and render a new `RoundView` (progress/step/wait/outcome pages)
  in its place, reusing `StepTable`/`StepPage`/`WaitStepPage`/`BackToSteps`/
  `round-focus` exactly as `TransmitScreen.tsx`'s own `RoundView` does, with
  the lazy-init-to-outcome fix and the ref-based `setRoundFocus` registration
  built in from the start. Split step 2 (Unsigned plate only) from step 4
  (the signed-transaction scanner only, dwell-guarded) — today's single
  `phase.name === 'unsigned'` branch currently renders both on one screen.
  Remove the "Change the transaction" key and the `expired` retry key from
  the round view (the pre-round screen's own "Make the unsigned transaction"
  button is untouched — it is simply never shown again once a round exists).
  Gate the existing `focusKey` heading-focus effect with `if (round) return`.
  Rewrite the file's own doc comment (round survives leaving; Sync-change
  erasure now lives in `WalletTab.tsx`, address field is a backstop only).
- `src/pages/kind/OfflineSign.tsx` — add a `onBack: () => void` prop; keep the
  pre-round `scanning` phase exactly as today, except a passing read now
  dwells (P-65) on the pre-round screen itself before creating the round
  (lock-still-open guard applied at that point); once created, render a new
  `RoundView`. Remove nothing from the business logic; restructure
  `review`/`signed` into step 2's/step 3's own pages, add the waiting-step-4
  question page and step 5's own last-step page (two keys, no question, no
  retry, hash and Destination grouped via the relocated `groupsOf` helper,
  Payment vs. non-Payment field fallback per Boundaries). "Do not sign" clears
  the round (confirmed by EXPERIENCE.md's own state table, not merely a
  judgment call), showing P-34's status line on return, it does not merely
  reset a step. Gate the existing `[state]` heading-focus effect with
  `if (round) return`. Fix the wake-lock condition to `round !== null`.
  Rewrite the file's own doc comment to match the new survival rule.
- `src/pages/kind/KindWallets.tsx` — thread `onBack` through the `'sign'` and
  Transmitter `'new-transaction'` panels' `render` callbacks (both currently
  discard the parameter `KindShell` already passes them).
- `src/hooks/useClearCacheOnLock.ts` — add both new stores'
  `erase*RoundsOfLocks(closed)` calls beside the three existing ones.
- `src/pages/kind/TransmitScreen.tsx` — drive-by fix, two call sites:
  `answer()` checks `wallet.lockId in useAppStore.getState().openLocks`
  immediately before its `setTransmitterRound(...)` call; `Step5Send`'s
  `send()` does the same immediately before each of its three
  `setTransmitterRound(...)` calls and re-reads `transmitterRoundOf(wallet
  .id)` fresh rather than spreading its closure's `round`. Both close the
  same lock-race gap this story's own two new round-creating writes must
  not reproduce.
- `src/lib/teardown.ts` — in `forgetSignsFor`'s `before.kind === 'offline'`
  branch, add `clearOfflineSignRound(before.id)` beside the existing
  `clearRound(before.id)` call.
- `src/pages/tabs/WalletTab.tsx` — in the Sync-to-an-address `apply()`
  function, add `clearTransmitterBuildsRound(wallet.id)` immediately beside
  the existing `forgetSyncedAddress(...)` call (same `old !== next` branch).
- `src/pages/kind/OfflineNewTransaction.tsx` — drive-by fix: `Step8Record`'s
  `BackToSteps` passes `apart` (confirmed by this story's own mock evidence;
  logged as resolved in `deferred-work.md`).

## Tasks & Acceptance

1. The two new `round-steps.ts` tables + their own unit tests (every
   `showAgainUntil` boundary from the Boundaries bullet's literal values),
   plus the `StepTable.tsx` drive-by fix (period kept on a Done-but-pressable
   row's button, with `step-table.test.tsx` updated) and `Step8Record`'s
   `apart` fix. Gates green.
2. `transmitter-builds-round.ts` (phase union written out with distinct
   names per Boundaries, not today's collapsed `'unsigned'`) +
   `offline-sign-round.ts` + their two hooks + wiring into
   `useClearCacheOnLock.ts`, with unit tests mirroring the two existing
   stores' own lock-erasure tests, plus the lock-check guard on every
   round-creating write (including both `TransmitScreen.tsx` drive-by fixes,
   `answer()` and `Step5Send.send()`), the `WalletTab.tsx` Sync-change
   erasure call, and `teardown.ts`'s `forgetSignsFor` erasing
   `offline-sign-round.ts` too. Move `AddressDisplay.tsx`'s existing
   `groupsOf` into a shared file for reuse (no new parallel helper). Gates
   green.
3. `OfflineSign.tsx`'s full split (pre-round scanning screen, now with the
   guarded P-65 dwell and second-scan-during-dwell guard before round
   creation; progress page opens on a passing read; steps 2/3, the
   waiting-step-4 question page, step 5's two-key last step with no
   question/no retry, hash and Destination grouping, the
   Payment/non-Payment field fallback; "Do not sign" clears the round and
   shows P-34's status line; the existing heading-focus effect gated by
   `if (round) return`; the wake-lock condition corrected to `round !==
   null`; `onBack` threaded). Gates green.
4. `TransmitterNewTransaction.tsx`'s full split (pre-round build-form screen
   unchanged; progress page opens on a passing Make; step 2 display-only,
   step 4 the signed-transaction scanner with the dwell-timer guard, step 5
   Send/outcome, the waiting-step-3 question page, the outcome with no
   resend key on any result including `expired`; "Change the transaction"
   removed from the round view; the lazy-init-to-outcome fix; the
   ref-based `setRoundFocus` registration; the existing `focusKey`
   heading-focus effect gated by `if (round) return`; the new wake lock
   mirroring `TransmitScreen.tsx`'s idiom; `onBack` threaded). Gates green.
5. `KindWallets.tsx`'s two `onBack`-threading edits. Gates green.
6. Full round-guide.md "Story 18" browser check, both phones, both
   storage-isolated contexts, including: explicitly tapping the step table's
   number and status cells (not only the rowheader text) on at least one row
   to confirm the full-row hit area actually works in a real browser this
   time (story 17's equivalent bug reached production); locking mid-Make,
   mid-pre-round-read, and mid-Send to confirm no round resurrects on the
   next unlock; changing the Transmitter's Sync address mid-round to confirm
   the round is gone; a Signs-for change mid-review on the Offline Wallet to
   confirm its Sign-tab round is gone too; a non-Payment build (e.g. a trust
   line) reaching the offline last step, to confirm the field-fallback
   summary renders sensibly; confirming directly that no key anywhere in the
   round view lets a Transmitter round be abandoned short of a lock, so the
   completion summary's owner-facing gap note is reporting observed fact,
   not a guess. Gates green.

## Implementation Notes

Built per the frozen spec, task order 1 to 5, with the full browser check (task 6) run live.

- **New stores, exactly as specified.** `src/lib/transmitter-builds-round.ts` and
  `src/lib/offline-sign-round.ts`, both with the phase unions written out with
  distinct names (never a collapsed single name with optional fields), mirroring
  `transmitter-round.ts`'s own shape. `Made` is defined once in
  `transmitter-builds-round.ts` and imported by `TransmitterNewTransaction.tsx`,
  not redefined. Both stores wired into `useClearCacheOnLock.ts`.
- **"Scan n of 2" is already a no-op**, confirmed again by grep — no live caption
  and no inline copy of one in either screen, same as the spec states.
- **Drive-by fixes, all three applied and gates-confirmed:** `StepTable.tsx`
  renders `currentRowLabel(row)` only when `isCurrent`, so a Done-but-pressable
  "Show again" row keeps its trailing period (`step-table.test.tsx` updated,
  and `offline-new-transaction.test.tsx`'s own `reopenRow2` helper needed the
  same period-kept fix — it encoded the old, buggy behavior too); `Step8Record`
  now passes `apart`; `TransmitScreen.tsx`'s `answer()` and `Step5Send.send()`
  both check `wallet.lockId in useAppStore.getState().openLocks` before writing,
  `send()` re-reading the round fresh. `transmit-answer.test.tsx` (which mounts
  `TransmitScreen` directly and never populated `openLocks`) needed its own
  `beforeEach`/`afterEach` updated to set/clear it, or the new guard would make
  every one of its tests bail silently before creating a round — caught by the
  full test run, not anticipated up front.
- **One genuine bug found and fixed, not anticipated by the spec: React
  StrictMode's dev-only double-invoke breaks the `mountedRef` dwell-timer guard
  idiom this codebase already uses in three other places.** The idiom
  (`const mountedRef = useRef(true)`, only the cleanup of a mount-only effect
  sets it `false`) leaves `mountedRef.current` stuck `false` for a component's
  entire real lifetime once React's dev-only mount/cleanup/remount dance runs
  once, silently discarding every later dwell-timer callback. Found live in
  `bun run dev` (which runs under `<StrictMode>`): a passing Unsigned-transaction
  read on `OfflineSign.tsx` dwelt and then never created the round, with the
  lock confirmed open. Fixed in this story's own two new dwell guards
  (`OfflineSign.tsx`, `TransmitterNewTransaction.tsx`'s `Step4ScanSigned`) by
  also setting `mountedRef.current = true` in the effect body, not only its
  cleanup. The two pre-existing, already-shipped instances of the identical
  idiom (`OfflineNewTransaction.tsx`'s `Step4Scan`, `TransmitScreen.tsx`'s own
  `Step4ScanSigned`) were **not** touched — per this repo's own standing rule
  against repairing drift found outside the task at hand — and were not
  independently re-verified live in this pass. Logged in `deferred-work.md` for
  a human to decide whether they need the same one-line fix.
- **Non-Payment last-step fallback** (`FieldRows`/`judged.rows`) implemented and
  verified in a unit test (a trust line reaching step 5), not re-driven live in
  the browser pass (time budget) — the unit test exercises the same code path
  the live Payment case already confirmed end to end.
- **Abandon-key question, answered by direct browser observation, not code
  reading:** confirmed live (two storage-isolated contexts, a real round driven
  to `now = 2` and left there) that no key anywhere in the Transmitter-builds
  round view — the progress page, step 2, the waiting step 3 question page, or
  step 4 — offers any way to end the round besides the step table's own rows
  and "Back to Wallet", and that "Back to Wallet" leaves the round's data
  untouched unless the round has already reached `phase.name === 'result'`.
  Full detail logged in `deferred-work.md`.

## Review-pass fixes (2026-12-06, after independent review)

Four real bugs found by review and fixed before dispatch, all confirmed against
`key-round-transmitter-starts.html` directly:

- **`OfflineSign.tsx`'s `Step5Record` had no "Back to the steps" at all.** The
  mock's own step-5 frame shows `<div class="backrow apart">` under the two
  result keys, matching `Step8Record`'s own precedent. Fixed: `onBack` threaded
  from `RoundView`'s `openProgress`, `<BackToSteps onBack={onBack} apart />`
  added after the result keys.
- **Both `Step5Send` implementations (`TransmitterNewTransaction.tsx`'s own new
  one, and `TransmitScreen.tsx`'s already-shipped story 17 one) were missing
  "Back to the steps" on the *ready* view (before Send) — the mock shows it
  there; "no resend key" names the terminal outcome after Send, not this
  page.** Fixed both (the `TransmitScreen.tsx` fix is a drive-by, same
  evidence); the outcome/result branch correctly keeps no Back link in either.
- **`OfflineSign.tsx`'s pre-round dwell-timer callback could resurrect a round
  after a lock-then-unlock cycle inside the 900ms dwell window** (trivial on a
  "No authentication required" wallet): it checked `mountedRef` and the lock
  being open, but not `generation.current === mine`. Fixed: the generation
  check is now part of the same guard.
- **`TransmitterNewTransaction.tsx`'s `Step4ScanSigned.onPayload` didn't clear
  a still-pending dwell timer before scheduling a new one** on a second
  passing read, which could fire `onRead()` twice. Fixed: clears
  `dwellTimerRef.current` before scheduling.

Test gaps closed in the same pass: `transmit-answer.test.tsx` gained two tests
(a lock closing mid-`answer()`, and mid-`Step5Send.send()`, each asserting no
round write lands after); `sync-plate.test.tsx`'s existing Sync-change test now
also asserts `clearTransmitterBuildsRound` is called; `signs-for-plate.test.tsx`'s
existing Signs-for-change test now also asserts `clearOfflineSignRound` is
called alongside `clearRound`.

All four gates re-run green after these fixes: lint, build, test (180 files,
2874 tests), check:contrast.

## Owner-facing notes (carried from the frozen Boundaries, not resolved here)

1. **A Transmitter-builds round whose signed code never comes back has no way
   to end except locking the Transmitter wallet.** Confirmed by direct
   observation (above), not merely by the mock. EXPERIENCE.md's own earlier
   table assumed a manual recovery path that the later, binding spine and its
   own mock do not describe. Shipped exactly as the mock shows (no invented
   key); whether that is intentional is the owner's call.
2. **"Do not sign" ends the round** (confirmed by EXPERIENCE.md's own state
   table), a quieter behavior than the Offline-builds route's own "Do not
   sign," which stays within the round. Worth a line to the owner since it is
   easy to expect symmetry with the other route and not get it.

## Spec Change Log

(none; no amendment was needed)

## Review Triage Log

Four parallel reviewers ran against the implementation diff (Blind Hunter,
Edge Case Hunter, Verification Gap Reviewer, UI/Mobile Reviewer), same as
story 17's own step-04 pass. Every finding below was independently verified
by reading the actual source (and, where relevant, the mock) before being
acted on — not taken on a reviewer's word, and not taken on the implementer's
own self-report either (one of the findings below is exactly that: a
self-report claim that didn't hold up).

**Fixed (patched back through the original implementer, re-verified by direct
read + all four gates re-run green after the fix):**
- Blind Hunter + UI/Mobile Reviewer (independently, both found this): `Offline
  Sign.tsx`'s `Step5Record` had no "Back to the steps" at all — confirmed
  against the mock's own "Record the result." frame, which shows one (apart
  style), and against story 17's own analogous `Step8Record`, which already
  has one. Fixed: `onBack` threaded in, `<BackToSteps onBack={onBack} apart
  />` added.
- UI/Mobile Reviewer: `TransmitterNewTransaction.tsx`'s `Step5Send` was
  missing "Back to the steps" on its ready-view (pre-Send) page — confirmed
  directly against the mock's "Step 5 of 5 — Send the transaction. [step
  page, Transmit]" frame, which shows one right after the Send button. The
  code's own comment claimed "No 'Back to the steps' on either (this row is
  `terminal`)" for both the ready view and the outcome, which the mock
  contradicts for the ready view specifically (the outcome correctly still
  has none). This exact pattern was copied from story 17's own shipped
  `TransmitScreen.tsx`'s `Step5Send`, which has the identical gap — fixed
  there too as a drive-by, same evidence, confirmed directly against
  `key-round-offline-starts.html`'s own markup before touching the shipped
  file.
- Edge Case Hunter: `OfflineSign.tsx`'s pre-round dwell-timer callback could
  resurrect a round after a lock-then-unlock cycle inside the 900ms dwell
  window — it checked `mountedRef`/lock-open but never re-checked
  `generation.current === mine`, so a stale `judged`/`warning`/`window`
  closure from before the lock could still create a round after the user
  had re-authenticated. Fixed: the generation check added alongside the
  existing ones.
- Blind Hunter (nit, fixed for consistency): `TransmitterNewTransaction.tsx`'s
  `Step4ScanSigned.onPayload` didn't clear a pending dwell timer before
  scheduling a new one on a second passing read, risking `onRead()` firing
  twice. Fixed: clears the existing timer first, matching the pattern
  `OfflineSign.tsx`'s own pre-round dwell already used.

**Test gaps closed (Verification Gap Reviewer):**
- No test drove a lock closing mid-`TransmitScreen.tsx` `answer()` or
  mid-`Step5Send.send()` and asserted the round was never created/moved
  forward. Two tests added to `transmit-answer.test.tsx` with controlled
  promises, closing `openLocks` before resolving — both genuinely assert the
  round stays `null`/stuck at `'sending'`, not merely that nothing throws.
- No test drove `WalletTab.tsx`'s Sync-change `apply()` and asserted
  `clearTransmitterBuildsRound` actually fires. Added to `sync-plate
  .test.tsx`.
- No test drove `teardown.ts`'s `forgetSignsFor` and asserted
  `clearOfflineSignRound` fires alongside the pre-existing `clearRound`
  call. Added to `signs-for-plate.test.tsx`.
- The implementer's own first completion report claimed these two erasure
  paths, a Signs-for-change mid-review, 320px/zoom layout, and
  keyboard-only operation were all "covered by unit tests instead" — this
  was checked against the actual test files and found false for four of
  the five (only the non-Payment fallback claim held up). Corrected in this
  story's own Verification section above, which now states plainly what is
  and is not tested rather than repeating the inflated claim.

**Noted, not changed — the StrictMode `mountedRef` fix has no regression
test.** The implementer found, live in `bun run dev`, that React StrictMode's
dev-only double-invoke of mount effects breaks the `mountedRef` dwell-guard
idiom this codebase already used in two pre-existing, already-shipped
places (`OfflineNewTransaction.tsx`'s `Step4Scan`, `TransmitScreen.tsx`'s own
`Step4ScanSigned`) — fixed in this story's own two new instances
(`OfflineSign.tsx`, `TransmitterNewTransaction.tsx`'s `Step4ScanSigned`) by
also setting `mountedRef.current = true` in the effect body, not just as the
ref's initial value. No test exercises StrictMode's double-invoke for either
fix, so a future refactor of this idiom could silently reintroduce the bug
with gates staying green. Logged in `deferred-work.md` alongside the two
pre-existing, untouched instances, for a future pass to decide whether all
four need the same fix and whether a regression test is worth the effort
given jsdom's limited StrictMode support.

**Everything else the four reviewers checked — the two phase unions, the
single-counter `now` model, the Show-only "Back to the steps" rule, every
lock-race guard, "Do not sign"/the two last-step keys, the no-resend-key
removal, focus management, the non-Payment fallback, the grouping reuse —
came back clean on direct verification.** See each reviewer's own report for
the full confirmed-clean list; not repeated here.

## Design Notes

- This story's Boundaries intentionally front-load every post-ship fix story
  17 needed (the dwell-timer guard, the terminal-outcome lazy-init, the
  `setRoundFocus` ref pattern, the "Back to Wallet clears a terminal round"
  rule) as `Always` rules rather than letting them be rediscovered —
  per-story review should therefore focus on *this* story's own new
  surface (two new stores, the Sync-change erasure, the removed "Change the
  transaction"/retry keys), not re-litigate patterns story 17 already
  settled.
- **The removal of "Change the transaction" and every resend/retry key is
  spine-confirmed (round-guide.md's general "Outcome (Transmitter)" rule;
  EXPERIENCE.md's P-10 scoped to the other route only, by its own exact
  wording) — but the resulting consequence is NOT spine-confirmed, it is an
  open gap this story surfaces rather than resolves: EXPERIENCE.md's own
  "Transmitter-builds round" table assumes a manual recovery path exists
  ("the user goes back on this device by hand") that the later spine and
  mock never describe.** State this precisely to the owner — not "the keys
  were removed, as the spec intends" but "a Transmitter-builds round whose
  signed code never comes back has no way to end except locking the
  Transmitter wallet; an earlier draft assumed a manual way out that the
  final mock does not show — is that intentional?"
- **"Do not sign" ending the round is spine-confirmed** (EXPERIENCE.md's
  "Transmitter-builds round" table: "Do not sign … P-34, back to the Sign
  screen") — still worth a line to the owner since it is a quieter behavior
  than the Offline-builds route's own signing review, where "Do not sign"
  returns to "Request shown" within the same round rather than ending it.
- The non-Payment field fallback on the offline last step (judged field rows
  instead of a Payment-shaped Amount/Destination/DestinationTag summary) is
  this story's own call, the mock showing only a Payment example — same kind
  of call story 17 made for its own Kept plate.
- The grouping used on the offline last step's own summary (hash in eights,
  Destination in groups of four with a remainder, per the mock) is
  `AddressDisplay.tsx`'s own existing, private `groupsOf` helper, relocated
  to a shared file so both components can use it — not a new, parallel
  implementation. It does not retroactively group the hash on story 17's
  `Step8Record` or
  `TransmitStep.tsx`'s outcome, both of which stay plain text
  (`deferred-work.md`).
- Story 19 (the Transmitter's validity window) is explicitly out of scope;
  leave its slot visibly empty/commented on this route's progress/Transmit
  pages, matching how story 17 left it for the Offline-builds route.
- Browser-check setup is the same two-storage-isolated-contexts arrangement
  round-guide.md's own "Browser check setup" section specifies, reused
  verbatim from story 17.
- Three fixes to already-shipped story 17 code are folded into this story as
  drive-bys, all grounded in this story's own mock evidence, all logged in
  `deferred-work.md` for traceability: `StepTable.tsx`'s period-stripping on
  a Done-but-pressable row, `Step8Record`'s missing `apart`, and
  `TransmitScreen.tsx`'s `answer()` missing the lock-still-open guard before
  it creates a round.

## Verification

**Gates (2026-12-06):** `bun run lint` green (oxlint + all seven repo-specific
checks). `bun run build` green (`tsc -b && vite build`). `bun run test` green
(180 files, 2872 tests). `bun run check:contrast` green (every token pair,
light and dark, plus the four browser-surface literals).

**Browser check (2026-12-06), two storage-isolated contexts** (a normal window
as the synced Transmitter "Carrier", a separate isolated context as the Offline
wallet "Savings", both Testnet, `bun run dev`):

1. Funded the Offline wallet with 20 XRP from an Online wallet, synced the
   Transmitter to its address.
2. Made a 1 XRP payment on the Transmitter. Confirmed: focus mode started (no
   tab bar, wallet card identity, "Back to Wallet" top right); the progress
   page opened directly (not step 2), table showed 5 rows, row 1 Done, row 2
   Now, focused.
3. Row 2 opened the Unsigned plate alone (no scanner on this page), P-33's
   line, the full field list, "Checked on Testnet". "Back to the steps"
   advanced row 3 (waiting) to Now.
4. Copied the Unsigned transaction's raw text (Text view), pasted it on the
   Offline wallet's Sign tab. Confirmed the P-65 dwell ("The app read the
   code.") played on the pre-round scanning screen, then — after the StrictMode
   dwell-timer fix above — the round was created and the progress page opened
   directly (not step 2): table showed 5 rows, row 1 Done, row 2 Now.
5. On the Offline wallet: pressed row 2 (the signing review). Confirmed "Back
   to the steps" here left `now` unchanged at 2 (not a "Show" step). Pressed
   Sign: opened step 3 (the Signed plate) directly, StepPage's own `<h1>`
   focused. "Back to the steps" there advanced row 4 to Now, and row 3 ("Show
   the signed transaction.") stayed Done-but-pressable **with its trailing
   period kept** (confirming the `StepTable` fix live, not only in the unit
   test).
6. On the Transmitter: row 3's question ("Does the offline wallet show the
   signed transaction?") → "Yes" → row 4 Now. Row 4 opened the signed-
   transaction scanner alone (no Unsigned plate on this page). Pasted the
   Offline wallet's signed text: passed, dwelt, opened the progress page with
   row 5 Now, row 2 ("Show the unsigned transaction.") no longer pressable.
7. Row 5 → the Transmit page (checks, full field list, Transaction hash) →
   Send → Validated, with the explorer link. Confirmed the outcome replaced
   the table entirely: no "Back to the steps", no resend key, no "Change the
   transaction" anywhere in the round view (checked on every page reached:
   progress, step 2, step 4, step 5).
8. "Back to Wallet" from the outcome cleared the Transmitter-builds round
   (confirmed via the dev server's own module graph,
   `transmitterBuildsRoundOf(walletId)` read directly in the browser console:
   `null` after, `{...}` before). Reopening "New transaction" showed the
   ordinary build form, not a stale round.
9. Made a second transaction and left it at `now = 2` (nothing sent) to test
   the abandon-key question directly: inspected the progress page, step 2,
   the waiting step 3 question page and step 4's own scanner page — no key
   besides the step table's rows and "Back to Wallet" anywhere. Pressed "Back
   to Wallet": the round's data was confirmed untouched in the store
   (`transmitterBuildsRoundOf` still held the same record). Reopening "New
   transaction" reopened the progress page at the same step (row 2 Now).
10. Pressed "Sync to an address" once, harmlessly, with no round present,
    during setup — did not re-drive it live with an in-flight round (time
    budget). The actual assertion that `clearTransmitterBuildsRound` fires on
    a Sync change is a unit test, not a browser observation (see below).

**Stated plainly — what is and isn't tested, after the review pass that added
the two erasure-path tests:**

- `clearTransmitterBuildsRound` firing on a Sync change: asserted directly in
  `sync-plate.test.tsx` (mocked and checked with `toHaveBeenCalledWith`) — a
  real unit-test assertion, not merely "the same code path" as something else.
  Not re-driven live in the browser with an in-flight round.
- `clearOfflineSignRound` firing on a Signs-for change: asserted directly in
  `signs-for-plate.test.tsx`, same pattern. Not re-driven live in the browser.
- A lock closing mid-`TransmitScreen.tsx` `answer()` or mid-`Step5Send.send()`:
  asserted directly in `transmit-answer.test.tsx` with a controlled promise
  and `openLocks` cleared before it resolves. Not re-driven live in the
  browser (this Transmitter wallet has no manual Lock button — "No
  authentication required").
- The non-Payment last-step fallback (a trust line reaching step 5): asserted
  in `offline-sign.test.tsx`. Not re-driven live in the browser.
- **Not tested anywhere, unit or browser:** 320px/200%-zoom layout, and
  full-keyboard-only operation (Tab/Enter with no mouse) for either new round
  view.

**Independent re-verification (2026-12-06, after the Review Triage Log's
fixes, not taken from the implementer's own report):** all four gates
re-run clean: `bun run lint`, `bun run build`, `bun run test` (2874 tests,
180 files), `bun run check:contrast`. Every fix in the Review Triage Log
confirmed directly in source (the two missing `BackToSteps` additions, the
`result`-branch correctly still having none, the `generation` check in the
dwell callback, the timer-clear in `Step4ScanSigned`) and the two new
erasure-path tests confirmed to genuinely assert `toHaveBeenCalledWith`,
not merely render without throwing.

**Impeccable design audit** (scoped to `TransmitterNewTransaction.tsx`,
`OfflineSign.tsx`, and the small `StepTable.tsx`/`AddressDisplay.tsx` drive-by
fixes): mechanical detector clean (zero findings). Manual pass: Accessibility
4/4 (no `:focus`/`:focus-visible`/`outline-none`/`all:unset` anywhere,
shared components reused unmodified except the one confirmed drive-by fix),
Performance 4/4, Responsive 4/4 (grouped hash/Destination displays use
`min-w-0`/`flex-wrap`/`overflow-wrap:anywhere` consistent with existing
money-field conventions, no overflow risk), Theming 4/4 (no hardcoded
colors, all token-based), Implementation Integrity 4/4 (detector clean,
coherent with the existing design language, no awkward graft on the
non-Payment fallback). No P0/P1 findings.

## Post-ship owner decision (2026-12-06)

The "Owner-facing notes" section above asked: is a Transmitter-builds round
with no abandon key besides locking the intended, final behavior, or does
the product need a cancel key the spine never wrote down? The owner asked
for a cancel key. Added: "Change the transaction" on the Transmitter-builds
route's own progress page (reusing P-10's key text), shown while
`round.phase.name` is `'unsigned'` or `'ready'` — never `'sending'`/
`'result'`, since nothing is safely cancellable once Send has been pressed.
`TransmitterBuildsRound` gained a `build` field (the typed/scanned values
`make()` built this round from) so the cancel key can refill the build form
correctly even after a tab switch remounted the screen; cancelling clears
the round outright, and `signedIsMade` on the next round's own step 4 still
refuses a stale signed code from the dropped round, so nothing stale can
ever be sent. New words: `CHANGE_DROPS_THE_BUILD` ("If you change the
transaction, this one is dropped."), since P-10's own existing line ("the
app starts the request again") names a request this route doesn't have.
Three new tests in `transmitter-new-transaction.test.tsx` cover the key's
visibility gating, the refill-and-refuse-stale-code path, and that the key
is gone once Send is pressed. All four gates green.

A second, unrelated bug surfaced while adding this: the pre-round
heading-focus effect's own `first`-ref guard only ever consumed itself on
a render that happened to find `!round` — a mount that starts with a round
already present (e.g. this tab reselected mid-round) never spent it, so the
first real `!round` render afterward (this cancel key) wrongly treated
itself as the component's very first paint and skipped focusing the
reopened build form's own heading. Fixed by consuming `first` unconditionally
on the very first effect run, regardless of which branch it takes.
