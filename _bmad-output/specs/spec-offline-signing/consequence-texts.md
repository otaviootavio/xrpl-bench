# Consequence texts and warnings (verbatim)

Copied mechanically from the PRD. Approved by the owner on 2026-11-07, written
in ASD-STE100. UX may lay these out; it never rewords them without a PRD change
(OS-FR-12). Bold marks a warning line.

## Texts A to E (OS-FR-12)

### Text A. Online wallet (create quiz)
- This device keeps the key and connects to the XRP Ledger.
- This device can show your balance and history.
- This device can sign and send transactions without help.
- The key is on a device that connects to the internet. Malware or a dangerous
  browser extension can find it.
- Use an online wallet for small amounts and for daily payments.

### Text B. Offline wallet (create quiz)
- This device keeps the key. It does not connect to the XRP Ledger.
- This device cannot show your balance or history.
- To send a transaction, you must have a second device with a Transmitter
  wallet.
- You move each transaction between the two devices with a QR code.
- The offline wallet does not connect to the network. Before you sign, make
  sure that the network on the screen is correct.
- Use an offline wallet for large amounts.
- **WARNING: The app cannot make your device offline.** You must disconnect it
  before you create this wallet. Turn off Wi-Fi, mobile data and Bluetooth. Do
  not connect the device again.

### Text C. Change an online wallet to an offline wallet
- This wallet stops all connections to the XRP Ledger.
- This device does not show the balance or history of this wallet after the
  change.
- The node setting goes away. The network does not change.
- The address and the funds do not change.
- To send a transaction after the change, you must have a Transmitter wallet on
  a second device.
- **WARNING: This change does not make your key safe.** The key was on a device
  that connected to the internet. If malware found the key before the change,
  the malware still has it. The change cannot remove that risk.
- To get a key that was never online:
  1. Create a new offline wallet on a device that is disconnected.
  2. Move your funds to the new address, or set the new key as the Regular Key
     of this account.
  3. If you set a Regular Key, turn off the master key of this account. You
     must sign this with the old key.
- **WARNING: The app cannot make your device offline.** Disconnect the device
  before you sign with this wallet.

### Text D. Change an offline wallet to an online wallet
- This wallet connects to the XRP Ledger.
- The wallet keeps its network. You must select a node.
- This device shows the balance and history of this wallet.
- This wallet can sign and send transactions without a second device.
- Signed transactions that you did not send are still valid until they expire.
- **WARNING: The key will be on a device that connects to the internet.**
  Malware or a dangerous browser extension can find it. After this change, the
  key is not an offline key.
- **WARNING: You cannot undo this risk.** If you change the wallet back to
  offline later, the key is still a key that was online. For a large amount,
  keep this wallet offline.

### Text E. Import a seed into an offline wallet
- **WARNING: An offline wallet does not make an unsafe seed safe.** The app
  cannot know where the seed was before. If malware or another person found
  the seed, they can take the funds. Make sure that you made the seed on an
  offline device. Make sure that the seed was only on paper. If you are not
  sure, do not import the seed. Create a new offline wallet. Then move your
  funds to its new address.

("Create" and "import" are kept although they are not ASD-STE100 approved
verbs, because they are the app's own button names.)

## Key warnings W1 to W5 (OS-FR-21)

The user can continue after each. Each appears in its situation, before the
Signing Check.

- **W1. The key is not in this app.** "This app cannot sign with this key. Make
  sure that you hold the key in a different wallet."
- **W2. A black-hole address** (`rrrrrrrrrrrrrrrrrrrrrhoLvTp`,
  `rrrrrrrrrrrrrrrrrrrrBZbvji`). "Nobody holds the key for this address. If you
  turn off the master key, nobody can use this account again. The funds are
  lost. A delegate can still act for the account, and old offers and escrows
  can still run."
- **W3. A "set Regular Key" that this device did not build** (a QR from a
  Transmitter, or a transaction from a website). "This transaction gives control
  of your account to the key below. Sign it only if you hold that key. Scammers
  use this to take accounts."
- **W4. Before the master key is turned off.** The app offers "Test the Regular
  Key". If the Regular Key is a Wallet in this app, the test signs an AccountSet
  with no changes with that key and shows whether it was validated. If the key is
  elsewhere, the app tells the user to test it in that wallet. The test is
  offered, never required. Then: "After this, the master key cannot sign for
  this account. Only the Regular Key or a signer list can turn on the master
  key again."
- **W5. Replacing a Regular Key that is set.** "The old Regular Key stops
  working."

## One Seed on one Network (OS-FR-23)

"Do not use one seed on more than one network. A transaction signed for one network can be sent on another."

## Fixed short strings

| Where | Words | OS-FR |
|---|---|---|
| Offline Wallet card and settings | "Was online" (plus one sentence on why it matters) | OS-FR-7 |
| Offline review, before the Signing Check, large type | "You are signing for Mainnet" (the Wallet's Network) | OS-FR-16 |
| Data-to-Sign Request screen | "Data to sign needed" | OS-UJ-1 |
| Transmitter, window passed | "Expired. Nothing was sent." | OS-UJ-1 |
| Show-before-sending prompt | "Send it to the ledger?" | OS-FR-10 |
| Retry of a Same Build with a new Sequence | "This is a new payment" (after a warning that the earlier one may have been applied) | OS-FR-16 |
| Wallet settings | "Change to an offline wallet" / "Change to an online wallet" | OS-FR-5, OS-FR-6 |
| Create quiz step 1 | "Online wallet or offline wallet?" | OS-FR-2 |
| Transmitter Wallet | "Sync to an address" | OS-FR-4 |
| Create/import, optional step | "This key signs for another account" | OS-FR-20 |
| Before master key off | "Test the Regular Key" | OS-FR-21 W4 |

## Round guide strings P-66 to P-91 (OS-FR-11, OS-FR-13, OS-FR-14, OS-FR-24)

Approved by the owner on 2026-11-16, copied word for word from the UX spine
(`EXPERIENCE.md`, "Proposed strings, 2026-11-15") and the 2026-11-16 drafts
numbered P-89 to P-91 that day. Same rule as above: never reworded.
P-69, P-78 and P-86 are withdrawn and their ids are never reused.

| Id | Where | Words |
|---|---|---|
| P-66 | Step table name (its legend) | "Steps" |
| P-67 | Step status words; screen readers also hear the number line | "Done" · "Now" · "Step {n} of {total}." |
| P-68 | Own step words | "Make the transaction." · "Show the request." · "Show the data to sign." · "Show the unsigned transaction." · "Show the signed transaction." · "Scan the request." · "Scan the data to sign." · "Scan the unsigned transaction." · "Scan the signed transaction." · "Sign the transaction." · "Send the transaction." · "Record the result." |
| P-70 | QR / Text switch | "QR code" · "Text" |
| P-71 | Copy key, and its line after a copy | "Copy the text" · "The app copied the text." |
| P-72 | Text view, directly above the text | "This text has the same data as the code. If you cannot scan the code, paste this text in the other wallet." |
| P-73 | Scan plate lines where none is approved | Transmit, before a scan: "Scan a code from the offline wallet." · Transmit, waiting for the signed code: "Scan the signed transaction from the offline wallet." · Offline Sign: "Scan the unsigned transaction from the Transmitter wallet." |
| P-74 | Above the field list, after a pasted transaction that names no network | Transmitter: "This transaction does not name a network. The app sends it on {Network}." · Offline: "This transaction does not name a network. The app signs it for {Network}." |
| P-75 | Step page header, first line | "Step {n} of {total}" |
| P-76 | Step page, last key | "Back to the steps" |
| P-77 | Row legend when this phone shows a code | "Show the data to sign" · "Show the unsigned transaction" · "Show the signed transaction" ("Show the request" is P-37) |
| P-79 | Names of the two flows (mock titles; use as the table title only if the owner decides) | "The offline wallet starts" · "The Transmitter starts" |
| P-80 | Validity window, Transmitter only | "Last validated ledger: {n}" |
| P-81 | Validity window, Transmitter only, beside the lamp | "{n} ledgers until the time limit" |
| P-82 | Transmit check list, in place of "Network: {Network}" wherever P-74 shows | "Network: {Network}, not checked" |
| P-83 | The offline phone's last step: row legend and step heading | "Record the result." |
| P-84 | Last step page, result keys | "The transaction was sent" · "The transaction was not sent" |
| P-85 | Last step page, under the summary, above the keys | "If you do not know the result, check the transaction hash on the Transmitter wallet first." |
| P-87 | Waiting step words | "Wait for the Transmitter to show the data to sign." · "Wait for the offline wallet to sign the transaction and show it." · "Wait for the Transmitter to send the transaction and show the result." |
| P-88 | Approved, shown nowhere (P-89 replaces it on the question page) | "The Transmitter shows the data to sign" · "The offline wallet shows the signed transaction" · "The Transmitter shows the result" |
| P-89 | Waiting step question page, the question (one per waiting step, in P-87 order) | "Does the Transmitter show the data to sign?" · "Does the offline wallet show the signed transaction?" · "Does the Transmitter show the result?" |
| P-90 | Waiting step question page, the keys | "Yes" · "No" |
| P-91 | Round scan plate, Text view, paste field label | "Paste the text of {payload}" |

**Removed (owner 2026-11-16):** "Scan 1 of 3", "Scan 2 of 3", "Scan 3 of 3",
"Scan 1 of 2", "Scan 2 of 2"; P-18's keys "I know the result" and "Cancel this
transaction". P-18's title, line and "Start the request again" stay.

**Approved words reused in a new place:** P-18's title, line and "Start the
request again" on the last step's page; P-24 under Copy on the Signed plate;
P-51 "Valid until ledger {n}" in the Transmitter's validity window; the shipped
"None." (`transmitter-words.ts` NONE) as the DestinationTag value when there is
no tag; P-65's "The app read the code." before the progress page opens.
