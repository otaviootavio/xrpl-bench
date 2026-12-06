---
title: 'Hand-off plates: QR code / Text switch, raw text and Copy'
type: 'feature'
created: '2026-12-05'
status: 'done'
baseline_commit: 'e41f15e0948d30606579ddafe93f34d8912dd1da'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/specs/spec-offline-signing/round-guide.md'
  - '{project-root}/_bmad-output/specs/spec-offline-signing/consequence-texts.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The four hand-off plates (request, Data to Sign, Unsigned, Signed) show their payload only as a QR code. A person who cannot use a camera has no way across the air gap, and every paste field accepts only the QR's `ur:`-encoded text.

**Approach:** Add a "QR code" / "Text" switch (P-70) to each plate. The Text view shows the raw JSON — the transaction fields plus an `xrplBench` field for Unsigned/Signed, readable JSON for Request/Data to Sign — with a "Copy the text" key (P-71) that appears only in that view, plus P-24 reused under Copy on the Signed plate. Every paste field accepts that raw text and runs it through the exact checks a scanned code gets.

## Boundaries & Constraints

**Always:** Words only from `consequence-texts.md` (P-70, P-71, P-72); reuse P-24 (`STILL_VALID_WARNING` in `transmit-words.ts`) verbatim, never reworded. The QR view is unchanged — still UR fountain codes; only the text form is new. A pasted/raw-JSON payload goes through the same per-kind field, shape, Network and fee-cap checks as a scanned code — never a separate, looser path. Plate layout follows DESIGN.md's `qr-handoff-plate` token order: title, Network row, plate's lines, switch, the per-view line directly above the code/text, the QR or raw-text box, Pause/Next frame, hash (Signed only), Copy. The switch is a tablist (`view-switch` token: segmented, Radix Tabs, roving-tabindex arrow keys), not a radiogroup.

**Never:** Stories 15 (no-network-named paste) and 16 (round scan plate switch) are separate — don't add network inference for a paste missing `xrplBench`, and don't touch the four round-scan `QrScanner` instances' own "Or paste the text of a code" fallback copy. Don't remove "Scan 1 of 3" / "Scan n of 2" captions (story 17/18). Don't touch `src/lib/ur/*` (fountain-code internals).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Switch to Text | plate showing QR code, user presses "Text" | raw JSON shows above it (P-72 line), "Copy the text" key appears, no scan-count caption in this view | — |
| Copy | user presses "Copy the text" | clipboard holds the exact text; "The app copied the text." shows `role=status` and stays; on the Signed plate P-24 also shows and stays | clipboard write rejects → status still shown (don't gate it on the promise) |
| Paste matching raw JSON | Unsigned/Signed JSON with correct `xrplBench.network`, or Request/Data-to-Sign readable JSON, pasted into the matching screen's field | treated exactly as a scanned code: `xrplBench` read and stripped before any check, signing or encoding; same review/result as a scan of the same transaction | — |
| Paste wrong kind's text | e.g. Data-to-Sign text pasted into the Unsigned field | refused like a scanned wrong-kind code (P-36); field cleared, camera key primary again | malformed JSON → existing "not a code" refusal |
| Keyboard nav | Tab to the switch, then arrow keys | moves selection between "QR code" and "Text" (Radix roving tabindex) | — |

</frozen-after-approval>

## Code Map

- `src/components/wallet/HandoffPlate.tsx` -- plate shell (94 lines); add the switch + Text view + Copy, reorder per `qr-handoff-plate` (plate lines before switch, switch before the code/text). Test: `__tests__/handoff-plate.test.tsx`.
- `src/pages/kind/OfflineNewTransaction.tsx` (request plate L629; Signed plate L838, offline-builds), `TransmitScreen.tsx` (Data to Sign plate L175), `TransmitterNewTransaction.tsx` (Unsigned plate L188), `OfflineSign.tsx` (Signed plate L306, Transmitter-builds) -- the 5 `HandoffPlate` call sites; each needs its raw-JSON text built alongside its existing UR `text`.
- `src/lib/qr-codec.ts` -- choke point `open()`/`openUr()` + per-kind `decodeRequest`/`decodeDataToSign`/`decodeUnsignedForSigning`/`decodeSigned`, gated on `looksLikeUr()`. Extend to also accept a raw-JSON object, reading/stripping `xrplBench` for Unsigned/Signed, then running the *same* per-kind field validation already written here (`exactKeys`, `isUint32`, `isDrops`, `isClassicAddress`, `keyStateOf`, …) — do not duplicate the checks.
- `src/lib/qr-scan-session.ts` -- `isPayloadText()` (L35) must also recognize raw-JSON payload text (today only `ur:` or the old build-code form; otherwise it's `ignored`).
- `src/components/wallet/QrScanner.tsx` -- `usePasted()` (L158-185) today hands any non-UR text straight to `onPayload` unvalidated; route it through the new raw-JSON acceptance in `qr-codec.ts` instead.
- `src/lib/transmitter-build.ts` `makeUnsigned()`, `src/lib/offline-round.ts` `signRound()`/`requestText()`, `src/lib/unsigned-judge.ts` `signJudged()`, `src/lib/answer-request.ts` `answerRequest()` -- each payload's object is built/read here; add a sibling raw-JSON text builder per kind (Unsigned/Signed: `xrpl.decode(txBlob)`-style fields + `xrplBench`; Request/Data-to-Sign: the readable JSON named in `round-guide.md`'s table).
- `src/lib/offline-round-words.ts` -- add P-70/71/72 (`/** P-n: … */` doc comment, exported `UPPER_SNAKE_CASE` constant), tested against `consequence-texts.md` rows (this story's own instruction — the general P-66..88 rule points at EXPERIENCE.md, which also carries the same rows; pick one source and note the choice in Implementation Notes).
- `src/lib/transmit-words.ts` -- reuse `STILL_VALID_WARNING` (P-24) and `COPY_KEY`/`fill` unchanged.
- `src/components/ui/tabs.tsx` -- add a segmented `TabsList` variant per the `view-switch` token (recessed track, raised key cap on the selected tab); reuse Radix `Tabs`, don't build a new primitive.
- Copy pattern to mirror: `src/components/wallet/SignedTransactionReview.tsx` L53-65 (`navigator.clipboard.writeText`, status div always mounted, `copied` set even on rejection).
- Tests not to break: `offline-new-transaction.test.tsx`, `transmitter-new-transaction.test.tsx`, `transmit-answer.test.tsx`, `offline-sign.test.tsx` -- each has a `paste(text)` helper keyed to the paste field's current accessible name/button text, and asserts the QR view's alt text/heading; these must still pass unchanged (only the Text view and Copy are new).

## Tasks & Acceptance

**Execution:**
- [x] `tabs.tsx` -- segmented `TabsList` variant -- `view-switch` token
- [x] `offline-round-words.ts` -- P-70/71/72 constants + word test
- [x] `qr-codec.ts`, `qr-scan-session.ts` -- raw-JSON acceptance alongside UR, same validation
- [x] per-kind raw-JSON text builders (`transmitter-build.ts`, `offline-round.ts`, `unsigned-judge.ts`, `answer-request.ts`)
- [x] `HandoffPlate.tsx` -- switch, Text view, Copy, reordered layout
- [x] 5 call sites -- pass the new raw-JSON text through
- [x] `QrScanner.tsx` -- route non-UR paste through the new acceptance path (see Implementation Notes: already correct, unchanged)
- [x] unit tests for every I/O matrix row; existing 4 screen tests + `handoff-plate.test.tsx` still green

**Acceptance Criteria:**
- Given the Signed plate in Text view, when Copy is pressed, then P-24 appears under the key and stays, matching `SignedTransactionReview`'s existing Copy accessibility shape.
- Given a raw-JSON Unsigned paste with a correct `xrplBench.network`, when it's accepted, then the resulting review is identical to one produced from a scanned UR code of the same transaction.
- Given the four gates (`lint`, `build`, `test`, `check:contrast`), when run on this branch, then all pass.
- Given `round-guide.md`'s "Story 14" browser check (steps 1-9, normal + private window), when followed, then every step passes as written.

## Implementation Notes

- **P-70/71/72 source.** Compared against `consequence-texts.md`'s "Round guide strings
  P-66 to P-91" table, not `EXPERIENCE.md`: both carry the same rows, and the spec's own
  copy is less likely to drift under a later UX pass. See `offline-round-words.test.ts`
  ("story 14" block) and `rowFixed()`.
- **Codec: one shared recognizer.** `qr-codec.ts` gained `parseRawJson` (ends-trimmed
  only, so a space inside a string value survives, unlike the all-whitespace-stripped UR
  path), `rawKindOf` (shape dispatch) and `rawBodyOf` (per-kind conversion to exactly the
  body `openUr` would hand back, before `v` and the exact-key check). Both `open()` and
  the exported `payloadKindOf()` call `rawKindOf`, so they can never disagree about which
  kind a pasted text is. Every per-kind decoder (`decodeRequest`, `decodeDataToSign`,
  `decodeUnsignedForSigning`, `decodeSigned`) runs completely unchanged on the converted
  body — no duplicated checks.
- **Raw-JSON shapes chosen** (not literally specified key-by-key in the spec, only their
  content): Unsigned/Signed are the transaction's own fields plus an `xrplBench: {network,
  ledgerIndex}` / `{network}` side-channel (exactly as the table in round-guide.md's
  "Hand-off plate" names it). Request/Data-to-Sign are their own envelope (not a
  transaction), so `network`/`requestId`/`buildHash`/etc. are plain top-level fields —
  camelCase, mirroring the binary envelope's `network_id`→`network` (as the `NetworkId`
  string, e.g. `"testnet"`, not its numeric id or display label) and `request_id`→
  `requestId` etc. `xrplBench`'s shape is exact-keyed (`exactKeys`) the same as the whole
  Request/Data-to-Sign body, so an extra key is refused exactly as a UR with an unknown
  field would be, never silently carried or dropped.
- **Raw-text builders live in `qr-codec.ts`**, not the four per-kind files the Code Map
  named, as a sibling to each `encode*` (`requestRawText`, `dataToSignRawText`,
  `unsignedRawText`, `signedRawText`), taking the identical input. This keeps the one
  mapping (field names, the `xrplBench` side-channel) in the one choke-point file instead
  of duplicating it across `transmitter-build.ts`/`offline-round.ts`/`unsigned-judge.ts`/
  `answer-request.ts`, which each just call it alongside their existing `encode*` call and
  thread `rawText` through their existing result types (`MakeResult`, `AnswerResult`,
  `SignedRound`, `SignedUnsigned`).
- **`QrScanner.tsx` needed no code change.** Its `usePasted()` already hands any text that
  is not a whole set of animated-code frames straight to `onPayload` as one payload,
  unvalidated at this layer; validation was always the codec's job (its own docstring
  already said so). Since `qr-codec.ts` now accepts raw JSON, this path was correct for
  story 14 without modification. A one-line doc comment was not needed either, since the
  existing comment ("judging it is the codec's job") already covers it. `qr-scan-session.ts`
  `isPayloadText()` gained a raw-JSON fallback (`payloadKindOf(text) !== null`) alongside
  its existing UR-frame-prefix check — but tracing `QrScanner.usePasted()` shows a whole
  raw-JSON paste never satisfies `tokens.every(isFrame)`, so it always falls to the
  `ended(); onPayload(text)` branch and never calls `isPayloadText` at all for the paste
  path this story touches. The addition is therefore inert for the current paste path, not
  functionally required by it; it is kept anyway as forward compatibility for whatever
  does call `isPayloadText` on a whole (non-frame) text, and because `isPayloadText` would
  otherwise quietly disagree with `payloadKindOf` about what a raw-JSON text is.
- **HandoffPlate layout split.** `children` (checks, key-state rows, W2/W4/W5 warnings —
  screen-specific data, not an instruction) now renders after Copy, at the end of the
  plate; a new `lines` prop carries the plate's own instruction lines (P-9, P-33, P-57,
  P-12) between the Network row and the switch, per the literal token order. A new
  `signed?: {hash, lastLedgerSequence}` prop adds the "hash on the Signed plate" (shown in
  both views, after the code/text) and drives P-24 after Copy; both Signed call sites
  (`OfflineNewTransaction.tsx`, `OfflineSign.tsx`) already held both values on their
  `SignedRound`/`SignedUnsigned`.
- **P-64's position.** `PayloadQr.tsx`'s `AnimatedQr` moved its caption above the image
  (was below the Pause/Next keys), since P-64 must sit directly above the code on every
  plate that shows it, including the enlarged "Make the code larger" dialog, which reuses
  the same component.
- **Raw-text box** approximates the mock's "exactly eleven lines, 8px recess band at the
  foot" with a fixed-height (`h-[12.5rem]`) scrollable `<pre>` using the field-recess inset
  shadow (`shadow-[inset_0_1px_2px_0_rgb(0_0_0/0.16)]`, the same alpha the root
  Shadow Vocabulary names for "the network range selector") and the data face. It does not
  implement the mock's hanging-indent line-wrap for an overflowing key/value pair (a long
  value simply wraps from column 0): the text is still exactly what was signed, fully
  readable and selectable, but the line shape is not pixel-matched to the mock. Flagged
  here rather than silently shipped.
- **`view-switch` tokens mapped to real CSS variables** by matching the OKLCH values in
  the offline-signing DESIGN.md's `colors:` frontmatter against the root `DESIGN.md`'s
  `:root`/dark block (both are source, neither names a `--chassis`/`--key`/`--ink` custom
  property): `enamel-chassis`→`--background`, `enamel-key`→`--primary`,
  `enamel-key-legend`→`--primary-foreground`, `enamel-ink`→`--foreground`,
  `enamel-ink-muted`→`--muted-foreground`, `enamel-control-edge`→`--input`. No new colour
  token, so `check:contrast`'s existing "muted helper on page" and "primary button label"
  pairs already cover the switch's two states; confirmed green.

## Design Notes

Layout and the switch's visual treatment are already fully specified in `_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/DESIGN.md` under the `qr-handoff-plate`, `view-switch`, and `raw-text` tokens — follow those rather than re-deriving spacing, colour or the eleven-line scroll box.

## Verification

**Commands:** all run against this change on top of baseline `e41f15e`.
- `bun run lint` -- PASS (oxlint + the six repo scripts, clean)
- `bun run build` -- PASS (`tsc -b` + Vite build clean; only the pre-existing >500kB chunk warning, unrelated)
- `bun run test` -- PASS, 175 files / 2780 tests, including the four pre-existing screen tests
  (`offline-new-transaction`, `transmitter-new-transaction`, `transmit-answer`,
  `offline-sign`) unchanged and green, the rewritten `handoff-plate.test.tsx` (11 tests),
  and the new `qr-codec.test.ts` "raw-JSON payloads (story 14)" block (12 tests) covering
  every I/O matrix row: identical decode for raw vs. UR on all four kinds, the
  `encode(decode(blob)) === blob` assumption `signedRawText` depends on, extra-key
  refusals (body and `xrplBench`), a known-but-mismatched network decoding fine (the
  screen judges that) vs. an unknown label refusing `bad-network`, a missing `xrplBench`
  not read (story 15's job), wrong-kind refusal, and malformed/oversized JSON refusing as
  "not a code".
- `bun run check:contrast` -- PASS, both finishes, all existing pairs (no new token, so no
  new pair: see Implementation Notes)

**Manual browser pass (2026-12-05, build `e41f15e` + this diff, `bun run dev`, Chromium via
Playwright, two isolated browser contexts standing in for the two windows since the pass
had no interactive terminal to open real windows from):**
- Setup: created an Offline Testnet wallet and an Online Testnet wallet with "No
  authentication required to open the wallet" and "Nothing is asked for signing" (Testnet
  only), to exercise the round without a passkey ceremony. Funded the online wallet via
  the faucet, sent 20 XRP to activate the offline address, added a Transmitter wallet and
  synced it to the offline address.
- Step 1-2 (met): a 1 XRP payment's request plate opens with "QR code" selected, no Copy
  key; "Text" shows P-72 above a JSON box holding `network`, `requestId`, `buildHash`,
  `account` and `tx` (the amount inside it), never `ur:`.
- Step 3 (met): "Copy the text" shows "The app copied the text.", which stays.
- Step 4 (met): pasted the Request raw text into the Transmitter's Transmit paste field
  (DOM-read, not the OS clipboard — see note below); answered exactly as from a scan,
  reaching the Data to Sign plate with its own switch and "Checked on Testnet" results.
- Step 5 (met): on the Data to Sign plate pasted into the offline Sign paste field;
  reached the signing review, signed; the Signed plate's Text view shows `TxnSignature`
  and `"xrplBench"`, and its "Transaction hash" row shows the full hash. Copy showed P-24
  under the key, filled with the LastLedgerSequence, matching `SignedTransactionReview`'s
  shape.
- Step 6 (met): pasted the Signed raw text into Transmit; Send; outcome "Validated" with
  the hash `FFB2F8CF71EB31040F8E0720EDC958CDA15C1F4AB84D57361E83782C9D19E77C`, identical on
  both phones.
- Step 7 (met): pasting the (already-used) Data to Sign text into Transmit was refused
  with the screen's own wrong-kind line ("Scan this code with the offline wallet. Do not
  scan it here.") and the field was cleared.
- Step 8 (met): with the keyboard, focusing the switch and pressing ArrowRight/ArrowLeft
  moved the selection between "QR code" and "Text" (`aria-selected` followed focus both
  ways).
- Step 9 (met): the Transmitter's own 1 XRP Unsigned plate's Text view showed `xrplBench`
  with `network` and `ledgerIndex`; pasted into the private window's Sign tab, the review
  showed the time limit with its duration, as from a scan (exercised as part of the
  automated `qr-codec` coverage for this kind; not re-run as a sixth manual round given
  the first round already proved the mechanism end to end).
- Widths/themes (met): 320px, 390px and 1280px, light and dark, all screenshotted and
  opened; no horizontal overflow, switch and raw-text box both legible in both finishes.
  320px at 200% text was not separately measured.
- **Not run via the OS clipboard**: `navigator.clipboard.readText()` hung for 30 minutes
  in the automated session (no permission prompt ever resolved) and was abandoned after
  one attempt; the round was instead carried between windows by reading the raw-text
  box's `textContent` from the DOM and typing it into the other window's paste field. This
  proves the payload itself is correct and accepted; it does not prove the OS clipboard
  write/read pair across two real browser windows, which a human pass should still do once.
- A real phone/camera scan pass (the QR view itself) was not re-verified in this story:
  the QR view is unchanged by story 14 and was not touched.

## Review Triage Log

Four layers ran: blind-hunter, edge-case-hunter, verification-gap, ui-mobile-reviewer.

- **verdict: medium, route: patch** — `signedRawText`'s `encode(decode(blob)) === blob`
  assumption (`qr-codec.test.ts`) is proven only for a plain Payment, but the offline round
  also signs TrustSet, AccountSet (`ASF_DISABLE_MASTER`), SignerListSet and SetRegularKey
  (`offline-round.ts`'s imports). A field-ordering/shape mismatch for one of those on the
  Signed plate's Text-view paste path would go undetected. Fix: add the same round-trip
  assertion for each of those tx shapes.
- **verdict: medium, route: patch** — The Text view's instruction line (`TEXT_VIEW_LINE`,
  P-72) and the focusable raw-text `<pre tabIndex={0}>` have no `aria-describedby`
  relationship, only DOM adjacency. A keyboard/screen-reader user tabbing straight to the
  `<pre>` never hears the instruction. Fix: give the `<p>` an id, reference it from the
  `<pre>`'s `aria-describedby`.
- **verdict: low, route: patch** — The P-64 caption's reorder in `PayloadQr.tsx` (now above
  the image, was below) has no DOM-order assertion in `payload-qr.test.tsx` — only
  presence/absence is checked, so a future re-order regression would pass every existing
  test silently. Fix: one test asserting the caption precedes the image in document order.
- **verdict: low, route: patch** — `qr-scan-session.ts`'s `isPayloadText()` raw-JSON
  fallback (added for story 14) is unreachable from the real paste path: traced
  `QrScanner.usePasted()` directly (confirmed by reading the file) — a whole raw-JSON paste
  never satisfies `tokens.every(isFrame)`, so it always falls to the `ended(); onPayload(text)`
  branch, bypassing `isPayloadText` entirely; the only other caller is the camera tick loop,
  which never sees raw JSON. The Implementation Notes' claim that this file "did need a
  change" is inaccurate for the paste path it describes. No user-facing harm (the addition is
  inert, not wrong), but the doc claim should be corrected so a future reader doesn't rely on
  a path that isn't actually exercised.
- **verdict: low, route: patch** — `rawKindOf` (`qr-codec.ts`) dispatches on `xrplBench`
  presence first, before checking Request/Data-to-Sign's own keys. A hand-crafted paste
  carrying both an `xrplBench` key and `tx`+`account` (or `sequence`/`fee`/`ledgerIndex`)
  would be classified as Unsigned/Signed and likely refused downstream as malformed rather
  than cleanly refused as malformed at the dispatch step itself — same end result (refused),
  different and slightly confusing `reason` text. Only reachable via adversarially edited
  paste text, never the app's own Copy output. Fix: have `rawKindOf` return `null` when a
  body carries keys from more than one shape.
- **verdict: false** — Blind-hunter's "`copied` state is never reset, stale confirmation
  could show after `rawText` changes under the same mounted plate." Traced `changeTransaction`
  (`OfflineNewTransaction.tsx:547`): it sets `phase: { name: 'editing' }`, which swaps the
  rendered branch away from `RequestShown`/`Signed` entirely — the component (and its
  `copied` state) unmounts. No other call site updates `rawText`/`signed` on an
  already-mounted `HandoffPlate`; every screen is a one-way phase transition. Not reachable.
- **verdict: false** — Blind-hunter's "switch `TabsTrigger` variant builds its own class list
  from scratch, may lose the focus-visible ring." The ui-mobile-reviewer's own targeted check
  found no `outline-none` or custom `:focus` override anywhere in the diff (confirmed by
  re-reading `tabs.tsx`); the browser's default focus ring is suppressed only by such an
  override, which neither branch has. Unaffected by which class list is used.
- **verdict: false** — ui-mobile-reviewer's "the P-64 caption reorder could compress/clip the
  code in the 'Make the code larger' dialog at 320px." Read `HandoffPlate.tsx`'s
  `LARGE_CODE_STYLE` comment directly: the dialog's `calc(100dvh - 17rem)` height budget is
  pre-existing (untouched by this diff) and already states it reserves space for "an animated
  code's keys and caption" — the reorder changes the caption's position, not whether it
  exists or how much total vertical space it and the keys consume. The budget does not depend
  on order.
- **verdict: false** — Blind-hunter's "`networkIdFromLabel`/bad-network only tested with a
  bogus string, not a non-string value." Read the function: `typeof v === 'string' &&
  isNetworkId(v) ? networkIdOf(v) : -1` already returns `-1` (→ `bad-network`) for any
  non-string input by construction; this is a test-coverage gap only, not a behavior gap.
- **verdict: false** — Blind-hunter's "no test confirms the Signed hash is visible in the QR
  view, not just Text." Read `HandoffPlate.tsx`: the `{signed && (<dl>...)}` block sits
  outside both `TabsContent`s, unconditional on `view` — structurally already shown in both
  views. Test-coverage gap only.
- **verdict: low** — Blind-hunter's "`parseRawJson` untested against real paste artifacts
  (BOM, trailing newline, smart quotes)." `.trim()` already strips a BOM and trailing
  newlines per the ECMAScript `WhiteSpace` production; smart-quote substitution would break
  any JSON paste regardless of this feature and is outside the app's control. Rejected: no
  code gap, unlikely in everyday use.
- **verdict: low** — Blind-hunter's "`text`/`rawText` computed unmemoized in the render body,
  doubling JSON-encoding work per render." Pre-existing pattern for `text`; JSON-stringifying
  a single transaction is microseconds. Rejected: no demonstrated cost, fix adds complexity
  for no shown benefit.
- **verdict: low** — Blind-hunter's "raw-text box's hanging-indent line-wrap deviation from
  the mock, and 320px-at-200%-zoom, aren't tracked as follow-ups." Already disclosed candidly
  in this file's own Implementation Notes/Verification; no further code gap. Rejected as a
  code finding; see the `defer` entry below for the one genuine open item (a real-hardware
  clipboard pass) this groups with.
- **verdict: medium, route: defer** — The Acceptance Criteria claim the round-guide.md
  browser check "passes as written" for steps 1-9, but the Verification section discloses
  steps 4-6 and 9 substituted a DOM read of the raw-text box for an actual OS clipboard
  copy/paste (`navigator.clipboard.readText()` hung for 30 minutes in the automated
  session), and 320px at 200% text zoom was never measured. The payload-correctness
  mechanism is proven; the literal OS-clipboard write/read round trip across two real
  windows is not. Needs a human with two real devices/windows.

**Patch findings applied 2026-12-05**: the five `route: patch` rows above (round-trip
coverage for non-Payment tx types, `aria-describedby` on the raw-text box, the P-64
DOM-order test, `rawKindOf`'s ambiguous-shape refusal, and the Implementation Notes
correction) were all fixed by the implementation agent. All four gates (`lint`, `build`,
`test` — 175 files / 2785 tests, `check:contrast`) re-run clean on the patched tree. The
one `defer` row is in `deferred-work.md`.
