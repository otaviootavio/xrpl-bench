# Round guide (CAP-18 to CAP-23)

The current rules for the round guide, and for each of stories 14 to 19: its
screens, its approved strings and a browser check. Source: the UX spine
`ux-xrpl-wallet-2026-11-07` (`EXPERIENCE.md` "Round guide", `DESIGN.md`, mocks
`key-round-offline-starts.html` and `key-round-transmitter-starts.html`). Where the spine
contradicts itself, the latest dated owner change wins; this file already
applies that rule. Its main effect: the 2026-11-16 pressable rows and question page
replace the older notes in the spine's accessibility section ("a waiting step has no
step page", the outline "Show …" key) and in DESIGN.md's `round-guide`,
`step-header` and `scan-plate` token notes.

Every string is in `consequence-texts.md` (P-1 to P-65 and P-66 to P-91), or it is a
shipped word named as such. No other words ship.

## Rules

### Each phone has its own list

| Route | Phone | Steps (*waiting steps* in italics) |
|---|---|---|
| The offline wallet starts (Offline-builds) | Offline, 8 | 1 Make the transaction. · 2 Show the request. · *3 Wait for the Transmitter to show the data to sign.* · 4 Scan the data to sign. · 5 Sign the transaction. · 6 Show the signed transaction. · *7 Wait for the Transmitter to send the transaction and show the result.* · 8 Record the result. |
| | Transmitter, 5 | 1 Scan the request. · 2 Show the data to sign. · *3 Wait for the offline wallet to sign the transaction and show it.* · 4 Scan the signed transaction. · 5 Send the transaction. |
| The Transmitter starts (Transmitter-builds) | Transmitter, 5 | 1 Make the transaction. · 2 Show the unsigned transaction. · *3 Wait for the offline wallet to sign the transaction and show it.* · 4 Scan the signed transaction. · 5 Send the transaction. |
| | Offline, 5 | 1 Scan the unsigned transaction. · 2 Sign the transaction. · 3 Show the signed transaction. · *4 Wait for the Transmitter to send the transaction and show the result.* · 5 Record the result. |

- **When a list starts.** On the starting phone, its round starts with step 1 Done when the user
  leaves the review ("Show the request" on the offline review; making the
  unsigned transaction on the Transmitter). On the other phone, it starts after its first read
  whose checks pass (its step 1 Done). Before that, the normal tabbed screens
  show. The Transmitter's list ends at Send: its outcome replaces the list.
- **When a step is Done.** One current step per phone. Nothing advances by itself, and a
  list never runs ahead. An own step is Done after its own event on this phone: a review
  key, a read whose checks pass, a signature, a send, a result key, or "Back
  to the steps" from a page that shows a code (that "Show …" step only). A
  waiting step is Done after "Yes" on its question page. A read whose checks pass also
  completes every step before it, a waiting step included. A refusal moves
  nothing.
- **Leaving and coming back.** "Back to Wallet" leaves the round. The round stays on both
  phones while the Wallet is unlocked: when the user opens the round's tab again, it shows the
  progress page at the same step. The Transmitter keeps its round in memory
  only. A lock erases the round on both phones. The lock rules do not change.
- **Focus mode.** The progress page and every step page drop the nameplate, the wallet
  heading and the tab bar. They keep the app's header row with "Back to Wallet" in
  the same right-hand slot as "Wallets", then the shipped wallet card identity:
  the wallet name first, then one quiet row with the kind stamp, the Network, and
  "Real funds" on Mainnet.

### Progress page

Top to bottom: the validity window (Transmitter, story 19), the step table,
then "Change the transaction" (P-10) apart under the table. The offline wallet starts,
offline steps 2 to 4 only, before the data to sign is read. Nothing above the
table repeats the current step.

- **Step table.** `role="table"`, named by P-66 "Steps". One row per step,
  with the same four cells on every row: number, step words (`rowheader`),
  status ("Done", "Now", or an invisible empty cell on a later row, fixed
  3.5rem column), and action (a 16px column, empty on most rows). Each number
  cell carries "Step {n} of {total}." for screen readers. The current row has
  `aria-current="step"`. There are no column headers and no "Waiting" status.
- **Pressable rows.** No key sits inside a row. The press element is a button
  in the row-header cell, and its `::after` covers the whole row. The row takes the 2px ink focus ring
  through `:has(:focus-visible)`. The current row (own or waiting) has the `key`
  fill, its step words as the legend (semibold 1rem), the Now tag inverted, and a
  16px chevron in the action cell. An own current row opens its step page.
  A waiting current row opens its question page.
- **Show again.** An earlier Done row "Show …" stays pressable, with a quiet
  Done look, a 14px muted chevron and an underline, so the person can show the code again.
  It stays pressable until this phone's next read proves the other phone read the code, and
  on "Record the result." (nothing proves the Transmitter read the signed
  code). Make, Sign and Send rows are never pressable once Done.
- **Focus.** On arrival and after every move of Now, focus goes to the current row's
  button.

### Step pages

- **Own step.** The header has P-75 "Step {n} of {total}" as a small legend, then the step
  words as the page's one heading, which takes focus. Then the content: the QR hand-off
  plate, the scan plate (no title of its own here), the signing review, the
  Transmit step, or the result. Last comes P-76 "Back to the steps". No key repeats the
  header. On the Transmit, signing review and result pages, "Back to the steps"
  is not full width and sits apart under a hairline, so it is not a second key
  under the commit key.
- **Moving between pages.** A step that finishes on this phone (a code read, a signature, a
  send) returns to the progress page with that step Done. A camera read first
  stops the camera and shows P-65's "The app read the code." (`role="status"`),
  then the progress page opens. A page that shows a code never finishes by
  itself. A refusal stays on its step page with the scanner on, under the plate
  as the repo Alert (`role="alert"`).
- **Waiting step (question page).** The step header, then the one P-89 question for this step
  (semibold 1.0625rem, in a card plate), then P-90 "Yes" (filled) and "No"
  (outline), each at least 5.5rem wide. "Yes" marks the step Done and opens the
  progress page with the next own step Now. "No" opens the progress page with the
  step still Now. "Yes" is the person's word, not a proof: the next own step
  proves it (a read checks the code).
- **Money pages show everything.** The signing review shows Account, TransactionType,
  Destination, DestinationTag, Amount, Fee, Sequence and LastLedgerSequence.
  The Transmit page shows the P-25 checks with the full account, then the same fields, the full
  Transaction hash, and Send alone. Account and Destination are always full, in
  groups of four. DestinationTag always shows; with no tag its value is the shipped
  "None.". The full Transaction hash shows in eight groups of eight on both
  phones after signing: on the Kept plate, the signed page, the Transmit page and the outcome.
- **Outcome (Transmitter).** It replaces the list. The heading is the lamp plus the shipped word
  (Validated, "Result not read" with "Outcome unknown. …", or the fixed
  "Expired. Nothing was sent."), and it takes focus. The Amount is the readout. Then come
  Destination, DestinationTag, and the full hash as the explorer link (no link
  on Expired). The only way on is the bar's "Back to Wallet". There is no resend key.

### Last step: Record the result. (CAP-19)

- **The offline wallet starts (offline step 8).** The step header, then the Kept transaction
  plate: P-18 title, Amount, full Destination, DestinationTag, the full grouped hash,
  and the P-18 line. No keys sit on the plate. Then P-85, then the keys: P-84 "The
  transaction was sent" (filled), "Start the request again" (P-18, outline),
  and P-84 "The transaction was not sent" alone under a hairline, `danger`.
  Then "Back to the steps".
  - "Sent" erases the Build with no confirm, and New transaction opens empty.
  - "Not sent" asks P-61 first (Erase / Keep it, with the same summary above it). Erase
    ends the round the same way.
  - "Start the request again" erases nothing. It goes back to step 2 with a new request
    ID, and the retry checks (P-19 to P-22) apply.
- **The Transmitter starts (offline step 5).** The summary with the hash, P-85, then "The
  transaction was sent" (filled) and "The transaction was not sent" (outline).
  There is no P-18 plate, no P-61 and no retry key. Both keys end the round, and the Sign tab
  opens with its scanner ready.
- Nothing is logged for this step. The signing stays in "Signed by this
  wallet".
- The Kept transaction stays where it is today on New transaction while the Wallet is unlocked. In
  a round it shows only on the last step's page.

### Hand-off plate (CAP-20)

The request, Data to Sign, Unsigned and Signed plates. Order: title, Network
stamp row, the plate's lines (P-9, P-33, P-57, P-12), the QR / Text switch
(P-70, a two-tab `tablist` with arrow keys, QR code selected on arrival), then
the line for the selected view directly above its code (P-64 for an animated code, P-72
for the Text), then the QR or the raw text box, then Pause / Next frame, then the hash on the
Signed plate, then the Copy key. There is no scan count caption. On a round step page the
QR fills the plate width, square.

- **Raw text.** It is never the QR's `ur:` encoding. The QR keeps UR fountain codes.

  | Payload | Text |
  |---|---|
  | Request | readable JSON: transaction fields, request ID, Build hash, Account, Network |
  | Data to Sign | readable JSON: Sequence, Fee, ledger index, key state, request ID, Build hash, Network |
  | Unsigned | the transaction JSON plus `"xrplBench": { "network", "ledgerIndex" }` |
  | Signed | the transaction JSON with `SigningPubKey` and `TxnSignature`, plus `"xrplBench": { "network" }` |

  The box is one field per line, selectable, focusable and in the data face. It is exactly eleven lines
  tall and scrolls inside itself. Wrapped values take a hanging indent, and no line holds a lone comma.
  The receiving app reads `xrplBench` and removes it before any check, signing
  or encoding. It is never signed or sent. A wrong `network` in it is refused like
  a wrong envelope Network (P-17, P-55).
- **Copy.** P-71 "Copy the text" shows only in the Text view. It copies the whole text.
  P-71's line shows in `role="status"` and stays, and focus stays on Copy. On the Signed
  plate, P-24 also shows under it and stays.
- **Paste.** Every paste field accepts the raw text and checks it exactly like a scanned
  code (shape, Network, Account, fee cap, refusals P-16/P-17, P-26, P-36). A wrong
  kind gets P-36. After a refused paste the field is cleared, the camera key is
  primary again, and the refusal stays until the next read.

### No network in the text (CAP-21)

The Transmit paste field also accepts a hex `tx_blob` and Signed JSON with no
`xrplBench`. The offline paste field accepts Unsigned JSON with no `xrplBench`.
Neither form names a network, so the Wallet takes it as its own Network and says so
before Sign or Send. On the Transmitter, P-74 is a Caution alert (lit legend,
`role="status"`) above the P-25 checks, and the network check line is P-82 in place of
"Network: {Network}". P-25 stays on every path that names a network. On the
offline review, P-74 shows above the field list. Pasted Unsigned JSON with no
`ledgerIndex` shows the validity window as "valid until ledger {n}" with no duration. The Transmitter
turns pasted Signed JSON into the blob it sends; the hash shown is that blob's hash.
Known limit: a blob for another network can apply here if the same Account and
Sequence exist (`fact-check.md` case 1). The owner keeps hex paste
anyway (2026-11-15).

### Scan plate (CAP-22)

On a round step page and on the round's tabs (Transmit, offline Sign). It has the same QR
code / Text switch as the hand-off plate, with one view at a time.

- **QR code view.** The camera key is a 4rem square primary key with a 28px drawn
  camera (1.75 stroke, the shipped icon set). Its accessible name and tooltip are the
  approved "Scan {payload} with the camera". Below it is the viewfinder. With the camera on,
  "Stop the camera" is the outline sm key, and P-65 shows progress for an animated
  code.
- **Text view.** The paste field labelled P-91 "Paste the text of {payload}", then the shipped "Use
  the pasted text". Once text is pasted, "Use the pasted text" is filled and nothing else is.
- **Lines.** On Transmit before a scan, P-73 "Scan a code from the offline wallet.". On Transmit
  waiting for the signed code, P-73 "Scan the signed transaction from the offline wallet.". On offline Sign,
  P-73 "Scan the unsigned transaction from the Transmitter wallet." with P-3
  as the screen heading. On Data to Sign, P-11.
- The shipped "Or paste the text of {payload}" stays only where the switch is not
  used (none of the four round scanners once this story lands).
- Every key centres its legend on both axes.

### Validity window (CAP-23)

Transmitter only. On Transmitter-builds it shows from step 2. On Offline-builds it shows only after
the Transmitter read the signed transaction (its step 5 and the Transmit page). It is never shown on the
offline phone. It is a recessed strip with P-51 "Valid until ledger {n}", a bar
(`aria-hidden`), the lamp beside P-81, then P-80. Ledgers left = LastLedgerSequence −
last validated ledger, computed by one function in every place. The lamp is live while open and caution at
30 ledgers or fewer; the words do not change. A failed or stale read keeps P-51 and
drops the bar, P-80 and P-81. Send's guard does not relax. It is plain text, not a live
region, with one announcement when the lamp turns caution. On the Transmit page, the P-25
"Time limit" line is P-51.

## Browser check setup (every story)

1. Run `bun run dev` and open the URL it prints (normally `http://localhost:5173`).
   Open it in a **normal window** (the online phone) and in a **private window**
   (the offline phone). They do not share storage. The camera works on
   `localhost`. On another device's LAN address it does not work without HTTPS.
2. In the private window, create an **Offline** Testnet wallet and copy its
   address from Receive.
3. In the normal window, create an **Online** Testnet wallet and fund it with the
   faucet key. Send 20 XRP to the offline address, which activates it. Then use "Add a Transmitter
   wallet" for a Testnet Transmitter, and sync it to the offline address ("Sync
   to an address"). A synced Transmitter still answers requests, so one Transmitter
   serves both routes.
4. A code moves between windows by Text view → "Copy the text" → paste on the
   other window (from story 14 on). Before story 14, use the shipped paste of the
   `ur:` text.
5. Check widths 320px and 390px (DevTools device bar) and 1280px, in light and dark mode, and at
   320px with 200% text. There must be no side scroll and nothing cut off.
6. Finish with the four gates: `bun run lint`, `bun run build`, `bun run test`,
   `bun run check:contrast`.

## Story 14. Hand-off plates: QR code / Text switch, raw text, Copy

- **Screens.** Offline New transaction: the request plate and the Signed plate. Transmitter Transmit: the
  Data to Sign plate. Transmitter New transaction: the Unsigned plate. Every paste
  field that takes these payloads.
- **Strings.** P-70, P-71, P-72. P-24 under Copy on the Signed plate (reused). Existing
  plate lines P-9, P-12, P-33, P-57, P-64 unchanged.
- **Browser check.**
  1. In the private window, make a 1 XRP payment and press "Show the request". The plate
     shows "QR code" selected and a code. There is no Copy key.
  2. Press "Text". P-72 shows above a JSON box that holds the Network, the request ID
     and the amount, and no `ur:`. "Copy the text" shows.
  3. Press "Copy the text". "The app copied the text." shows and stays.
  4. In the normal window, open the Transmitter's Transmit, paste, and use the text. The request is
     answered as from a scan. Run the round to the signed plate.
  5. On the Signed plate, press "Text", then "Copy the text". P-24 shows under the key. The JSON
     has `TxnSignature` and `"xrplBench"`.
  6. Paste it on Transmit and Send. Validated. The hash matches the offline phone's hash.
  7. Paste the Data to Sign text into Transmit: P-36. The field is cleared.
  8. With the keyboard, Tab to the switch, then use the arrow keys to move between "QR code" and "Text".
  9. In the normal window, the Transmitter makes a 1 XRP payment in New transaction. On the
     Unsigned plate, press "Text": the JSON has `"xrplBench"` with `network` and
     `ledgerIndex`. Copy it and paste it on the private window's Sign tab. The review
     shows the time limit with its duration, as from a scan.

## Story 15. Pasted transaction with no network named

- **Screens.** The Transmitter's Transmit page (paste of a hex `tx_blob` or Signed JSON
  without `xrplBench`). The offline Sign review (paste of Unsigned JSON without
  `xrplBench`).
- **Strings.** P-74 (both forms), P-82. P-25 unchanged on every other path.
- **Browser check.**
  1. From story 14's Signed Text, delete the `xrplBench` field and paste the rest on
     Transmit. A Caution alert with P-74 "… The app sends it on Testnet." shows
     above the checks, and the network line reads "Network: Testnet, not checked".
  2. Sign a new round, save its Signed JSON without `xrplBench` as `signed.json`,
     and make the hex in the repo with
     `bun -e 'import {encode} from "xrpl"; console.log(encode(JSON.parse(await Bun.stdin.text())))' < signed.json`.
     Paste the hex. The same alert and line show. Send. Validated, and the hash on the
     Transmit page matches the offline phone's hash.
  3. Paste a normal Signed text (with `xrplBench`). There is no alert, and the line is "Network:
     Testnet".
  4. Paste Signed JSON whose `xrplBench.network` is `mainnet`. It is refused with the
     shipped Transmit words "The app did not send the transaction." and "This
     transaction is for Mainnet. This wallet sends on Testnet." Nothing is sent.
  5. In the private window's Sign tab, paste a Transmitter's Unsigned JSON without
     `xrplBench`. The offline P-74 "… The app signs it for Testnet." shows above the field list,
     and the time limit shows a ledger with no duration.

## Story 16. Round scan plate: switch and camera key

- **Screens.** Transmitter Transmit (idle and waiting for the signed code). Offline Sign. The offline
  Data to Sign scan. The Transmitter's signed-transaction scan.
- **Strings.** P-70, P-73 (three lines), P-91, P-11, P-3, and the shipped "Scan {payload} with
  the camera", "Stop the camera" and "Use the pasted text". P-65 progress.
- **Browser check.**
  1. Open Transmit. "QR code" is selected. One square key with a camera drawing shows, and no words on
     it. Hover over it: the tooltip reads "Scan a code with the camera" (the payload
     name). P-73 "Scan a code from the offline wallet." shows.
  2. Press the key and allow the camera. The viewfinder opens, and "Stop the camera" shows as a
     small outline key. Press it and the camera stops.
  3. With a phone, take a photo of the other window's request code (still, not
     animated), then hold the phone to the webcam. "The app read the code." shows,
     then the next screen opens. With no webcam, skip this step and say so in the report.
  4. Press "Text". The field label reads "Paste the text of a code" (no "Or"). Paste and
     "Use the pasted text" becomes the one filled key.
  5. Paste a wrong kind. The refusal shows under the plate, the field is cleared, and
     the "QR code" view's camera key is primary again.
  6. On offline Sign, P-3 is the heading and the line is "Scan the unsigned
     transaction from the Transmitter wallet."
  7. Turn on a screen reader (or use DevTools Accessibility). The camera key's name is the
     full sentence.

## Story 17. Round guide, the offline wallet starts

- **Screens.** The offline phone: progress page, step pages 1 to 8, the question pages for
  steps 3 and 7, and the last step page. The Transmitter: progress page, step pages 1 to 5,
  the question page for step 3, the Transmit page and the outcome. Focus mode
  on both.
- **Strings.** P-66, P-67, P-68 (this route's steps), P-75, P-76, P-77,
  P-37, P-57 (scan legends), P-83, P-84, P-85, P-87 (three), P-89 (three),
  P-90, P-10, P-18 (title, line, "Start the request again"), P-61, P-65, and the
  shipped "Back to Wallet" and "None.". "Scan 1 of 3" to "Scan 3 of 3" are gone.
- **Browser check.**
  1. In the private window, make a payment and press "Show the request". Focus mode starts:
     there is no tab bar, the wallet name shows first, and "Back to Wallet" sits top right. The step
     table shows 8 rows. Row 1 says "Done", and row 2 "Show the request." is filled with "Now"
     and a chevron. Rows 3 to 8 have no status. "Change the transaction" sits
     under the table.
  2. Press row 2. The step page reads "Step 2 of 8" and the heading "Show the
     request.", and the heading has focus. Press "Back to the steps". Row 2 is Done, and row 3 "Wait for
     the Transmitter to show the data to sign." is Now. Row 2 has a small chevron.
  3. Press row 3. The question page asks "Does the Transmitter show the data to
     sign?" Press "No": back, and row 3 is still Now. Press row 3, then "Yes". Row 4
     "Scan the data to sign." is Now.
  4. Press row 2 (Done). The request code shows again.
  5. In the normal window, paste the request on Transmit. The Transmitter's table shows 5 rows,
     with row 1 Done and row 2 "Show the data to sign." Now. Move the code, press "Back to the steps",
     then row 3 → "Yes".
  6. On the offline phone, row 4 → paste. "The app read the code." shows, then the
     progress page with row 5 Now. Row 2 is no longer pressable. Sign: the review
     lists all eight fields, with DestinationTag "None.". Row 6 → show the
     signed code, then Back. Row 7 is Now.
  7. On the Transmitter, row 4 → paste, then row 5 → the Transmit page → Send. The outcome
     replaces the table, with the full hash link and no "Back to the steps".
  8. On the offline phone, row 7 → "Yes". Row 8 "Record the result." opens the Kept
     plate (no keys on it), P-85, then the three keys. The hash matches the Transmitter's.
     Press "The transaction was sent": no question, and New transaction opens empty.
  9. Run a second round with a different amount (the same amount shows the Same Build
     notice, P-19) to step 8 and press "The transaction was not sent". The
     P-61 question shows. Press Erase. Run a third round and press "Start the request again": step 2 is Now with a
     new code.
  10. Mid-round, press "Back to Wallet", then open New transaction. The progress page shows
      at the same step. Lock, then unlock: the round is gone on that phone.
  11. Use only the keyboard on both phones. Each press moves focus to the new Now row. Check the widths in setup
      step 5.

## Story 18. Round guide, the Transmitter starts

- **Screens.** The Transmitter: progress page, step pages 1 to 5, the question page for step 3,
  the Transmit page and the outcome. The offline phone: the Sign tab, progress page, step pages 1 to 5,
  the question page for step 4, and the last step page without retry.
- **Strings.** As story 17 for this route's steps (P-68, P-77 "Show the
  unsigned transaction", P-87, P-89), P-33, P-73, P-83 to P-85, P-90.
  "Scan 1 of 2" and "Scan 2 of 2" are gone.
- **Browser check.**
  1. In the normal window, the synced Transmitter makes a 1 XRP payment. Its table shows 5
     rows, with row 1 Done and row 2 "Show the unsigned transaction." Now. Show it and press Back.
     Row 3 "Wait for the offline wallet to sign the transaction and show it." is Now.
  2. In the private window, paste it on Sign. The table shows 5 rows, with row 1 Done and row 2 "Sign the
     transaction." Now. Sign, then show the signed code, then Back. Row 4 is Now.
  3. On the Transmitter, row 3 → "Does the offline wallet show the signed
     transaction?" → "Yes". Row 4 → paste. Row 5 → Send. Validated.
  4. On the offline phone, row 4 → "Yes", then row 5. The page shows the summary with the hash, P-85, and two
     keys, with no "Start the request again". Press "The transaction was not sent": there is no
     question, and the Sign tab opens with its scanner ready.
  5. The signing is listed in "Signed".

## Story 19. Validity window on the Transmitter

- **Screens.** The Transmitter's progress page (Transmitter-builds from step 2; Offline-builds
  from step 5) and the Transmit page.
- **Strings.** P-51, P-80, P-81. P-25 unchanged except that its "Time limit" line is P-51.
- **Browser check.**
  1. Run story 18 to the Transmitter's step 2. A strip shows "Valid until ledger {n}", a
     bar, a lamp with "{k} ledgers until the time limit" and "Last validated ledger:
     {m}". {k} falls about every 4 seconds, and {n} − {m} = {k}.
  2. On story 17's route, there is no strip on the Transmitter before step 5, and none on the offline
     phone at any step.
  3. Wait until 30 ledgers or fewer are left: about 120 ledgers at about 4 seconds each,
     so roughly 8 minutes. The lamp turns caution, and the words stay the same.
  4. In DevTools, set the network to offline. Within a few seconds the strip keeps only
     "Valid until ledger {n}": no bar, no count and no "Last validated ledger". Set it
     online again and they come back.
  5. Let a signed transaction pass its time limit, then Send. The outcome is "Expired.
     Nothing was sent." (unchanged).
