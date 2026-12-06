- source_spec: none
  summary: Epic 2 — make the two sealed boundaries hold (Stories 2.1–2.4: screens stop calling Wallet.fromSeed, writes.ts stops importing the app store, lib/xrpl/client.ts gains a test seam, the endpoint failover gets tested).
  evidence: Split from a 15-story request at the build workflow's multi-goal gate. Independently shippable — needs nothing from Epic 1. Closes G-2, G-4 and the writes.ts half of G-3 in the architecture gap register.
  triage: (2026-10-04, against origin/dev 3ac02fc) drop. Done: stories 2.1–2.4 are `done` in sprint-status.yaml, merged in 88e28a4 (#29). The split note has served its purpose.

- source_spec: none
  summary: Epic 4 — make the rules and the code agree (Stories 4.1–4.4: the decisions.md §4 sentence permitting a non-extractable CryptoKey handle, drops arithmetic moved into money.ts, AddressDisplay rendering through AddressLink, main.tsx registering through lib/sw-register.ts).
  evidence: Split from a 15-story request at the build workflow's multi-goal gate. Four mutually independent fixes; arguably four goals on its own. Closes G-9, G-6, G-7, G-8. Story 4.1 is a docs-only change.
  triage: (2026-10-04, against origin/dev 3ac02fc) drop. Done: stories 4.1–4.4 are `done`, merged in 88e28a4 (#29).

- source_spec: none
  summary: Epic 3 — one declared way for a failure to report (Stories 3.1–3.3: notice tone vocabulary out of components/ui/alert, notify gains dismiss, every failure audited against AD-8).
  evidence: Split from a 15-story request at the build workflow's multi-goal gate. Carries the only user-visible risk in the breakdown and therefore needs the manual 320px and 200%-zoom pass. Depends on AD-8 standing as written; overriding that rule rewrites all three stories.
  triage: (2026-10-04, against origin/dev 3ac02fc) drop. Done: stories 3.1–3.3 are `done`, merged in 88e28a4 (#29).

- source_spec: `_bmad-output/implementation-artifacts/spec-1-1-query-key-factory.md`
  summary: The query-key guard cannot see a key bound to a variable before use (`const k = ['accountState', n, a]` then `invalidateQueries({ queryKey: k })`).
  evidence: Confirmed against a fixture tree — the literal is not flagged. Closing it needs dataflow analysis rather than a text scan, which is beyond what a dependency-free `node:` script should attempt. Would be settled by moving the check into a real lint rule with an AST.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote. Already story 10.1 (backlog). Still true: `scripts/check-query-keys.mjs` is a text scan.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: scripts/check-query-keys.mjs follows same-file bindings to `queryKey: k` and invalidate calls; keys built in another module remain a documented limit.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-1-query-key-factory.md`
  summary: The four invalidation sites each invalidate a different subset of the account-scoped keys, and nothing checks the subsets against one another.
  evidence: useAccountLiveUpdates invalidates all four, SendTab three (no incomingPaymentWatch), TrustLinesTab two, BalancesTab one. Pre-existing — the subsets differed before the factory too, so not caused by this story. A named `queryKeys.accountScoped(network, address)` group returning the set would make a missing member visible.
  triage: (2026-10-04, against origin/dev 3ac02fc) drop. Resolved by 8e421e4 (#31, story 5.5): all four sites call `invalidateAccountScoped` (`SendTab.tsx:532`, `TrustLinesTab.tsx:60`, `BalancesTab.tsx:48`, `useAccountLiveUpdates.ts:30`).

- source_spec: `_bmad-output/implementation-artifacts/spec-1-1-query-key-factory.md`
  summary: docs/agents/ledger-io.md:12 still instructs agents to put the active wallet and network into every query key by hand, with no mention of the factory or the lint gate.
  evidence: Verified the line is present and now behind the code. Deferred because the fix edits an agent-context file, which this workflow routes away from a build story.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story (proposed docs story D, with the other agent-context and decision-doc entries). Still true: `docs/agents/ledger-io.md:12-15` still says to put the wallet and network into every key by hand, and does not mention the factory.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Doc not updated: docs/agents/ledger-io.md still tells agents to put wallet and network in every key and names neither the factory nor the lint gate.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-sealed-boundaries.md`
  summary: The transaction in-flight signal is a boolean, so two overlapping writes let the first to finish clear it while the second is still in flight — the window FR-48 exists to close.
  evidence: Reachable, not theoretical: the flag is deliberately global because Radix unmounts inactive tabs, so a payment and a trust-line change can be in flight together. Pre-existing — `git show 2eba44c:src/lib/xrpl/writes.ts` uses the same boolean. The fix is a depth counter reporting true on 0→1 and false on 1→0.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote. Already story 7.2 (backlog). Still true: `app-store.ts:31` `txInFlight: boolean`; `writes.ts:17` reporter takes a boolean.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: writes.ts keeps an `inFlightDepth` counter and reports only on 0 to 1 and 1 to 0.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-sealed-boundaries.md`
  summary: Clients discarded during failover are never disconnected, and a connect abandoned at the 10-second timeout can still open a socket nobody owns.
  evidence: Confirmed by reading the failover loop in lib/xrpl/client.ts. Pre-existing; Epic 2 added a clearTimeout for the timer but not socket cleanup. Would be settled by disconnecting the loser in the catch and on cache-miss replacement.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote. Already story 8.1 (backlog). Still true: the failover `catch` (`client.ts:82-84`) drops the client without disconnecting.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: client.ts abandons a client on failure and on a late connect, and retires the network's slot.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-sealed-boundaries.md`
  summary: getXrplClient has no in-flight deduplication, so several queries firing at mount each construct and connect their own Client, and every loser is dropped from the map still connected.
  evidence: Confirmed by reading client.ts. Pre-existing. Caching the in-flight connect promise per network closes it.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote. Already story 8.2 (backlog). Still true: `getXrplClient` (`client.ts:71-73`) caches only connected clients, not the in-flight connect.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: client.ts keeps a per-slot `inflight` promise, so concurrent callers share one connect.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-sealed-boundaries.md`
  summary: The two seed-import paths disagree — Onboarding gates the write on the disabled-master-key warning, SettingsTab writes to the vault first and warns afterwards — and they surface a malformed seed differently.
  evidence: Confirmed at both call sites and independently reported by the implementer as an unmet acceptance criterion. Making the settings path gate the write is a user-visible flow change, so it needs its own story. Neither path trims the seed input either, so a pasted trailing newline reads as malformed.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote. Already stories 11.1 (the warning comes before the write) and 11.2 (whitespace).
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: both imports share useSeedImport with the check before the write (seed-import.ts), and keystore trims the input.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-rules-and-code.md`
  summary: AGENTS.md still states "no secret ever enters localStorage, React state, a store, the URL, or anything serializable" absolutely, while docs/decisions.md §4 now carries a narrow exception for a non-extractable CryptoKey handle.
  evidence: AGENTS.md is loaded first via CLAUDE.md, so an agent reading it deletes the vaultKey code the §4 exception exists to protect — the exact failure the exception was written to prevent. Deferred because the fix edits an agent-context file. Per the repo's own rule it should gain a pointer to §4, not a restatement of it.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story (docs story D). The premise has moved: AGENTS.md does not exist on dev (open PR #28 would add it). The absolute sentence is now `CLAUDE.md:44`, which still has no pointer to the `docs/decisions.md` §4 (line 62) `CryptoKey` exception.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Doc not updated: CLAUDE.md still states the secret rule absolutely, with no pointer to the decisions.md section 4 CryptoKey exception.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-rules-and-code.md`
  summary: The waiting-update flag never returns to false, so a failed applyUpdate leaves the update prompt showing.
  evidence: Pre-existing in shape — useAppUpdate only ever set waiting true before this change too. Confirmed in src/lib/sw-register-core.ts. Would be settled by a setWaiting(false) on activation failure.
  triage: (2026-10-04, against origin/dev 3ac02fc) drop. Premise refuted: after a failed activation a worker genuinely is still waiting, so `true` is the true answer (G-26, refuted 2026-09-15). Story 7.3 pins the opposite of the fix proposed here.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-rules-and-code.md`
  summary: No lint gate stops BigInt arithmetic reappearing outside money.ts, or a hand-rolled explorer anchor returning outside AddressLink/TxLink.
  evidence: Both acceptance criteria for Epic 4 are grep-shaped and hold today, but nothing enforces them tomorrow — the same decay the query-key guard was written to stop. Two more guard scripts in the check-query-keys.mjs idiom would close it.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote. Already story 10.2 (backlog). Still true: `scripts/` has no BigInt or explorer-link check.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: scripts/check-money.mjs and scripts/check-explorer-links.mjs run in `bun run lint`. Their scope gap is the separate entry below.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-report-failed-reads.md`
  summary: When useServerReserves fails but account_info succeeds, useSpendableBalance returns spendableDrops: null with isLoading: false, so Balances renders the XRP balance with Spendable and Reserved silently missing — no skeleton, no failure text. useRecommendedFee failing in SendTab is likewise unreported.
  evidence: Found by the implementer while reading src/hooks/useSpendableBalance.ts:13; same defect class as the three this epic fixed, same screen, but outside its task list and I/O matrix. The spendable figure is the number the operator acts on, so its silent absence is worth its own decision rather than a side-effect fix.
  triage: (2026-10-04, against origin/dev 3ac02fc) drop. Resolved in 88e28a4 (#29, stories 5.2/5.3): `useSpendableBalance.ts:63-64` returns `unavailable` on `reserves.isError`; `BalancesTab.tsx:88-89,198` states "Unavailable" with a retry; Send refuses on `feeUnknownReason`.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-1-destination-check-guard.md`
  summary: The Send screen's Review button uses native `disabled={!canSend}`, which docs/decisions.md §6.4 forbids — a temporarily unavailable control must be `aria-disabled` with its reason in visible text.
  evidence: Confirmed at SendTab.tsx:279; the rule is restated in docs/agents/ui-and-design-system.md:56 and PRODUCT.md:249, with existing precedent at TrustLineRow.tsx:66 and SettingsTab.tsx:347. Deferred at the story 5.1 intent gate because `canSend` composes seven conditions and each needs its own accurate visible reason — well past this story's destination check. Safe to defer only because story 5.1 puts the real guard inside the submit path.
  triage: (2026-10-04, against origin/dev 3ac02fc) defer to epic 5 retro action item 8 (the SendTab split gives each `canSend` reason its own visible text). Still true: `SendTab.tsx:822` `disabled={!canSend}`.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: SendTab.tsx Review button uses `disabled={!canSend}`.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-1-destination-check-guard.md`
  summary: The send submit path re-reads the destination and then consumes only `requireDestTag` — the fresh `exists` and `hasTrustLine` are discarded, so a destination that de-activated or lost its trust line between the two reads is still submitted to and burns a network fee.
  evidence: Raised independently by all three review layers against SendTab.tsx's `doSend`. Real, but deferred rather than patched: both facts were warnings and never members of `canSend` before story 5.1, so making them refusals is a behaviour change past this story's intent, and the cost is a spent fee rather than unrecoverable funds. The fresh answer is already in hand at that point, so the fix is cheap whenever it is wanted.
  triage: (2026-10-04, against origin/dev 3ac02fc) drop. Resolved in 88e28a4 (#29, the 5.1 follow-up `spec-5-1-guard-retires-what-it-stops-knowing.md`): `doSend` refuses with `not-activated` / `no-trust-line` when the fresh answer contradicts the one on screen.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-1-destination-check-guard.md`
  summary: The pre-flight `fetchDestinationInfoOnce` inside `doSend` has no timeout or abort, and the dialog's Cancel is `disabled={busy}`, so a stalled read leaves the confirm dialog showing "Sending…" with no way out while the decrypted signing wallet sits in a local.
  evidence: Verified, and narrower than first filed — `client.ts:43` gives connection a 10s timeout and `App.tsx:24` sets `retry: 1`, so the wait is bounded rather than open-ended; a request that stalls after connect still has none. Deferred because the fix needs a race or abort path plus a cancellable busy state, which is more than a direct correction.
  triage: (2026-10-04, against origin/dev 3ac02fc) keep. Still true: `fetchDestinationInfoOnce` in `doSend` has no race or abort, and Cancel is `disabled={busy}` (`SendTab.tsx:883`). Bounded, but not by the 10 s connect timeout, which only covers opening the socket: once connected, each request is bounded by xrpl.js's own 20 s request timeout (`TIMEOUT = 20` in `xrpl/dist/npm/client/connection.js`), and `retry: 1` (`App.tsx:26`) allows a second attempt, so "Sending…" can hold with Cancel disabled for roughly 40 s plus backoff.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: `fetchDestinationInfoOnce` in doSend has no race or abort, and Cancel is `disabled={busy}`.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-2-reserve-read-reported.md`
  summary: `TrustLinesTab.tsx:69` falls back to a hardcoded `'200000'` owner reserve when the server-reserve read has no data, so `canAffordNewLine` is decided by a figure that was never read.
  evidence: Found while mapping every consumer of the reserve read for story 5.2. Squarely within epic 5's guarantee that a figure on screen was actually read, but on a different screen than 5.2's acceptance criteria and failing closed rather than open — `canAffordNewLine` is `false` when `spendableDrops` is null. Deferred rather than folded in unasked.
  scope: Three sites, not one, so closing only the first closes half the defect. (a) `TrustLinesTab.tsx:70` decides `canAffordNewLine` from the fallback. (b) `TrustLinesTab.tsx:91` RENDERS the same never-read figure to the user — "This will lock an additional 0.2 XRP owner reserve" — stated as fact, which is the falsehood epic 5 exists to remove rather than merely a guard fed a guess. (c) `TrustLinesTab.tsx:28` reads `reserves.data` with no `isError` check at all, so across a failed refetch the retained answer feeds both of the above and is presented as current. The fix is the same shape as story 5.2's on Balances: no figure without a read that succeeded, the unavailability stated in words, and a retry beside it.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story (proposed story T, with the next entry): 5.2's shape on the Trust lines screen. Still true at all three sites: `TrustLinesTab.tsx:68` fallback, `:90` renders it as fact, no `reserves.isError` check.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: TrustLinesTab.tsx falls back to '200000', renders it as fact, and does not check `reserves.isError`.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-2-reserve-read-reported.md`
  summary: `TrustLinesTab.tsx:92` states one reason — "You don't have enough spendable XRP to cover this." — for every state in which `spendableDrops` is null, including the two where the true reason is that a read failed rather than that the balance is short.
  evidence: Pre-existing for the never-loaded case; story 5.2 widened it, because the hook now returns null (correctly) while the reserve read is in error with an earlier answer retained, where it previously returned a figure. The guard itself still fails closed — the control is `disabled` and nothing is submitted — so this is a wrong *reason*, not a wrong permission. Out of 5.2's scope: a different screen, and fixing it means giving that dialog the same unavailable-vs-insufficient distinction the Balances rows just gained. Natural pair for the `'200000'` fallback entry above.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story (story T, with the previous entry). Still true: `TrustLinesTab.tsx:91` gives one reason for every null `spendableDrops`.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: TrustLinesTab.tsx gives one sentence for every `!canAffordNewLine`.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-3-fee-read-not-zero.md`
  summary: A token send never checks that the account can afford its XRP network fee. Every Payment costs drops regardless of what it carries, so an account holding tokens but almost no XRP can submit an issued payment it cannot pay for, and it is refused by the network after the attempt rather than on the form — as tecINSUFF_FEE (136) if it reaches a ledger, or terINSUF_FEE_B (-97) at submission. Neither code appears in src/lib/xrpl/result-codes.ts, so the operator gets the raw-code fallback rather than a sentence.
  evidence: Confirmed at SendTab.tsx — the `fundsError` token branch compares the amount against the trust-line balance only, and never reaches the fee or the spendable XRP figure. Pre-existing: the check has never existed, so story 5.3 could not be "not fabricating" it. Ruled out of 5.3 explicitly at the intent gate — adding it would refuse token sends that are permitted today, a user-visible behaviour change beyond a bugfix story. Would be settled by extending the token branch with an XRP-side check of fee against spendable, which then also inherits 5.2's and 5.3's three-state wording for both reads.
  triage: (2026-10-04, against origin/dev 3ac02fc) defer to epic 5 retro action item 8 (it extracts the funds check, where the XRP-side fee check belongs). Still true: the token branch (`SendTab.tsx:307-311`) compares only the trust-line balance; #32 made it refuse on an unknown line, not check the fee.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: the token branch of funds-check.ts checks the line balance only; result-codes.ts maps no INSUF_FEE code.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-3-fee-read-not-zero.md`
  summary: No screen renders the offline state. `App.tsx:24` builds the QueryClient with no `networkMode`, so the default `'online'` leaves a read with no connection at `status: 'pending'`, `fetchStatus: 'paused'` — no data and no error — and every three-state screen reports it as a read still in flight, with no retry and no admission that nothing is being attempted.
  evidence: Confirmed by grep — nothing in `src/` branches on `fetchStatus`, `isPaused`, or `navigator.onLine`. This is a property of every ledger read in the app, not of story 5.3: 5.2's spendable wording has it identically, and 5.3 only made it visible by adding a third state worth distinguishing. For an installable PWA meant to be opened offline, "still being read" is a false statement about a read that was never started. What 5.3 did change offline is an improvement: an XRP send is now refused rather than declared affordable against a fee of zero. Would be settled by one shared treatment for `paused` across the three-state screens, which is why it does not belong inside a single story.
  triage: (2026-10-04, against origin/dev 3ac02fc) defer to epic 5 retro action item 8 (`paused` becomes a state of the shared read-state primitive). Still true: nothing in `src/` reads `fetchStatus`, `isPaused`, `navigator.onLine` or `networkMode`.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: App.tsx sets no `networkMode`, and nothing in src reads `fetchStatus` or `isPaused`.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-3-fee-read-not-zero.md`
  summary: The Send screen's Spendable row renders the word "Unavailable" for a read still in flight and for an account that does not exist yet, not only for a read that failed — the same collapse epic 5 exists to remove, one row away from the fee row that now distinguishes all three.
  evidence: `SendTab.tsx:511-514` branches on `spendableDrops` alone, and `useSpendableBalance.ts:64,70,78` returns null for `unavailable`, `loading` and `not-activated` alike. Written by story 5.2, not by 5.3, and found by the review of 5.3 — recorded rather than repaired, because a fix here is a change to the story next door. The guard itself still fails closed and the amount field's refusal already names the right one of the three states (5.2 fixed that half), so this is a wrong word in the readout, not a wrong permission. Would be settled by giving that row the hook's `status` the way the refusal wording already takes it.
  triage: (2026-10-04, against origin/dev 3ac02fc) defer to epic 5 retro action item 8 (the row takes the primitive's state). Still true: `SendTab.tsx:799-802` branches on `spendableDrops` alone.

## Deferred from: code review of story-5.1 (2026-09-16)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: SendTab.tsx maps every non-ok spendable status to `{ status: 'failed' }`.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-1-destination-check-guard.md`
  summary: No decision record names `DESTINATION_CHECK_FRESHNESS_MS`, its 30-second value, the third ("out of date") state the Send form now has, the post-unlock placement of the re-check, or the deliberate choice not to refetch when a check goes stale.
  evidence: All five are new rules on the money path, and the code comments in `query-reads.ts:29` and `SendTab.tsx:154` cite them as already decided. `docs/decisions.md` §12 mentions a "freshness window" in passing but names none of them. Deferred because the fix edits §12, a rules file this workflow routes away from a build story.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story (docs story D). Still true: `docs/decisions.md` does not name `DESTINATION_CHECK_FRESHNESS_MS`; §12 (`:1288`) mentions a freshness window only in passing.

## Deferred from: code review of story-5.4 (2026-09-28)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Doc not updated: `DESTINATION_CHECK_FRESHNESS_MS` is not named anywhere in docs/.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-4-amount-upper-bound.md`
  summary: An issued-currency value in XRPL exponent notation (`1e-7`, `1234567890123456e-30`) is rendered raw by `formatAmountString`, and a digit run before `e` gets thousands separators (`1,234e5`).
  evidence: `money.ts:36-43` splits only on `.` and applies separators to the whole integer part. rippled's `STAmount::getText` uses scientific notation for very small or very large IOU values. Pre-existing: before story 5.4, any truthy `delivered_amount` reached the same formatter. Story 5.4 now classifies such values as exact (`isPositiveLedgerDecimalString`), so they are correctly unflagged but still misformatted. Medium: a misread token figure on History and in the "Received" toast.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story. Medium: a misread token figure on History and in the Received toast. Still true: `formatAmountString` (`money.ts:36-43`) splits only on `.`.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: money.ts `formatAmountString` splits only on `.`, so exponent notation is rendered raw.
- source_spec: `_bmad-output/implementation-artifacts/spec-5-4-amount-upper-bound.md`
  summary: `docs/agents/money.md` does not record the split between `isPositiveDecimalString` (strict, what a user types) and `isPositiveLedgerDecimalString` (lenient, what the ledger reports), or that `amountIsUpperBound` now also covers failed, zero and malformed deliveries.
  evidence: money.md:37-39 still describes the flag only as "when the ledger could not report it". Without the note, a later change may merge the two checks back together. Agent-context file, so it is recorded here rather than patched.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story (docs story D). Still true: `docs/agents/money.md:39` is the only mention, and `isPositiveLedgerDecimalString` is not named.

## Deferred from: browser pass of stories 5.3 and 5.4 (2026-09-28)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Doc not updated: docs/agents/money.md does not name `isPositiveLedgerDecimalString` or the strict/lenient split.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-4-amount-upper-bound.md`
  summary: On History at 320 and 390 px, a failed payment's collapsed amount (and its `≤` label) is pushed off-screen by the unwrapped status badge.
  evidence: Measured in the browser: the row's content is 417 px wide in a 229/299 px button, with the amount at x=374–463. Seen on a real `tecNO_DST_INSUF_XRP` row. Blocks 5.4 leaving review.
  triage: (2026-10-04, against origin/dev 3ac02fc) drop. Resolved by bfc4c29 (`spec-5-4-history-failed-row-clipping.md`), merged to dev in 3ac02fc (#32): the History row is a grid below `sm` (`HistoryTab.tsx:98`), and only the result code is unbreakable.
- source_spec: `_bmad-output/implementation-artifacts/spec-5-3-fee-read-not-zero.md`
  summary: The Send confirm dialog states the network fee as the recommended figure (0.00001 XRP), but the submitted transaction was charged 0.000012 XRP.
  evidence: In the browser pass, the dialog read "plus a network fee of 0.00001 XRP". After a failed send the balance went from 99 to 98.999988, and History's Fee field reads 0.000012 XRP. The dialog and the fee autofilled at submission disagree.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story. Root cause confirmed: the dialog states `fee`'s `open_ledger_fee` (`reads.ts:126`), while `client.autofill` (`writes.ts`) applies xrpl.js's default `feeCushion` (`DEFAULT_FEE_CUSHION = 1.2`, `node_modules/xrpl/dist/npm/client/index.js:51`), so 10 drops shown means 12 drops charged. The confirm dialog of a money-moving action states a figure that is not the one charged.
  resolution: (2026-10-04, `spec-fee-cap-and-shown-fee.md`) resolved. Send pins the fee it shows: `doSend` passes the render closure's `feeState.value` as `feeDrops`, `submitXrpPayment`/`submitIssuedPayment` set it as `tx.Fee`, and autofill leaves a preset `Fee` alone, so no cushion is applied and the figure is not re-read after the unlock. Shown equals paid (10 drops shown, 10 signed). Trade-off: under rising load a pinned uncushioned fee may queue or expire (reported `expired`, no fee consumed) rather than pay more than shown. A token send with no fee figure states "it will not exceed 0.01 XRP" and lets autofill compute the fee under the cap.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: Send pins the fee it showed (`Fee: params.feeDrops` in writes.ts), so autofill's cushion no longer applies.
- source_spec: `_bmad-output/implementation-artifacts/spec-5-3-fee-read-not-zero.md`
  summary: Sending a token back to its own issuer shows "Recipient can't hold this token", but an issuer needs no trust line to receive its own token.
  evidence: In the browser pass, selecting EUR with the EUR issuer's address as destination showed that warning. The destination check reads `hasTrustLine` without treating destination === issuer as holding.
  triage: (2026-10-04, against origin/dev 3ac02fc) keep. Low. Still true: `query-reads.ts:93` has no `destination === issuer` case.

## Deferred from: code review of story-5.5 (2026-09-29)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: `hasTrustLine` in query-reads.ts has no destination-is-issuer case, so SendTab still warns.
  triage: (2026-11-05, fix/deferred-small-batch, spec-deferred-small-fixes-a) drop. Fixed: `destinationInfoQueryOptions` treats the issuer as always able to receive its own token and reads no lines for it.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-5-one-invalidation-group.md`
  summary: When `submitXrpPayment`/`submitTrustSet` throws (timeout, dropped socket, unknown outcome), SendTab and TrustLinesTab invalidate nothing, although the transaction may have applied.
  evidence: `invalidateAccountScoped` sits on the `try` path after the result toast; the `catch` only toasts. Pre-existing: before 5.5 the `catch` also invalidated nothing. The live subscription usually covers it, but not when the socket is what failed. Medium: balance and history can stay pre-submit until a poll.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story (proposed for epic 7, which owns the write path). Medium. Still true: the `catch` in SendTab `doSend` (`SendTab.tsx:533`) and in TrustLinesTab `submit` (`TrustLinesTab.tsx:61-62`) only toasts. Raised by the retro (P5) as a priority item.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: SendTab and TrustLinesTab catch blocks only toast; nothing is invalidated.
- source_spec: `_bmad-output/implementation-artifacts/spec-5-5-one-invalidation-group.md`
  summary: `docs/decisions.md` §4 (enforced patterns) and `docs/agents/ledger-io.md` do not record that account-scoped data is discarded only through `invalidateAccountScoped`, or why.
  evidence: The rule and its reason live only in `query-keys.ts` comments and a vitest scan. CLAUDE.md makes `decisions.md` the home of the reasoning. Agent-context and decision docs, so recorded here, not patched.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story (docs story D). Still true: neither `docs/decisions.md` nor `docs/agents/` mentions `invalidateAccountScoped`.

## Deferred from: browser pass of story 5.5 (2026-09-29)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Doc not updated: no file in docs/ names `invalidateAccountScoped`.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-5-one-invalidation-group.md`
  summary: When `account_tx` is answered by a node whose history doesn't reach the account's transactions, History states "No transactions yet" or shows a truncated list as the complete one.
  evidence: The account `rGMSiqR8SFRv9seNALxCMNdySHNbjZ574V` was checked on both nodes. `wss://s.altnet.rippletest.net:51233` returns 6 transactions (`complete_ledgers` 13075065-21133873). `wss://testnet.xrpl-labs.com`, the backup, returns 0 (`complete_ledgers` 21132193-21133873). The app used both within one load: after a faucet refresh, History went from 6 rows to 1. `account_tx` reports `ledger_index_min`, which shows the searched range starting after the account's first transaction, so the gap can be detected. High: the app states a falsehood about the account, and the wallet's own rule says a failure and an empty result are never the same fact. It overlaps with the connection work in epic 8.
  triage: (2026-10-04, against origin/dev 3ac02fc) promote-to-story. High: History states "No transactions yet", or shows a truncated list, as fact. Raised by the retro (P5) as the top item. Still true: `fetchAccountTx` (`reads.ts:154-198`) sends `ledger_index_min: -1` and never reads the returned range, and `client.ts` fails over to the backup silently. Proposed to go ahead of epic 6, or as the first story of epic 8.

## Deferred from: code review of the History failed-row fix (2026-09-30)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: reads.ts asks `ledger_index_min: -1` and never reads the range the node answered.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-4-history-failed-row-clipping.md`
  summary: At 320 px the Send outcome line (status legend beside the transaction hash link) overflows its plate by about 41 px; the link's external-link icon spills past the edge.
  evidence: Measured in the browser during the fix's verification. The `SendTab.tsx:729-733` row is `flex items-center gap-2`, with no wrap or shrink. Pre-existing: before the fix the whole legend was nowrap and the overflow was larger.
  triage: (2026-10-04, against origin/dev 3ac02fc) defer to epic 5 retro action item 8 (the SendTab split). Low, cosmetic. Still true: the outcome row (`SendTab.tsx:828`) is `flex items-center gap-2`, with no wrap.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: the Send outcome row is `flex items-center gap-2` with no wrap. Not re-measured at 320 px.
- source_spec: `_bmad-output/implementation-artifacts/spec-5-4-history-failed-row-clipping.md`
  summary: On History below `sm`, a very long amount (e.g. a 20+ character issued-currency figure) squeezes the direction column to zero, and "SENT"/"RECEIVED" can paint over the amount.
  evidence: The row grid is `grid-cols-[minmax(0,1fr)_auto]` with a `min-w-0` direction cell, so an `auto` amount wider than the row minus the direction wins. Pre-existing in another form: the old flex layout pushed the amount off-screen in the same case. Medium: a long token amount on a phone is unreadable either way. Needs a design choice (let the amount wrap, or give it its own line).
  triage: (2026-10-04, against origin/dev 3ac02fc) keep. Still true: `HistoryTab.tsx:98` `grid-cols-[minmax(0,1fr)_auto]`. It needs a design choice before it can be a story.

## Deferred from: code review of the Epic 5 retro send-guards fix (2026-10-03)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: HistoryTab.tsx keeps `grid-cols-[minmax(0,1fr)_auto]`. Not re-measured.

- source_spec: `_bmad-output/implementation-artifacts/spec-retro-5-send-guards-fail-closed.md`
  summary: After the unlock, Send re-checks only the destination; a trust-line, fee or spendable read that fails or changes during the unlock does not stop a token or XRP payment from being submitted.
  evidence: `doSend` re-reads only `fetchDestinationInfoOnce` after `unlockWalletForSigning`; the Epic 5 retro (F6) deferred widening the probe to the `SendTab` split (action item 8).
  triage: (2026-10-04, against origin/dev 3ac02fc) defer to epic 5 retro action item 8, as the retro decided (F6, open question 3). The cost is one fee, not funds.

## Deferred from: Epic 5 retrospective, aggregate views A7 and A8 (2026-09-30; recorded 2026-10-04)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: after the unlock, doSend re-reads only the destination.

- source_spec: `_bmad-output/implementation-artifacts/epic-5-retro-2026-09-30.md`
  summary: History keeps rendering its retained rows under the failure panel, and its retry fetches the next page even when the read that failed was a refetch of the first page. The failed read is never retried, and the list under the panel is shown as if it were current.
  evidence: (Line numbers are origin/dev 3ac02fc.) `HistoryTab.tsx:34` is `retryRead = () => (data && data.pages.length > 0 ? fetchNextPage() : refetch())`. With pages already loaded, it assumes the failure came from "Load more". A failed first-page refetch also leaves pages loaded, and it is the common case: every `invalidateAccountScoped` call (send, trust-line change, faucet, live stream) refetches page 1. Retry then fetches a further page. Rows are rendered (`:88`) beside the `QueryErrorState` (`:56`) with nothing marking them as last-known. Pre-epic; story 5.5 widened its reach by routing more invalidations through `accountTx`. Medium: a stale history presented as current, after exactly the actions that change it.
  triage: (2026-10-04) defer, as the retro decided (A7). Pairs with the backup-node partial-history entry above: both are History stating an incomplete list as complete. Settle in the same story.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: HistoryTab retry is unchanged and retained rows render beside the error panel.
- source_spec: `_bmad-output/implementation-artifacts/epic-5-retro-2026-09-30.md`
  summary: The Trust lines screen renders the retained lines beneath its own failure panel, whose text says the app "does not know what is on" the list.
  evidence: (origin/dev 3ac02fc) `TrustLinesTab.tsx:149` renders the `QueryErrorState` on `trustLines.isError`. `:166` then maps `trustLines.data` unconditionally, so after a failed refetch the previous answer is listed under a panel that disclaims it. The comment at `:145-148` acknowledges retained data only for the empty branch. Pre-epic. Same root as retro F1 (Send's asset picker listing retained lines on error), which 3ac02fc (#32) fixed for Send only. Low to medium: a line's balance and limit are shown as current when they were not read.
  triage: (2026-10-04) defer, as the retro decided (A8). Natural member of proposed story T (Trust lines screen, 5.2's shape).

## Deferred from: build of epic 8 (2026-10-04)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: TrustLinesTab maps `trustLines.data` under its own failure panel.

- source_spec: `_bmad-output/implementation-artifacts/spec-epic-8-connections.md`
  summary: A connect attempt still in flight when `disconnectAllClients` runs (wallet removal) settles afterwards and writes a connected client into the cache that teardown has just emptied.
  evidence: `client.ts` `connectNetwork` caches on success; `disconnectAllClients` only closes clients already in the map and does not touch `inflight`. Pre-existing: before epic 8 every concurrent attempt did the same. Not fixed because story 8.1 requires the teardown path's behaviour to stay unchanged. Low: the socket carries no subscription after teardown, but it stays open until the next disconnect.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: `disconnectAllClients` ignores `inflight`, and a connect that settles later is cached.
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-8-connections.md`
  summary: After a socket drops, `useAccountLiveUpdates` keeps its `transaction` listener on the client it subscribed through, and nothing re-subscribes on the replacement client. Live updates stop until the hook remounts (network or wallet switch, or reload), and polling is the only fallback.
  evidence: xrpl.js 5.1.0 `connection.ts` has no subscription tracking, so its own auto-reconnect never re-subscribed either. Epic 8 now closes the replaced client, which ends that client's reconnect loop. The loss itself is pre-existing. Medium: incoming payments appear on the next 15-second poll rather than at once.

## Deferred from: build of epic 10 (2026-10-04)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: useAccountLiveUpdates subscribes once and has no reconnect handling.

- source_spec: `_bmad-output/implementation-artifacts/spec-epic-10-guards.md`
  summary: `scripts/check-layering.mjs` and `scripts/check-sw-register.mjs` still say "oxlint carries no user-defined-rule mechanism"; oxlint 1.80 has one (`jsPlugins`, alpha).
  evidence: `node_modules/oxlint/configuration_schema.json` documents `jsPlugins`. Corrected in `check-query-keys.mjs`, which epic 10 owns; the other two are outside its scope (agents rule 5). Low: the conclusion (stay a `node:` script) still holds, only the stated reason is stale.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: check-layering.mjs, check-sw-register.mjs and check-account-invalidation.mjs still say oxlint has no user-defined rules.
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-10-guards.md`
  summary: AD-7 is gated only for BigInt construction in `src/hooks`, `src/pages` and `src/components`. `src/lib`/`src/store` and the `Number()`/`parseFloat`/`toFixed`-on-money half of the rule are still review-only.
  evidence: Story 10.2's AC scopes the guard to the three UI trees. Widening it to `src/lib` needs a directive in `lib/xrpl/__tests__/money.test.ts:104` (a deliberate `BigInt('10.5')`), and a `Number()` ban needs a way to tell a monetary value from any other number, which a text scan cannot. Medium: today no non-`money.ts` lib module does money arithmetic, but nothing holds that.

## Deferred from: build of epic 6 (2026-10-04)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: check-money.mjs scans only src/hooks, src/pages and src/components.

- source_spec: `_bmad-output/implementation-artifacts/spec-epic-6-teardown.md`
  summary: The `lock()` comment in `store/app-store.ts` says the query cache "is cleared by the Main view's lock handler"; it is cleared by `hooks/useClearCacheOnLock.ts`.
  evidence: `useClearCacheOnLock` (called from `Main.tsx`) is the only lock-time caller of `clearCachedAccountData`. The comment is outside the lines epic 6 changed (agents rule 5). Low: a stale pointer, not a wrong rule.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: the `lock()` comment in app-store.ts now names lib/teardown.ts.
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-6-teardown.md`
  summary: Unlocking with no network logs an uncaught page error, "Could not reach the Testnet network (tried wss://s.altnet.rippletest.net:51233 and wss://testnet.xrpl-labs.com)…", in addition to the per-read failure panels.
  evidence: Seen as a Playwright `pageerror` during the epic 6 offline pass (production build, controlling service worker, `context.setOffline(true)`). The screen itself reported each failed read inline, as AD-8 requires. The source is a rejection in the connection layer that nothing catches; the exact call site was not traced. Low: no wrong figure is shown, but an unhandled rejection is noise that can hide a real one.

## Deferred from: build of epic 11 (2026-10-04)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Unverified: the rejection is thrown in client.ts, but the uncaught call site was not traced. An offline browser pass decides it.

- source_spec: `_bmad-output/implementation-artifacts/spec-epic-11-seed-import.md`
  summary: Importing a Seed that is already in the vault adds a second, identical wallet entry (same address, new id) on either import screen.
  evidence: Observed in the epic 11 browser pass — Settings listed `rBtWH1…XsAK` twice after importing the same Seed from Onboarding and then Settings. `storeWallet` (`lib/crypto/keystore.ts`) assigns a fresh `crypto.randomUUID()` with no address check. Pre-existing, outside 11.1/11.2. Low: no funds at risk, but two entries for one account invite removing the "wrong" one.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: keystore `duplicateReasonFor` refuses the same address on the same Network (FR-93).
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-11-seed-import.md`
  summary: An error notice ("That seed looks invalid…") stays at the top of the notice band after a later action on the same screen succeeds, so the band shows an error above a completed import.
  evidence: Observed in the epic 11 browser pass, screenshots 03/04/08 (Onboarding warning, Balances after import, Settings after import). Notice-band lifetime is Epic 3's (AD-8) design, not the import flow's. Low: cosmetic but reads as a current failure.

## Re-triaged from: SendTab split (epic 5 retro item 8, 2026-10-04)

Item 8 shipped as a refactor that preserves behaviour (`spec-sendtab-split.md`). The six entries above triaged "defer to epic 5 retro action item 8" would each change what the user sees, so none of them was done there. They are re-homed here so that closing item 8 does not leave them without an owner. Proposed home: one follow-up story, "Send screen behaviour fixes", before epic 7 reopens the write path.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: useSeedImport returns an inline refusal and raises no notice.

- source_spec: `_bmad-output/implementation-artifacts/spec-sendtab-split.md`
  summary: The Review button still uses native `disabled={!canSend}`. §6.4 wants `aria-disabled`, with a visible reason for each `canSend` term.
  evidence: `SendTab.tsx:657`. Each term now has one source to name its reason from: `checkFunds` (funds), `useDestinationCheck` (`ok`/`stale`/`pending`), and the tag and amount validation in SendTab.
  triage: (2026-10-04) defer to the proposed "Send screen behaviour fixes" story. A behaviour change, so not part of a refactor.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: duplicate of the Review-button entry above; SendTab.tsx still uses native `disabled`.
- source_spec: `_bmad-output/implementation-artifacts/spec-sendtab-split.md`
  summary: A token send still never checks that the account can afford its XRP network fee.
  evidence: The token branch of `checkFunds` (`funds-check.ts:190-195`) compares the amount against the trust-line balance only. The fix is now one branch in a pure function that already receives `spendable` and `fee` as read states.
  triage: (2026-10-04) defer to the proposed "Send screen behaviour fixes" story. A behaviour change: it refuses token sends that are permitted today.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: duplicate of the token-fee entry above.
- source_spec: `_bmad-output/implementation-artifacts/spec-sendtab-split.md`
  summary: There is still no `paused` (offline) state: a read that was never started is reported as "still being read".
  evidence: `ReadState` (`src/lib/read-state.ts`) has four states, and `readStateOf` reads only `data` and `isError`. Adding `paused` means a fifth state, plus a renderer and wording in each consumer.
  triage: (2026-10-04) defer to the proposed "Send screen behaviour fixes" story. New behaviour, and a state with no renderer would be dead code.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: read-state.ts has four states and no `paused`.
- source_spec: `_bmad-output/implementation-artifacts/spec-sendtab-split.md`
  summary: The Send screen's Spendable row still says "Unavailable" for a read in flight and for an unactivated account.
  evidence: SendTab deliberately passes `spendableState.status === 'ok' ? spendableState : { status: 'failed' }` to `ReadingValue`. The fix is `state={spendableState}` plus flipping the pinned assertion in `send-destination-error.test.tsx` ("the readout rows render from the read state").
  triage: (2026-10-04) defer to the proposed "Send screen behaviour fixes" story. A visible wording change.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: duplicate of the Spendable-row entry above.
- source_spec: `_bmad-output/implementation-artifacts/spec-sendtab-split.md`
  summary: At 320 px, the Send outcome row (status legend and hash link) still overflows its plate.
  evidence: `SendTab.tsx:663` is still `flex items-center gap-2`, with no wrap. The split did not touch it.
  triage: (2026-10-04) defer to the proposed "Send screen behaviour fixes" story. Low; cosmetic.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: duplicate of the 320 px outcome-row entry above.
- source_spec: `_bmad-output/implementation-artifacts/spec-sendtab-split.md`
  summary: F6: after the unlock, Send re-checks only the destination. The spendable, fee and trust-line figures it checks against were read before the unlock.
  evidence: `doSend` still calls only `fetchDestinationInfoOnce`. The split makes widening it cheap: `checkFunds` is pure, so it can be fed fresh `ReadState`s from `fetchQuery` inside `doSend`. It was left as it is because widening it adds new reads and a new refusal.
  triage: (2026-10-04) defer to the proposed "Send screen behaviour fixes" story, or to epic 7, which owns the write path. The cost is one fee, not funds.

## Deferred from: build of epic 7 (2026-10-04)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: doSend re-checks only the destination; `checkFunds` is not re-run.

- source_spec: `_bmad-output/implementation-artifacts/spec-epic-7-write-path.md`
  summary: The fee cap on every write has no effect. Writes are capped at xrpl.js's default of 2 XRP, not the intended 0.01 XRP.
  evidence: `writes.ts` passes `{ maxFeeXRP: '0.01' } as any` as `autofill`'s second argument. In xrpl.js 5.1.0 that argument is `signersCount` (`autofill(transaction, signersCount?, sponsorSignersCount?)`), where an object is ignored because `{} > 0` is false. The cap autofill applies is `client.maxFeeXRP` (`sugar/autofill.js`), which is a `Client` constructor option, and `client.ts:38` constructs `new Client(url)` without it, so `DEFAULT_MAX_FEE_XRP = '2'` applies. The test "caps the fee autofill may attach" only checks that the fake recorded the argument, so it passes either way. Pre-existing. It was not fixed in epic 7 because the fix is in `client.ts` and changes what users pay (rule 5). High: money. A future multi-sign feature would also need a real `signersCount` in that position.
  scope: (from PR #40 review) Two more points the fix must cover. (1) Setting `maxFeeXRP` on the `Client` is not enough on its own: xrpl.js skips the cap for its special-cost types (`isSpecialTxCost` in `sugar/autofill.js`: AccountDelete, AMMCreate, VaultCreate), whose fee is the owner reserve, and epic 7 exported the choke point on `SubmittableTransaction`, so a future caller of one of those types gets an uncapped fee by design. The fix must decide what the choke point does for them. (2) The doc comment on `MAX_FEE_XRP` in `writes.ts` still says the cap applies; it is false until the fix lands and must be corrected with it.
  resolution: (2026-10-04, `spec-fee-cap-and-shown-fee.md`) resolved. The bogus autofill argument is gone; `submitAndClassify` now refuses, after autofill and before signing, any `Fee` that is not a canonical positive drops string no larger than `MAX_FEE_DROPS` (10 000 drops, `money.ts` `feeWithinCap`, compared as `BigInt`), throwing `FeeAboveCapError` inside the existing `try`. `Client({ maxFeeXRP })` was deliberately NOT used: it clamps a spike fee below what the network wants instead of refusing. Scope (1): the explicit check applies to every type, including xrpl.js's special-cost types, so a future AccountDelete/AMMCreate/VaultCreate caller (fee = owner reserve, 0.2 XRP today) is refused by the choke point until a feature decides otherwise. Scope (2): the `MAX_FEE_XRP` comment is removed with the constant. The Send form refuses a fee read above the cap before the dialog, for XRP and token sends. The old test is replaced by ones that fail if the check is removed.

## Deferred from: build of epic 9 (2026-10-04)
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: writes.ts runs `autofill(tx)` and then `feeWithinCap`, throwing `FeeAboveCapError`, on every write path.

- source_spec: `_bmad-output/implementation-artifacts/spec-epic-9-address-tags.md`
  summary: The Address Book is not scoped to a network. A Testnet send to `(address, tag)` silences FR-21's first-send warning for the same pair on Mainnet, and Settings lists Testnet and Mainnet counterparties together.
  evidence: An entry is `{ address, destinationTag?, label? }` (`store/address-book.ts`) and `SendTab` tests it with `sameCounterparty` without the active network. Classic addresses are the same strings on both networks. Raised before as point 3 of `architecture/.../reviews/review-adversarial.md` ("Network scope"), and FR-21's "first time" is recorded as unscoped in `prds/.../review-fr-testability.md`. Outside Epic 9, whose identity is the pair by AD-6. Medium: it weakens a money-moving warning on Mainnet for anyone who rehearsed the same payment on Testnet first. Fixing it changes the persisted shape again (a `network` per entry and a migration that decides what an unscoped entry means), so it is a product decision for Otavio.
  resolution: (2026-10-04, `spec-epic-9-retro-28-29-address-book-tag-unknown-per-network.md`) resolved. Otavio decided (retro item 28): an entry records the network it was paid on, and identity is `(network, address, tag)`. `suppressesFirstSendWarning` silences the warning only for an entry recorded on the network being sent on; an entry with no recorded network (everything saved earlier) silences it nowhere, and with no tag its tag reads "not recorded". Persisted version stays 0. Settings lists every network's entries under a "Network" legend, deliberately not filtered to the active one; each row's explorer link uses its own network.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: Address Book entries carry a `network`, and the first-send warning is scoped by it.
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-9-address-tags.md`
  summary: At 320 px the Send confirm dialog's content box measures 5 px wider than its client width (`scrollWidth - clientWidth = 5`), though nothing was visibly clipped in the screenshot.
  evidence: Measured in the epic 9 browser pass (screenshot `e9-R2-notag-320-dark.png`, held in the session scratchpad). The full destination address in `DialogDescription` is the likely cause: it is one unbroken word. Not investigated further and not compared against the baseline; Epic 9 changed only the warning's words, not the description. Low.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true as far as code shows: the full address sits in DialogDescription with no break class. Not re-measured.
- source_spec: `_bmad-output/implementation-artifacts/spec-fee-cap-and-shown-fee.md`
  summary: The Trust lines screen states no network fee, checks no fee against the 0.01 XRP cap before its confirm, and pays autofill's cushioned fee (×1.2), so a fee above the cap is learned only as a `FeeAboveCapError` toast after the unlock.
  evidence: Raised by review of the fee-cap build. The cap itself holds there (the choke point refuses before signing, tested), so nothing is overcharged; what is missing is Send's treatment — a shown, pinned fee and a pre-dialog refusal. Pre-existing: TrustLinesTab never showed a fee. Low-medium.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: TrustLinesTab calls `submitTrustSet` with no fee shown and no fee pinned.
- source_spec: `_bmad-output/implementation-artifacts/spec-fee-cap-and-shown-fee.md`
  summary: No page-level test makes a submit helper reject with `FeeAboveCapError` and checks that its sentence reaches the operator (Send's and Trust lines' catch blocks toast `err.message`).
  evidence: Raised by review of the fee-cap build. `writes.test.ts` pins the error and its wording; both catch blocks predate the change and pass the message through unchanged, and Send refuses an above-cap fee on the form before the dialog. A regression in either catch would go unnoticed. Low.

## Deferred from: build of the write guards (epic 7 retro items 20–22, 2026-10-04)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: `FeeAboveCapError` is only tested in writes.test.ts, never at page level.

- source_spec: `_bmad-output/implementation-artifacts/spec-guards-writes-choke-point.md`
  summary: The other `tsc` escape hatches (`as never`, `as unknown as T`, `@ts-expect-error`, `@ts-ignore`) are documented as unguarded in `anti-patterns.md` §11 but not banned in `src/lib/xrpl` outside tests.
  evidence: Raised by review. None remain there today (the build removed the last two `marker as never`), so a ban would cost nothing now and would turn the documented gap into a lint failure. It is a new guard, not part of items 20–22. Medium: each of them can hide an SDK argument mismatch exactly as `as any` did.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: .oxlintrc.json overrides only `no-explicit-any`; nothing bans `as never` or `@ts-ignore`.
- source_spec: `_bmad-output/implementation-artifacts/spec-guards-writes-choke-point.md`
  summary: An `account_tx` entry whose `meta` is `null` makes `fetchAccountTx` throw (`typeof null === 'object'`, then `meta.TransactionResult`), failing the whole History page.
  evidence: Raised by review. Pre-existing: the old `(meta as any).TransactionResult` had the same crash. xrpl.js types `meta` without `null` and rippled is not known to send one, so `maybe-false` on reachability; a fixture from a real response with `meta: null` would settle it. Low-medium if reachable.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: `typeof meta !== 'object'` lets `null` through, and `meta.TransactionResult` then throws.
  triage: (2026-11-05, fix/deferred-small-batch, spec-deferred-small-fixes-a) drop. Fixed: `fetchAccountTx` keeps every entry with a transaction; a validated row with no readable result is marked "Result not read".
- source_spec: `_bmad-output/implementation-artifacts/spec-guards-writes-choke-point.md`
  summary: A validated `meta` object with no `TransactionResult` makes `classify(undefined)` throw after a submit, so a possibly validated transaction is reported as an error.
  evidence: Raised by review. Pre-existing (the old `as any` read was identical) and typed away by xrpl.js, which declares `TransactionResult` required; unverified whether any server omits it. Medium if reachable, because it misreports a money-moving outcome.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: writes.ts passes `meta.TransactionResult` unchecked to `classify`.
  triage: (2026-11-05, fix/deferred-small-batch, spec-deferred-small-fixes-a) drop. Fixed: `submitAndClassify` returns a new `unknown` outcome, shown as "Outcome unknown" with the hash, never as failed.
- source_spec: `_bmad-output/implementation-artifacts/spec-guards-writes-choke-point.md`
  summary: No test pins that the `.oxlintrc.json` `no-explicit-any` override still matches `src/lib/xrpl`; a glob change or an oxlint release that read `overrides` differently would keep lint green.
  evidence: Raised by the verification-gap review (filed disposition: defer). Checked by hand on 2026-10-04 (oxlint 1.80.0): `as any` in `src/lib/xrpl/zz.ts` fails, in a colocated `zz.test.ts` passes, and the same in `src/hooks` passes. A vitest case spawning oxlint on a fixture would close it.

## Deferred from: build of epic 6 retro item 11 (full reset unregisters the service worker, 2026-10-04)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: no test or script runs oxlint against the override.

- source_spec: `_bmad-output/implementation-artifacts/spec-epic-6-retro-11-reset-unregisters-service-worker.md`
  summary: Offline start-up after a full reset has been verified only under `vite preview`, not on an installed home-screen PWA against `stage` with production's `no-cache` shell headers.
  evidence: Raised by review. The browser pass showed the fix (fresh worker, precache 14, offline reload served by the worker with the HTTP cache cleared and the server killed) and a negative control (unregister removed: precache `{}`, offline reload `net::ERR_FAILED`), but its scripts and screenshots live in a session scratchpad. The retro's F1 production consequence was inferred, and this check carries it forward. Settle it with one installed-PWA pass on `stage`: reset, reopen online, then reopen in airplane mode. Medium if it fails.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Not done: no installed-PWA pass on `stage` is recorded.
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-6-retro-11-reset-unregisters-service-worker.md`
  summary: A full reset made while offline leaves an app that cannot start until the device is back online, and neither reset screen warns about this before the user confirms.
  evidence: Raised by review pass 2. Before this change, an offline reset left a worker with an empty precache that fell back to the network, so this already happened, and the change does not cause it (`docs/decisions.md` §13 says so). A fix is a product call: a warning in the confirm dialog, or skipping `clearShell` while `navigator.onLine === false`.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: the reset paths have no offline check or warning.
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-6-retro-11-reset-unregisters-service-worker.md`
  summary: Nothing keeps `navigator.serviceWorker.getRegistrations()`/`unregister()` inside `lib/teardown.ts` `clearShell`. No lint rule or scan does it, and `docs/agents/keys-and-secrets.md` has no explicit **Never** for it.
  evidence: Raised by review pass 2. Today the protection is the negative assertions in the lock, removal and teardown tests, which a new caller elsewhere (a "repair offline" button, a debug path) would not trip. The fix edits agent-context docs, or adds a scan like the AD-16 persistence scan that item 13 is already moving.

## Deferred from: code review of spec-passkey-signing, stories 1–2 (2026-10-13)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: check-sw-register.mjs does not scan unregister, and keys-and-secrets.md has no matching Never.

- source_spec: `_bmad-output/specs/spec-passkey-signing/SPEC.md`
  summary: A pooled custom-Node client that xrpl.js reconnects by itself after a drop is reused without `assertServesNetwork` running again (`src/lib/xrpl/client.ts`, `getXrplClient` / `connectCustomNode`).
  evidence: Unverified, medium if true (a Node repointed mid-session is trusted until the pool entry is replaced). Settle it by checking whether a dropped xrpl.js `Client` reconnects to the same URL and reports `isConnected()` true without passing through `connectCustomNode`; if so, retire the slot on `disconnected`.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: client.ts reuses any connected client; `assertServesNetwork` runs only at connect.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/1-per-wallet-locks-in-the-vault-with-migration-of-existing-wallets.md`, `.../2-network-and-node-per-wallet-including-devnet.md`
  summary: Neither story had its browser pass, including whether `{label} · {Network}` clips in the 160px header picker.
  evidence: Recorded as not done in both stories' Verification sections. Needs a real browser on the header, the Settings Node section, the Onboarding network choice and a Devnet Wallet.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Done: story 2 records its browser pass on 2026-10-14, and the header picker no longer exists.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/4-per-wallet-open-check-auto-lock-and-locked-wallet-view.md`
  summary: A Wallet's stored `openCheck` is snapshotted at creation or migration and may go stale when a passkey is registered or removed (`storeWallet`, `migrateLegacyVault`).
  evidence: Unverified. Raised against the stories 1–2 diff; settle it in the stories 3–4 review by checking every path that registers or removes a passkey on a lock.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: editing the checks rewrites `openCheck` with the new lock; `migrateLegacyVault` is gone (FR-95).
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/3-structural-signing-check-and-one-use-signer.md`
  summary: `revealSeed` goes through `unlockWalletForSigning`, which throws when an unresolved algorithm derives an address different from the stored one, so the user cannot reveal that Seed.
  evidence: Unverified; low to medium. Settle it by checking whether that state is reachable with a real Wallet and whether Seed reveal should fall back to the decrypted Seed when only the address check fails.

## Deferred from: code review of spec-passkey-signing, stories 3–4 (2026-10-13)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: revealSeed throws on an address mismatch, and `unresolved` is still a valid algorithm.

- source_spec: `_bmad-output/specs/spec-passkey-signing/SPEC.md`
  summary: `Gate` (`src/App.tsx`) has no `catch` on `listWallets` or `restoreOpenLocks`: a vault read error leaves `ready` false and the app blank, with no message and no retry.
  evidence: Verified by reading. The error screen is a product call (what to show, and it must not fall through to Onboarding with Wallets hidden). The pattern is not new in these stories.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: Gate catches the vault read and renders an error with Retry.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/4-per-wallet-open-check-auto-lock-and-locked-wallet-view.md`
  summary: `closeLock` / `closeAllLocks` fire `endLockSession` without awaiting and swallow its rejection, so a failed clear leaves a persisted session that a reload restores.
  evidence: `src/store/app-store.ts` `closeLock`. Unverified whether the failure is reachable; settle it by making the clear fail in a test and reloading.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: app-store.ts fires `endLockSession` and swallows its rejection.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/4-per-wallet-open-check-auto-lock-and-locked-wallet-view.md`
  summary: Auto-lock can fire while a signing prompt or `submitAndClassify` is in flight; `txInFlight` exists and the lock path ignores it.
  evidence: Unverified, medium if true (the post-submit invalidation and the outcome target removed state). Needs a decision: defer the lock until the write settles, or show the outcome after it.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: useAutoLock does not read `txInFlight`.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/4-per-wallet-open-check-auto-lock-and-locked-wallet-view.md`
  summary: `withAppPin` writes the App PIN's salt and verifier to the vault meta and the lock record in two separate writes, so a failure between them leaves an App PIN with no lock.
  evidence: `src/lib/crypto/lock.ts` `withAppPin` / `createLock`. Low to medium. A later `createLock` would then verify against a PIN the user never confirmed.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Partly fixed: a failed creation is undone by `discardUnusedAppPin`; a crash between the two writes still leaves a PIN.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/3-structural-signing-check-and-one-use-signer.md`
  summary: `sealSeedUnderSigningCheck`'s passkey branch reads the credential from the vault meta (the legacy passkey), not from the Wallet's own lock record.
  evidence: No non-test caller yet. Belongs to stories 5 and 8, which build the creation and edit flows that call it.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Obsolete: `sealSeedUnderSigningCheck` no longer exists; replaced by `sealUnderNewCredential`.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/4-per-wallet-open-check-auto-lock-and-locked-wallet-view.md`
  summary: `getLockInfo` for a non-legacy record with no `openCheck` field defaults to `'pin'` even when only a passkey wrapper exists.
  evidence: Unverified; settle it by checking whether any writer can produce such a record.

## Deferred from: code review of spec-passkey-signing, stories 5–6 (2026-10-14)
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: `getLockInfo` reads `openCheck` with no default, and records failing `isOpenCheck` are dropped (FR-95).

- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/5-creation-flow-for-stored-seed-wallets-with-check-policy.md`
  summary: A Wallet created in `CreateWalletFlow` is written to IndexedDB (with its lock and any new App PIN verifier) before the backup step; only the store waits. Closing the tab there leaves a persisted Wallet whose Seed or ordinal was never shown, and a crash between `createLock` and `putStoredWallet` leaves an orphan lock record.
  evidence: Raised by three layers; already carried as a deferred item in stories 5 and 6. Needs a product call: write only after the backup, or mark a Wallet "backup not confirmed" and prompt on the next start (the latter also covers orphan locks).
  triage: (2026-11-05, against origin/dev cec5be0) keep. Partly fixed: Mainnet passkey wallets confirm the written Seed before the write; other wallets are still written first.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/6-passkey-derived-seed-with-passkey-rule-and-kind-statement.md`
  summary: The Mainnet origin rule for Passkey-Derived Seeds is a denylist (`isTemporaryOrigin`: hosts ending `.b-cdn.net`). `getRpId` falls back to `location.hostname` when `__RP_ID__` is empty, so `localhost` or a stage host passes and the funds are bound to that rpId.
  evidence: Verified by reading `policy.ts` and `webauthn.ts`. An allowlist of the production rpId is blocked on the production-domain decision (`docs/decisions.md` §8.11).
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: policy.ts is a `.b-cdn.net` denylist and webauthn.ts falls back to `location.hostname`.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/6-passkey-derived-seed-with-passkey-rule-and-kind-statement.md`
  summary: `restorePasskeyWallet` has no screen, and when no App PIN exists it takes one typed PIN with no confirmation; the PIN dialog says "Enter your App PIN" even when a PIN is being created.
  evidence: Story 6 excludes the restore screen. Fix both with that screen.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: `restorePasskeyWallet` has no UI caller, and the PIN prompt always says "Enter your App PIN".
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/5-creation-flow-for-stored-seed-wallets-with-check-policy.md`
  summary: The retry in `withAppPin` for two flows creating the first App PIN at once has no test.
  evidence: Needs a concurrency harness over the IndexedDB mock; the case is two tabs creating together.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: no test covers two concurrent first-PIN creations.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/6-passkey-derived-seed-with-passkey-rule-and-kind-statement.md`
  summary: The fail-closed guard in `openDerivedSeed` (missing `derived`, a stored form of the Seed present, or an unresolved algorithm) has no test.
  evidence: Needs a hand-built record; the guard is defensive.

## Deferred from: code review of spec-passkey-signing, stories 7–8 (2026-10-14)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: the `openDerivedSeed` fail-closed guard has no test for derived records.

- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/3-structural-signing-check-and-one-use-signer.md`
  summary: `sealSeedUnderSigningCheck`'s `rev` compare-and-swap and `rev + 1` have no test, and the function has no non-test caller.
  evidence: A concurrent `editChecks` that changes only `lockId` or `openCheck` would no longer abort the seal if the check were removed. Add a test when the function gains a caller, or delete it.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Obsolete: `sealSeedUnderSigningCheck` no longer exists.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/7-written-seed-confirmation-and-seed-reveal-behind-the-signing-check.md`
  summary: `revealCheckSentence` in `SettingsTab.tsx` re-derives the keystore's reveal check-selection rule (they already differ: the keystore also tests `!stored.signing && !stored.sealedSeed`), against the "screens only render" rule.
  evidence: Expose the reveal check kind from the keystore or `policy.ts` and have the component only word it. Medium refactor, no failure demonstrated.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: reveal-copy.ts still decides the reveal check itself instead of asking the keystore.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/8-edit-a-wallets-checks-and-passkey.md`
  summary: `editChecks` reads the lock twice outside a transaction (`getLockRecord` for the stamp, `getLockInfo` for the policy decision), and `lockStamp` omits the `none` lock's key, the PRF salt and the `rpId`.
  evidence: Unverified, low to medium. Another tab changing the lock between the reads would pass the compare-and-swap with decisions made on old info. Derive both from one read.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Partly fixed: `editChecks` is now serialised by a Web Lock, but still reads twice, and `lockStamp` omits the key, PRF salt and rpId.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/8-edit-a-wallets-checks-and-passkey.md`
  summary: After a failed `editChecks`, `discardUnusedAppPin` can delete an App PIN another tab has just created and not yet used.
  evidence: Same race as `withAppPin` (stories 5–6 deferred list); settle both together with a concurrency harness.

## Deferred from: code review of spec-passkey-signing, stories 9–11 (2026-10-14)
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: `discardUnusedAppPin` runs inside `exclusiveVaultWrite`, under the same Web Lock as creation. No concurrency test.

- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/10-turn-the-account-master-key-off-and-on-from-settings.md`
  summary: Turning the master key off with a Regular Key that no Wallet on this device can sign as locks the Account for good. `masterKeyAction` and `twoDeviceBlockedReason` only require that a Regular Key is set; the confirm text warns but nothing prevents it.
  evidence: High impact, already recorded as deferred in story 10. Needs a product call: require a local Wallet that signs as that exact Regular Key (single-device path), and decide what the two-device path may assume, since the signer is not on this device.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: master-key.ts and two-device.ts refuse unless a Wallet on this device holds the Regular Key.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/11-two-device-signing-by-qr.md`
  summary: The offline review of a `SetRegularKey` shows a bare address: no "this key can send the account's funds" sentence, and no mention of an existing Regular Key that will stop working. Only `master-key-off` has a consequence line.
  evidence: Story 11 does not require it, but `ControlWalletDialog` says it on the single-device path and the offline device is where the owner can cross-check least.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: the offline SetRegularKey review shows a bare "New Regular Key" with no consequence line.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/11-two-device-signing-by-qr.md`
  summary: The offline device needs `BarcodeDetector` to scan, which Safari and Firefox lack; the paste fallback is a long base64 JSON string.
  evidence: Decide between a bundled QR decoder (e.g. jsQR) and stating the supported browsers.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: QrScanner.tsx needs BarcodeDetector, with no fallback decoder.
- source_spec: `_bmad-output/specs/spec-passkey-signing/stories/9-controlling-wallet-regular-key-and-extra-passkey-key.md`
  summary: `storeWallet` checks the `(network, account, key)` duplicate before its write, not inside it, so two concurrent imports can both pass. `addControlledView` already repeats the check inside `mutateStoredWallet`.
  evidence: Same narrow race as the other deferred concurrency items; settle them together.

## Deferred from: browser passes of spec-passkey-signing (2026-10-14)
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: the duplicate check runs inside `exclusiveVaultWrite` with the write.

- source_spec: `_bmad-output/specs/spec-passkey-signing/browser-pass-2026-10-14.md`
  summary: Ten defects found in the browser passes; 1, 2, 4 and 5 were fixed in `74ab34d`, the rest are open: (1) a former Regular Key cannot be set again because its stale view hides it from `eligibleTargets`; (2) a send from an Account with the master key off ends as "expired" with no cause named; (3) toasts never expire (fixed in `2cc5012`); (4) the control result drops the Wallet's name; (5) wrong "another network" copy on removing a controlled view; (6) the picker cannot tell a Wallet from its controlled view; (7) the picker trigger clips the network suffix; (8) 320 px Settings overflow; (9) per-row Settings buttons share one accessible name; (10) controlled/uncontrolled Select warning.
  evidence: Defects 1 and 4 confirmed by reading `src/lib/control.ts` and `ControlWalletDialog.tsx`; 2 is inferred (the node's result code was not read). Details and screenshots' names are in the record.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Partly fixed: defects 1 to 5 fixed; 6 and 7 obsolete (no header picker); 8 to 10 need a browser pass.

- source_spec: `_bmad-output/implementation-artifacts/spec-mobile-dialogs-s1-sheet.md`
  summary: iOS Safari does not honour `interactive-widget=resizes-content`, so the keyboard may cover a sheet's sticky footer.
  evidence: Unverified (maybe-false, medium if true); needs real iOS Safari, or a `visualViewport`-driven height.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Unverified: index.html still relies on `interactive-widget`. A real iOS Safari run decides it.
- source_spec: `_bmad-output/implementation-artifacts/spec-mobile-dialogs-s1-sheet.md`
  summary: Name the sheet-footer shadow in DESIGN.md and record the viewport-meta change in docs/decisions.md.
  evidence: The shadow is a literal not in the shadow vocabulary; the meta change affects the whole app.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Doc not updated: DESIGN.md does not name the sheet-footer shadow, and decisions.md does not record the viewport meta.

- source_spec: `_bmad-output/implementation-artifacts/spec-mobile-dialogs-s2-routed-screens.md`
  summary: Add wallet's sticky Create footer starts below the fold (top at 745 in a 568 viewport) at 320px with 200% text and only sticks into view after about 500px of scrolling.
  evidence: Measured in the batched browser pass; reachable, so rated partial against CAP-2 "within one scroll". Cause is `ScreenFooter` sitting inside the form container.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Unverified: Add wallet is now a quiz with a sticky footer. A browser measurement decides it.
- source_spec: `_bmad-output/implementation-artifacts/spec-mobile-dialogs-s2-routed-screens.md`
  summary: The header wallet selector collapses to a 56px blank box at 320px with 200% text, and the Let another wallet sign alert legend chip overflows its plate by 10px.
  evidence: Measured (AppHeader trigger aria-label "Active wallet"; chip 184 vs plate 174). The header selector predates this work.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Partly fixed: the header selector is gone; the legend-chip overflow on ControlWalletScreen is unverified.
- source_spec: `_bmad-output/implementation-artifacts/spec-mobile-dialogs-s5c-vocabulary-hierarchy-focus.md`
  summary: The Radio checked dot is a radial-gradient background that may not render under forced-colors (Windows High Contrast).
  evidence: Unverified (maybe-false, medium if true); settle with a Windows High Contrast run.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Partly fixed: radio.tsx adds a forced-colors gradient; not confirmed under Windows High Contrast.
- source_spec: `_bmad-output/implementation-artifacts/spec-mobile-dialogs-s1-sheet.md`
  summary: Edit trust line limit sheet, import-warning sheet, the Mainnet typed phrase and the Mainnet "Use on Mainnet" confirm with funds were never opened in a browser; real touch input and real browser zoom were emulated only.
  evidence: No trust line, no seed with a master-key warning, and Mainnet is off limits for throwaway tests; Playwright mouse input hangs under coarse-pointer emulation.

## Deferred from: review of `_bmad-output/specs/spec-ui-audit-2026-10/stories/1-touch-sized-controls.md` (2026-10-18)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Not done: no later browser pass of those sheets is recorded.

- source_spec: `_bmad-output/specs/spec-ui-audit-2026-10/stories/1-touch-sized-controls.md`
  summary: Record the touch-target rule (44px on coarse pointers, via `pointer-coarse:`) in DESIGN.md.
  evidence: The story adds a sizing rule with no home in DESIGN.md, so a later hand-made control will be built at `h-9` unnoticed.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Done: DESIGN.md states the 2.75rem coarse-pointer rule, fields included.
- source_spec: `_bmad-output/specs/spec-ui-audit-2026-10/stories/1-touch-sized-controls.md`
  summary: Selects, inputs and the hand-made select (`select.tsx`, `input.tsx`, `ControlWalletDialog.tsx:194`) stay 36px on touch.
  evidence: Pre-existing; the story covers buttons, tab triggers, the checkbox and the Annunciator dismiss only.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: input.tsx and select.tsx use `pointer-coarse:h-11`; the hand-made select is gone.
- source_spec: `_bmad-output/specs/spec-ui-audit-2026-10/stories/1-touch-sized-controls.md`
  summary: The browser pass did not reach the header lock button, TwoDeviceSign, TrustLineRow, dark theme, a funded account or a second wallet.
  evidence: Unverified (maybe-false, medium if true): the 44px buttons may overflow dense rows at 320px; needs a pass that reaches those screens.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Not done: no follow-up browser pass is recorded.
- source_spec: `_bmad-output/specs/spec-ui-audit-2026-10/stories/1-touch-sized-controls.md`
  summary: The Settings "Remove all wallets from this device" button overhangs a 320px viewport by about 1.6px.
  evidence: Pre-existing; measured by the build agent; the fix is in `SettingsTab.tsx`, an uncommitted file.

## Deferred from: review of `_bmad-output/specs/spec-ui-audit-2026-10/stories/2-delete-the-unused-switch.md` (2026-10-18)
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: SettingsTab is gone; RemoveAllPlate's button wraps within its width.

- source_spec: `_bmad-output/specs/spec-ui-audit-2026-10/stories/2-delete-the-unused-switch.md`
  summary: Remove the now-unused `@radix-ui/react-switch` dependency from `package.json` and `bun.lock`.
  evidence: Nothing in `src` imports it since the switch was deleted (`package.json:34`, `bun.lock:13,368`); removing it changes the lockfile, so it needs its own deliberate change.

## Deferred from: review of `_bmad-output/specs/spec-signing-check-copy/stories/1-signing-check-copy.md` (2026-10-19)
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: `@radix-ui/react-switch` is still in package.json and bun.lock.
  triage: (2026-11-05, fix/deferred-small-batch, spec-deferred-small-fixes-a) drop. Fixed: removed from package.json and bun.lock.

- source_spec: `_bmad-output/specs/spec-signing-check-copy/stories/1-signing-check-copy.md`
  summary: Decide whether the "No Open Check" detail should name the consequence (anyone holding the device can open the wallet), and whether "Opens without asking", "Signs without asking again" and "shown with no further prompt" should share one phrase.
  evidence: Reviewer observation, maybe-false; the current wording is the owner-approved verdict of issues 8e and 8g, so changing it is a spec change. Settled by an owner decision on the wording.
  resolved: 2026-10-19, the owner chose the "Nothing is asked" style for Standard, No Open Check and the seed reveal (spec memlog); consequence wording for No Open Check is still open.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: the No Open Check detail names no consequence. Needs an owner decision.

- source_spec: `_bmad-output/specs/spec-no-legacy-lock/stories/1-first-run-import-gets-its-own-lock.md`
  summary: First-run Create (Onboarding `create` step) leaves the quiz's primary action below the fold at 320x568, at 100% and at 200% text.
  evidence: Same card and inline action row as first-run Import before story 1's round 2 fix; measured on Import in a real browser (Next at y=1245, Import wallet at y=5963 against a scroll area ending at 451 at 200% text). Add wallet avoids it with a sticky ScreenFooter through `CreateWalletFlow`'s `actionHost`. Pre-existing and outside story 1's intent, so it was not fixed there; the same host wiring would fix it. Needs a browser pass on Create after the change.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Partly fixed: Onboarding wires the sticky footer; a browser check at 320x568 decides the rest.

- source_spec: `_bmad-output/specs/spec-no-legacy-lock/stories/2-remove-the-migration-the-old-pin-vault-and-the-legacy-lock.md`
  summary: Story 3 must cover vault-level records, not only the persisted app state: a Seed record with no `lockId` now reaches `toMetas` as `undefined`, and a record with no `views` is shown on the fallback network.
  evidence: Story 2 removed `?? LEGACY_LOCK_ID` in `keystore.ts` and the migration; `getLockInfo(undefined)` throws "Lock not found." (fails closed) and `viewsOf` (`keystore.ts:73`) still invents a Testnet view for a record with no `views`. FR-95 says such records are invalid and not shown. Story 3 should filter them where the vault is read (`listStoredWallets`/`toMetas`), then delete the "record is incomplete" guards at `keystore.ts` ~1139 and ~1174 and the `viewsOf` fallback.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: `isCompleteStoredWallet` filters vault records, and `viewsOf` no longer invents a view (FR-95 story 3).

- source_spec: `_bmad-output/specs/spec-no-legacy-lock/stories/2-remove-the-migration-the-old-pin-vault-and-the-legacy-lock.md`
  summary: Story 3 should validate `openCheck` as one of `pin`, `passkey`, `none` (an `either` or missing value makes the record invalid) and make `LockRecord.openCheck` required.
  evidence: After `either` was deleted, `check-words.ts` and `reveal-copy.ts` default any unknown value to the "no authentication" wording, and `getLockInfo` reads an unknown value as `pin: false, passkey: false`. Reachable only by a record the removed migration wrote, so low, but a wrong "no check" statement on a protected wallet is the wrong direction to fail. Also decide whether a dropped record gets a visible notice or stays silent (FR-95 says not shown).
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: `openCheck` is validated and required on both records (FR-95 story 3).

- source_spec: `_bmad-output/specs/spec-no-legacy-lock/stories/2-remove-the-migration-the-old-pin-vault-and-the-legacy-lock.md`
  summary: Story 4 should rename the remaining `id: 'legacy'` lock fixtures and legacy-titled tests.
  evidence: `settings-address-book.test.tsx`, `settings-full-reset.test.tsx`, `unlock-hard-lock-reset.test.tsx` (`WALLET.lockId`, default `h.info`) and the `active-network.test.ts` describe "legacy persisted state is normalised on merge" still use the removed concept's name as a plain lock id; nothing asserts on them.
  triage: (2026-11-05, against origin/dev cec5be0) drop. Fixed: no `legacy` lock fixtures or legacy-titled tests remain (FR-95 story 4).


- source_spec: `_bmad-output/specs/spec-no-legacy-lock/SPEC.md`
  summary: Later, handle breaking changes to the wallet record shape in a smarter, deliberate way, instead of the one-off "skip the broken record" rule used under FR-95.
  evidence: Raised by Otavio on 2026-11-02 while scoping story 3. FR-95 deliberately drops migration and any defaulting, which is right while there are no users. Once there are real users, every change to the stored wallet record (a new field, a renamed field, a new Open Check kind) will be a breaking change, and "ignore it" would hide real wallets. The idea to design then: a version number on the stored record and on the saved app state, one small upgrade step per version run on load, and a visible "this wallet could not be read" notice rather than a silent skip. That is a design question for when the product has users, not something to build now. Touches `store/app-store.ts` (saved list), `lib/crypto/db.ts` (vault records) and the rule in `docs/decisions.md`.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still open by design: future work, nothing to do while the product has no users.

- source_spec: `_bmad-output/specs/spec-no-legacy-lock/stories/4-remove-the-older-build-and-shared-lock-copy-and-the-legacy-only-tests.md`
  summary: Remove the Address Book's special handling of old entries (saved with no recorded network, or with the destination tag "not recorded").
  evidence: `src/store/address-book.ts` (`migrateAddressBook`, `tagNotRecorded`, the `?` key tokens, "legacy entry" rules) and `SendTab.tsx:176` still treat such an entry as one that silences nothing. With no users such an entry cannot exist, so under FR-95 it should simply be invalid and dropped by the story 3 rule. Left out of story 4 on purpose (Otavio, 2026-11-02): it touches the first-send warning (FR-21), so it needs its own spec, tests and a browser check of that warning. The chooser spine already lists "Deleting the legacy Address Book code (FR-94, AD-50)" as deferred.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Still true: `migrateAddressBook` and `tagNotRecorded` remain in address-book.ts and are used by AddressBookPlate.


- source_spec: `_bmad-output/specs/spec-no-legacy-lock/stories/4-remove-the-older-build-and-shared-lock-copy-and-the-legacy-only-tests.md`
  summary: At 320x568 with 200% text, the screens that use the sticky action footer leave almost no room: the Edit checks footer (Save and Cancel stacked, about 190px) is taller than the scroll area (about 199px), so Save is never fully on screen.
  evidence: Measured in a real browser on the Edit checks screen, with the footer `position: sticky` and content 3975px tall in a 199px scroll area; the page frame (header with the Wallets and lock keys, plus the reserved bottom strip) takes about 370px of the 568. Not caused by story 4 (the alert it removed sat in the scrolling content). Same class as `docs/sprints/mobile-dialogs-followup-findings.md` issues 1 and 2. Likely also affects the first-run Import footer from story 1 at the same size. A fix is a layout question for the frame at 200% text (smaller header, a collapsing bottom strip), not a per-screen patch.
  triage: (2026-11-05, against origin/dev cec5be0) keep. Unverified: no change to the page frame seen. A browser re-measure decides it.

- source_spec: `_bmad-output/implementation-artifacts/spec-deferred-small-fixes-b-trust-lines-reserve-fee.md`
  summary: At 320px with 200% text, the Trust lines "Create trust line" button's no-wrap label sets the sheet's minimum width, so the label is cut ("CREATE TRUST LIN"), the sheet body scrolls sideways (scrollWidth 376 vs 303) and the close X overlaps the title.
  evidence: Seen in the spec B browser pass on 2026-11-05 (screenshots add-ok-320-zoom200-light.png and add-ok-160x284-zoom200equiv-light.png, session scratchpad). Pre-existing: spec B did not touch the button or its label. Likely shared by other sheet footers with long single-line labels; settle with one fix to the button's wrap rule at narrow widths and a browser re-measure.

- source_spec: `_bmad-output/implementation-artifacts/spec-batch2-d-footer-wrap-and-unknown-record.md`
  summary: Below `sm`, a sheet's sticky footer stops above the sheet's bottom edge by the dialog body's bottom padding (16px at 100% text, 32px at 200%), and form content shows through that strip under the footer.
  evidence: Seen in the batch 2 browser pass on 2026-11-06 (d1-addtrust-320-200pct-*.png, session scratchpad: a clipped "ISSUER ADDRESS" label visible under the footer). Sticky `bottom: 0` is measured inside the scroll container's padding box (`p-4` on `[data-slot=dialog-body]`). Pre-existing; not caused by the footer wrap. Settle by removing the body's bottom padding for sheets below `sm` (the footer already pads itself) and re-measuring.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/1-wallet-kind-on-the-record-and-the-chooser-card.md`
  summary: "Let another wallet sign" (operate another account) offers Offline and Transmitter Wallets as target accounts, because `eligibleTargets` in `src/lib/control.ts` does not look at the kind.
  evidence: Found in the story 1 review on 2026-11-08. It cannot be reached until story 3 creates Offline Wallets, and story 12 removes the screen (OS-FR-19); OS-FR-21 lets any address be a Regular Key. Settle in story 3: either filter by kind or accept it until story 12.
  resolution: (2026-11-08, `_bmad-output/specs/spec-offline-signing/stories/3-create-and-import-ask-for-the-kind-the-offline-wallet.md`) resolved. `eligibleTargets` offers Online Wallets only: the target gains an Online view that signs here, so an Offline key would sign on a connected device, and a Transmitter has no key. Pinned in `control.test.ts`.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/1-wallet-kind-on-the-record-and-the-chooser-card.md`
  summary: The Remove dialog of a Transmitter Wallet uses the Seed sentences from `removeBodyFor` ("the encrypted seed"), but a Transmitter holds no key.
  evidence: Found in the story 1 review on 2026-11-08. `src/lib/remove-copy.ts` has no kind branch. Story 4 makes the Transmitter record without a Seed; its remove words need an approved string.
  resolution: (2026-11-09, `_bmad-output/specs/spec-offline-signing/stories/4-transmitter-wallet-sync-to-an-address-delegates-shown.md`) resolved without new words. `removeBodyFor` returns `transmitter` (no sentence beyond the title and the plate's line) or `transmitter-last` (the last-wallet sentence only); no Seed or backup sentence. A fuller sentence would need an approved string.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/1-wallet-kind-on-the-record-and-the-chooser-card.md`
  summary: The kind is stored per Wallet view, but the Seed, Seed Method and Signing Check belong to the Seed record, so one Seed could hold an Online and an Offline Wallet.
  evidence: Unverified (medium if a problem). Found in the story 1 review on 2026-11-08. A kind per Wallet matches the glossary. Stories 3 and 5 (create Offline, change kind) decide whether one Seed may hold Wallets of two kinds, and whether to refuse it.
  resolution: (2026-11-08, offline signing story 3) partly settled. Every create and import writes a new record with one view, and `addControlledView` (the only path that adds a view) now has Online targets only, so after story 3 no record holds two kinds. One Seed as an Online and an Offline Wallet on two Networks is two records (allowed; the OS-FR-23 warning covers it); the same address on the same Network is refused whatever the kind (FR-93). A change of kind inside a record is story 5's to decide.
  resolution: (2026-11-09, `_bmad-output/specs/spec-offline-signing/stories/5-change-a-wallets-kind-and-the-was-online-mark.md`) resolved. Change to offline is refused by the keystore for a record with more than one view (`shared-record`), so no record holds two kinds. The same Seed as a second record on another Network stays allowed (story 3, OS-FR-23 warning). The refusal has no approved reason words yet (only "Nothing was changed.").

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/2-one-transmit-step-and-show-the-signed-transaction-before-sending.md`
  summary: No session-wide guard refuses a second transmit of a Signed Transaction already sent.
  evidence: Story 2 keeps never-resubmit structural (one submission per entry, no blob kept). Re-scanning the same signed QR on a Transmitter is story 4's; a guard there needs approved refusal words.
  resolution: (2026-11-09, `_bmad-output/specs/spec-offline-signing/stories/4-transmitter-wallet-sync-to-an-address-delegates-shown.md`) resolved. `transmitSignedTransaction` keeps an in-memory set of submitted hashes (added when a submission is attempted, never on a refusal or decline); a repeat is refused with the P-26 heading alone. A reason line needs an approved string.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/3-create-and-import-ask-for-the-kind-the-offline-wallet.md`
  summary: P-8's second form ("A Transmitter wallet on this device has this address…") belongs on the create and import of an Offline Wallet, but story 3 does not show it.
  evidence: No Transmitter Wallet on this device can carry an address until story 4 (Sync), so the condition can never be true in story 3. Story 4 adds both forms of P-8, including this one on Offline create and import.
  resolution: (2026-11-09, `_bmad-output/specs/spec-offline-signing/stories/4-transmitter-wallet-sync-to-an-address-delegates-shown.md`) resolved. The second form shows on an Offline import in the existing import warning dialog; an Offline create makes a fresh random key, so no check is needed there. "Change to an offline wallet" (story 5) still owes it.
  resolution: (2026-11-09, `_bmad-output/specs/spec-offline-signing/stories/5-change-a-wallets-kind-and-the-was-online-mark.md`) resolved. The second form shows on the Change to an offline wallet screen when a Transmitter here is synced to the Wallet's address; a warning, never a refusal.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/3-create-and-import-ask-for-the-kind-the-offline-wallet.md`
  summary: On the create and import Review, every Change key runs past the right edge of the answers plate at 320px with 200% text.
  evidence: Found in the story 3 browser pass, with an Online import as well (each Change button right edge 263px, plate 224px). The Label row's Change key overflows too, and story 3 did not change that row, its button or `ReviewStep`, so this is very likely pre-existing (not measured on `420a70a`). The page itself does not scroll sideways.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/4-transmitter-wallet-sync-to-an-address-delegates-shown.md`
  summary: The Synced Transmitter's Account shows the Regular Key and the master key but not the signer list, which EXPERIENCE "Screens by type" puts in the key state. An unmet spine element.
  evidence: No approved words exist for the signer list row (its term and its values: none, a list, quorum). The read itself is one `account_objects` of type `signer_list`. Needs an approved P-n, then a row beside Regular Key and Master key (P-29 on a failed read).
  resolution: (2026-11-14, story 8 review round two) resolved. The owner approved "Signer list", "{n} signers, quorum {q}" and "Key state"; the Account screen shows a "Key state" heading and the Signer list row ("None.", the count and quorum, or P-29), read through the key factory (`signerList`).

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/4-transmitter-wallet-sync-to-an-address-delegates-shown.md`
  summary: The Sync step and the Synced address plate take the address typed or pasted only; Flow 2 says the address is scanned from the offline phone.
  evidence: P-57 "Scan an address with the camera" is approved, but `QrScanner` hands up only `xrplbench:` codes. Needs an `accept` predicate for a plain classic address (and `ripple:` URIs), then the scanner on both places.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/4-transmitter-wallet-sync-to-an-address-delegates-shown.md`
  summary: First-run Onboarding offers "Add a Transmitter wallet" (P-2), whose approved place is the chooser key.
  evidence: A fresh daily phone has no chooser, so without it a device holding only a Transmitter cannot be set up. The words are P-2 unchanged; the placement is the build's choice and wants the owner's confirmation. Pinned in `add-transmitter.test.tsx`.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/4-transmitter-wallet-sync-to-an-address-delegates-shown.md`
  summary: Missing words in story 4: a reason line for the already-sent refusal (only the P-26 heading shows), a sentence for the Transmitter Remove dialog beyond its title, and a visible reason for the Sync plate's aria-disabled key while the field is empty.
  evidence: Each is in neither approved list; the build shows what approved words allow and nothing more.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/5-change-a-wallets-kind-and-the-was-online-mark.md`
  summary: Missing words in story 5: the "Wallet kind" plate title (the plate's heading is its stamps meanwhile), a reason for refusing Change to offline on a Seed record with a second view, and a success sentence after Change to an online wallet.
  evidence: Each is in neither approved list. The plate title is the spine's plate name; story 2 needed an owner approval for its "Before sending" title. The build shows approved and shipped words only.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/13-animated-qr-with-fountain-codes-for-every-payload.md`
  summary: Parts of the QR hand-off plate and the round screens that story 13 did not build: the screen wake lock during a round, "Make the code larger" on a still and an animated code, and the plate's title, Network row and "Scan 1 of 3" caption; and the Request and Data to Sign kinds need their UR types in `PAYLOAD_UR_TYPES`.
  evidence: EXPERIENCE "Round timing" (wake lock), "Animated QR" ("Make the code larger works on an animated code too") and the QR hand-off plate component row. None exists in the code today, and the plate itself arrives with story 6's round screens. Story 13 built the transport (`PayloadQr`, `ScanSession`) that plate should use; it carries today's Unsigned and Signed kinds only.
  resolution: (2026-11-10, `_bmad-output/specs/spec-offline-signing/stories/6-offline-send-end-to-end-by-the-offline-builds-route.md`) partly settled. Request and Data to Sign UR types added; wake lock during a round, "Make the code larger" (P-59, still and animated), and the plate's title and Network row built (`HandoffPlate`). Not built: the "Scan 1 of 3" caption, whose words are in no approved list.
  resolution: (2026-11-10, story 6 review round two) resolved. The "Scan n of 3" caption is built with the words the owner approved that day.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/6-offline-send-end-to-end-by-the-offline-builds-route.md`
  summary: Missing words in story 6: the "Scan n of 3" caption, titles for the Data to Sign and signed hand-off plates (their first approved lines head them), "Checking {address} on {Network}", a type-list legend, a signing-key row term, and QR alt text naming payload and Network.
  evidence: Each is quoted in EXPERIENCE outside the P-n list, or in no list. The build shows approved and shipped words only.
  resolution: (2026-11-10, story 6 review round two) resolved. The owner approved the six strings exactly; they are in `offline-round-words.ts`, pinned as literals, and shown: "Scan n of 3" on the hand-off and scan plates, the titles "Data to sign" and "Signed transaction", "Checking {address} on {Network}" in a status region, "Type of transaction" over the type list, "Signing key" on the signing review, and "QR code: {payload} for {Network}".

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/6-offline-send-end-to-end-by-the-offline-builds-route.md`
  summary: "Start the request again" (P-18's third key) is not on the Kept transaction plate; the scanner stops its camera after a refusal; the QR shrinks at 320px with 200% text.
  evidence: Re-requesting a signed Build hands out a new Sequence and could pay twice until story 7's Sequence comparison exists; the Build is kept for it. The camera and QR-size items are shared scanner and plate behaviour (EXPERIENCE "Notes For The Build", Accessibility Floor).
  resolution: (2026-11-10, `_bmad-output/specs/spec-offline-signing/stories/7-retry-without-paying-twice.md`) partly settled. "Start the request again" is built on the Kept transaction plate, with the retry table deciding the Sequence. The scanner's camera after a refusal and the QR size at 320px with 200% text stay open.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/7-retry-without-paying-twice.md`
  summary: Missing words in story 7: the mockup's "Sequence received" row on retry case (a); "(same as before)" beside the Sequence in case (c); "Ledger result" with `tefPAST_SEQ` on the P-23 outcome; a reason line under P-16 when the signed list cannot be read or written (P-16 shows alone); a line on the Signed screen when its list cannot be read (P-49 shows alone, never P-56).
  evidence: Each is in neither approved list (the first three are in `mockups/key-retry.html` only). The build shows approved words only.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/7-retry-without-paying-twice.md`
  summary: On the online Send path (`submitAndClassify`), a `tefPAST_SEQ` race still waits out the window and ends as today's "expired" outcome.
  evidence: Story 7 reads the preliminary result on the scanned path only (`transmitSignedTransaction`), so online sending stays exactly as before (story 2). rippled answers `tx` for a rejected hash with `validated: false`, so `submitAndWait` waits until LastLedgerSequence passes. Settle by sharing the scanned path's submit-and-wait, with words for that case.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/7-retry-without-paying-twice.md`
  summary: A `tefPAST_SEQ` at the Transmit step for a blob that is NOT a retry (its Sequence used by some other transaction) still shows P-23 "Probably sent before".
  evidence: The Transmitter cannot know a blob is a retry. An `account_tx` read comparing the transaction that used the Sequence with this blob's Destination and Amount could tell the two apart; left out by the coordinator's decision (review round two, 2026-11-14).


- source_spec: `_bmad-output/specs/spec-offline-signing/stories/8-offline-builds-route-for-trust-lines-and-key-actions.md`
  summary: Story 8 reuses words whose only source is a screen story 12 retires, and words outside the approved lists that need the owner's eye: "Regular Key address" (TwoDeviceSign's field label) and "Review" (the quizzes' step title, used as the review key of Trust line, Regular Key and Master key; the mockup also says "Review"). The signer list has no approved row name, so it is neither read nor shown on the Transmitter answer or the offline review (as on story 4's Account screen).
  evidence: `offline-round-words.test.ts` pins "Regular Key address" against `TwoDeviceSign.tsx`; when story 12 deletes that file, pin it as a literal (or the owner approves a P-n). The signer-list row needs a word such as the mock's "Signer list".
  resolution: (2026-11-14, story 8 review round two) partly settled. "Review", "Signer list", "{n} signers, quorum {q}" and "Key state" approved and built (signer list read by the Transmitter, carried in the Data to Sign's key state, shown on the answer, the offline review and the Account screen). Still open: "Regular Key address" is pinned against `TwoDeviceSign.tsx`, which story 12 deletes. (2026-11-15, `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`) resolved: pinned as a literal.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/8-offline-builds-route-for-trust-lines-and-key-actions.md`
  summary: W1, W2 and P-30 are not on the offline Regular Key and Master key Builds (EXPERIENCE Flow 7 step 2 puts them there); story 11 owns W1 to W5 for every kind.
  evidence: route-checks' "Offline Wallet, Offline-builds route" rows require none of them; the brief for story 8 left them to story 11 unless route-checks required them. Until story 11 an offline user can set a black-hole or unknown Regular Key with no W1/W2 caution (W4 and W5 do show).
  resolution: (2026-11-15, `_bmad-output/specs/spec-offline-signing/stories/11-regular-key-and-master-key-warnings.md`) resolved. P-30 or W1, and W2 for a black-hole address, show under the address on the Offline Regular Key Build, the Synced Transmitter's Build and Unsigned plate, both offline signing reviews and the two-device review; W2 also on master key off when the read key state names a black hole.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/8-offline-builds-route-for-trust-lines-and-key-actions.md`
  summary: A Close (limit "0") for a trust line that is not on the ledger is still answered by the Transmitter; the ledger likely answers `tecNO_LINE_REDUNDANT` and the fee is spent.
  evidence: The online screen offers Close only on a line it lists, so no shipped or approved sentence says "this line is not on the ledger". Refusing needs owner-approved words (story 8 review round two). `answer-request.ts` `answerTrustSet`.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/8-offline-builds-route-for-trust-lines-and-key-actions.md`
  summary: Notes from story 8 review round two, not built: a trust line to the Account's own address is not refused (the same as the online screen; the ledger refuses it); key-action ledger refusals other than today's mapping (`temBAD_REGKEY`, `tecNO_ALTERNATIVE_KEY`, `tecNEED_MASTER_KEY`, P-31) belong to story 11; "This is a new payment" (approved fixed string) reads oddly on a retried trust line or key change: a wording question for the owner.
  evidence: Coordinator review, 2026-11-14.
  resolution: (2026-11-15, `_bmad-output/specs/spec-offline-signing/stories/11-regular-key-and-master-key-warnings.md`) partly settled. The key-action ledger refusals are mapped on every route (`result-codes.ts`, P-31), and a `tem` preliminary result is now a failed outcome on both submit paths (it read as "may have been sent" at the Transmit step). The trust-line items and the "This is a new payment" wording stay open.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/9-transmitter-builds-route-for-every-write.md`
  summary: Missing words in story 9: a title for the Unsigned plate (P-33 heads it), a scan count for the two-scan route ("Scan 1 of 2" / "Scan 2 of 2"; only "Scan {n} of 3" is approved), and a way back to the scanner after a signing on the Offline Sign screen (leaving the screen resets it).
  evidence: Each is in neither approved list. P-12's `{duration}` on this route is filled with the window in minutes ("10 minutes" for 150 ledgers, "1 minute" / "N minutes" otherwise), and P-53's `{flag in words}` with the ledger's flag name (P-52). Both fillings want the owner's eye.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/9-transmitter-builds-route-for-every-write.md`
  summary: P-62's "Other transactions" is not shown. The online app builds no write beyond Payment (XRP and token), TrustSet, SetRegularKey and the master key flag, so the type would open nothing.
  evidence: Grep of `TransactionType:` literals and `autofill(` callers (2026-11-14). When the online app gains a write, add it under "Other transactions" on the Transmitter and to `unsigned-judge.ts`'s allow-list.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/9-transmitter-builds-route-for-every-write.md`
  summary: The Transmitter-builds route records its signings in the signed list and shows P-19, but does not apply the retry table. The Transmitter sets the Sequence, so building the same payment twice on the Transmitter gives two Sequences and both can apply.
  evidence: route-checks puts the retry table on the Offline-builds route only. The Offline Wallet could refuse or warn when a Same Build record's window is still open, but that needs words beyond P-19 / P-22.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/9-transmitter-builds-route-for-every-write.md`
  summary: The Transmit step on the Synced Transmitter's New transaction does not compare the returned blob with the Unsigned Transaction it made (two-device's `verifySigned` does). It checks the signature, the expected Account (the Synced address), the Network and the window, as every Transmit step does.
  evidence: route-checks "Transmit step" does not ask for it, and a refusal would need words.
  resolution: (2026-11-14, story 9 review round two) resolved. `signedIsMade` compares them; a mismatch is refused with the P-26 heading and P-17's "This data is for a different request.".

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/9-transmitter-builds-route-for-every-write.md`
  summary: On the Offline Sign review, Paths are shown as JSON and QualityIn / QualityOut as raw integers.
  evidence: No approved words for a path step or a quality ratio (review round two, 2026-11-14).

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/9-transmitter-builds-route-for-every-write.md`
  summary: The window on the Transmitter-builds review counts from this device's upper bound for the current ledger (highest seen or floor, + elapsed / 3 s + 30). A Transmitter that shifts the index and LastLedgerSequence inside that allowance still hides up to that many extra ledgers (about elapsed x (1/3 - 1/real rate) + 30; small right after a signing, hours from an old floor).
  evidence: A low estimate at ~4.5 s a ledger read a correct first round as 29,436 ledgers on Testnet (real rate ~3.3 s since the 2026-11-10 floor). A fresher floor at each release, or a per-Network measured rate, narrows it.


- source_spec: `_bmad-output/specs/spec-offline-signing/stories/10-a-key-that-signs-for-another-account.md`
  summary: P-54 is offered only at a Transmit step's validated outcome (the Transmitter's Transmit screen and the Synced Transmitter's New transaction). The Online Keys plate, which P-54 also names, does not exist yet; the legacy "Let another wallet sign" flow adds a controlled view on its own and gets no P-54.
  evidence: Story 11 builds the Online Keys plate (P-47, any Regular Key address). Hang `SignsForOffer` on its validated SetRegularKey outcome (`regularKeySetBy` + `signsForTarget`).
  resolution: (2026-11-15, `_bmad-output/specs/spec-offline-signing/stories/11-regular-key-and-master-key-warnings.md`) resolved. The Online key plate offers P-54 (`SignsForOffer`) after its own validated SetRegularKey that sets a key.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/10-a-key-that-signs-for-another-account.md`
  summary: What story 12 removes with FR-75: `WalletView.accountAddress` and the resolver's fallback to it (`accountOfView`), `addControlledView`, `ControlWalletScreen`, `ControlPlate`, `ControlledNote`, `control.ts`'s flows, the shared-record kind refusal, and the read-only Signs for plate on a shared record. Signs for (`WalletView.signsFor`) stays. Story 12 also decides whether a controlled view stays listed after its screens go (FR-95: not converted).
  evidence: Story 10 kept the two fields apart so the removal is a filter on `accountAddress` alone.
  resolution: (2026-11-15, `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`) resolved. All removed. FR-95 decision: a stored view with `accountAddress` is dropped, not converted: `keystore.viewsOf` leaves it out, so it is not listed, not opened, signs nothing and is not counted by FR-93; a write that rewrites the record's views does not write it back; removing the record's own Wallet deletes the record; a record holding only dropped views is never deleted automatically (review round one): it stays, with its lock and the App PIN, until Remove all, and first run treats it as residue so Remove all is offered. The field stays on `WalletView` only so the drop can tell it apart.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/10-a-key-that-signs-for-another-account.md`
  summary: Owner questions. (1) FR-93 is built as the triple (Network, Signs-for Account, key), not the pair "Signs-for Account and Network": the pair refuses Flow 7 on one device (the master Wallet and its Regular Key Wallet both sign for one Account). (2) Words reused outside their rows because the spine's "Signs for" card line, the plate's "Signs for" title, "Account" legend and "Change" key are not approved: P-17's "This wallet signs for {address}." (card line, plate state), the fixed string (plate title), P-54's "Set it" (plate set key), P-46's "Remove the address" (plate remove key), P-35 (Signs-for duplicate refusal).
  evidence: Each is one constant in `src/lib/signs-for-words.ts` (P-46 in `transmitter-words.ts`, P-35 in `kind-change-words.ts`). For the pair reading, `hasView` drops the key comparison and P-54's first form must be refused for a key on this device.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/10-a-key-that-signs-for-another-account.md`
  summary: At 320 px with 200% text, the This wallet plate's `AddressDisplay` lays the address out one character per line (the plate grows to about 2000 px). Pre-existing: the component is unchanged since #29; seen in story 10's browser pass.
  evidence: `.playwright-mcp/s10-zoom.js`, screenshot `s10/z-zoom-thiswallet.png`. The chunked flex row with `font-data` at 200% has no room for a chunk; let a chunk wrap inside itself or drop the chunking below a width.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/10-a-key-that-signs-for-another-account.md`
  summary: After a Signs-for change, the Signed screen (`OfflineSigned.tsx`, `EarlierSigningRecord`) lists records signed for the earlier Account beside the new ones without naming the Account (records now carry `account`; old ones mean the key address).
  evidence: Review round one, 2026-11-15. No approved words for an Account row on the earlier-signing record (P-52 has Sequence, Transaction hash, Valid until ledger, Signed at only). Same Build matching already ignores other Accounts.


- source_spec: `_bmad-output/specs/spec-offline-signing/stories/11-regular-key-and-master-key-warnings.md`
  summary: Words in story 11 that want the owner's eye: the Online key plate is titled "Key state" (the approved 2026-11-14 heading over the key state), because the spine's plate name "Keys" is not an approved string; each P-47 key opens its part and the part's own key of the same words signs (no confirm word is approved); "Regular Key address" is still pinned against `TwoDeviceSign.tsx`.
  evidence: `KeysPlate.tsx`. Precedent: "Before sending" and "Wallet kind" each needed an owner approval as plate titles.
  resolution: (2026-11-15, `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`) partly settled. "Regular Key address" is pinned as a literal in `offline-round-words.test.ts` (its source file is deleted). The plate title and the confirm wording still want the owner's eye.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/11-regular-key-and-master-key-warnings.md`
  summary: At 320 px with 200% text, a claimed outcome's bracketed code (for example "(tecNO_ALTERNATIVE_KEY)") runs past the edge of the Online key plate: the code is unbreakable by a recorded decision (`history-error.test.tsx` pins `whitespace-nowrap`).
  evidence: Browser pass 2026-11-15, `s11/no-alternative-key-320-zoom200.png` (2 elements past the viewport). Letting the code break only when it cannot fit (`[overflow-wrap:anywhere]` plus `min-w-0`) measured 0, but changes the History rule, so it was reverted. Settle with the owner: break inside a code only when the code alone is wider than its box.
  resolution: (2026-11-15, story 11 `dbc23fe`) resolved on this plate only: `breakableCode` lets the code break inside itself when it alone is wider than its box; History and the other outcomes keep the unbreakable code. Re-measured 0 at 320/200%.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/11-regular-key-and-master-key-warnings.md`
  summary: What story 11 leaves to story 12: two-device signing (FR-78) keeps its FR-75/FR-77 refusals on the online side (`twoDeviceBlockedReason`); `master-key.ts` `setMasterKey`/`masterKeyAction` and `control.ts` `setRegularKey` keep their refusals but no screen of the Online key actions uses them now (the FR-75 plate's "Let another wallet sign" still runs `setRegularKey`).
  evidence: Story 11's scope is the Online key plate and the Offline and Transmitter New transaction types; two-device and the FR-75 flow are removed by story 12. W3 was added to two-device's offline review.
  resolution: (2026-11-15, `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`) resolved. `two-device.ts` (with `twoDeviceBlockedReason`), `master-key.ts`, `control.ts`, `TwoDeviceSign.tsx`, `ControlWalletScreen.tsx`, the FR-75 plate and the two-device plate are deleted, with their routes; `two-device` and `control` paths land on the wallet shell.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/11-regular-key-and-master-key-warnings.md`
  summary: Small wording differences kept as they are: the Transmit step's claimed sentence is "The network fee was still charged for this attempt." (the Online key plate uses that outcome view), where P-31 quotes today's "The network fee was still charged."; a `tem` failed outcome keeps today's explorer link to a hash that is never on the ledger; W3's "a transaction from a website" has no entry point in the app.
  evidence: `TransmitStep.tsx` `Outcome`; `control.ts` and SendTab use the shorter sentence.
  triage: (2026-11-15, `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`) keep. `control.ts` is deleted by story 12; SendTab still says the shorter sentence, the Transmit step the longer one.
  resolution: (2026-11-15, story 11 review) the claimed-sentence part is resolved: an outcome with a P-31 code (`tecNO_ALTERNATIVE_KEY`, `tecNEED_MASTER_KEY`) now says P-31's "The network fee was still charged." verbatim on every Transmit step outcome and the Online key plate; other codes keep the shipped "…for this attempt.". The explorer link on a `tem` outcome and W3's "website" case stay open.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`
  summary: With `ControlledNote` removed (story 10's removal list), an Online Wallet that Signs for another Account no longer shows on Balances whether the ledger still has its key as the Regular Key ("Controlled" / "Not controlled"). The card and the Signs for plate say P-17's "This wallet signs for {address}."; the Key state plate shows the Regular Key read live, and a stale key is refused by the ledger.
  evidence: The note's words are FR-75's shipped words; no approved P-n says the same for a Signs-for Wallet. An owner call: a P-n for "the ledger no longer shows this key as the Regular Key" on Balances, or accept the Key state plate as the one place.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`
  summary: The product PRD's pointers now read "Replaced by" for every row of `product-prd-changes.md` and FR-86's sibling note. Other mentions of a Controlling Wallet in that PRD carry no pointer: the glossary's "Account Master Key" entry, FR-71's device-bound sentence, §6.2's "Regular-key rotation" entry and the §10 open-question history.
  evidence: OS-FR-19 asks for a pointer on every reference; `product-prd-changes.md` lists the rows a22bb3b covered. Left as they are: they describe shipped history, not current behaviour.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`
  summary: A Seed record holding only dropped FR-75 controlled views keeps its Seed on the device with no screen that reaches it: no backup, no reveal, no signing, until Remove all. Its key may be the only key of an Account whose master key is off.
  evidence: Review round one, 2026-11-15. A recovery path (for example, listing such a record so its Seed can be revealed or made a Wallet again) needs owner-approved words.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`
  summary: Address Book entries stored under a dropped controlled view's Wallet id stay in storage (nothing lists or removes them except Remove all).
  evidence: Review round one, 2026-11-15. Not secret: addresses and labels only.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/12-retire-operating-another-account-and-two-device-signing.md`
  summary: On first run with an unlisted Seed record (only dropped FR-75 views) left on the device, the Remove all plate says "An App PIN or its failed-attempt count is still stored on this device, left over from a wallet that was removed." and "No wallet is stored here.", while an encrypted Seed is stored.
  evidence: Browser pass on `e44d328`, `s12/r3-first-run-dark.png`. Existing words reused; a sentence for this case needs the owner.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/14-hand-off-plates-qr-code-text-switch-raw-text-and-copy.md`
  summary: The Copy/paste air-gap hand-off was verified end to end using a DOM read of the raw-text box as a stand-in for the OS clipboard (`navigator.clipboard.readText()` hung for 30 minutes in the automated browser session); the real clipboard write/read round trip across two actual windows or devices has not been exercised. 320px at 200% text zoom was also not separately measured for the new switch and raw-text box.
  evidence: Review round one, 2026-12-05. Story file's own Verification section discloses both gaps; needs a human with two real devices/windows and a zoomed 320px pass.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/15-pasted-transaction-with-no-network-named.md`
  summary: `JudgedUnsigned.window` (the field `judgeUnsigned` returns on the judgement object itself, as opposed to the separately-computed `windowOf(...)` return value the offline Sign screen actually displays) is read nowhere in application code — only in tests.
  evidence: Review round one, 2026-12-05 (blind-hunter layer). Grepped all of `src/pages` and `src/components` for `.window` usage against this field: `OfflineSign.tsx` only ever uses its own locally-computed `windowOf()` result, never `judged.window`. Pre-existing before story 15 (which only widened the field's type to `number | undefined`), so not this story's defect — worth removing the field or wiring it up, whichever a later pass decides.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/16-round-scan-plate-qr-code-text-switch-and-the-square-camera-key.md`
  summary: `src/components/ui/tabs.tsx`'s `variant="switch"` `TabsList` overflows its container at 320px viewport width with 200% text zoom (`w-fit` does not shrink under its flex children once the uppercase, tracked legends outgrow the available width at this text scale); the content is reachable by horizontal scroll, not hard-clipped, but this violates the project's "no side scroll at 320px/200% zoom" convention.
  evidence: Found during story 16's own browser pass, 2026-12-05 (confirmed live via `getBoundingClientRect`/`scrollWidth`: the switch rendered ~253px wide inside a ~175px-wide plate). Pre-existing since story 14 introduced this variant for `HandoffPlate`; story 16 did not change `tabs.tsx` (its own Code Map explicitly says to reuse the variant unchanged) but does expose the same bug on four more screens by mounting a second instance of the switch in `QrScanner`. Independently confirmed by story 16's review-pass UI/mobile and blind-hunter layers. Needs a fix in `tabs.tsx` itself (both call sites would benefit), not a per-screen patch.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/17-round-guide-when-the-offline-wallet-starts.md`
  summary: Hash grouping ("eight groups of eight", round-guide.md "Money pages show everything") was left as plain text everywhere, unchanged — `Step8Record`'s own Kept-plate hash (`{kept.hash}`, confirmed plain text, no grouping) and the Transmit step's own hash both render the raw hash ungrouped. Reaches well beyond story 17's own components (`TransmitStep.tsx`'s `ReadyView`/outcome) so was not done as part of it.
  evidence: Story 17's own Implementation Notes, 2026-12-06; confirmed directly in `OfflineNewTransaction.tsx`'s `Step8Record`, 2026-12-06.
  triage: (2026-12-06, story 18 investigation) story 18's own last-step summary (`key-round-transmitter-starts.html`'s "Record the result." page) shows its hash grouped in eights, so story 18 builds a small new grouping helper for its own use — this does not retroactively fix story 17's `Step8Record` or `TransmitStep.tsx`'s outcome hash, both of which stay plain text and ungrouped. Stays open for those two.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/17-round-guide-when-the-offline-wallet-starts.md`
  summary: `StepTable.tsx`'s "Show again" underline renders dotted and the same color as the row text, where the mock's own CSS for this state (`.guide .tr.done.re .go`) uses a solid underline in a separate, muted `--scribe`-toned decoration color with its own `:hover` shift. Cosmetic only; not a rule violation (no `:focus` styling, no token misuse).
  evidence: UI/Mobile reviewer, story 17 review round one, 2026-12-06.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/17-round-guide-when-the-offline-wallet-starts.md`
  summary: Two test-coverage gaps noted but not closed: (1) P-67 (the number cell's period'd `aria-label`) is set in `StepTable.tsx` but never directly queried by any test — only P-75/P-77's distinctness is exercised, so a swap of P-67 for another constant at its one call site would go uncaught; (2) no test asserts the "no column headers, no 'Waiting' status value" claim directly (covered only by the live browser check and `step-table.test.tsx`'s positive assertions about what *is* rendered).
  evidence: Verification Gap reviewer, story 17 review round one, 2026-12-06.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/17-round-guide-when-the-offline-wallet-starts.md`
  summary: `OfflineNewTransaction.tsx`'s `Step8Record` renders its `BackToSteps` full width (no `apart`), but round-guide.md's "Step pages" rule and this route's own analogy (a "result"-type page) call for `apart` (not full width, separated under a hairline) — Blind Hunter flagged this as a low-confidence nit during story 17's own review since the frozen spec text did not name step 8 explicitly as a "result" page.
  evidence: Blind Hunter, story 17 review round one, 2026-12-06; confirmed directly by story 18's own mock (`key-round-transmitter-starts.html`), whose equivalent last-step page ("Record the result.") renders `<div class="backrow apart">` — the two routes' last steps are the same page kind.
  triage: (2026-12-06, story 18 spec) folded into story 18's own Code Map as a drive-by fix (one line: `Step8Record`'s `BackToSteps` passes `apart`), to be flipped to `resolution` once story 18's implementation and gates land, not before.
  resolution: (2026-12-06, story 18 implementation) resolved. `OfflineNewTransaction.tsx`'s `Step8Record` now passes `apart` to its `BackToSteps`. All four gates (lint, build, test, check:contrast) green.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/17-round-guide-when-the-offline-wallet-starts.md`
  summary: `StepTable.tsx`'s pressable-row button always rendered `currentRowLabel(row)` (the period stripped) for every pressable row, not only the current one — so a Done-but-still-"Show again"-pressable row (e.g. offline-builds' row 2 "Show the request" while `now` ∈ {3,4}) rendered without its trailing period, where the owner-approved mock keeps the period on every Done row's text and strips it only for the current row's own button (P-77 vs. P-68). Confirmed directly against `key-round-offline-starts.html`'s own markup (`tr done own re` rows keep "Show the request.", with the period).
  evidence: Found during story 18's own investigation, 2026-12-06, while cross-referencing `key-round-transmitter-starts.html`'s equivalent "Show the unsigned transaction." row, which shows the same pattern (period kept on `re` rows, stripped only on the current row's button) — the bug was present from story 17's own shipped code and ship-blind to story 17's own review passes. `step-table.test.tsx`'s own "Done 'Show …' row stays pressable" test asserts the period-less name, so it encodes the bug and needs updating alongside the fix.
  triage: (2026-12-06, story 18 spec) folded into story 18's own Code Map as a drive-by fix (`StepTable.tsx` renders `currentRowLabel(row)` only when `isCurrent`; the Done-but-pressable branch renders `row.words` unchanged) plus the matching test update, to be flipped to `resolution` once story 18's implementation and gates land, not before.
  resolution: (2026-12-06, story 18 implementation) resolved. `StepTable.tsx` renders `currentRowLabel(row)` only when `isCurrent`; a Done-but-pressable row now renders `row.words` unchanged, keeping its period. `step-table.test.tsx`'s "Done 'Show …' row stays pressable" test now asserts the period-kept name. Confirmed live in the browser on both this story's own new tables (offline-builds row 2 "Show the unsigned transaction." and the offline wallet's row 3 "Show the signed transaction.", both Done-but-pressable, both rendered with the period).

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: `TransmitScreen.tsx` (story 17's own shipped code) has two round-write call sites with no guard checking the wallet's lock is still open: `answer()` (the round-*creating* write — `await answerRequest(...)` can resolve after a lock already erased this wallet's round, silently recreating it) and `Step5Send`'s own `send()` (`await sendReady(...)` then writes `{ ...round, phase }` straight from its closure, no re-read, no lock check — a lock mid-Send resurrects the round the same way). `wallet.lockId` is stable across every lock/unlock cycle of the same wallet (assigned once at creation, confirmed in `keystore.ts`), so either gap means a round can reappear the moment the wallet is next unlocked, as if it had survived the lock, which it must not.
  evidence: Found during story 18's own investigation, 2026-12-06, while establishing the lock-check guard both of story 18's own new round-creating writes need; `OfflineNewTransaction.tsx`'s own round-creating writes are already safe (one is synchronous, the other re-reads and bails if the round is already gone), so both gaps are specific to `TransmitScreen.tsx`.
  triage: (2026-12-06, story 18 spec) folded into story 18's own Code Map as a drive-by fix at both call sites (one line each: bail before writing if `!(wallet.lockId in useAppStore.getState().openLocks)`; `send()` additionally re-reads `transmitterRoundOf(wallet.id)` fresh instead of trusting its closure), to be flipped to `resolution` once story 18's implementation and gates land, not before.
  resolution: (2026-12-06, story 18 implementation) resolved. Both call sites in `TransmitScreen.tsx` now check `wallet.lockId in useAppStore.getState().openLocks` immediately before writing; `Step5Send.send()` re-reads `transmitterRoundOf(wallet.id)` fresh rather than trusting its closure's `round`. `transmit-answer.test.tsx` (which mounts `TransmitScreen` directly and previously never populated `openLocks`) needed its own `beforeEach`/`afterEach` updated to set/clear `openLocks` for this to keep passing — updated alongside. All four gates green.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: A Transmitter-builds round whose signed code never comes back (the offline wallet declines, loses the phone, or never scans it) has no way to end except locking the Transmitter wallet — confirmed by this story's own mock, which shows no "Change the transaction" or resend/retry key anywhere on this route. EXPERIENCE.md's own earlier "Transmitter-builds round" state table assumed a manual recovery existed ("Do not sign | Waiting; the user goes back on this device by hand"), but neither the later, binding round-guide.md spine nor its own mock describes what that manual path actually is once every resend/retry key is confirmed gone.
  evidence: Story 18 investigation, 2026-12-06: round-guide.md lines 104-108 (general "Outcome (Transmitter)" rule, "no resend key"), round-guide.md line 52 and EXPERIENCE.md line 689 (P-10 "Change the transaction" explicitly scoped to "the offline wallet starts, offline steps 2 to 4 only"), EXPERIENCE.md's "Transmitter-builds round" table (the "user goes back... by hand" wording with no described mechanism), and `key-round-transmitter-starts.html`'s own markup (no such key on any frame).
  (human decision needed): is a Transmitter-builds round with no abandon key besides locking the intended, final behavior, or does the product need a "Change the transaction"/abandon key on this route's own progress page that the spine never wrote down? Story 18 ships the former (what the mock shows) and surfaces this note rather than guessing.
  confirmed: (2026-12-06, story 18 implementation, real browser) confirmed by direct observation, not code reading alone. Drove a live round on two storage-isolated browser contexts (a Testnet Transmitter synced to a Testnet Offline wallet) to the progress page with the round at `now = 2` (step 2 Done, nothing sent yet), then inspected every reachable page — the progress page, step 2 (Unsigned plate), the waiting step 3 question page, and step 4 (scanner) — by accessibility snapshot. None shows any key besides the step table's own rows and the header's "Back to Wallet". Pressing "Back to Wallet" from this non-terminal phase leaves the round's data in the store untouched (re-read via `transmitterBuildsRoundOf` in the browser console): reopening "New transaction" shows the progress page at the same step. The round only ever clears from "Back to Wallet" once it has reached `phase.name === 'result'` (confirmed separately by completing a round to Send → Validated → Back to Wallet, which did clear it). So: no key anywhere lets a stuck, pre-outcome Transmitter-builds round be abandoned short of locking the Transmitter wallet. Ships as spec'd (no new key invented); the product decision above is still open.
  resolution: (2026-12-06, owner decision) owner asked for a cancel key: add "Change the transaction" to the Transmitter-builds route's own progress page, shown while `phase.name` is `'unsigned'` or `'ready'` (never `'sending'`/`'result'`, since nothing is safely cancellable once Send has been pressed). Reuses P-10's own key text (`CHANGE_THE_TRANSACTION`) with a new line (`CHANGE_DROPS_THE_BUILD`, "If you change the transaction, this one is dropped."), since "the app starts the request again" (P-10's own existing line) doesn't apply on a route with no request. The round's own `build` field (added to `TransmitterBuildsRound`) is read back into the build form so it refills correctly even after a tab switch remounted the screen, then the round is cleared outright — `signedIsMade` on the next round's own step 4 still refuses a stale signed code from the dropped round, so nothing stale can ever be sent. All four gates green; see `transmitter-new-transaction.test.tsx`'s three new tests.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: A Wallet's kind change (`changeToOfflineWallet`/`changeToOnlineWallet`, `ChangeKindScreens.tsx`) never closes the lock and never clears any of the four round stores (`offline-round.ts`, `transmitter-round.ts`, and this story's two new ones) for that wallet id. A Wallet converted away from `offline` while an Offline-builds or Transmitter-builds-route round was in progress, then later converted back to `offline`, would see that stale round reappear — the same class of bug `forgetSignsFor`'s existing `clearRound(before.id)` call (and this story's matching `clearOfflineSignRound` addition) protects against for a Signs-for change, but no equivalent exists for a kind change.
  evidence: Story 18 investigation, 2026-12-06: grepped `ChangeKindScreens.tsx` and `keystore.ts`'s `changeToOfflineWallet`/`changeToOnlineWallet` for any lock-closing or round-clearing call — none found; `forgetLedgerOf` (the only teardown call in that path) only handles synced-address query data and network-client retirement, not any round store.
  triage: (2026-12-06, story 18 spec) not fixed as part of story 18 — out of this story's own scope (it is a pre-existing gap across all four stores, not specific to the Transmitter-builds route) and not a blocker for dispatch per review. Left open for a future pass; the fix shape would mirror `forgetSignsFor`'s own precedent, clearing all four stores for `walletId` inside the kind-change path.
  tracked: (2026-12-06) owner decided to track separately rather than fix inline — filed as https://github.com/otaviootavio/xrpl-bench/issues/72.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: The dwell-timer guard idiom every round-step dwell in this codebase uses (`const mountedRef = useRef(true); useEffect(() => () => { mountedRef.current = false; ... }, [])` — only the cleanup writes to the ref, never the effect body) is broken by React StrictMode's dev-only double-invoke of effects on mount: mount runs the effect, immediately runs its cleanup (setting `mountedRef.current = false`), then runs the effect again — which never sets it back to `true`. The ref is stuck `false` for the rest of that component's real lifetime, so its own dwell timer's `if (!mountedRef.current) return` guard silently discards every dwell-timer callback forever, in development only. Confirmed live in the dev server (`bun run dev`, which runs under `<StrictMode>` in `src/main.tsx`): a passing Unsigned-transaction read on this story's own `OfflineSign.tsx` dwelt with "The app read the code." shown, then never created the round — `offlineSignRoundOf` stayed `null` indefinitely in the browser console, with the lock confirmed open and no error logged. Fixed for this story's own two new dwell guards (`OfflineSign.tsx`'s pre-round dwell, `TransmitterNewTransaction.tsx`'s `Step4ScanSigned`) by also setting `mountedRef.current = true` in the effect body, not only its cleanup.
  evidence: Found during story 18's own browser verification, 2026-12-06 — the dwell silently never fired after a correct paste, with the lock confirmed open (`useAppStore.getState().openLocks` checked directly via the dev server's module graph) and the round store confirmed empty (`offlineSignRoundOf`/`transmitterBuildsRoundOf` both `null`). Not confirmed empirically in production mode (StrictMode's double-invoke is development-only; a production build does not double-invoke effects, so this exact failure would not reproduce there) — flagged as a development-only defect, not a production one, but one that would make every dwell-dependent flow in this story untestable by hand in `bun run dev` without the fix.
  resolution: (2026-12-06, story 19 implementation) resolved. Story 18 fixed its own two new dwell guards only (`OfflineSign.tsx`, `TransmitterNewTransaction.tsx`'s `Step4ScanSigned`); this story's own browser check needed the two pre-existing, already-shipped instances of the identical idiom — `OfflineNewTransaction.tsx`'s `Step4Scan` (story 6/17) and `TransmitScreen.tsx`'s own `Step4ScanSigned` (story 17) — to be drivable in `bun run dev` too, so both get the same one-line fix (`mountedRef.current = true` added to the effect body, not only its cleanup). All four gates green.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: `OfflineSign.tsx`'s `Step5Record` (the offline last step's own summary page) had no "Back to the steps" link at all — it took no `onBack` prop and rendered nothing after its two result keys. The mock's own "Record the result." frame shows one (apart style), matching story 17's own analogous `Step8Record`, which already has one; row 5 in `TRANSMITTER_BUILDS_OFFLINE_STEPS` is `kind: 'own', showAgainUntil: null`, not `'terminal'`, so there was no reason this page shouldn't let the user glance back at the table.
  evidence: Blind Hunter and UI/Mobile reviewer, story 18 review round one, 2026-12-06 (found independently by both), confirmed directly against `key-round-transmitter-starts.html`'s own markup.
  resolution: (2026-12-06, story 18 review) resolved. `onBack` threaded in from `RoundView`'s `openProgress`; `<BackToSteps onBack={onBack} apart />` added after the result keys. All four gates green.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: Both `Step5Send` implementations (`TransmitterNewTransaction.tsx`, story 18's own new code; and `TransmitScreen.tsx`, story 17's already-shipped code) were missing "Back to the steps" on their ready-view (pre-Send) page specifically — both carried a code comment claiming "No 'Back to the steps' on either (this row is `terminal`)," which covers the terminal outcome correctly but not the ready view before it. The mock (`key-round-transmitter-starts.html`'s "Step 5 of 5 — Send the transaction. [step page, Transmit]" frame, and the equivalent frame in `key-round-offline-starts.html`) shows a "Back to the steps" link (apart style) right after the Send button on the ready view, before Send is pressed.
  evidence: UI/Mobile reviewer, story 18 review round one, 2026-12-06, confirmed directly against both mocks before either file was touched.
  resolution: (2026-12-06, story 18 review) resolved in both files. `onBack` threaded into `Step5Send` in `TransmitterNewTransaction.tsx`; `<BackToSteps onBack={onBack} apart />` added to the ready-view branch only (the `result` outcome branch correctly still has none). Same fix applied as a drive-by to story 17's shipped `TransmitScreen.tsx`'s `Step5Send`. All four gates green.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: `OfflineSign.tsx`'s pre-round dwell-timer callback could resurrect a round after a lock-then-unlock cycle inside the 900ms dwell window — it checked `mountedRef.current` and the wallet's lock being open, but never re-checked `generation.current === mine` (the generation bumps on every lock). A lock, then a re-unlock of the same wallet (trivial on a "No authentication required" wallet) before the timer fired would pass both existing guards and create a round from the pre-lock `judged`/`warning`/`window` closure, even though the user had re-authenticated in between.
  evidence: Edge Case Hunter, story 18 review round one, 2026-12-06, traced as a concrete input sequence (scan → lock mid-dwell → unlock before the timer fires → round created from stale data).
  resolution: (2026-12-06, story 18 review) resolved. Added `generation.current !== mine` to the bail condition alongside the existing lock-open check. All four gates green.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: `TransmitterNewTransaction.tsx`'s `Step4ScanSigned.onPayload` didn't clear a pending dwell timer before scheduling a new one, unlike `OfflineSign.tsx`'s pre-round read (which has an explicit `dwellPendingRef` for this). A second passing scan of the signed code while the first's own dwell was still pending would overwrite `dwellTimerRef` without clearing the earlier timeout, risking `onRead()` firing twice. Not money-affecting (idempotent navigation only), but inconsistent with the guard pattern used elsewhere in this same story.
  evidence: Blind Hunter, story 18 review round one, 2026-12-06 (nit severity).
  resolution: (2026-12-06, story 18 review) resolved. Clears `dwellTimerRef.current` (if set) before scheduling the new timeout. All four gates green.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/19-validity-window-on-the-transmitter.md`
  summary: `ValidityWindowStrip.tsx`'s own staleness/caution logic is fully unit-tested, but entirely against a mocked `useValidatedLedgerIndex` — none of its tests exercise the real TanStack Query machinery underneath (`isError`/`dataUpdatedAt` are hand-set, not produced by an actual failed `useQuery`). The global `QueryClient`'s own `retry: 1` config means a real DevTools-offline toggle takes one retry-delay longer to surface `isError` than the unit tests assume. Separately, the component's own `visibilitychange` catch-up listener (mirroring `useDestinationCheck.ts`'s precedent, for a backgrounded/throttled tab outliving the freshness window) is never exercised by anything, live or unit-tested, in this story's own verification pass.
  evidence: Verification Gap reviewer, story 19 review round one, 2026-12-06; confirmed directly by reading `validity-window-strip.test.tsx` (the hook is mocked, not driven through a real `QueryClient`) and by the story's own Verification section, which explicitly documents skipping the live offline-toggle and caution-wait checks in favor of these fake-timer tests.
  triage: (2026-12-06, story 19 review) not fixed — neither gap is money-affecting (both sit entirely on the display side of an already-checked, already-guarded transaction), and closing them would need either a real `QueryClient`-integration test harness or a live, manually-driven offline toggle, both a larger lift than this story's own scope. Left open for a future test-hardening pass.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: Both `Step5Send` implementations (`TransmitterNewTransaction.tsx`, story 18's own new code; `TransmitScreen.tsx`, story 17's shipped code, given its own "Back to the steps" by story 18's own patch round) rendered "Back to the steps" unconditionally on the ready view, including while `round.phase.name === 'sending'`. Pressing it mid-Send navigates to the progress page; when the in-flight `send()` later resolves and writes `phase.name: 'result'`, nothing on the progress page watches the round's own phase to navigate forward, so the user is left looking at the step table instead of the outcome — breaking "the outcome replaces the table" in practice until they manually reopen row 5.
  evidence: Found during the pre-merge review pass after story 19, 2026-12-06 (the Edge Case reviewer flagged the adjacent symptom as "pre-existing," but it was only reachable because story 18's patch round added the Send page's own "Back to the steps" link in the first place).
  resolution: (2026-12-06) resolved in both files: `<BackToSteps>` is no longer rendered while `round.phase.name === 'sending'`, matching the same page's own existing "no Back to the steps on the outcome" rule extended one phase earlier. All four gates green.

- source_spec: `_bmad-output/specs/spec-offline-signing/stories/18-round-guide-when-the-transmitter-starts.md`
  summary: On both `Step5Send` implementations, the outcome's own heading never took focus after Send resolved, contradicting the frozen spec's own text ("the outcome page ... still takes focus on its own heading"). `StepPage.tsx`'s focus effect is keyed only on `[title]`, and `Step5Send`'s own `title` is the identical string ("Send the transaction.") across both the ready view and the result view, so the effect never re-fires when React swaps the DOM node under the shared `headingRef` from the hash heading to the outcome's own heading. A mouse user hits the same gap; it is not keyboard-specific.
  evidence: Combined real-browser verification pass after story 19, 2026-12-06 (keyboard-only navigation through a full round, item 4) — traced to `StepPage.tsx`'s title-keyed effect and confirmed identical in both `TransmitterNewTransaction.tsx`'s and `TransmitScreen.tsx`'s own `Step5Send`.
  resolution: (2026-12-06) resolved in both files: `Step5Send` now has its own `useEffect(() => headingRef.current?.focus(), [round.phase.name])`, which does change across the ready→result swap even though the shared `StepPage` title does not. All four gates green.
