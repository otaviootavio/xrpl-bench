---
name: XRPL Bench — Offline Signing, Experience Spine
status: final
updated: 2026-11-15
sources:
  - _bmad-output/specs/spec-offline-signing/SPEC.md               # the contract; CAP-n
  - _bmad-output/specs/spec-offline-signing/consequence-texts.md  # approved words, verbatim
  - _bmad-output/specs/spec-offline-signing/route-checks.md       # every refuse / warn / keep rule
  - _bmad-output/specs/spec-offline-signing/glossary.md
  - _bmad-output/specs/spec-offline-signing/stories.yaml
  - _bmad-output/planning-artifacts/prds/prd-offline-signing-2026-11-07/prd.md   # OS-FR-n, OS-UJ-n
  - .memlog.md                                                    # owner decisions for this spine
inherits:
  - DESIGN.md (this folder, the visual delta)
  - DESIGN.md (repo root)
  - _bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-10-19/EXPERIENCE.md   # chooser; its "Configure" screen is superseded by Local settings (Epic 23)
---

# Offline Signing — Experience Spine

> Delta spine. It describes only what the feature adds or changes. The rules
> are in the spec. This file says where each rule appears, in what order and
> with which words. OS-FR ids are the requirement references and CAP ids are
> the spec's. Marks: `[ASSUMPTION]` is a design guess to be confirmed. `P-n`
> is a proposed string that needs owner approval (§Voice and Tone).
> Mockups in `mockups/` illustrate this spine. The spine wins on conflict.

## Foundation

The foundation is the same as the inherited spine: a phone-first PWA (320px
floor), React 19, Tailwind v4, shadcn in the repo, no backend, and one location
scheme in `src/lib/route.ts`. What is new is that **one operator now holds two
devices**. One is an offline phone with an Offline Wallet. The other is an
online phone or computer with a Transmitter Wallet (OS-UJ-1). They talk only by
QR: one payload per hand-off, as one still code or an animated QR (OS-FR-24),
one transaction per round, no relay.

Binding rules, inherited and not restated: the CLAUDE.md non-negotiables,
`docs/decisions.md` §3/§4, the fee cap (§14), the `unknown` outcome (§16) and
FR-58/FR-59. Three rules shape this spine directly:

1. **An Offline Wallet issues no ledger read.** Nothing account-scoped that
   reads mounts for it. Every place an online screen shows a reading shows
   P-1 instead (OS-FR-13).
2. **A failed read is never empty, current or safe.** On a Transmitter, a
   failed read produces no Data to Sign (OS-FR-15). A failed key-state read
   is "Unknown" (OS-FR-21).
3. **Approved words are laid out, never reworded** (OS-FR-12). This spine
   names them by id (Text A–E, W1–W5, OS-FR-23, and the fixed strings in
   `consequence-texts.md`). Builds copy them from that file, character for
   character.

Vocabulary is the glossary's, with no synonyms: Online Wallet, Offline Wallet,
Transmitter Wallet, Sync to an address, Signs for, Was-online mark, Build, Same
Build, Data-to-Sign Request, Data to Sign, Unsigned Transaction, Signed
Transaction, Transmit step.

## Information Architecture

### Surfaces

| Surface | Reached from | Holds | OS-FR |
|---|---|---|---|
| **Chooser** (changed) | Launch; Wallets key | Cards for all three kinds; **Add wallet** and **Add a Transmitter wallet** (P-2) keys | OS-FR-1, OS-FR-3 |
| **Create/Import quiz, step 1** (changed) | Add wallet | Create or Import → **"Online wallet or offline wallet?"** with Text A/B (and Text E on Import + Offline) → Label → Network (→ Seed on Import) | OS-FR-2, OS-FR-7, OS-FR-8 |
| **Quiz walk** (changed) | Step 1 Next | Node (Online only), Seed Method (Online only: an Offline Wallet always uses a Stored Seed, OS-FR-8), Signature type, Open Check + auto-lock, Signing Check, **"This key signs for another account"** (optional), Review with the OS-FR-23 warning | OS-FR-2, OS-FR-20, OS-FR-23 |
| **Add Transmitter quiz** (new) | Add a Transmitter wallet | Label + Network → Node → Open Check + auto-lock → Address (optional, "Sync to an address") → Review | OS-FR-3, OS-FR-4 |
| **Offline Wallet: a signer** (its own type) | Open on an Offline card | **New transaction · Sign · Receive · Signed · Local settings** | OS-FR-1, OS-FR-13, OS-FR-21 |
| **Transmitter Wallet: a carrier** (its own type) | Open on a Transmitter card | Unsynced: **Transmit · Local settings**. Synced: **Transmit · Account · History · New transaction · Local settings** | OS-FR-1, OS-FR-3, OS-FR-4, OS-FR-17, OS-FR-22 |
| **New transaction** (new) | Offline Wallet; Synced Transmitter | First the type (Payment, Trust line, Regular Key, Master key; on a Transmitter every write the app can build), then that type's online fields and review | OS-FR-1, OS-FR-13, OS-FR-17, OS-FR-21 |
| **Online Wallet shell** | Unchanged | The six tabs of today | — |
| **Offline round screens** (new task screens) | Offline New transaction review; the Offline Sign screen (P-3) | Request QR + Data-to-Sign scan → signing review → signed QR + kept Build; retry screens | OS-FR-11, OS-FR-13–16, OS-FR-18 |
| **Transmit** (new) | Transmitter, first screen | One scan plate for both kinds of incoming QR: a Data-to-Sign Request (answered) or a Signed Transaction (transmitted) | OS-FR-9, OS-FR-15 |
| **Transmitter answer screen** (new) | Transmit, scanned request | Pre-flight results, key state + W4/W5 for a key change, Data to Sign QR | OS-FR-15, OS-FR-21 |
| **Transmit step screen** (new, shared) | Transmit, scanned signed QR; Online sign | Checks, optional "Show the signed transaction before sending" view, outcome | OS-FR-9, OS-FR-10 |
| **Unsigned Transaction screen** (new) | Synced Transmitter New transaction, on its review | Unsigned QR + signed-QR scan → Transmit step | OS-FR-17 |
| **Local settings** (changed, per kind) | Local settings tab | See next table | OS-FR-5–7, OS-FR-10, OS-FR-19, OS-FR-20 |
| **Change kind screens** (new task screens) | Local settings, "Wallet kind" plate | Text C + confirm; Text D + Node + irreversible confirm | OS-FR-5, OS-FR-6 |

### Screens by type (owner, 2026-11-07 and 2026-11-08)

→ `mockups/key-chooser-and-transmitter.html` (the spine wins on conflict)

Each kind is its own type of Wallet, with screens made for its job (PRD OS-FR-1).
An Offline Wallet is not an Online Wallet with parts removed. The screens use
the same function-selector primitive, but no type borrows another type's tab
and leaves out its reads.

| Type | Screens, in order (selector label → screen title) | What it is for |
|---|---|---|
| Online | Balances · Send · Receive · History · Tokens · Local settings | Unchanged. Key actions stay a Local settings plate. |
| Offline, **a signer** | New transaction → "New transaction" · Sign → P-3 · Receive → "Receive" · Signed → "Signed by this wallet" · Local settings | Every write is the same round: pick a type, fill its online fields with P-1 for every reading, review, then the request QR. Sign scans an Unsigned Transaction from the Transmitter. Receive shows only the address and its QR, with no read: a savings wallet must be able to show where to deposit. Signed is the signed list (P-49, P-56). No Balances or History. |
| Transmitter, unsynced, **a carrier** | Transmit · Local settings | Answers requests and transmits (OS-FR-4). There is no Account to show. |
| Transmitter, Synced | Transmit · Account · History · New transaction · Local settings | Account is one read-only screen: the balance readout, trust lines, key state (Regular Key, master key, signer list; P-29 on a failed read) and Delegates. New transaction Builds an Unsigned Transaction for any write the app can build. Nothing signs. |

On an Offline or Transmitter Wallet a Regular Key or master key change is a
type in New transaction, not a setting (PRD OS-FR-1). Only the Online Wallet
keeps its key actions as a Local settings plate, as today.

The selector primitive owns its layout at every width: six as three columns
below `sm` and six from `sm` up (today); five as three columns below `sm` and
five from `sm` up; two as two columns at every width. When a Transmitter is
Synced or unsynced, its screens change on the next render. If the selected one
disappears, focus moves to Transmit.

### Local settings plates, per kind (fixed order)

→ `mockups/key-local-settings.html` (the spine wins on conflict)

| Plate | Online | Offline | Transmitter | OS-FR |
|---|---|---|---|---|
| This wallet (address or P-5, Signature type, Seed Method) | ✓ | ✓ | ✓ address or P-5 only: no key rows | — |
| **Wallet kind** (kind stamp, Was-online stamp + P-4, change key) | ✓ "Change to an offline wallet"; `aria-disabled` with P-63 for a Passkey-Derived Seed Wallet (OS-FR-5, OS-FR-8) | ✓ "Change to an online wallet" | ✓ no change key: a Transmitter never changes kind (owner, 2026-11-08) | OS-FR-1, OS-FR-5–7 |
| **Synced address** ("Sync to an address", change, remove) | — | — | ✓ | OS-FR-4 |
| Name, Address Book | ✓ | ✓ | ✓ | — |
| Checks | ✓ | ✓ | ✓ (Open Check + auto-lock only) | OS-FR-3 |
| Seed | ✓ | ✓ | — | — |
| **Signs for** (address, change) | ✓ | ✓ | — | OS-FR-20 |
| **Keys** (Regular Key, master key) | ✓ replaces "Operating another account" | — (types in New transaction) | — (types in New transaction) | OS-FR-19, OS-FR-21 |
| Signed by this wallet | — | — (its own screen, Signed) | — | OS-FR-16 |
| Node | ✓ | — | ✓ | OS-FR-2, OS-FR-3 |
| **Before sending** ("Show the signed transaction before sending", switch, off) | ✓ | — | ✓ | OS-FR-10 |
| Remove this wallet | ✓ | ✓ | ✓ | — |

Removed from every kind: **Operating another account** and **Two-device
signing** (OS-FR-19, story 12). There is no migration. A Wallet that operates
another account today loses the plate, and nothing replaces it in place.

### Chooser card, per kind (OS-FR-1, OS-FR-20)

→ `mockups/key-chooser-and-transmitter.html` (the spine wins on conflict)

The head is unchanged: the name, then a lamp with "Open" or "Locked". The
Network row now starts with the kind stamp.

| Kind | Network row | Address row | Extra lines |
|---|---|---|---|
| Online | `[Online] MAINNET [Real funds]` | address link | "Signs for r…" when it differs from the key address |
| Offline | `[Offline] [Was online] MAINNET [Real funds]` | address link, the same as on every card (owner, 2026-11-08). The link does not work on a disconnected device, and that is accepted. | P-4 under the row when marked; "Signs for r…" when different |
| Transmitter | `[Transmitter] MAINNET [Real funds]` | Synced address link, or "Not synced" (P-5) | — |

A locked card still shows its name, kind and Network. The kind and Network are
record fields, not Account reads, so AD-26 holds (owner, 2026-11-08). The
2026-10-19 rule "a locked card shows its name only" was already relaxed for the
Network row in Epic 22. The kind joins that row.

## Voice and Tone

The voice is ASD-STE100, matching the approved texts: short sentences, one
instruction each, the ledger's own words (Sequence, LastLedgerSequence, Fee,
ledger index) without explanation. Each screen says what happened, what did not
happen and what the user can do. "The app did not send the transaction" and "The app did not sign the transaction"
are stated every time they are true.

### Approved strings: where each one goes

These are never retyped in a build. Each is imported from one module whose text
is copied from `consequence-texts.md`, and a test compares the two.

| Id | Surface, position | Acknowledge? |
|---|---|---|
| "Online wallet or offline wallet?" | Quiz step 1, the radio group legend, after Create or Import | — |
| Text A | Under the kind radios when Online is chosen | No |
| Text B | Under the kind radios when Offline is chosen. Six plain lines as a list, then each WARNING as its own caution Alert | **Yes**, one checkbox under the warning (P-6). Next stays `aria-disabled` with P-7 until it is checked |
| Text E | Quiz step 1 when Import + Offline are both chosen, above the Seed field | **Yes** (P-6) |
| OS-FR-23 | Review step, caution Alert above the final Create/Import key, for every kind that holds a Seed (Online and Offline, create and import) | No, it is shown before the Seed is saved |
| Text C | "Change to an offline wallet" screen, then its steps 1–3 again on the result | Confirm key only |
| Text D | "Change to an online wallet" screen | Irreversible-class confirm |
| W1 | Regular Key Build: the new key is not a Wallet on this device. Also offline signing review (Transmitter-builds) | No |
| W2 | Regular Key Build with a black-hole address; master key off when the Regular Key is a black-hole address | No |
| W3 | Offline signing review of a SetRegularKey this device did not build (Unsigned QR), directly **above** the New Regular Key row, because its words say "the key below" | No |
| W4 | Master key off. The "Test the Regular Key" key first, then the W4 sentence, on the device that Builds: the Online Keys plate, or the Master key type in New transaction on an Offline Wallet or a Synced Transmitter (there the test points elsewhere, P-50: neither can run it in place). The W4 sentence again on the Transmitter answer screen and on the offline signing review, above the typed confirm | No; the test is offered, never required |
| W5 | A Regular Key is set and the transaction replaces it. On an Online or Synced Transmitter Build (they read the key state), on the Transmitter answer screen, and on the offline signing review when the Data to Sign's key state says a Regular Key is set (display only). Never on the Offline Build, which cannot know the key state | No |
| "Was online" | Card stamp, Wallet kind plate stamp; always with P-4 | — |
| "You are signing for Mainnet" | Signing-network well, offline signing review, both routes | — |
| "Data to sign needed" | Title of the request QR plate | — |
| "Expired. Nothing was sent." | Transmit step outcome when the window has passed | — |
| "Send it to the ledger?" | Show-before-sending screen, the question above the two keys | — |
| "This is a new payment" | Retry case (a): the key that signs with the received, higher Sequence | — |
| "Change to an offline wallet" / "Change to an online wallet" | Wallet kind plate key, task screen title, confirm key | — |
| "Sync to an address" | Synced address plate key; Add Transmitter quiz step title | — |
| "This key signs for another account" | Quiz walk optional step title and its checkbox label; Signs for plate | — |
| "Test the Regular Key" | Master key off, before W4's sentence | — |

### Proposed strings (owner approval needed; ASD-STE100)

The spec leaves these to UX (`route-checks.md`, "Exact words are for UX"). They
are drafts until the owner approves them, and a build must not ship one
unapproved.

**Approved (owner, 2026-11-08):** every string P-1 to P-65 below, exactly as
written on that day. A build copies them unchanged. A later change to any of
them needs a new approval.

Rewritten on 2026-11-08 under the ASD-STE100 writing rules (owner): one
instruction in each sentence, active voice, no phrasal verbs, "approximately"
for quantities, and articles kept. Words already in an approved text (for
example "turn off the master key" and "sync") stay as the approved text has
them. These drafts follow the writing rules. A word-by-word check against the
ASD-STE100 dictionary is not done yet.

| Id | Where | Words |
|---|---|---|
| P-1 | Offline Wallet, every place an online screen shows a reading | "The Transmitter wallet gives this value." |
| P-2 | Chooser key | "Add a Transmitter wallet" |
| P-3 | Offline Sign screen title (selector label "Sign") | "Sign a transaction from your Transmitter wallet" |
| P-4 | Beside "Was online" | "The key of this wallet was on a device that connected to the internet." |
| P-5 | Transmitter card / This wallet plate, unsynced | "Not synced" |
| P-6 | Acknowledge checkbox under a warning | "I read this warning." |
| P-7 | Next blocked reason | "Read each warning. Then select the box below it." |
| P-8 | Same address as Offline and Transmitter, whichever comes second. Add Transmitter and Sync: first form. Create or import of an Offline Wallet, and "Change to an offline wallet": second form | "WARNING: An offline wallet on this device has this address. Thus the offline key is on a device that connects to the internet." / "WARNING: A Transmitter wallet on this device has this address. Thus the offline key is on a device that connects to the internet." |
| P-9 | Request QR plate line | "Scan this code with the Transmitter wallet on your online device." |
| P-10 | Request QR plate, change key, and its line | Key "Change the transaction". Line: "If you change the transaction, the app starts the request again." |
| P-11 | Data-to-Sign scan plate line | "Scan the data to sign from the Transmitter wallet." |
| P-12 | Signed QR plate lines (OS-FR-11) | "The app did not send this transaction. To send it, scan this code with the Transmitter wallet." / "This transaction is valid until ledger {n}. That is approximately {duration} after {time}." ({duration} is "10 minutes" on the Offline-builds route, and the envelope's window on the other) |
| P-13 | Signing review scale mark | "Time limit: approximately 10 minutes" (Offline-builds) / "Time limit: {n} ledgers" (Transmitter-builds) |
| P-14 | Highest-seen ledger warning | "The ledger index is lower than an index that this wallet received before." / "The ledger index is too high for the time since the last index." Then: "Make sure that the Transmitter wallet is correct before you sign." |
| P-15 | Window longer than usual (Transmitter-builds) | "This transaction is valid for more time than usual: {n} ledgers. During this time, a person who has the transaction can send it." |
| P-16 | Refusal heading on the offline device | "The app did not sign the transaction." followed by the reason, P-17 |
| P-17 | Refusal reasons, offline | Request ID or Build hash: "This data is for a different request." · Malformed: "This data has an incorrect value, or a value is missing." · Fee: "The fee is more than the fee limit." · Network: "This transaction is for {Network}. This wallet is for {Network}." · Account: "This transaction is for {address}. This wallet signs for {address}." · Unknown type or field: "The app cannot show {name} in words." · Pre-set signature: "This transaction has a signature already." · Partial payment: "This is a partial payment. The app does not sign partial payments." |
| P-18 | Kept transaction plate | Title "Kept transaction". Line "This device keeps the transaction until you record the result. A lock erases the transaction." Keys: "I know the result" · "Start the request again" · "Cancel this transaction" *(2026-11-15: "I know the result" and "Cancel this transaction" are superseded by drafts P-84 on the last step, pending owner approval; Open Question 24. Words unchanged here.)* |
| P-19 | Same Build notice at review | "You signed the same transaction before." + the earlier-signing record |
| P-20 | Retry case (a): higher Sequence received | "The ledger probably applied the earlier transaction. The ledger used its Sequence. Look at the history on the Transmitter wallet before you pay again." Keys: "Check first" · "This is a new payment" |
| P-21 | Retry case (b): window of the earlier one passed | "The ledger cannot apply the earlier transaction now. Only this transaction can apply." |
| P-22 | Retry case (c): earlier one still valid | "This transaction uses the Sequence of the earlier transaction. The ledger can apply only one of the two." (No "This is a new payment" here: owner 2026-11-08, a second identical payment waits until the first is applied or expired.) |
| P-23 | Transmit step, `tefPAST_SEQ` on a same-Sequence retry | Outcome legend "Probably sent before". Line "The ledger probably applied the earlier transaction. Look at the history before you pay again." Never "Failed". |
| P-24 | Show-before-sending, decline and copy warning (OS-FR-10) | "WARNING: This signed transaction is valid until ledger {n}. Until then, a person who has it can send it." Decline adds "The app did not send the transaction." |
| P-25 | Transmit step check list | "Signature: correct" · "Account: {address}, correct" · "Network: {Network}" · "Time limit: valid until ledger {n}" |
| P-26 | Transmit step refusals | "The app did not send the transaction." then: "The signature is not correct." · "This transaction is for {Network}. This wallet sends on {Network}." · "The account {address} signed this transaction. The correct account is {address}." · "This is a partial payment. The app does not send partial payments." (Expiry uses the fixed "Expired. Nothing was sent.") |
| P-27 | Transmit step, no expected Account (unsynced, not an answered request) | "Make sure that this is your account: {address}. When you select Send, you confirm the account." |
| P-28 | Transmitter answer screen, failed read | "The app cannot read the ledger. The app did not make data to sign." Key "Read again" |
| P-29 | Key state row, failed read | "Unknown. The app cannot read this value." |
| P-30 | Regular Key target is a Wallet here | "This key is the wallet {name} on this device." |
| P-31 | Ledger refusals in words (OS-FR-21), as the reason inside today's outcome | `temBAD_REGKEY` is a **failed** outcome, nothing applied: "The Regular Key cannot be the address of the account." · `tecNO_ALTERNATIVE_KEY` and `tecNEED_MASTER_KEY` are **claimed** outcomes (applied, fee taken, Sequence used), shown with today's claimed words ("The network fee was still charged."): "The ledger needs a Regular Key or a signer list first." · "Only the master key can turn off the master key." Never "Not sent." for a tec result |
| P-32 | Delegates plate | "WARNING: A delegate can send transactions for this account." Empty: "None." Failed read: P-29 |
| P-33 | Unsigned QR plate line (Transmitter-builds) | "Scan this code with the offline wallet. Then scan the signed code from the offline wallet." |
| P-34 | Offline refuse key, and its result | Key "Do not sign". Result: "The app did not sign the transaction." |
| P-35 | Change kind result, Offline → Online refused | "Another wallet on this device has this address on {Network}." |
| P-36 | Scan plate, wrong payload kind | "This code is a {kind}. This screen needs a {kind}." Transmit, Unsigned scanned: "Scan this code with the offline wallet. Do not scan it here." |
| P-37 | Offline review key | "Show the request" |
| P-38 | Synced Transmitter review key (Transmitter-builds) | "Make the unsigned transaction" |
| P-39 | Typed confirm, Change to an online wallet (Mainnet) | Type “change to online” to confirm (same pattern as today's “turn off”) |
| P-40 | Signs-for step, under the address | "This key must be the Regular Key of that account." |
| P-41 | Add Transmitter, Sync step | "You can do this step later in Local settings." Key "Skip this step" |
| P-42 | Transmit, scanner line | "Scan a code from your offline wallet. The code can be a request for data to sign or a signed transaction." |
| P-43 | Change to offline, result | "This wallet is now an offline wallet. The app removed the node setting. The network is {Network}." |
| P-44 | Before sending plate, description | "This setting is off by default. When it is on, the app shows the hash, the fields and a copy button. Then the app asks before it sends." |
| P-45 | Offline Receive key | "Copy the address" |
| P-46 | Synced address plate key | "Remove the address" |
| P-47 | Online Keys plate keys, and the Regular Key / Master key types in New transaction | "Set a Regular Key" · "Remove the Regular Key" · "Turn off the master key" (existing words) · "Turn on the master key" |
| P-48 | Transmitter This wallet plate, and its New transaction key types | "This wallet has no key. It cannot sign." · "When you change a key here, the app makes an unsigned transaction for the offline wallet." |
| P-49 | Signed by this wallet plate line | "The app does not keep signed transactions. This list has no secret." |
| P-50 | Test the Regular Key, on an Offline Wallet | "The test is optional. If the Regular Key is a wallet on this device, do the test with that wallet. If not, do the test in the wallet that has the key." |
| P-51 | Signing-network well, scale mark | "Valid until ledger {n}" |
| P-52 | Earlier-signing record and field-list terms | "Sequence" · "Transaction hash" · "Valid until ledger" · "Signed at" (field names in the ledger's words: "LastLedgerSequence", "Fee" and the others stay as the ledger names them) |
| P-53 | Risky fields on the offline signing review (route-checks.md), one caution each under its row | `SendMax`: "Not more than {amount} can leave your account. This is more than the amount above." · `Paths`: "The ledger can send this payment through other currencies. Thus the amount that leaves your account can change." · `DeliverMin`: "The destination can receive less than the amount above. The minimum is {amount}." · Memos: "This transaction has a memo. All persons can read the memo on the ledger: {memo text}." · `Delegate`: "A delegate sends this transaction for the account {address}." · `TicketSequence`: "This transaction uses a Ticket, not a Sequence. It can stay valid for a longer time." · A flag that cannot be undone: "{flag in words}. You cannot undo this." (for example "No freeze. You cannot undo this.") |
| P-54 | After a Regular Key change built in this app is validated (OS-FR-20) | Key is a Wallet here: "Set the wallet {name} to sign for this account?" Keys "Set it" · "Not now". Key elsewhere: "In the wallet that has this key, set the key to sign for this account." |
| P-55 | Transmitter answer refusals | Network: "The app did not answer. This request is for {Network}. This wallet is for {Network}." · Synced to another address: "The app did not answer. This request is for {address}. This wallet is synced to {address}." |
| P-56 | Offline empty and read states | Offline Trust line type, in the place of the current trust lines: P-1. Signed by this wallet, empty: "This wallet did not sign a transaction yet." |
| P-57 | Mock and screen lines not listed above | "Scan this code with the offline wallet." (Data to Sign plate) · "Checked on {Network}" and the results "found", "supplied", "sufficient", "less than the fee limit" · "Scan the data to sign" / "Scan the signed transaction" (scan plate titles) · "Scan {payload} with the camera" / "Stop the camera" (today's scanner words) · "Scan an address with the camera" |
| P-58 | Before an auto-lock during a round | "This wallet locks in 1 minute. A lock erases the kept transaction." Key "Keep it unlocked" |
| P-59 | QR plate key, and the camera status | Key "Make the code larger" (the code fills the screen; "Back" returns). Status on a read: "The app read the code." |
| P-60 | Kind radio changed after warnings were ticked | Status: "The text below changed. Select the box below each warning again." |
| P-61 | Confirm before the kept transaction is erased | "Erase the kept transaction? The signed transaction is valid until ledger {n}." Keys "Erase" · "Keep it" |
| P-63 | "Change to an offline wallet" reason, Passkey-Derived Seed Wallet | "This wallet uses a Passkey-Derived Seed. The passkey syncs to the cloud. Thus this wallet cannot be an offline wallet." |
| P-64 | Animated QR keys and caption | Keys "Pause" · "Continue" · "Next frame". Caption: "This code has more than one frame. Keep the camera on the code until the other device reads all of it." |
| P-65 | Scan plate progress, animated QR | "The app read {n} percent of the code." When complete: "The app read the code." |
| P-62 | Selector labels and screen titles | Offline: "New transaction", "Sign", "Receive", "Signed" (title "Signed by this wallet"). Transmitter: "Transmit", "Account", "History", "New transaction". Type list: "Payment", "Trust line", "Regular Key", "Master key", and on a Transmitter "Other transactions" (opens every other write the app can build) |

## Component Patterns

Behavioural. The visual specs are in `DESIGN.md`.

| Component | Use | Behaviour |
|---|---|---|
| **Kind radios** | Quiz step 1 | Native radio group, legend "Online wallet or offline wallet?". **No default**: neither is checked on arrival, so the consequences are read before a choice. Choosing one shows its text in place below the group. Switching resets that text's acknowledgements. Network locks after step 1, as today. |
| **Consequence block** | Texts A–E | Plain lines are a list. Each WARNING is a caution Alert. Where acknowledgement is required, a checkbox (P-6) follows each warning Alert and the step's forward key is `aria-disabled` with P-7 in visible text until every box is ticked. Nothing is collapsed or behind a "more" key. |
| **QR hand-off plate** | Request, Data to Sign, Unsigned, Signed | Shows one payload, as a UR with fountain codes (OS-FR-24): one still code when it fits, else an animated QR that loops at not more than three frames each second, with **Pause** and **Next frame** keys (P-64). Under reduced motion it starts paused and the user steps with Next frame. It names the payload in its title and the Network in its second row. *Changed 2026-11-15:* no scan count; the **Round guide** above the plate says which step this is and which device to use. Under the Network row, a **QR / Text switch** (P-70) and a **Copy** key (P-71) on both views (see §Round guide). *Changed 2026-11-16 (owner): instruction before the code.* Order: title, Network row, the plate's lines (P-9, P-33, P-57, P-12), the switch, the view's own line (P-64 or P-72) directly above the code, the code, then Copy. Re-rendering for a changed payload replaces the image. A stale code is never shown under a new title (today's `QrCode` already guarantees this). No auto-advance on a timer: "Back to the steps" from the plate is the user's explicit advance (§Round guide, "Each phone has its own list"). |
| **Scan plate** | Every receive | Camera key plus paste field (today's `QrScanner`). The paste field accepts raw data, in every scan flow: the JSON that the other plate's Copy gives (see §Round guide, "Raw text"). A pasted transaction that names no network is taken as this Wallet's Network, with P-74 (a Caution alert) before Sign or Send. For an animated QR it keeps reading and shows its progress (P-65, `role="status"` at each quarter, not each frame). It accepts the payload only when it is complete and its checksum is correct, and every check runs on the whole payload. It accepts only the payload kinds this screen expects. Any other kind is answered with "This is a {kind}. This screen needs a {kind}." `[ASSUMPTION P-36]`, and the scanner stays ready. |
| **Round guide** (2026-11-15, drafts) | The round's progress page, both routes, both devices | See §Round guide, "Each phone has its own list" (owner 2026-11-15). Each phone shows its own numbered list in its own words: its own steps (make, show a code, scan a code, sign, send, record the result) and waiting steps (P-87) for what the other phone must do. Done steps say P-67 "Done", the current one P-67 "Now". The current row is expanded in place and holds the page's one filled key: on an own step the key is the row's label (it opens the step page); on a waiting step the words come first, then the key the person presses when the other phone has done its part (P-88), which marks it Done and unlocks this phone's next step. The outline "Show …" key sits under it when there is one. Nothing above the list repeats the current step. A list never runs ahead: a step is Done only after its event on that phone (its action, a read with passing checks, or the press); a read also completes every earlier step. Each own step has its own page with a short header (P-75) and "Back to the steps" (P-76); a waiting step has none. *Changed 2026-11-16 (owner):* the list is a **step table**: number, step words, status (Done / Now / blank), action; only the current row has keys; an own step's filled key is its step cell (the words once); a waiting step's P-88 key is in its action cell. See §Round guide, "The current row and its keys". |
| **QR / Text switch and Copy** (2026-11-15, drafts) | Every QR hand-off plate (request, Data to Sign, Unsigned, Signed) | A two-tab switch (P-70), QR code first and selected on arrival. Text shows the payload as **raw data, never the QR's `ur:` encoding** (owner 2026-11-15): the transaction JSON for an Unsigned or Signed Transaction, readable JSON for a request or a Data to Sign. It is what every paste field accepts. Copy (P-71) copies that text on both views; P-71's line shows in `role="status"` and stays. On the Signed plate, Copy also shows P-24 (approved, reused) as a caution under it, and it stays (owner 2026-11-15). |
| **Transmit scanner** | Transmitter | One scanner. A Data-to-Sign Request opens the answer screen. A Signed Transaction opens the Transmit step. An Unsigned Transaction gets "Scan this with the offline wallet, not here." |
| **Read-placeholder** | Offline New transaction forms | In the exact slot of the online reading: legend unchanged, value replaced by P-1 in body text. Never "0", "—", a skeleton, or a cached figure. |
| **Signing review** | Offline, both routes, before the Signing Check | The fixed string "You are signing for {Network}" is the screen's heading (`h2`, one text node, set in the well) and takes focus on arrival. Then the field list of the **complete** transaction (Account, which is the Signs-for Account, then the signing key, type, Destination, tag, Amount, Fee, Sequence, LastLedgerSequence, flags in words), then warnings, then keys **Sign** (default) and **Do not sign** (P-34). For a master key off or a Change to an online wallet, the typed phrase sits above Sign. Sign starts the Wallet's Signing Check. |
| **Kind stamp, Was-online stamp** | Card, Local settings heading, Wallet kind plate | Static text, no interaction. The Was-online stamp is always followed by P-4. |
| **Signing-network well** | Signing review | Not a control. Holds the screen's heading (above). |
| **Transaction field list** | Signing review, Transmit step, show-before-sending | One row per field and flag, in words. `SendMax` reads "At most {amount} can leave your account". A risky row (route-checks.md list) carries its caution Alert directly under it, in the words of P-53. A refused field ends the list with the P-16/P-17 refusal, and the Sign key is not rendered, because there is nothing left to sign. |
| **Kept transaction plate** | Offline, after signing | P-18 title and line. It stays on New transaction while the Wallet is unlocked, and New transaction opens on it until the result is recorded. *Changed 2026-11-15 (owner, drafts):* on the progress page it shows the summary and the line with **no keys**; its keys move to the last step's page, "Record the result." (the offline phone's last step), where "The transaction was sent" erases the Build at once, "The transaction was not sent" asks first (P-61), and "Start the request again" (approved, unchanged) re-opens the request QR with a new request ID, using the same Build. P-18's "I know the result" and "Cancel this transaction" are superseded there, pending owner approval (§Round guide, "The last step"). |
| **Earlier-signing record** | Retry, Signed-by-this-wallet plate | Read-only. Holds no blob and no key. Survives a lock. |
| **Irreversible confirm** | Change to an online wallet; master key off | Today's master-key pattern: typed phrase on Mainnet (held key until typed), then the Signing Check. |
| **Commit key** | Transmit step only | See §State Patterns, "Transmit step". At most one per screen. |

## State Patterns

### Offline round (Offline-builds route), one device's view

→ `mockups/key-route-offline-builds.html` (the spine wins on conflict)

| State | Offline screen | Leaves when |
|---|---|---|
| Building | New transaction: the type, then its form with read-placeholders | Review |
| Reviewed | Online-style review plate, any Same Build notice (P-19), key "Show the request" `[ASSUMPTION P-37]` | Show the request |
| **Request shown** | Progress page at offline step 2: "Show the request" (the filled key of the current row); the request QR plate ("Data to sign needed", P-9, P-10) is its step page. After "Back to the steps": step 3 Now, the waiting row "Wait for the Transmitter to show the data to sign." pressed as "The Transmitter shows the data to sign", and the Done row "Show the request." pressable; after that press, step 4 Now, the row "Scan the data to sign" (P-11 on its step page), the Done row "Show the request." still pressable. The Build fields are read-only. | Data to Sign scanned; Change the transaction (back to Building with a new request ID) |
| Data refused | Refusal Alert (P-16/P-17) under the scan plate. The request QR stays. | Another scan |
| **Signing review** | Signing-network well, complete field list, P-13, P-14 when tripped, W1–W5 when they apply | Sign → Signing Check; Do not sign → Request shown |
| **Signed** | Progress page at offline step 6: "Show the signed transaction" filled. After "Back to the steps": step 7 Now, the waiting row "Wait for the Transmitter to send the transaction and show the result." with "The Transmitter shows the result" filled; after that press, step 8 Now, "Record the result." (P-83) filled; "Show the signed transaction" is the outline key on both. No Send key anywhere. | "Record the result." → Result |
| **Result** (2026-11-15, drafts) | Offline step 8 page: the Kept transaction plate, P-85, then "The transaction was sent" · "Start the request again" · "The transaction was not sent" (P-84). Nothing is logged. | Sent → Building (empty); Not sent → P-61 → Building (empty); Start the request again → Request shown |
| Locked at any point | The kept Build and request ID are erased. On the next unlock the tab opens empty. The signed list stays. | — |

### Retry (OS-FR-16)

→ `mockups/key-retry.html` (the spine wins on conflict)

A Same Build is detected at **Reviewed**, by content hash, including after a
lock. The review shows P-19 and the record. When the Data to Sign arrives, one
of three things happens:

| Received vs earlier | Screen | Keys |
|---|---|---|
| (a) Sequence higher | Caution Alert P-20 + record; signs nothing yet | "Check first" (back to Request shown) · "This is a new payment" (to the signing review, received Sequence) |
| (b) Same Sequence, index past earlier LastLedgerSequence | Signing review with notice P-21 | Sign · Do not sign |
| (c) Same Sequence, index not past | Signing review with notice P-22. The earlier Sequence is used. | Sign · Do not sign |

In (c), "This is a new payment" is **not offered** (owner, 2026-11-08). The received Sequence is the
earlier one, so a second Sequence is not available until the first resolves.
The owner confirmed this reading on 2026-11-08: the round is slow, and waiting
is accepted.

### Transmitter answer (OS-FR-15)

| State | Screen |
|---|---|
| Reading | Plate "Checking {address} on {Network}" with today's reading treatment |
| Read failed | P-28. No QR. "Read again" |
| A check refuses | The online Send words for that check (destination, tag required, reserve, spendable, trust line, frozen line, fee cap). No QR |
| Key change | Key state plate: Regular Key, Master key (On / Off / P-29), Signer list. W5 if a Regular Key is set; W4 with "Test the Regular Key" if the request turns the master key off. Then the QR |
| Answered | Check results as a list (each "passed" in words), then the progress page at Transmitter step 2: "Show the data to sign" filled; the Data to Sign QR plate (Network row) is its step page. After "Back to the steps": step 3 Now, the waiting row "Wait for the offline wallet to sign the transaction and show it." with "The offline wallet shows the signed transaction" filled and "Show the data to sign" outline; after that press, step 4 Now, "Scan the signed transaction" filled (§Round guide, "Each phone has its own list") |
| Wrong Network, or Synced to another address | P-55. No QR |

### Transmitter-builds round (OS-UJ-2), both devices

→ `mockups/key-route-transmitter-builds.html` (the spine wins on conflict)

| State | Synced Transmitter | Offline Wallet |
|---|---|---|
| Building | New transaction: the type, then its online form with live reads. Review key P-38 | Sign screen (P-3), scanner ready |
| Unsigned shown | Progress page at Transmitter step 2: the row "Show the unsigned transaction"; the Unsigned QR plate (P-33) is its step page. After "Back to the steps": step 3 Now, the waiting row, pressed as "The offline wallet shows the signed transaction", and the Done row "Show the unsigned transaction." pressable; after that press, step 4 Now, the row "Scan the signed transaction" | Scans. A wrong kind gets P-36 |
| Refused on the offline side | Still waiting | P-16/P-17 under the scanner, nothing signed, scanner ready |
| Signing review | Waiting | As the Offline-builds review, plus P-13 in ledgers, P-15 when longer than usual, P-53 under risky rows, W1/W3 where they apply |
| Do not sign | Waiting; the user goes back on this device by hand | P-34, back to the Sign screen |
| Signed | Scans → Transmit step (checks, fields, Send) | Offline step 3, "Show the signed transaction"; after "Back to the steps", step 4 Now, the waiting row with "The Transmitter shows the result"; after that press, step 5 Now with "Record the result." (P-83). The signing joins "Signed by this wallet", and Same Build detection applies on later Builds of this Wallet. No kept Build: the Build is the Transmitter's |
| Result (2026-11-15, drafts) | Outcome (it replaces the Transmitter's list) | Offline step 5 page: summary, P-85, "The transaction was sent" · "The transaction was not sent" (P-84). Either ends the round: the Sign scanner is ready again. Nothing is logged |
| Window passed | "Expired. Nothing was sent." The Unsigned plate offers to make it again with new values | — |
| Transmitter locked, or Sync removed, mid-round | The Unsigned Transaction is dropped. A signed QR scanned later still enters the Transmit step; with no Sync and no answered request, the expected Account is confirmed on screen (P-27) | — |
| Offline locked mid-round | — | Nothing is kept. The Unsigned QR can be scanned again after unlock |

### Transmit step (every kind, OS-FR-9, OS-FR-10)

→ `mockups/key-transmit-show-before-sending.html` (the spine wins on conflict)

| Situation | What the user does | Commit key |
|---|---|---|
| Online Wallet, setting off | Today's Send dialog, then sign and submit | Today's dialog confirm (unchanged) |
| Online Wallet, setting on | Today's dialog **with a default key** ("Sign"), then the show-before-sending screen | "Send" under "Send it to the ledger?" |
| Transmitter, scanned signed QR, setting off | Scan → checks (P-25) → the transaction's fields → **Send**. Every round: the scan never sends by itself (owner, 2026-11-07; keeps the confirm online Send has, OS-SM-C1) | "Send" |
| Transmitter, setting on | Scan → checks → show-before-sending screen | "Send" under "Send it to the ledger?" |
| Transmitter, no expected Account (unsynced, not an answered request) | Scan → checks → P-27 above the fields | "Send", which also confirms the Account |

Show-before-sending screen: hash (data face, full), decoded field list, a
**Copy** key (copying shows P-24 inline and keeps it on screen), then "Send it
to the ledger?" with **Send** (commit) and **Do not send** (outline). Do not
send shows P-24 plus its decline line, and the blob is dropped from memory.

Outcomes: validated, claimed, failed and unknown, worded as today. Expired is
"Expired. Nothing was sent." `tefPAST_SEQ` on a same-Sequence retry is P-23
(legend "Probably sent before", caution tone), never "Failed". A refusal is
P-26 under its heading line. A possibly-applied transaction is never offered a
resend key.

## Round guide (owner feedback 2026-11-15, drafts)

→ `mockups/key-round-offline-starts.html`, `mockups/key-round-transmitter-starts.html`, index and draft list `mockups/key-round-guide.html` (the spine wins on conflict)

Testing PR #66, the owner found that "Scan 1 of 3" did not say what to do or
on which phone, and there was no way to copy or read the raw transaction. Four
decisions (memlog, 2026-11-15): a step guide that names the device on every
step; a QR / Text switch and Copy on every hand-off plate; the same on the
Signed plate with P-24; drafts first, approval after.

**Two kinds of page** (owner 2026-11-15). The round is split so the code is
never pushed below the fold:

- **Progress page.** The round's main page, in the tab where the round runs
  (New transaction on the Offline Wallet; Transmit or New transaction on the
  Transmitter). *Changed 2026-11-15 (owner, per-phone lists and point a: the
  step's words and its key sat together at the top and repeated each other).*
  Order → the **validity window** (on the Transmitter, when it knows the
  window, see below) → **this phone's own list** (always every step of this
  phone's list), with the **current row as the call to action**: on an own
  step the whole row is pressed (the words once); on a waiting step the row
  is pressed with its own words (P-87) and opens its question page (Yes /
  No); an earlier "Show …" step is pressed on its own Done row
  (see "The current row and its keys") →
  the round-level keys apart (P-10 "Change the transaction"). Nothing above
  the list repeats the current step: no key, no hand-over line.
- **Step page.** One page for each step of this phone. *Changed 2026-11-16
  (owner: a waiting step is "first the call to action, then the user clicks,
  then the yes or no question, that marks this as closed"):* a waiting step
  has a step page too, with the step header and one question (P-88 as a
  question: "Does the Transmitter show the data to sign?" · "Does the offline
  wallet show the signed transaction?" · "Does the Transmitter show the
  result?"), then "Yes" (filled) and "No" (outline). Yes marks the step Done
  and opens the progress page with this phone's next own step Now; No opens
  the progress page with the step still Now. All three questions, "Yes" and
  "No" are drafts, not approved. For an own step: Order: the step header
  (P-75 "Step {n} of {total}" as the small legend, then this phone's step
  words as the page's one heading, which takes focus) → the content: the QR
  hand-off plate (title, Network row, switch, QR or Text, Copy, its approved
  lines) **or** the scan plate (with no title of its own on a step page: the
  header is the title; tab screens keep it) **or** the signing review **or**
  the Transmit step **or** the result → "Back to the steps" (P-76). No key on
  the page repeats the header. *Withdrawn 2026-11-15:* the Both header (this
  phone's part of a shared step) and the device-first header.
- **Focus mode** (owner 2026-11-15), on **both** the Offline Wallet and the
  Transmitter. The wallet's top area (nameplate, wallet heading, tab bar)
  takes too much height during a round. So the progress page and every step
  page keep only the app's own header row and one identity line: the
  nameplate on the left and "Back to Wallet" in the same right-hand slot as
  "Wallets" (layout pass 2026-11-15, so the exit key never moves between
  screens), then the identity line: the kind stamp (first), the wallet name,
  the Network and "Real funds" on Mainnet. No wallet heading block, no tab bar.
  *Changed 2026-11-16 (owner: the one-line identity "is just ugly"):* the
  identity is the shipped wallet card's: the wallet name first, as the main
  text, then one quiet row with the kind stamp, the Network and "Real funds"
  on Mainnet.
  Network stays on every route screen.
- **Progress and step content stay separated** (owner 2026-11-15, correcting an
  earlier reading that hid the list). The progress page always shows **all the steps**
  and this phone's keys (filled key, then the outline "Show …" key when there is one), on both phones and
  at every step, including after signing. Everything specific to one step (the Kept
  transaction summary with amount, destination, tag and hash; the last step's result keys;
  the P-61 confirm) lives **only on that step's page** in focus mode. The Kept
  transaction is shown on the offline phone's last step page, not on the progress page.
- **Leaving and coming back.** "Back to Wallet" leaves the round view and **keeps the
  round on both phones** while the Wallet is unlocked: opening the tab where
  the round runs (New transaction or Sign on the Offline Wallet; Transmit or
  New transaction on the Transmitter) shows its progress page again, at the
  same step. The Offline Wallet keeps its Kept transaction as today. The
  Transmitter keeps the round in memory only (the step, the code it shows, a
  signed transaction scanned but not yet sent); nothing is written to storage.
  A lock erases the round on either phone, as today. The lock rules are
  unchanged. On a step page, "Back to the steps" (bottom) returns to the progress page; "Back to
  Wallet" (top) leaves the round.
- **When a round starts.** The offline wallet: after its review ("Show the
  request" key on the review moves into the round). The Transmitter: after it
  makes the unsigned transaction, or after its Transmit scanner reads a
  request. The offline wallet as the second phone: after its Sign scanner
  reads an unsigned transaction. Before that, the normal tabbed screens show.
- **Money pages show everything** (2026-11-15, critique P0). The signing
  review lists Account, TransactionType, Destination, DestinationTag, Amount, Fee, Sequence
  and LastLedgerSequence; Account and Destination are full addresses, never
  shortened. The Transmit step page shows, in this order: P-74 (pasted hex or
  JSON without `xrplBench` only), the P-25 check lines with the full account,
  then TransactionType, Destination (full), DestinationTag, Amount, Fee, Sequence,
  LastLedgerSequence and the full Transaction hash, then the orange **Send**
  alone. After a pasted hex blob (or JSON without `xrplBench`), P-74 is a
  Caution alert above the checks and the P-25 network line is replaced by
  P-82 "Network: {Network}, not checked" (critique 4 P1, 2026-11-15): the
  Network is assumed, and nothing checked it. "Back to the steps" is set apart
  below the plate so it is not a second key under Send. Both flows show the
  Transmit step page (the Transmitter-starts storyboard had skipped it). In
  the mocks one LastLedgerSequence holds per flow on the review, the well
  (P-51) and the Transmit page: 91204377 on both flows (the window is 150
  ledgers on both routes, owner 2026-11-15). No new string. *2026-11-15, critique P1-3:* every
  view of a flow names the same transaction: the request, Data to Sign and
  Unsigned/Signed Text views, P-12, P-24 under Copy, P-13, P-51, the Transmit
  page and the outcome's short hash. The Transmitter read ledger 91204227 at
  14:02; LastLedgerSequence = 91204227 + 150 on both flows (about the
  approved "10 minutes"). Sequence
  4127, Fee 12 drops and the full TxnSignature agree in every view, and the
  pasted hex is the offline-starts transaction. P-12's {duration} is "10
  minutes" on both routes (Open Question 15, resolved). P-13 keeps each
  route's approved form: "Time limit: approximately 10 minutes"
  (Offline-builds), "Time limit: 150 ledgers" (Transmitter-builds). P-15
  ("longer than usual") does not show on a normal round.
- **DestinationTag, always** (2026-11-15, critique 3 P1). The signing
  review, the Transmit step page (from a code or a pasted hex blob), the
  offline Kept transaction plate and the P-61 confirm always show a
  DestinationTag row under Destination (the ledger field name). With no tag
  it says "None." (the shipped Transmitter word, `transmitter-words.ts`
  NONE), so a missing tag is shown, not hidden. The mocks' payment has no
  tag; the Transmitter-starts page adds one tagged example (a review and the
  unsigned Text view with the same `DestinationTag`), separate from the main
  transaction so its hex and hash stay true. No new string.
- **The hash on both phones** (owner 2026-11-15). After signing, the offline
  phone shows the full Transaction hash (P-52 term): on the Kept
  transaction plate (offline starts) and on its Signed transaction step page
  (both flows; on the Transmitter-starts flow also in "Signed by this
  wallet"). Everywhere it shows (Transmit page, outcome, kept plate, signed
  page, Signed record) it is the same value in the same eight groups of
  eight, so the user can match the offline phone to the Transmitter's
  outcome group by group. No new string.
- **The validity window during the round** (owner priority 1, critique 2,
  2026-11-15; OS-FR-11, OS-FR-16). The Transmitter is online and reads the
  validated ledger, so it shows how much of the window is left. The offline
  phone cannot know the current ledger: it never shows a count, a bar or a
  "left" figure, only P-13 and P-51 on the signing review, and P-12 / P-24 on
  the signed plate.
  - *Where.* On the Transmitter's progress page, between the keys and the
    guide, and on the Transmit step page under the P-25 "Time limit" check.
    Transmitter-builds: from step 2 on, because the Transmitter wrote the
    LastLedgerSequence. Offline-builds: only after the Transmitter read the
    signed transaction (its step 5, "Send the transaction.", and the Transmit page). Before that it has only
    the ledger index it sent; a LastLedgerSequence derived from it plus a
    constant is a figure the device has not read (two builds may differ), so
    it is not shown.
  - *What.* P-51 "Valid until ledger {n}" (approved, reused in a new place)
    as the first line on the progress page; on the Transmit page the P-25
    line is that line. Then a bar (decorative, `aria-hidden`), then the lamp
    beside P-81 "{n} ledgers until the time limit", then P-80 "Last validated
    ledger: {n}". Ledgers left = LastLedgerSequence − last validated ledger,
    one function for every place.
  - *States.* Live lamp while the window is open. At 30 ledgers or fewer
    (about 2 minutes, `[ASSUMPTION]`) the lamp turns caution; the words and
    the number do not change, so colour never carries the state alone. Send
    is unchanged in every state: the ledger refuses an expired transaction
    and the outcome says "Expired. Nothing was sent.". Past the time limit
    the outcome replaces the page, as today.
  - *A failed or stale ledger read.* The strip keeps P-51 (a fact of the
    transaction) and drops the bar, P-80 and P-81: a count is never shown
    from an old read as if it were current, and Send's guard does not
    relax. No new words; the build's existing read-failure line applies.
  - *Screen readers.* The strip is plain text, read in place. It is not a
    live region: a ledger closes about every 4 seconds, so `role="status"`
    would talk without stop. One announcement only, when the lamp turns
    caution (`[ASSUMPTION]`, words are P-81 as shown).
- **Moving between them.** The progress key (the filled key of an own row)
  opens the step page. A step that finishes on this phone (a code read, a
  transaction signed, a send) returns to the progress page, which then marks
  it Done. A camera read (critique 3 minor, 2026-11-15) first stops the camera
  and shows P-65's complete words "The app read the code." on the scan plate
  (`role="status"`, announced) with no camera view and no "Stop the camera";
  then the progress page opens and focus goes to the new current row's filled
  key. A page that shows a code does not finish by itself (no timer): the
  user presses "Back to the steps", and that press finishes that "Show …"
  step only. A waiting step finishes on the person's press of its key (see
  "Each phone has its own list"). A refusal stays on its step page with the
  scanner on and Now does not move.

**Each phone has its own list** (owner 2026-11-15: "the steps between offline
and transmitter do not need to be the same ... steps such as 'waiting for
offline wallet to do x' ... the user marks this step as completed and that
unlocks the next step"). This replaces the shared step list, the who-acts
tag and the Both steps of the same day. Each phone shows its **own numbered
list** for the round, in its own words, from its own point of view:

- **Own steps**: what this phone does (make the transaction, show a code,
  scan a code, sign, send, record the result), as an imperative.
- **Waiting steps** (P-87): what the other phone must do before this phone's
  next own step, as "Wait for the … to …" (ASD-STE100: no progressive
  "Waiting"). The words name the other phone, so it is always clear which
  wallet must act now.

One run of the other phone's actions between two own steps is **one**
waiting step. The two lists differ in length: the offline phone makes,
asks and records, so it has more steps.

*The offline wallet starts (Offline-builds):*

| # | Offline wallet (8 steps) | # | Transmitter wallet (5 steps) |
|---|---|---|---|
| 1 | Make the transaction. | 1 | Scan the request. |
| 2 | Show the request. | 2 | Show the data to sign. |
| 3 | *Wait for the Transmitter to show the data to sign.* | 3 | *Wait for the offline wallet to sign the transaction and show it.* |
| 4 | Scan the data to sign. | 4 | Scan the signed transaction. |
| 5 | Sign the transaction. | 5 | Send the transaction. |
| 6 | Show the signed transaction. | | |
| 7 | *Wait for the Transmitter to send the transaction and show the result.* | | |
| 8 | Record the result. | | |

*The Transmitter starts (Transmitter-builds):*

| # | Transmitter wallet (5 steps) | # | Offline wallet (5 steps) |
|---|---|---|---|
| 1 | Make the transaction. | 1 | Scan the unsigned transaction. |
| 2 | Show the unsigned transaction. | 2 | Sign the transaction. |
| 3 | *Wait for the offline wallet to sign the transaction and show it.* | 3 | Show the signed transaction. |
| 4 | Scan the signed transaction. | 4 | *Wait for the Transmitter to send the transaction and show the result.* |
| 5 | Send the transaction. | 5 | Record the result. |

A phone's list starts with its round: on the starting phone after its review
(step 1 Done), on the other phone after its first read whose checks pass
(its step 1, a scan, Done). Before that the normal tabbed screens show (the
Transmit tab, the Sign tab). The Transmitter's list ends at Send: its outcome
replaces the list. It has no trailing waiting step.

**The current row and its keys** (point a). The progress page has one filled
call to action: the current row, or the key under the list on a waiting step.
*Changed again 2026-11-16 (owner: "the button inside the table … is terrible
… just make the row clickable"; "Show the request" is "basically some previous
step"):* no key sits inside a row. An own current row is itself the press
target, filled with the key colour, its step words as the legend, with a
chevron at the row end. A waiting current row is pressed the same way, with
its own words (P-87) as the legend; it opens its question page (see "Step
page"), and only the Yes there marks it Done. Every row keeps the same
columns: a fixed 3.5rem status column (an empty, invisible cell on later
rows) and a 16px action column, empty on most rows, so the status and the
step words line up on every row. The outline "Show …" key is gone: the earlier
Done row "Show …" is pressed instead (a chevron marks it; only those rows,
never Make, Sign or Send). The row stays a table row; the press element is a
button in its step cell whose hit area covers the row. *Before that, the same
day:* *Changed 2026-11-16 (owner: "the steps should
feel like a table"):* the list is a table with the same four cells on every
row: number, step words (the row header), status ("Done", "Now", or blank for
a later row) and action. Only the current row has keys. On an own step the
filled key is the step cell itself (its legend is the step words, so they show
once) and the action cell holds only the outline "Show …" key; on a waiting
step the words are the step cell and the action cell holds the P-88 key, then
the outline key. No "Waiting" status: STE has no progressive form, and the
words already say "Wait for …".

| The current row is… | The row shows | The call to action | Show the code again |
|---|---|---|---|
| an own step | the number, the step words, "Now" in the status cell, a chevron; the whole row is pressed | the row itself, legend the step's words: "Show the request" (P-37) · "Show the data to sign" · "Show the unsigned transaction" · "Show the signed transaction" (P-77) · "Scan the data to sign" · "Scan the signed transaction" (P-57) · "Sign the transaction" · "Send the transaction" · "Record the result." (P-83); it opens the step page | press the Done row "Show …" for the last code this phone showed, when there is one |
| a waiting step | the number, the waiting words (P-87), "Now", a chevron; the whole row is pressed | the row itself, legend the waiting words; it opens the question page, whose Yes marks the step Done and moves Now to this phone's next own step | the same Done row, when there is one |

Send on the progress page only opens the Transmit step page; the commit key
there is unchanged.

**When a step is Done** (owner 2026-11-15). One current step per phone, no
auto-advance, and **a list never runs ahead**: a step is Done only after its
event on this phone.

- An own step: its action (a review key starts the round; a read whose checks
  pass; a signature; a send; a result key), or "Back to the steps" from a
  page that shows a code (that "Show …" step only).
- A waiting step: the person's Yes on its question page, when the other phone shows
  what the step waits for. The Yes is the person's word, not a proof; it
  unlocks only this phone's next own step, which then proves it (a read
  checks the code) or does not need it.
- **A read completes every step before it** (decided 2026-11-15: yes, the
  read proves it), a waiting step included, pressed or not. In this layout
  the scan key opens only after the press (an un-pressed waiting step is the
  current row, and the next own row has no key yet), so in the mocks the
  rule never fires; it is the invariant the build keeps, so a read that
  arrives another way can never leave a waiting step open behind it.
- A refusal moves nothing. No early next-step key is shown on a waiting row
  (that key was withdrawn, critique 3 P1).

*The offline wallet starts:*

| Offline step | Done on the offline phone when… | Transmitter step | Done on the Transmitter when… |
|---|---|---|---|
| 1 Make | "Show the request" on the review starts the round | 1 Scan the request | its read of the request passes the ledger checks ("Answered"); its round starts |
| 2 Show the request | it comes back from showing the request | 2 Show the data to sign | it comes back from showing the data to sign |
| 3 Wait (data to sign) | the person presses "The Transmitter shows the data to sign" (or a later read) | 3 Wait (sign and show) | the person presses "The offline wallet shows the signed transaction" (or a later read) |
| 4 Scan the data to sign | its read passes the checks | 4 Scan the signed transaction | its read passes the checks |
| 5 Sign | it signs | 5 Send | never: after Send its outcome replaces the list |
| 6 Show the signed transaction | it comes back from showing it | | |
| 7 Wait (result) | the person presses "The Transmitter shows the result" | | |
| 8 Record the result | a result key ("The transaction was sent", or Erase after "The transaction was not sent") ends the round | | |

*The Transmitter starts:*

| Transmitter step | Done on the Transmitter when… | Offline step | Done on the offline phone when… |
|---|---|---|---|
| 1 Make | its review makes the unsigned transaction | 1 Scan the unsigned transaction | its Sign-tab read passes the checks; its round starts |
| 2 Show the unsigned transaction | it comes back from showing it | 2 Sign | it signs |
| 3 Wait (sign and show) | the person presses "The offline wallet shows the signed transaction" (or a later read) | 3 Show the signed transaction | it comes back from showing it |
| 4 Scan the signed transaction | its read passes the checks | 4 Wait (result) | the person presses "The Transmitter shows the result" |
| 5 Send | never: after Send its outcome replaces the list | 5 Record the result | a result key ends the round |

- **"Show …" again** (decided 2026-11-15: it stays). After "Back to the
  steps" the Done row "Show …" stays pressable (while the waiting row, then
  the next own row, is current), to show the code again if the other
  phone did not read it. It stays until this phone's next read proves the
  other phone read the code, and on "Record the result." (nothing proves the
  Transmitter read the signed code). If the person presses a waiting key too
  early, the signed code can still be shown again: a money-safety point.
- *Withdrawn 2026-11-15 (per-phone lists):* the who-acts tag (P-68 device
  words "Offline wallet" · "Transmitter wallet", and P-86 "Both"): an own step
  is this phone's by its imperative, and a waiting step names the other
  phone. The hand-over line P-69 "Use the {device} now.": a waiting step says
  it better, in the list, with its key. The shared step list and its Both
  steps (one current step for the whole round, option B's lagging list, and
  the "Both part" headers). P-78, the early next-step outline key, the swap
  of filled and outline keys and the paired hand-over line stay withdrawn.

"Change the transaction" stays apart under the list while it applies (offline
starts, offline steps 2 to 4, before the data to sign is read).

**Two flows, by who starts** (owner 2026-11-15). The guide, the mocks and the
user's words follow who starts the round, because the two flows differ:

- **The offline wallet starts** (P-79; Offline-builds route: 8 steps on the offline phone, 5 on the Transmitter). The
  offline wallet makes the transaction, asks the Transmitter only for what it
  cannot know (Sequence, Fee, ledger index, key state), signs, the
  Transmitter sends, and the offline wallet records the result. Three codes
  cross: request, Data to Sign, signed.
- **The Transmitter starts** (P-79; Transmitter-builds route: 5 steps on each phone). The
  synced Transmitter makes the whole unsigned transaction with live reads, the
  offline wallet checks every field and signs, the Transmitter sends, and the
  offline wallet records the result. Two codes cross: unsigned, signed.

| Who starts | Phone | Step | Shown on |
|---|---|---|---|
| The offline wallet | Offline | 1 Make · 2 Show the request · 3 Wait · 4 Scan the data to sign · 5 Sign · 6 Show the signed transaction · 7 Wait · 8 Record the result. | Review; Request shown; its waiting row; Data to Sign scan; signing review; Signed; its waiting row; Result |
| | Transmitter | 1 Scan the request · 2 Show the data to sign · 3 Wait · 4 Scan the signed transaction · 5 Send | Transmit scanner and Answered; Data to Sign plate; its waiting row; Signed scan; Transmit step and outcome |
| The Transmitter | Transmitter | 1 Make · 2 Show the unsigned transaction · 3 Wait · 4 Scan the signed transaction · 5 Send | Review; Unsigned shown; its waiting row; Signed scan; Transmit step and outcome |
| | Offline | 1 Scan the unsigned transaction · 2 Sign · 3 Show the signed transaction · 4 Wait · 5 Record the result. | Sign scanner; signing review; Signed; its waiting row; Result |

**Who acts** (*superseded 2026-11-15 by "Each phone has its own list"*). The
who-acts tag (P-68 "Offline wallet" · "Transmitter wallet", P-86 "Both")
and the Both steps are withdrawn: each phone's list holds only its own steps
and its waiting steps, whose words name the other phone. *Earlier the same
day:* a hand-off step and the last step were "Both", and before that the
separate send and record-the-result steps were merged (7 and 6 steps to 6
and 5); the per-phone lists now have 8 and 5 (offline starts) and 5 and 5
(Transmitter starts).

**The last step: the offline wallet records the result** (owner 2026-11-15:
"you are missing a step that is the last step of confirming the tx on the
offline wallet ... We will not keep the log of this last stage, we keep the log
only of the signed ones. This last step is just to end the flow on the offline
wallet side."). Drafts P-83 to P-85. *Changed 2026-11-15 (owner, per-phone lists):* it is
the last step of the offline phone's own list, after its waiting step "Wait for
the Transmitter to send the transaction and show the result."; the
Transmitter's list ends at its send.

- **Words.** The step is "Record the result." (P-83): it echoes the approved
  P-18 line "This device keeps the transaction until you record the result."
  The keys are the user's report of what the Transmitter showed, because this
  phone never reads the outcome: "The transaction was sent" · "The transaction
  was not sent" (P-84; they match the outcome words "Validated" and "Expired.
  Nothing was sent."). They do not reuse P-67 "Done" (one word, one meaning).
  The owner's "sign again" is the approved P-18 "Start the request again",
  whose behaviour is exactly that (same Build, new request ID, step 2), so no
  new words. P-85 under the summary covers Unknown: "If you do not know the
  result, check the transaction hash on the Transmitter wallet first."
- **The offline wallet starts (offline step 8).** The page: step header, the Kept
  transaction plate (P-18 title, Amount, full Destination, DestinationTag,
  the full grouped hash to match the Transmitter's outcome, P-18 line), P-85,
  then the keys by consequence: "The transaction was sent", the one filled
  key; "Start the request again", outline; "The transaction was not sent"
  alone under a hairline, `danger`. Then "Back to the steps".
  - *Sent* ends the round: the Build is erased, New transaction opens empty.
    **No confirm**: after Validated the Sequence is used, so P-61's one fact
    ("valid until ledger {n}") no longer matters, and a confirm on the happy
    path is friction with no safety value.
  - *Not sent* ends the round the same way but **asks first (P-61, as
    approved)**: the user believes nothing was sent, and that is exactly when
    a signed transaction still valid until its LastLedgerSequence matters, and
    erasing removes "Start the request again". This is why it is `danger`
    (Reservation Rule: it opens a destructive confirm). It also covers the old
    "Cancel this transaction" (stop before anything was sent).
  - *Start the request again* erases nothing; back to step 2 with a new
    request ID; the retry checks (P-19 to P-22) decide when the Data to Sign
    returns. The way on after Unknown (after P-85) or Expired.
- **The Transmitter starts (offline step 5).** No kept Build, so no P-18 plate, no
  P-61 and **no retry key**: a new try needs a new unsigned transaction from a
  new Transmitter round, so on this phone "sign again" would act exactly like
  "not sent". The page: the summary (with the hash), P-85, "The transaction
  was sent" (filled) · "The transaction was not sent" (outline). Both end the
  round the same way, and the words differ only so both routes read the same:
  the Sign tab opens with its scanner ready.
- **Nothing is logged** for this step on either route. The signing stays in
  "Signed by this wallet" as today, and Same Build detection still applies.
- **The progress page leads to it.** After signing, "Show the signed
  transaction" is filled; "Back to the steps" from the signed code moves Now
  to the waiting step, whose key "The Transmitter shows the result" the
  person presses when the Transmitter shows its outcome; then "Record the
  result." is the filled key, with "Show the signed transaction" as the
  outline key on both rows.
- **The outcome has no hand-over line** (P-69 withdrawn 2026-11-15). The
  offline phone's waiting row says what to wait for.
- **Supersedes** (owner approval needed): P-18's keys "I know the result" ·
  "Cancel this transaction" and their place on the Kept transaction plate;
  and the bullet "The happy-path ending keeps P-61" below. Approved words are
  not reworded: they are replaced by drafts pending approval.
  `mockups/key-route-offline-builds.html` (from `gen_mocks.py`) still shows
  the P-18 keys; the spine wins on conflict.

*Superseded 2026-11-15 (owner, "One current step"):* the showing device no
longer keeps Now on the other device's step; "Back to the steps" moves it.

**Outcomes.** After Send, the outcome replaces the guide (today's outcome
words), with no hand-over line (2026-11-15: the offline phone's own list
waits on it with its waiting step). On a refusal (P-16/P-17, P-26, P-36, P-55) the guide stays on the
current step; the refusal says what to do.

**How a round ends, and when something goes wrong** (2026-11-15, critique
P1-4; mocks: the last rows of each flow page). No new words.

- **The outcome page** (Validated, Unknown, Expired). It replaces the guide:
  no guide, no "Back to the steps". The heading is the lamp plus its shipped
  word (`TxStatusBadge`: "Validated", live; "Result not read", caution, then
  the shipped "Outcome unknown. …" line) and takes focus. Expired's heading is
  the fixed "Expired. Nothing was sent." with a caution lamp. *Changed
  2026-11-15 (critique 4 P2):* the heading sits in the corner of a readout
  well that carries the Amount at readout scale (the screen's one readout);
  the reading order is the heading (focus), the Amount, Unknown's line, then
  the rows. Then
  Destination (full, groups of four), DestinationTag, and the **full** Transaction
  hash as the explorer link (`txExplorerUrl`; the shipped `TxLink` shortens
  it, the round outcome does not, because it is how the user checks the
  ledger). Expired shows no hash link: nothing is on the ledger (as
  `TransmitStep`). The one key forward is the bar's shipped "Back to Wallet";
  it is not repeated at the bottom (no second key with the same name). No
  resend key on any outcome.
- **The offline phone, the offline wallet starts.** *Superseded 2026-11-15
  by "The last step" above for the keys:* the plate keeps its summary and line
  but no keys, and the round ends on the offline phone's last step. The history below is kept as the
  record. It cannot know the
  outcome, so it stays at step 5 with the Kept transaction plate (P-18, keys
  in P-18 order); every step-5 frame shows it. *Changed 2026-11-15 (critique
  4 P2):* the plate sits directly under the primary key area ("Show the
  signed transaction"), above the guide, not under it: after the Transmitter
  shows Validated, "I know the result" is the real next act, so the in-flight
  transaction and its keys are above the fold at 390×844. Still one filled
  key; the guide follows as the map. The plate
  opens with what is in flight, as field values only: Amount, then the full
  Destination in groups of four (critique 2 P2), DestinationTag, then the
  full grouped Transaction hash under a hairline (critique 3, owner). Its keys are grouped by
  consequence: "I know the result" · "Start the request again" together,
  "Cancel this transaction" apart under a hairline in `danger`. The page's one
  filled key is still "Show the signed transaction". "I know the
  result" and "Cancel this transaction" ask first (P-61, `destructive` Erase,
  `outline` Keep it, the same Amount and Destination above the question);
  Erase ends the round and New transaction opens empty.
  "Start the request again" erases nothing. After Expired or Unknown it is
  the way on (Flow 4).
- *Superseded 2026-11-15 (owner, step 7): "The transaction was sent" asks
  nothing; P-61 guards "The transaction was not sent" only.* **The happy-path ending keeps P-61** (2026-11-15). After the Transmitter
  shows Validated, the last act on the offline phone is "I know the result"
  → P-61. No success-worded confirm is drafted: the offline phone cannot know
  the outcome, so words like "sent" would state a fact this device never
  read; Erase is the true act (the Build goes, and with it "Start the request
  again"), and "valid until ledger {n}" is the one fact that still matters if
  the user marks the wrong result. With Amount and Destination above the
  question, the user sees which transaction they erase.
- **The offline phone, the Transmitter starts.** No kept Build. After its
  code it waits on "Record the result." (its step 5, after its waiting step, 2026-11-15), which ends its
  side and returns the Sign tab to ready; the signing is in "Signed by this
  wallet" (Sequence, hash, valid until ledger, signed at).
- **Failures on a step page.** A refusal sits under the scan plate with the
  camera still on, `role="alert"`, an alert lamp beside P-16 and the P-17
  reason under it. Scanning too early (the request read again on the
  Transmitter's signed-transaction step) is P-36 with the shipped kind names
  (`PAYLOAD_NAMES`: "This code is a data-to-sign request. This screen needs a
  signed transaction."). The Unsigned pasted on the Transmitter is P-36's
  Transmit line. A lock: P-58 one minute before (offline starts only, it
  names the kept transaction); after the unlock the round is gone (New
  transaction empty; on the Transmitter-starts offline phone the Sign scanner
  is ready again; the Transmitter's Transmit scanner is idle). No network in
  a pasted transaction: the P-74 row.

**Every code in three views** (mocks, 2026-11-15). Each flow page ends with
"The codes in every view": for every code that crosses, its step page as one
QR code, as Text, and as an animated QR code (Pause / Next frame, P-64
caption), the frames it loops through (annotation only), and the receiving
step page with the camera on (viewfinder, P-65 progress at 50 percent, the
shipped "Stop the camera") and after the read ("The app read the code.").
No new words. *Polish 2026-11-15:* only the largest code (the signed
transaction) shows the full set; each other code shows the same four views
(QR, Text, animated, camera at 50 percent) as plates only.

**A refused paste** (2026-11-15 polish, scan-plate rule "the scanner stays
ready"). After a pasted text is refused (P-16/P-17 or P-36), the paste field
is cleared and the camera key is the primary key again; "Use the pasted
text" goes, so no filled key offers the refused text a second time. The
refusal stays under the plate (`role="alert"`) until the next read. After a
refused camera read the camera stays on. `[ASSUMPTION]` The user pastes
again from the other plate's Copy if they want to compare.

**Raw text** (owner 2026-11-15). The Text view and every paste field use raw
data, never the QR's `ur:` encoding. The QR keeps UR with fountain codes
(OS-FR-24); only the text form changes.

| Payload | Text view and paste form | Network in the text? |
|---|---|---|
| Request (Offline → Transmitter) | Readable JSON: the transaction fields, the request ID, the Build hash, the Account, the Network | Yes |
| Data to Sign (Transmitter → Offline) | Readable JSON: Sequence, Fee, ledger index, key state, request ID, Build hash, the Network | Yes |
| Unsigned Transaction (Transmitter-builds) | The transaction JSON, as XRPL tools write it, plus one extra top-level field `xrplBench` with `network` and `ledgerIndex` | Yes, in `xrplBench` |
| Signed Transaction | The transaction JSON with `SigningPubKey` and `TxnSignature`, plus `xrplBench` with `network`. The Transmit paste field **also accepts a hex `tx_blob`** (owner 2026-11-15) | Yes in JSON; no in hex |

- The JSON is formatted (one field a line), selectable, in the data face, in a
  recessed box that scrolls inside itself after about eleven lines. Copy copies
  it all.
- Pasted JSON passes the same checks as a scanned code (exact shape, Network,
  Account, fee cap, refusals P-16/P-17, P-26, P-36). A wrong kind is P-36.
- **The extra field** (owner 2026-11-15). The app's extra data sits in one
  field at the same level as the ledger fields: `"xrplBench": { "network":
  "mainnet", "ledgerIndex": 91204227 }` (`ledgerIndex` on the Unsigned only).
  The name `xrplBench` is `[ASSUMPTION]`: lower camel case, so it cannot be a
  ledger field, which are upper camel case. The receiving app reads it, then
  removes it before any check, signing or encoding; it is never signed or
  sent. A wrong `network` in it is refused like a wrong envelope Network
  (P-17, P-55). With `ledgerIndex` present, the offline review shows the window
  in time (P-13, P-15) as from a QR. Another XRPL tool may refuse the extra
  field, so a user who takes the JSON to another tool removes it.
- **No network in the text.** JSON without `xrplBench` (for example from
  another tool) and a pasted hex `tx_blob` do not name a network (Mainnet,
  Testnet and Devnet blobs carry no `NetworkID`). The receiving Wallet takes it
  as its own Network and says so in P-74, above the field list, before Sign or
  Send. The commit key stays as today. *Changed 2026-11-15 (critique 4 P1,
  owner: keep accepting a pasted hex `tx_blob`):* on the Transmitter, P-74 is a
  Caution alert in the repo Alert anatomy (lit "Caution" legend, the words as
  body, `role="status"`), placed above the P-25 check list, and wherever P-74
  shows on the Transmitter the check list's network line is P-82 "Network:
  {Network}, not checked" in place of the approved P-25 "Network: {Network}"
  (P-25 is not reworded; it stays on every path that names a network).
  **What the app checks today** (read from the code, 2026-11-15, no change
  made): (1) the shipped Transmit scanner does not accept a bare hex paste at
  all: `readySigned` calls `decodeSigned`, which refuses any text that is not
  this app's `ur:` code (`qr-codec.ts` `open`, "not a code"), so the hex row of
  the mock is a planned path, not built; (2) the network check
  (`writes.ts` `assertNetwork`) compares the Network the signed envelope
  names, never the blob: Mainnet, Testnet and Devnet blobs carry no
  `NetworkID`, so for a raw blob it could check nothing; (3) nothing compares
  the blob's `Sequence` with the account's live Sequence before the submit:
  the only ledger read before it is the validated ledger index, for the
  window (`assertWindowOpen`); (4) a used Sequence is found only after the
  submit: `tefPAST_SEQ` with the blob's hash not on the ledger gives the
  `sent-before` outcome (P-23); (5) the same hash is not submitted twice from
  one page (`sentThisSession`). So a blob signed for another network, pasted
  with no network named, has three possible ends: (a) refused before the
  submit only by accident, by the window check, when its LastLedgerSequence is
  already behind this network's validated ledger ("Expired. Nothing was
  sent."); (b) **applied**, when the same Account exists on this network
  (one Seed can be a Wallet on two Networks, Epic 22) with that Sequence and
  the window is open here: a cross-network replay; (c) otherwise refused by
  the ledger after the submit (no account, or a wrong Sequence). The same
  `open` guard also refuses pasted JSON today (no `xrplBench` handling in
  `src/lib`; `QrScanner` hands any non-frame paste to the screen whole). A pasted Unsigned without `ledgerIndex`
  shows "valid until ledger {n}" with no duration (approved P-12/P-13 forms
  without the time part are a build detail to confirm against their text).
- The Transmitter turns pasted Signed JSON into the blob it sends; the hash
  shown is the hash of that blob.

### Proposed strings, 2026-11-15 (drafts, NOT approved; ASD-STE100)

Not covered by the 2026-11-08 approval of P-1 to P-65. A build must not ship
them until the owner approves them.

| Id | Surface, position | Draft |
|---|---|---|
| P-66 | Round guide plate title | "Steps" |
| P-67 | Round guide marks (visible words, never colour alone) | "Done" · "Now". Screen readers also hear "Step {n} of {total}." before each step |
| P-68 | Each phone's own step words (changed 2026-11-15, per-phone lists). *The who-acts tags "Offline wallet" · "Transmitter wallet" are withdrawn* | The lists in §Round guide, "Each phone has its own list": "Make the transaction." · "Show the request." · "Show the data to sign." · "Show the unsigned transaction." · "Show the signed transaction." · "Scan the request." · "Scan the data to sign." · "Scan the unsigned transaction." · "Scan the signed transaction." · "Sign the transaction." · "Send the transaction." · "Record the result." (P-83) |
| P-69 | **Withdrawn 2026-11-15** (owner, per-phone lists): a waiting step (P-87) says it in the list, with its key. The id is not reused | ~~"Use the {device} now."~~ |
| P-70 | QR / Text switch | "QR code" · "Text" |
| P-71 | Copy key, and its line after a copy | Key "Copy the text". Line: "The app copied the text." |
| P-72 | Text view, directly above the text (2026-11-16; was under it) | "This text has the same data as the code. If you cannot scan the code, paste this text in the other wallet." |
| P-75 | Step page header, first line (legend). *Changed 2026-11-15 (per-phone lists):* no device | "Step {n} of {total}" (this phone's list). The heading under it is this phone's step words (P-68) |
| P-76 | Step page, last key | "Back to the steps" |
| P-77 | Progress key when this phone shows a code | "Show the data to sign" · "Show the unsigned transaction" · "Show the signed transaction". ("Show the request" is the approved P-37) |
| P-78 | **Withdrawn 2026-11-15** (owner, "One current step"): the early next-step key it captioned no longer exists. The id is not reused | ~~"Do this when the other wallet is ready."~~ |
| P-79 | Names of the two flows (mock titles; the guide plate may carry it as its title in place of P-66 — owner's call) | "The offline wallet starts" · "The Transmitter starts" |
| P-74 | Above the field list, after a pasted transaction that names no network. On the Transmitter: a Caution alert (lit legend, body, `role="status"`) above the P-25 check list, with P-82 as the network line (critique 4) | Transmitter: "This transaction does not name a network. The app sends it on {Network}." · Offline: "This transaction does not name a network. The app signs it for {Network}." |
| P-80 | Validity window, Transmitter only: the ledger it last read (progress page and Transmit page) | "Last validated ledger: {n}" |
| P-81 | Validity window, Transmitter only: the word beside the lamp | "{n} ledgers until the time limit" |
| P-82 | Transmit step page, P-25 check list, in place of "Network: {Network}" wherever P-74 shows (a pasted hex blob or JSON with no network): the Network is assumed, not checked (critique 4 P1) | "Network: {Network}, not checked" |
| P-83 | The offline phone's last step on both routes: its row key and step header | "Record the result." |
| P-84 | Last step page, the result keys (both routes; replace P-18's "I know the result" and "Cancel this transaction", which need owner approval to remove) | "The transaction was sent" · "The transaction was not sent" |
| P-85 | Last step page, under the summary, above the keys (both routes) | "If you do not know the result, check the transaction hash on the Transmitter wallet first." |
| P-86 | **Withdrawn 2026-11-15** (owner, per-phone lists): no step is shared; each phone lists only its own steps and its waiting steps. The id is not reused | ~~"Both"~~ |
| P-87 | Waiting step words in a phone's list (2026-11-15, owner: per-phone lists). STE imperative, not "Waiting for" | Offline phone, offline starts, step 3: "Wait for the Transmitter to show the data to sign." · Transmitter, both routes, step 3: "Wait for the offline wallet to sign the transaction and show it." · Offline phone, offline starts step 7 and Transmitter starts step 4: "Wait for the Transmitter to send the transaction and show the result." |
| P-88 | The filled key in a waiting step's row: the person's report that the other phone did its part; it marks the step Done and unlocks this phone's next step. Not P-67 "Done" (one word, one meaning); never "sent" (the result can be Expired or Unknown) | "The Transmitter shows the data to sign" · "The offline wallet shows the signed transaction" · "The Transmitter shows the result" |
| P-73 | Scan plate lines where none is approved | Transmit, before a scan: "Scan a code from the offline wallet." · Transmit, waiting for the signed code: "Scan the signed transaction from the offline wallet." · Offline Sign: "Scan the unsigned transaction from the Transmitter wallet." |

**Approved words this change removes (owner approval needed to remove them):**
"Scan 1 of 3", "Scan 2 of 3", "Scan 3 of 3" (approved 2026-11-10) and the
Transmitter-builds "Scan 1 of 2" / "Scan 2 of 2"; and (2026-11-15) P-18's keys
"I know the result" and "Cancel this transaction", replaced by P-84 on the last
step's page. **Approved words reused in a
new place:** P-18's title, line and "Start the request again" on the last step's page (2026-11-15); P-24 under Copy on the Signed plate; P-51 "Valid until ledger {n}" on the
Transmitter's validity window (see issue #68 on reuse); the shipped
"None." (`transmitter-words.ts` NONE, also P-32's empty word) as the
DestinationTag value when a transaction has no tag, on the signing review,
the Transmit page and the Kept transaction (issue #68: a word-reuse point,
2026-11-15). No approved string is reworded.

## Interaction Primitives

- **Scan, don't type.** Every hand-off between devices is a scan. The paste
  field is the fallback where there is no camera, never the main path. The
  Text view and Copy (2026-11-15) serve that fallback and let the user read
  the payload. Across a true air gap a copy stays on the phone that made it,
  so Copy on the offline phone helps only when both wallets are on devices
  that share a clipboard (for example two windows on one computer, for a test).
  OS-SM-1: three scans and no field typed twice.
- **Round guide** (*replaces "Scan count", owner 2026-11-15*). *Changed
  2026-11-15 (owner, per-phone lists):* each phone shows its own list, in its
  own words, with waiting steps (P-87) for what the other phone must do,
  which the person marks complete (P-88). Offline-builds: 8 steps on the
  offline phone, 5 on the Transmitter; Transmitter-builds: 5 and 5. The user
  looks from one phone to the other and sees, on each, what that phone does
  now or what it waits for. A device
  that cannot know the round yet (the Transmitter's Transmit tab before it
  scans a request; the Offline Sign tab before it scans an Unsigned
  Transaction) shows no guide.
- **Flexible, not strict.** The guide never blocks: camera or paste, QR or
  Text, and the existing restart keys (P-10, "Start the request again", Do not
  sign) stay where they are. The guide follows the round's state. *Changed
  2026-11-15 (owner, per-phone lists):* the current row now holds this
  phone's keys, and a waiting step gates this phone's next own step until the
  person presses its key (P-88). That press is the only gate, it is the
  person's own word, and it unlocks only this phone's next step; camera or
  paste, QR or Text and the restart keys still never block.
- **No auto-advance on a shown QR.** A device that shows a code waits for the
  user; nothing moves on a timer. "Back to the steps" is the explicit advance:
  it finishes that "Show …" step only, and Now moves to this phone's next
  step, often a waiting step (§Round guide, "Each phone has its own list").
- **Restart is explicit.** Changing a Build after the request is shown is one
  key (P-10), and it says the request starts again.
- **Focus.** A new task-screen state moves focus to its heading, as
  `QuizShell` does. A refusal Alert is `role="alert"` and focus stays on the
  scanner.
- **Lock is final.** Auto-lock during a round erases the Build. The unlock
  screen does not offer to restore it.

## Accessibility Floor

Everything in the inherited floor applies. In addition:

- The signing-network well's accessible name is the whole fixed string "You
  are signing for Mainnet". The two-line typesetting is visual only.
- Every QR image has a text alternative naming its payload and Network, for
  example "QR code: data to sign needed, Mainnet". The payload itself is not
  read out.
- Each acknowledgement checkbox is labelled by P-6 and described by its
  warning (`aria-describedby`), so a screen reader hears which warning it
  confirms.
- Kind and Was-online are words, never colour only. The screens differ by
  kind, so the visible h1 of each tab names it as today.
- An `aria-disabled` forward key always has its reason in visible text (P-7,
  or the refusal). No control is hidden to show that it is unavailable. The
  exceptions are by spec: an Offline Wallet has no Send key (OS-FR-11), and a
  Transmitter has nothing that signs (OS-FR-3). A refused signing review shows
  no Sign key, because nothing is left to sign.
- At 320px and 200% text, a QR plate keeps the code at its drawn size and the
  lines wrap beneath it.
- At 200% text the Network word in the well may wrap, but it is never cut off.
  The readout clamp is a ceiling, not a fixed size.
- Each acknowledgement checkbox's name is P-6 plus its own warning's bold
  first sentence (`aria-labelledby` on both). These are approved words reused,
  not new ones. A forward key that is `aria-disabled` points at its reason
  with `aria-describedby`.

### Announcements and focus (WCAG 4.1.3, 2.4.3)

| Event | Announced by | Focus |
|---|---|---|
| A code is read by the camera | `role="status"`: P-59 plus a short vibration where the device has one | Unchanged |
| Transmitter is reading or checking | `role="status"`: "Checking {address} on {Network}" | Unchanged |
| Checks done, Data to Sign QR shown | — | The QR plate's title |
| Transmit step ready to send | — | The plate heading, **never** the orange Send |
| Outcome (Validated, Unknown, Expired, "Probably sent before", claimed) | — | The outcome's heading; its words are the heading's text |
| A refusal (P-16/P-17, P-26, P-55, P-36) | `role="alert"` | Stays on the scanner, which stays on |
| Signing review opens | — | The "You are signing for {Network}" heading |
| Signing Check dialog closes after signing | — | The signed QR plate's title (the Sign key is gone) |
| P-34 / P-24 decline line / P-24 after Copy | `role="status"` | Unchanged |
| Retry case (a) | — | Its caution's heading |
| Kind radio changed after ticks | `role="status"`: P-60 | Unchanged |

### Round guide and raw text (2026-11-15)

- The guide is a table (2026-11-16; was an ordered list): `role="table"`
  named by the "Steps" legend, one `role="row"` per step, the step cell
  `role="rowheader"`, the number, status and action cells `role="cell"`
  (explicit roles on a grid, so the narrow layout keeps the table semantics).
  The current row is marked `aria-current="step"`. "Done" and "Now" are
  visible words, and each number cell carries "Step {n} of {total}." for
  screen readers. Reading order in a row: number, step, status, action.
- On the progress page (per-phone lists, 2026-11-15), focus goes to the
  current row's filled key (the one filled key, inside the row marked
  `aria-current="step"`). Reading order in that row (2026-11-16, table):
  "Step {n} of {total}.", the step cell (an own step's filled key, or a
  waiting step's words), "Now", then the action cell (a waiting step's filled
  key, then the outline "Show …" key). On an own step the key's name is the step's words, so they
  are heard once. A waiting step's key is announced with the words before it
  (the key is described by the row's words, `aria-describedby`), so a
  screen-reader user hears what to wait for before the report they give.
  After a press, a read or "Back to the steps", Now moves, `aria-current`
  moves to the new row and focus goes to its filled key. No hand-over line
  (P-69 withdrawn).
  On a step page, focus goes to the header's heading (this phone's step
  words), in place of the plate title in §Announcements, so the first thing
  heard is what to do on this phone. A waiting step has no step page.
- One press more per hand-off than before (open the step page, then back) is
  the cost of the split; no step is ever reached only by a gesture.
- The QR / Text switch is a two-tab `tablist`; arrow keys move between the
  tabs. The text box is focusable and scrolls by keyboard.
- P-71's line and P-24 after Copy are `role="status"`; focus stays on Copy.
- Polish 2026-11-15: in reading order the switch comes before the code and
  Copy after the code and its lines, so the status lines and P-24 follow the
  key that caused them. A scan step page has one primary key, the camera key.
- The wallet tab bar reflows (tabs wrap as whole labels to more rows) instead
  of keeping a fixed column count, so it never widens the page at 320px and
  200% text.
- At 320px and 200% text, each step wraps under its device tag; nothing is cut. The device tag wraps at its space and, only when one word cannot fit, inside the word; its tracking tightens in a narrow guide and the Now-row tag's edge and padding stay inside its column (critique 3 minor, 2026-11-15).
- A refusal (P-16/P-17, P-36, P-55) is the repo Alert: the lit legend "Error" (shipped state word), then the approved words as its body; `role="alert"`, under the scan plate. On the offline Sign tab, P-3 is the screen heading and takes focus.
- Validity window (2026-11-15): plain text read in place, never a live
  region (a ledger closes about every 4 seconds). The bar is `aria-hidden`;
  P-81 and P-80 carry it. One announcement when the lamp turns caution.

### Animated QR (WCAG 2.2.2, 2.3.1)

- Not more than three frames each second, so a loop stays under the flash
  limit. Fountain codes make a slower rate cost only time, and the owner
  accepts the wait.
- Pause and Next frame keys on every animated code. Under reduced motion the
  code starts paused, and the scanner still gets every frame by Next frame.
- "Make the code larger" works on an animated code too.
- The screen reader hears the progress at each quarter, not at each frame.

### Round timing (WCAG 2.2.1)

- The signing window (LastLedgerSequence) is a security limit set by the
  ledger rules this feature depends on, so it falls under the essential
  exception. It cannot be extended without weakening the expiry rule. What the
  user gets instead is a restart that costs one press ("Start the request
  again" or "Make the unsigned transaction"), with nothing typed again.
- While a round screen is up (a QR shown or a scanner waiting), the app holds
  a screen wake lock so neither phone sleeps (owner, 2026-11-08). It uses the
  browser's Wake Lock API; where it is not available, nothing changes.
- One minute before an auto-lock during a round, P-58 shows with "Keep it
  unlocked". The lock rule itself is unchanged (Open Question 8).
- The scanner reads continuously once the camera is on. No press per frame.

## Key Flows

### Flow 1 — Making an offline savings wallet (Otavio, old phone on the desk, radios off)

→ `mockups/key-create-kind-step.html` (the spine wins on conflict)

1. The chooser shows **Add wallet**. He presses it.
2. Step 1: Create. "Online wallet or offline wallet?" Neither is chosen. He
   picks Offline. Text B appears in place: six lines, then one caution Alert.
3. Next is `aria-disabled` with P-7. He ticks P-6 under the warning.
4. Label "Savings". Network: Mainnet. No Node question follows.
5. There is no Seed Method question: an Offline Wallet always uses a Stored
   Seed (OS-FR-8). The walk asks Signature type, Open Check with auto-lock and
   Signing Check, with the Mainnet safeguards as online. A passkey can be his
   Open Check or Signing Check. "This key signs for another account" is left
   unticked.
6. Review lists every answer. The OS-FR-23 warning sits above **Create** as a
   caution.
7. **Climax:** the chooser shows his card: `[Offline] MAINNET [Real funds]`,
   with no balance, and its address is a link as on every card. Opening it shows a signer: New
   transaction, Sign, Receive, Signed and Local settings. Receive shows the
   address to deposit to.

Edge: Import + Offline shows Text E above the Seed field, with P-6. Edge: an
Online Wallet with a Passkey-Derived Seed shows "Change to an offline wallet"
`aria-disabled` with P-63 (OS-FR-5, OS-FR-8).

### Flow 2 — Adding the Transmitter and syncing it (Otavio, daily phone)

→ `mockups/key-chooser-and-transmitter.html` (the spine wins on conflict)

1. Chooser → **Add a Transmitter wallet** (P-2).
2. Label "Savings (send)". Network Mainnet, locked after this step.
3. Node: built-in. Open Check and auto-lock: required on Mainnet, as for any
   Mainnet Wallet. There is no Seed and no Signing Check question.
4. "Sync to an address": he scans the address from the offline phone's Local
   settings. If this device also holds an Offline Wallet for that address, P-8
   shows. It is a warning only.
5. Review → Add.
6. **Climax:** the card shows `[Transmitter] MAINNET` with the address. Inside
   are Transmit, Account, History, New transaction and Local settings. Account
   ends with the Delegates plate: "None.", or the delegate list with P-32.

Edge: he skips the address. The card shows P-5, and the shell shows Transmit and
Local settings only. It can still answer a request and transmit (OS-FR-4).

### Flow 3 — Sending from the offline wallet (OS-UJ-1, Offline-builds, two devices)

Left is the offline phone, right is the daily phone. See
`mockups/key-route-offline-builds.html`.

| # | Offline Wallet (old phone) | Transmitter Wallet (daily phone) |
|---|---|---|
| 1 | New transaction → Payment: destination, tag, amount. Spendable, destination check and fee show P-1. **Review** | — |
| 2 | Review → "Show the request": QR plate "Data to sign needed", Mainnet; offline step 2, "Show the request"; back, then the waiting row | Transmit → scanner |
| 3 | Waits; the scan plate for Data to Sign is ready below | Scans. "Checking {address} on Mainnet" with the full address in groups of four (polish 2026-11-15: never shortened, as on the money pages). The destination exists, the tag is given, and reserve, spendable and fee cap pass, each shown in words. Its list starts: step 2 "Show the data to sign", Data to Sign QR; back, then its waiting row "Wait for the offline wallet to sign the transaction and show it." |
| 4 | Scans. Checks pass. **Signing review**: well "You are signing for **Mainnet**", the complete transaction, "Time limit: approximately 10 minutes" | Waits on Transmit |
| 5 | **Sign** → Signing Check → signed QR (offline step 6), P-12; back, then its waiting row | Presses "The offline wallet shows the signed transaction", scans the signed QR (Transmitter step 4) → checks (P-25), the fields, and the orange **Send** |
| 6 | Offline steps 7 and 8: he presses "The Transmitter shows the result", then "Record the result.". After the send he matches the hash with the Transmitter's outcome and presses "The transaction was sent". The Build is cleared; nothing is logged (2026-11-15). | Transmitter step 5: Send → **Climax: "Validated"** with amount and hash |

Edge, slow: at the Transmitter's step 5 the window has passed. The Transmitter says "Expired.
Nothing was sent." On the old phone he opens "Record the result." and
presses "Start the request again" with nothing re-typed. The Build is the same,
so the review shows P-19 and the retry table decides (case b).

### Flow 4 — Retrying after "unknown" (Otavio, the network was slow)

→ `mockups/key-retry.html` (the spine wins on conflict)

1. The Transmitter reported Unknown. He does not know whether it went through.
2. On the old phone, after "The Transmitter shows the result", "Record the result." (step 8) shows the Kept transaction
   and P-85. **Start the request again** → request QR → the Transmitter answers.
3. The Data to Sign has a **higher Sequence** → P-20, the earlier record
   (Sequence 4127, hash, valid until ledger 91 204 377, signed 14:02) and the
   keys "Check first" and "This is a new payment".
4. He presses "Check first". On the daily phone, History shows the payment
   validated.
5. **Climax:** he opens "Record the result." on the old phone and presses
   "The transaction was sent" (2026-11-15; was P-18's "I know the result"), and
   nothing is paid twice.

Variant: same Sequence, earlier window still open → P-22, and he re-signs with
the same Sequence. If the earlier one had already applied, the Transmit step
gets `tefPAST_SEQ` and shows P-23, "Probably sent before", not "Failed".

### Flow 5 — Building on the daily phone (OS-UJ-2, Transmitter-builds)

See `mockups/key-route-transmitter-builds.html`.

1. Synced Transmitter → New transaction → Payment: the online form with live
   reads. Its final
   review key is **Make the unsigned transaction** `[ASSUMPTION P-38]` (default
   key, not commit).
2. Unsigned QR plate with Transmitter step 2, "Show the unsigned transaction", P-33. The signed-QR scanner is below.
3. Old phone → Sign ("Sign a transaction from your Transmitter", P-3) →
   scans.
4. Signing review: the well shows **Mainnet**, every field and flag in words,
   and "Time limit: 150 ledgers" (the window is 150 ledgers, as on the
   other route; owner 2026-11-15). No countdown: the old phone cannot know
   the current ledger. Risky rows carry their caution (for example
   `SendMax` as "At most … can leave your account").
5. Sign → signed QR (offline step 3). The daily phone scans it → Transmit step
   checks → **Send** → **Climax: "Validated"**.

Edge: the Unsigned Transaction is for Testnet → "The app did not sign the
transaction. This transaction is for Testnet. This wallet is for Mainnet."
(P-16/P-17). No Sign key is shown.

### Flow 6 — Moving a wallet offline, and back (OS-UJ-3)

→ `mockups/key-change-kind.html` (the spine wins on conflict)

1. An Online Wallet → Local settings → Wallet kind → **Change to an offline
   wallet**.
2. The task screen shows Text C in full: lines, two caution Alerts and the
   three numbered steps. The key "Change to an offline wallet" confirms.
3. **Climax:** the plate now reads `[Offline] [Was online]` with P-4. A
   result plate repeats Text C's "To get a key that was never online" steps.
   The Node plate is gone, and the Network is unchanged.
4. Later: **Change to an online wallet** (a `danger` key) → Text D → choose a
   Node → typed confirm (Mainnet) → Signing Check. The same address on the same
   Network as another Wallet is refused with P-35.
5. Changed back to offline again, "Was online" is still there (OS-FR-7).

### Flow 7 — Handing control to a new key (OS-FR-21, W1–W5)

→ `mockups/key-warnings.html` (the spine wins on conflict)

1. Old phone, Offline Wallet → New transaction → Regular Key. He scans the new key's
   address on the offline device (it is never taken from the Transmitter).
2. If the address is a Wallet here, P-30 shows. If not, **W1** shows. If it is
   a black-hole address, **W2** shows. Each is a caution, and none blocks.
   The old phone cannot know whether a Regular Key is set, so it shows no W5.
3. Review → request → the Transmitter's answer screen shows the key state
   (Regular Key, Master key, Signer list; P-29 where a read failed), then W5
   when a Regular Key is set, then the Data to Sign.
4. Signing review → Sign → signed QR → Transmit → Validated.
5. Master key off: New transaction → Master key → "Turn off the master key" (`danger`) → **"Test
   the Regular Key"** offered (a Wallet here: it signs an empty AccountSet on
   the Regular Key wallet and shows the outcome. On an Offline Wallet that test
   is its own QR round with that wallet, P-50. Elsewhere, it tells him to test
   it in that wallet) → W4 sentence → typed confirm → the round.
6. **Climax:** the ledger accepts it, and P-54 offers to set the Regular Key
   wallet to "Signs for" this Account (OS-FR-20). A ledger refusal reads as
   P-31 inside today's failed or claimed outcome, never as a code and never as
   "Not sent." for a tec result.
7. Variant, Transmitter-builds: the Synced Transmitter's New transaction →
   Master key → "Turn off the master key" → its key state, "Test the Regular Key" (it cannot sign, so
   this points to the wallet that holds the key, P-50) and the W4 sentence →
   Unsigned QR. On the old phone, the signing review shows the AccountSet in
   words, W4 again, the typed phrase, then Sign and the Signing Check.
8. Removing the Regular Key and turning the master key on use the same path
   (P-47). Removal while the master key is off and no signer list exists
   gets `tecNO_ALTERNATIVE_KEY`, shown as P-31 under the claimed outcome.

### Flow 8 — Seeing the blob before it goes (OS-FR-10, Online Wallet)

→ `mockups/key-transmit-show-before-sending.html` (the spine wins on conflict)

1. Local settings → Before sending → switch on "Show the signed transaction
   before sending" (it is off by default).
2. Send → the dialog's key is now "Sign" (default) → Signing Check.
3. The hash, decoded fields and Copy key. Copy → P-24 appears and stays.
4. **Climax:** "Send it to the ledger?" → **Send** (the screen's one commit
   key) → Validated. Or Do not send → P-24 and its decline line.

## Coverage: OS-FR → surface → flow → mock

| OS-FR | Surface | Flow | Mock |
|---|---|---|---|
| 1 | Chooser card per kind | 1, 2 | key-chooser-and-transmitter |
| 2 | Quiz step 1 kind radios, Text A/B; Node dropped for Offline | 1 | key-create-kind-step |
| 3 | Add Transmitter quiz; Transmitter shell; P-8 | 2 | key-chooser-and-transmitter |
| 4 | Synced address plate; screens change with sync | 2 | key-chooser-and-transmitter |
| 5 | Wallet kind plate; Text C screen | 6 | key-change-kind |
| 6 | Text D screen, irreversible confirm, P-35 | 6 | key-change-kind |
| 7 | Was-online stamp + P-4; Text E on import | 1, 6 | key-create-kind-step, key-change-kind |
| 8 | No Seed Method question for Offline; P-63 on a Passkey-Derived Seed Wallet's change key | 1 | key-create-kind-step, key-change-kind |
| 24 | Animated QR on every QR plate; progress on every scan plate; P-64, P-65 | 3, 5 | key-route-transmitter-builds, key-round-guide |
| 14, 17 (2026-11-15) | Round progress page and step pages, by who starts; QR / Text switch and Copy on every hand-off plate; raw JSON in every paste field; P-66 to P-82; the Transmitter's validity window | 3, 5 | key-round-offline-starts, key-round-transmitter-starts, key-round-guide |
| 9 | Transmit step, P-25/P-26, expiry | 3, 5 | both route mocks |
| 10 | Before sending plate; show-before-sending screen; P-24 | 8 | key-transmit-show-before-sending |
| 11 | Signed QR plate, no Send key, P-12 | 3 | key-route-offline-builds |
| 12 | Every approved string, by id | all | Build: the test named in §Voice and Tone. Mocks: `.working/verify.py` |
| 13 | Read-placeholders P-1; Kept transaction P-18; lock erases | 3 | key-route-offline-builds |
| 14 | Request QR plate after review; P-10 restart | 3 | key-route-offline-builds |
| 15 | Transmitter answer screen; P-28; key state | 3, 7 | key-route-offline-builds, key-warnings |
| 16 | Signing review; refusals P-17; P-14; retry table | 3, 4 | key-route-offline-builds, key-retry |
| 17 | Synced Transmitter New transaction → Unsigned QR | 5 | key-route-transmitter-builds |
| 18 | Field list, risky cautions, refusals, P-15 | 5 | key-route-transmitter-builds |
| 19 | Two plates removed from Local settings | — | key-local-settings |
| 20 | Optional quiz step; Signs for plate; card line | 1, 7 | key-create-kind-step, key-local-settings |
| 21 | Online Keys plate; Regular Key and Master key types in New transaction; W1–W5; P-31 | 7 | key-warnings |
| 22 | Delegates plate on the Transmitter's Account screen | 2 | key-chooser-and-transmitter |
| 23 | Review caution, every Seed-holding kind | 1 | key-create-kind-step |

## Open Questions

1. *Resolved 2026-11-08: the owner approved P-1 to P-65 exactly as written that day (see §Voice and Tone).* **Proposed strings P-1 to P-65**.
2. *Resolved 2026-11-08.* Each kind is its own type of Wallet. On Offline and
   Transmitter Wallets, key changes are types in New transaction. The Online
   Wallet keeps its Keys plate.
3. *Resolved 2026-11-08.* A Transmitter never changes kind.
4. *Resolved 2026-11-08.* Retry case (c) does not offer "This is a new
   payment". The process is slow, and the owner accepts the wait: a second
   identical payment waits until the first is applied or expired.
5. *Resolved 2026-11-08.* The offline card's address is a link like on every
   card, although it does not work on a disconnected device.
6. *Resolved 2026-11-08.* An Offline Wallet always uses a Stored Seed
   (OS-FR-8): built-in passkeys sync to the cloud, so there is no synced-passkey
   warning to time. Text B keeps one WARNING.
7. *Resolved 2026-11-08.* A payload too big for one QR code is an animated QR
   with fountain codes (OS-FR-24). Nothing is refused for size.
8. *Owner 2026-11-08: keep today's lock rules and the P-58 warning; no pause.*
   **Auto-lock during a round** (accessibility review, WCAG 2.2.1). Two
   phones mean idle time on each. This spine adds a screen wake lock while a
   round screen is up and a warning one minute before an auto-lock (P-58).
   Should the auto-lock timer also pause while a QR is shown? That is a lock
   rule (FR-12, FR-65), so it is the owner's call.
9. *Owner 2026-11-08: stated as a known limit.* **No camera, no route.** Across the air gap there is nothing to paste into,
   so a user who cannot use a camera cannot run either route. This spine
   states it as a known limit and makes the camera path as easy as it can (a
   continuous scan, "Make the code larger", spoken status). A typed text form of a
   2 KB payload is not offered. Confirm.

10. **Round guide drafts P-66 to P-88** (2026-11-15; P-69, P-78, P-86 withdrawn) need owner approval,
    and the removal of "Scan n of 3" / "Scan n of 2" too.
11. *Resolved 2026-11-15: progress page and step pages are separate, so the code has its own page.* **Guide length on a phone**. Up to eight steps (the offline phone, offline starts; five on every other list) take about a third
    of a 390px screen above the QR. The mock keeps every step visible, as
    chosen. If the QR falls below the fold too often, a later option is to
    show the done steps as one line ("Done: 1 to 3") — new words, owner's call.
12. **Copy across an air gap** `[NOTE FOR UX]`. A copy stays on the phone
    that made it. Copy is for reading and for shared-clipboard setups, not a
    new route across the gap (see Open Question 9).
13. *Resolved 2026-11-15: the `xrplBench` field carries it; without it, no duration.* **Pasted Unsigned JSON has no ledger index** `[NOTE FOR UX]`. The QR
    envelope carries the ledger index the Transmitter saw, which the offline
    review uses for the window in time (P-13) and for P-15. Pasted JSON has
    only `LastLedgerSequence`, so the review can say "valid until ledger {n}"
    but not how long that is. Options: keep the duration out for pasted JSON,
    or refuse pasted Unsigned JSON. Words for either are the owner's call.
14. *Resolved 2026-11-15: yes, the Transmit paste field accepts hex too.* **Signed hex on paste**. The owner chose JSON for the
    Signed text. Other XRPL tools usually give a hex `tx_blob`; accepting hex
    too in the Transmit paste field would need no new words. Confirm.
15. *Resolved 2026-11-15 by the owner: the Transmitter-builds window is 150 ledgers, as on Offline-builds (OFFLINE_LEDGER_WINDOW), so {duration} is the approved "10 minutes" on both routes and P-15 does not show on a normal round. Open: the xrplBench paragraph says a review with `ledgerIndex` shows the window in time, while P-13 for Transmitter-builds is "Time limit: {n} ledgers"; the mocks follow the P-13 row ("Time limit: 150 ledgers"), so the review says ledgers and the signed plate says "10 minutes". Owner: one form?* **P-12 {duration} on Transmitter-builds** (critique 2026-11-15, P1-3).
    The spine fills it with the envelope's window, which is in ledgers, so
    the line reads "That is approximately 18 ledgers after 14:02": a ledger
    count next to a clock time. A time form (18 ledgers at about 4 s is
    about 1 minute) needs words that are not approved ("1 minute", and a
    rule for windows under one minute). The mocks keep "18 ledgers" until the
    owner decides.
16. **P-12 in the Text view** (polish 2026-11-15). On the signed plate, P-12
    says "To send it, scan this code with the Transmitter wallet." In the
    Text view no code is visible. The words are approved, so the mocks keep
    them. Owner: keep, or give the Text view its own line?
17. **"Data to sign needed" and "Data to sign"** (polish 2026-11-15). The
    request plate's title and the next code's name differ by one word, which
    can read as the same thing. Owner: keep, or rename one?
18. **Step words repeated on the scan page** (polish 2026-11-15). The scan
    step page can say the step up to four times: the header ("Scan the signed
    transaction."), the plate title, the plate line (P-73) and the camera key.
    Owner: drop the plate title or the line on a step page?
19. **Draft P-73 and approved P-42** (polish 2026-11-15). The draft idle line
    "Scan a code from the offline wallet." is almost the first sentence of
    P-42 ("Scan a code from your offline wallet. The code can be a request
    for data to sign or a signed transaction."). Owner: use P-42 on the
    Transmit tab and drop P-73-tx-idle, or keep the shorter draft?
20. **No next step on the Transmitter's Expired page** (critique 2 P2,
    2026-11-15). The page shows "Expired. Nothing was sent.", Destination and
    Amount, and the bar's "Back to Wallet". The way on is on another phone or
    screen: on the offline-starts route, "Start the request again" on the
    offline phone's Kept transaction; on the Transmitter-starts route, a new
    round from New transaction on the Transmitter. No approved or shipped
    words point there from the Transmitter, so the mocks add none. Owner:
    words for a pointer (one per route), or keep the page as it is?
    *(2026-11-15, per-phone lists:)* the outcome has no hand-over line (the
    offline phone's list waits on it with its own waiting step). On
    Transmitter-starts nothing says that a new try is a new round on the
    Transmitter.
21. **P-24 on the Signed plate's QR view** (critique 2 polish, 2026-11-15).
    The QR code of a signed transaction is a bearer copy too: a camera that
    sees it can send it until LastLedgerSequence. The spine places P-24 only
    on show-before-sending, decline and after Copy (§Component Patterns, "QR
    / Text switch and Copy"), so the mocks show it only after Copy and add
    nothing to the QR view. Owner: also show P-24 on the Signed plate's QR
    view (under P-12), or keep it after Copy only?
22. **P-36 Transmit line after a paste** (critique 2 polish, 2026-11-15).
    When the Unsigned text is pasted on the Transmitter, the approved refusal
    says "Scan this code with the offline wallet. Do not scan it here." The
    user pasted, not scanned. The mocks keep the approved words (and clear
    the field, see "A refused paste"). Owner: keep, or words for the paste
    case?
23. **P-33's second sentence on the Unsigned step page** (critique 3 minor,
    2026-11-15). The Transmitter's Unsigned plate says "Then scan the signed
    code from the offline wallet.", but the scanner is not on that page: it
    opens from the progress page key "Scan the signed transaction" (after
    "Back to the steps"). Putting a scan key on the step page would give the
    step page a second way forward and break "one filled key per page" and
    the return-to-progress rule, so the mocks keep the page as it is and the
    words unchanged. Owner: keep P-33 as approved, drop its second sentence
    on the round step page (the progress page carries the next step), or
    other words?
24. **The last step replaces P-18's keys** (owner decision 2026-11-15, drafts
    P-83 to P-85; §Round guide, "The last step"). Approve: the step words
    "Record the result."; the keys "The transaction was sent" · "The
    transaction was not sent" in place of "I know the result" · "Cancel this
    transaction"; the owner's "sign again" as the approved "Start the request
    again" (or a draft of its own); P-61 on "not sent" only; no retry key on
    Transmitter-starts; the step list still omitted after signing on
    offline-starts.

## Notes For The Build (today's code that must change)

- `TransmitScreen` fills `CHECKING` with the full account as one string. The round shows it in the data face in groups of four (`AddressDisplay`), as the money pages do (2026-11-15 polish).
- `QrScanner` stops the camera after a read and ignores a foreign code without
  a word. Here it stays on after a refusal and answers a wrong kind with P-36.
- `QrScanner`'s paste field has a fixed id. Two scanners on one screen (the
  request plate with the Data-to-Sign scanner) need unique ids.
- The Signing Check dialog's trigger (Sign) is gone when it closes, so focus
  must be placed on the signed QR plate's title, not left to fall to the body.

## Review Record

Three reviews ran on 2026-11-07 (`review-rubric.md`,
`review-accessibility.md`, `review-structure-prose.md`). Every critical and
high finding is resolved in this spine and the mocks. The low findings that
remain are cosmetic or belong to the build: protagonist names in some flow
headings, literal values in the `signing-network` token, the mock's
signing-network size capped at 3rem because a mock frame is narrower than the
viewport, and splitting quiz step 1. FR-91 and the spec put the kind in step
1, so that last one stays.

## Conflicts With Existing Docs

- OS-UJ-1 says the daily phone "scans it, verifies it and sends it". This
  spine adds an orange Send press between verifying and sending (owner,
  2026-11-07). The journey still holds, and the PRD wording can stay or gain
  "after the user presses Send".

- The 2026-10-19 spine's "Configure" screen and "a locked card shows its name
  only" are superseded by Epics 22–23 in code. This spine follows the code.
- Repo `DESIGN.md` Chips says "The build ships one meaningful use" of the
  badge. The kind and Was-online stamps add uses, so that sentence needs
  updating when the feature ships.
- Repo `DESIGN.md` says commit orange has "one call site, the send button in
  `SendTab`". After this feature there are more call sites (the Transmit step,
  show-before-sending, P-27). The rule "one per screen, funds-moving only"
  holds. When the feature ships, the repo DESIGN.md's call-site sentence needs
  updating.
