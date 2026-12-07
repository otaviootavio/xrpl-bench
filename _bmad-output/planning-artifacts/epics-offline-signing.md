---
stepsCompleted: ['step-01-validate-prerequisites', 'step-02-design-epics', 'step-03-create-stories', 'step-04-final-validation']
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-offline-signing-2026-11-07/prd.md
  - _bmad-output/planning-artifacts/architecture/architecture-xrpl-wallet-offline-signing-2026-12-07/ARCHITECTURE-SPINE.md
  - _bmad-output/specs/spec-offline-signing/SPEC.md
  - _bmad-output/specs/spec-offline-signing/stories.yaml
  - _bmad-output/specs/spec-offline-signing/round-guide.md
  - _bmad-output/specs/spec-offline-signing/route-checks.md
---

# xrpl-wallet — Offline Signing — Epic Breakdown

## Overview

**This document is retroactive.** Offline signing shipped in PR #66 (merged; all 19 `stories.yaml` stories done) with a PRD and a spec, but — unlike every sibling feature of comparable size — without an architecture spine, an epics file, or `sprint-status.yaml` entries. This file is the missing middle layer: it decomposes the already-shipped work into epics and stories the same way `epics-passkey-signing.md` does for its feature, so the tracker can carry this feature the same way it carries every other one. Nothing here is a new design or a new requirement; every epic and story below describes what the shipped code in `src/` already does, derived from the PRD (OS-FR-1 to OS-FR-24), the architecture spine (`architecture-xrpl-wallet-offline-signing-2026-12-07`, AD-59 to AD-69), `SPEC.md`'s own capabilities (CAP-1 to CAP-23), and `stories.yaml`'s 19 stories, which map **one-to-one** onto the 19 stories below (see the table in each epic). No story here splits or merges a `stories.yaml` entry.

It is a **separate file** from `epics.md` and every other `epics-*.md`, which are left untouched. Epic numbering continues from Epic 26, the last one the tracker holds (`_bmad-output/implementation-artifacts/sprint-status.yaml`, confirmed against every `epics-*.md`'s own highest heading): Epics 27 to 31.

Grouping rationale: `stories.yaml`'s own `spec_checkpoint`/`done_checkpoint` marks (stories 2, 3, 4, 6, 7, 9, 11, 13 spec-checkpointed; 2, 6, 9, 12 done-checkpointed) cluster around five natural user journeys, which is how the five epics below are drawn — not by technical layer. Story 13 (animated QR) is folded into Epic 28 alongside the first flow that actually uses it (story 6), rather than standing alone as a technical-milestone epic with no payoff of its own — `epics-routed-step-flows.md` follows the same rule for its own routing mechanism.

## Requirements Inventory

### Functional Requirements

(`_bmad-output/planning-artifacts/prds/prd-offline-signing-2026-11-07/prd.md` — "offline signing", OS-FR-1 to OS-FR-24. Summarized here; `prd.md` is authoritative.)

OS-FR-1: Every Wallet has exactly one kind — Online, Offline, or Transmitter — each its own type with its own screens; existing records read as Online with no migration.

OS-FR-2, OS-FR-7, OS-FR-8: The create/import quiz asks "Online wallet or offline wallet?" in step 1; an Offline Wallet always uses a Stored Seed (no Seed Method question, never a Passkey-Derived Seed).

OS-FR-3, OS-FR-4: A Transmitter Wallet is added from the chooser (Label, Network, no Seed) and can be Synced to an address for a read-only view.

OS-FR-5, OS-FR-6, OS-FR-7: A Wallet's kind can change ("Change to an offline wallet" / "Change to an online wallet"), each with its own consequence text; a Was-online mark is permanent once set.

OS-FR-9, OS-FR-10: Every write, from every Wallet kind, passes through one Transmit step; a per-Wallet "Show the signed transaction before sending" setting is available (off by default) on Online and Transmitter Wallets.

OS-FR-12: The five consequence texts (A through E) are fixed, ASD-STE100 wording, approved by the owner 2026-11-07; UX may lay them out but not reword them without a PRD change.

OS-FR-11: An Offline Wallet hands its Signed Transaction out by QR and never transmits.

OS-FR-13, OS-FR-14, OS-FR-15, OS-FR-16: The Offline-builds route — an Offline Wallet Builds a transaction, asks a Transmitter for Data to Sign by QR, signs, and a retry never pays twice.

OS-FR-17, OS-FR-18: The Transmitter-builds route — a Synced Transmitter Builds an Unsigned Transaction for any write, and the Offline Wallet shows every field before signing.

OS-FR-19: "Operating another account" (FR-75) and "Two-device signing by QR" (FR-78) are retired, with no migration.

OS-FR-20: A key wallet records the Account it Signs for separately from its own key address.

OS-FR-21: Regular Key and master key changes are allowed whenever the ledger allows, with warnings (W1-W5) and no app-invented refusal.

OS-FR-22: A Synced Transmitter shows the Account's delegates.

OS-FR-23: The user is warned against using one Seed on more than one Network.

OS-FR-24: A payload too big for one QR code moves as an animated QR with fountain codes (UR, BCR-2020-005).

### Additional Requirements

(from `SPEC.md`'s own capabilities, CAP-1 to CAP-23 — this feature's requirements source below PRD altitude; see `SPEC.md` for full intent/success text per capability)

CAP-1..CAP-6: Wallet kinds, the create/import quiz question, the Transmitter Wallet and Sync, change of kind, the one Transmit step, "Show before sending."

CAP-7..CAP-10: The Offline-builds route end to end, including retry-without-paying-twice.

CAP-11: The Transmitter-builds route.

CAP-12..CAP-16: Retirement of the two old mechanisms, Signs-for, Regular/Master Key warnings, delegates shown, one-Seed-one-Network warning.

CAP-17, CAP-20, CAP-21, CAP-22: Animated QR, the QR-code/Text switch on every hand-off plate and scan plate, accepting a payload with no Network named.

CAP-18, CAP-19, CAP-23: The round guide's step-table/step-page/question-page chrome on both routes, and the Transmitter's live validity window.

(from the architecture spine, AD-59 to AD-69 — see the spine for full Binds/Prevents/Rule text per decision)

- AD-59: A Wallet has exactly one of three mutually exclusive kinds, enforced at the type level (`KeyWalletMeta` vs `TransmitterMeta`).
- AD-60: Signs-for is two fields (`address`/`keyAddress`) on one record, not a second stored view.
- AD-61: Every round-bearing flow owns its own dedicated module-level round store; a static step table plus `now` is the one source of step Done-ness.
- AD-62: Retry-without-paying-twice is content-hash based (`buildHashOf`).
- AD-63: Every QR hand-off is a UR with fountain codes, hand-rolled in-repo, no new dependency.
- AD-64: The Transmit step is the one choke point for every write, from every Wallet kind.
- AD-65: Regular Key/Master Key changes are warn-never-refuse; a key change is only trusted once ledger-validated.
- AD-66: The two older per-account-control mechanisms are retired at the route level, with no migration.
- AD-67: The round guide's chrome is one reusable pattern across both routes' four step tables.
- AD-68: The validity window is one narrow, explicitly scoped exception to "Transmit reads the ledger only on an explicit scan/Send."
- AD-69: A payload naming no Network is taken as the Wallet's own, disclosed, not solved.

### UX Design Requirements

No `bmad-ux` contract specific to this feature; UX behavior lives in `round-guide.md` (screens, strings P-1 to P-91, and the per-story browser checks) and `consequence-texts.md` (texts A through E and the irreversible-class confirms). Both are companions of `SPEC.md` and are not re-derived here.

### FR Coverage Map

OS-FR-1, OS-FR-2, OS-FR-3, OS-FR-4, OS-FR-5, OS-FR-6, OS-FR-7, OS-FR-8, OS-FR-9, OS-FR-10, OS-FR-12 (texts A/B/C/D/E), OS-FR-22, OS-FR-23: Epic 27
OS-FR-24 (animated QR foundation), OS-FR-11, OS-FR-13, OS-FR-14, OS-FR-15, OS-FR-16: Epic 28
OS-FR-17, OS-FR-18: Epic 29
OS-FR-19, OS-FR-20, OS-FR-21: Epic 30
OS-FR-24 (plates), OS-FR-9 (no-network paste), OS-FR-11, OS-FR-13, OS-FR-14, OS-FR-16: Epic 31
AD-59, AD-64: Epic 27
AD-61, AD-62, AD-63: Epic 28
AD-61 (Transmitter-builds store): Epic 29
AD-60, AD-65, AD-66: Epic 30
AD-67, AD-68, AD-69: Epic 31

Every OS-FR-1 through OS-FR-24 is accounted for above; none is skipped.

## Epic List

### Epic 27: Every Wallet has a kind, and every write passes through one choke point
A Wallet is Online, Offline, or Transmitter, chosen at creation or changed later; a Transmitter can be added and Synced; every write — from any kind — reaches the ledger through one Transmit step, with an optional preview.
**Requirements covered:** OS-FR-1, OS-FR-2, OS-FR-3, OS-FR-4, OS-FR-5, OS-FR-6, OS-FR-7, OS-FR-8, OS-FR-9, OS-FR-10, OS-FR-12, OS-FR-22, OS-FR-23 (CAP-1 to CAP-6, CAP-15, CAP-16; AD-59, AD-64)
**Stories (stories.yaml 1-5):** 27.1 = story 1, 27.2 = story 2, 27.3 = story 3, 27.4 = story 4, 27.5 = story 5

### Epic 28: An Offline Wallet signs a transaction fully offline, device to device, by QR
The animated-QR foundation every hand-off needs, then the Offline-builds route end to end: an Offline Wallet Builds a transaction, a Transmitter answers it, the Offline Wallet signs and the retry path never pays twice, extended to trust lines and key actions.
**Requirements covered:** OS-FR-24 (QR mechanism), OS-FR-11, OS-FR-13, OS-FR-14, OS-FR-15, OS-FR-16 (CAP-7 to CAP-10, CAP-17; AD-61, AD-62, AD-63)
**Stories (stories.yaml 13, 6, 7, 8):** 28.1 = story 13, 28.2 = story 6, 28.3 = story 7, 28.4 = story 8

### Epic 29: A Synced Transmitter builds any write for the Offline Wallet to sign
The Transmitter-builds route: a Synced Transmitter Builds an Unsigned Transaction for any write the app can make, and the Offline Wallet reads and signs it, field by field.
**Requirements covered:** OS-FR-17, OS-FR-18 (CAP-11; AD-61)
**Stories (stories.yaml 9):** 29.1 = story 9

### Epic 30: Keys can point elsewhere, safely, and the old way to do it retires
A key can Sign for another Account; any Regular Key or master key change the ledger allows is offered with plain warnings and no invented refusal; the two mechanisms this replaces are gone, with no migration.
**Requirements covered:** OS-FR-20, OS-FR-21, OS-FR-19 (CAP-12 to CAP-15; AD-60, AD-65, AD-66)
**Stories (stories.yaml 10, 11, 12):** 30.1 = story 10, 30.2 = story 11, 30.3 = story 12

### Epic 31: Every hand-off reads clearly, and every round shows its own progress
A QR-or-text switch on every hand-off and scan plate; a pasted payload naming no Network is accepted and disclosed; both routes get the round guide's step table, step pages and question pages; the Transmitter shows its live validity window.
**Requirements covered:** OS-FR-24 (plates), OS-FR-9 (no-network paste), OS-FR-11, OS-FR-13, OS-FR-14, OS-FR-16 (CAP-18 to CAP-23; AD-67, AD-68, AD-69)
**Stories (stories.yaml 14-19):** 31.1 = story 14, 31.2 = story 15, 31.3 = story 16, 31.4 = story 17, 31.5 = story 18, 31.6 = story 19

## Epic 27: Every Wallet has a kind, and every write passes through one choke point

### Story 27.1: Wallet kind on the record and the chooser card

*Source:* `stories.yaml` story 1; CAP-1

As a Wallet owner,
I want every Wallet to show whether it is Online, Offline or Transmitter, and to open into the screens that kind actually has,
So that an Offline Wallet never offers a balance or a Send, and a Transmitter never offers to sign.

**Acceptance Criteria:**

**Given** a Wallet record written by a build before this feature
**When** the chooser reads it
**Then** it reads as an Online Wallet with no migration step and no change to its address (AD-59)

**Given** an Offline Wallet
**When** its screens render
**Then** they are New transaction, Sign, Receive (no ledger read), its signed list, and Local settings — never a balance or history screen

**Given** a Transmitter Wallet
**When** its screens render
**Then** they are Transmit and Local settings when unsynced, plus a read-only Account view and New transaction once Synced (CAP-3)

**And** a Transmitter Wallet never changes kind, since it holds no key to become Online or Offline with (AD-59)

### Story 27.2: One Transmit step, and "Show the signed transaction before sending"

*Source:* `stories.yaml` story 2; CAP-5, CAP-6; spec and done checkpoint

As a Wallet owner of any kind,
I want every signed transaction to pass through one shared check before it reaches the ledger,
So that a signature, an Account, a Network mismatch, or an expired window is caught the same way regardless of which kind of Wallet produced the signature.

**Acceptance Criteria:**

**Given** a Signed Transaction from any Wallet kind
**When** it reaches the Transmit step
**Then** it verifies the signature, the expected Account (Synced address, else the answered request's Account, else a user-confirmed value), the Network, and that `LastLedgerSequence` has not passed, re-checked against the ledger itself (AD-64)

**Given** today's online sending, before this feature
**When** the setting "Show the signed transaction before sending" is off (its default, for every Wallet, new and existing)
**Then** online sending behaves exactly as it did before this feature shipped

**Given** the setting is turned on for an Online or Transmitter Wallet
**When** a transaction is signed
**Then** the hash, decoded fields and a copy button show, then "Send it to the ledger?"; declining sends nothing, and declining or copying both warn the blob stays valid and sendable by anyone holding it until its window ends (CAP-6)

### Story 27.3: Create and import ask for the kind; the Offline Wallet

*Source:* `stories.yaml` story 3; CAP-2, CAP-16; spec checkpoint

As a user creating or importing a Wallet,
I want to choose Online or Offline in the first quiz step, with its consequence stated before I continue,
So that an Offline Wallet is set up correctly from the start — no Node, always a Stored Seed, the Mainnet safeguards intact.

**Acceptance Criteria:**

**Given** quiz step 1
**When** the user reaches "Online wallet or offline wallet?"
**Then** text A (Online) or text B (Offline) shows and must be acknowledged before continuing

**Given** Offline is chosen
**When** later questions render
**Then** the Node question is dropped, the Network question stays, the Seed Method question is dropped (an Offline Wallet always uses a Stored Seed, never a Passkey-Derived Seed), and the Mainnet safeguards apply exactly as they do online

**Given** import into an Offline Wallet
**When** the user proceeds
**Then** text E shows and must be acknowledged

**And** the one-Seed-one-Network warning (OS-FR-23) shows for every kind that holds a Seed, before the Seed is saved

### Story 27.4: Transmitter Wallet, Sync to an address, delegates shown

*Source:* `stories.yaml` story 4; CAP-3, CAP-15; spec checkpoint

As a user with a second phone,
I want to add it as a Transmitter Wallet and optionally Sync it to an Account,
So that it can carry Signed Transactions to the ledger and show me that Account's read-only state, including its delegates.

**Acceptance Criteria:**

**Given** the chooser's "Add a Transmitter Wallet" action
**When** the user fills in Label and Network
**Then** a Wallet is created with no Seed, its own Node, its own Open Check and auto-lock (FR-65, required on Mainnet), and no written-Seed or passkey-origin safeguard (AD-59)

**Given** a Transmitter Wallet, synced or not
**When** it is used
**Then** it never offers to sign anything, unsynced or Synced

**Given** a Synced Transmitter
**When** its Account view renders
**Then** balance, history and trust lines show read-only, and delegates show in words — "none" when there are none, "unknown" on a failed read, with no control to set or remove one (CAP-15)

**And** the same address used by an Offline Wallet and a Transmitter Wallet on one device is warned, never refused

### Story 27.5: Change a Wallet's kind, and the Was-online mark

*Source:* `stories.yaml` story 5; CAP-4

As a Wallet owner,
I want to change a key Wallet between Online and Offline from its own settings, seeing the consequence each time,
So that I can move a Wallet's key off or back onto a connected device deliberately, never by accident.

**Acceptance Criteria:**

**Given** an Online key Wallet
**When** "Change to an offline wallet" is confirmed
**Then** text C shows, the Node is removed, Network/address/Seed/checks are kept, and the Wallet's record permanently gains the Was-online mark

**Given** an Offline key Wallet, whether it carries the Was-online mark or was imported directly as Offline and never carries it
**When** "Change to an online wallet" is confirmed
**Then** text D shows as an irreversible-class action (confirm plus Signing Check), the Network is kept, a Node is asked for, and the same address on the same Network is refused — the mark is not a precondition for this action

**And** the Was-online mark is never set on a Wallet that was imported directly as Offline, and survives a later online-and-back-to-offline cycle unchanged

## Epic 28: An Offline Wallet signs a transaction fully offline, device to device, by QR

### Story 28.1: Animated QR with fountain codes for every payload

*Source:* `stories.yaml` story 13; CAP-17; spec checkpoint

As an Offline Wallet owner moving a payload too large for one QR code,
I want it to move as an animated series of QR frames instead,
So that a large transaction can still cross by camera, with no size ceiling the single-frame codec would otherwise impose.

**Acceptance Criteria:**

**Given** any of the four payload kinds (Data-to-Sign Request, Data to Sign, Unsigned Transaction, Signed Transaction)
**When** its encoded UR message is 500 bytes or fewer
**Then** it shows as one still QR code; otherwise it shows as an animated series of fountain-coded frames (AD-63)

**Given** an animated series
**When** frames play
**Then** they change not more than three times each second, with Pause and next-frame controls, starting paused under `prefers-reduced-motion`

**Given** a scan in progress
**When** the camera reads frames in any order, including a stray frame from a different payload
**Then** the scanner tolerates up to 3 foreign frames before restarting on the new payload, and accepts only a complete, checksum-correct payload (AD-63)

**And** this story is built and merged before story 6 (28.2), which is the first flow to use it

### Story 28.2: Offline Send end to end by the Offline-builds route

*Source:* `stories.yaml` story 6; CAP-7, CAP-8, CAP-9, CAP-10 without retry; spec and done checkpoint

As an Offline Wallet owner,
I want to build a payment, have a Transmitter answer it, and sign it myself, then have the Transmitter send the result,
So that my key never touches a connected device, end to end, across three QR scans.

**Acceptance Criteria:**

**Given** an Offline Wallet's New transaction screen
**When** the user builds a Payment
**Then** every read it needs (destination, reserve, trust lines) is stated as coming from the Transmitter, never guessed or shown as zero, and the Build is kept until signed and recorded or the request changes (CAP-8)

**Given** the kept Build, after review
**When** the Offline Wallet shows its Data-to-Sign Request by QR
**Then** nothing in the Build can change without restarting the request, and a Transmitter scanning it runs every online pre-flight check Send already runs before answering (CAP-9)

**Given** a well-formed Data to Sign matching the kept Build's request ID and content hash
**When** the Offline Wallet signs
**Then** it never transmits — its last screen is the Signed Transaction as a QR, stating the Network and that it is not sent until a Transmitter sends it (CAP-7)

**And** three QR scans move the whole round, with no field typed twice (OS-SM-1)

### Story 28.3: Retry without paying twice

*Source:* `stories.yaml` story 7; CAP-10 retry; spec checkpoint

As an Offline Wallet owner retrying a Build I already signed,
I want the app to recognize it as the Same Build and tell me plainly which of the three retry cases applies,
So that I never accidentally pay the same Build twice under two different Sequences.

**Acceptance Criteria:**

**Given** a Build that hashes identically to a `SignedRecord` already in the Wallet's signed list, which survives a lock and a reload even though the round itself does not (`buildHashOf`, AD-62)
**When** a new Data to Sign arrives for it
**Then** the earlier signing's record shows, and re-signing reuses its Sequence unless the user explicitly confirms "This is a new payment"

**Given** a received Sequence higher than the one last signed (the `higher` case, P-20)
**When** this is reported to the user
**Then** it reads "probably went through, check before paying again" — never as a plain failure, and nothing is re-signed unless the user confirms "this is a new payment"

**Given** a received Sequence equal to the earlier one, but the received ledger index has already reached the earlier signing's `LastLedgerSequence` (the `passed` case, P-21)
**When** this is reported
**Then** P-21 says the earlier signing can never apply; this one is signed with the received Sequence

**Given** a received Sequence equal to the earlier one with its window still open, or any *lower* received Sequence (impossible on a correct ledger, so the ledger index that came with it is not trusted to prove the window passed) (the `same-sequence` case, P-22)
**When** this is reported
**Then** the earlier Sequence is reused with no new Sequence offered, and at most one of the two can ever apply

**And** a `tefPAST_SEQ` outcome at the Transmit step itself is reported the same way (`sent-before`, P-23), never as a plain failure

**And** no signed blob is ever stored; only the signed list (no secret, survives a lock) and the content hash drive the comparison

### Story 28.4: Offline-builds route for trust lines and key actions

*Source:* `stories.yaml` story 8; CAP-8, CAP-9 extended

As an Offline Wallet owner,
I want the same Offline-builds round that signs a Payment to also sign a trust line change, a Regular Key change, or a master key change,
So that every write type this app can make is reachable fully offline, not just Send.

**Acceptance Criteria:**

**Given** the Offline-builds route
**When** the Build is a Trust Line, Regular Key, or Master Key change instead of a Payment
**Then** the same kept-Build, Data-to-Sign-Request, sign, and transmit shape from story 28.2 applies unchanged

**Given** a Regular Key Build
**When** the new address is entered on the offline device
**Then** it is typed or scanned there, never carried from an online source

**And** the Transmitter's key-state read (master key on/off, existing Regular Key) is shown to the offline side before the Signing Check, exactly as CAP-9 requires

## Epic 29: A Synced Transmitter builds any write for the Offline Wallet to sign

### Story 29.1: Transmitter-builds route for every write

*Source:* `stories.yaml` story 9; CAP-11; spec and done checkpoint

As a Synced Transmitter owner,
I want to build any write the app can make — not just what the Offline Wallet itself can construct — and hand it to the Offline Wallet to sign,
So that the Offline Wallet can act on every transaction type without needing its own build logic for each.

**Acceptance Criteria:**

**Given** a Synced Transmitter
**When** it Builds an Unsigned Transaction for any write type the app supports
**Then** `LastLedgerSequence` is set to the validated index plus `OFFLINE_LEDGER_WINDOW` (150 ledgers, owner-confirmed 2026-11-15 — two animated QR scans and a full review do not fit in the online send's 20-ledger window)

**Given** the Unsigned Transaction, shown to the Offline Wallet
**When** it reviews before signing
**Then** every field and flag shows in words, the Network shows large, and the expiry window shows plainly

**Given** a field the Offline Wallet cannot show in words, a foreign Network or Account, a pre-set signature, a Fee over the cap, or a partial payment
**When** review runs
**Then** it refuses and signs nothing — strong warnings show on the separately-listed risky fields before any refusal-free case proceeds

## Epic 30: Keys can point elsewhere, safely, and the old way to do it retires

### Story 30.1: A key that Signs for another Account

*Source:* `stories.yaml` story 10; CAP-13

As a key Wallet owner whose key is a Regular Key on another Account,
I want that relationship recorded on my Wallet, separate from my own key address,
So that every offline check, the Data-to-Sign Request, and the chooser card all show and use the Account I actually sign for.

**Acceptance Criteria:**

**Given** an Online or Offline key Wallet
**When** the user sets "This key signs for another account" at create, import, or later in settings
**Then** the Signs-for Account is recorded separately from `keyAddress` on the same record (AD-60), not as a second stored view

**Given** an in-app Regular Key change that sets this Wallet's key as the new Regular Key
**When** the change is ledger-validated
**Then** adopting the new Account as Signs-for is offered (AD-65's validated-before-trusted gate)

**And** the offline checks compare a transaction's Account against the Signs-for Account and its signing key against this Wallet's own `keyAddress`; FR-93's same-address refusal compares Signs-for Account and Network, not raw address alone

### Story 30.2: Regular Key and master key warnings

*Source:* `stories.yaml` story 11; CAP-14; spec checkpoint

As a Wallet owner of any kind,
I want to set, replace, or remove a Regular Key, and turn the master key off or on, whenever the ledger itself allows it,
So that the app never blocks a legitimate key change of my own, while still warning me plainly about the risky ones.

**Acceptance Criteria:**

**Given** any Regular Key address the user enters
**When** the transaction is sent
**Then** the app adds no refusal of its own; only the ledger's own refusals (`temBAD_REGKEY`, `tecNO_ALTERNATIVE_KEY`, `tecNEED_MASTER_KEY`) are shown, in plain words, never as a raw code

**Given** a previously-read key state showing a Regular Key is set
**When** a transaction would change or remove it
**Then** warning W5 (`endsSetRegularKey`) shows before the Signing Check; an unread or unknown state warns nothing for this case

**Given** master key on, with a validated Regular Key already set
**When** the user turns the master key off
**Then** it stays irreversible-class (typed "turn off" confirm phrase plus the Signing Check), the same treatment as offline-to-online (story 5); turning it back on afterward is signed by the Regular Key and is not itself irreversible-class

**Given** a `SetRegularKey` to a known black-hole address while the master key is known off and no signer list exists
**When** the user attempts to send it
**Then** it is a second, separately-decided irreversible-class gate (`blackHoleLockout`, owner 2026-11-15, a SPEC deviation from CAP-14's text — the same typed-phrase-plus-Signing-Check shape as master-key-off, not one of the five named W-numbered warnings, wired into both the Offline and Transmitter New-transaction screens)

### Story 30.3: Retire Operating another account and Two-device signing

*Source:* `stories.yaml` story 12; CAP-12; done checkpoint

As the project maintaining this app,
I want the two older per-account-control mechanisms removed from Local settings with no migration,
So that one signing model (Wallet kinds plus Signs-for) replaces two, instead of living alongside them.

**Acceptance Criteria:**

**Given** Local settings
**When** this story ships
**Then** "Operating another account" (FR-75) and "Two-device signing by QR" (FR-78) no longer appear, and `route.ts`'s `RETIRED_SEGMENTS` names both (AD-66)

**Given** a Wallet that operated another account before this feature shipped
**When** the update applies
**Then** it is not converted or migrated — the operator re-creates the setup under Wallet kinds and Signs-for

**And** the product PRD's planned-change pointers for FR-75 and FR-78 read as replaced (`product-prd-changes.md`), and this story runs last, once Signs-for (30.1) and the key warnings (30.2) already exist

## Epic 31: Every hand-off reads clearly, and every round shows its own progress

### Story 31.1: Hand-off plates: QR code / Text switch, raw text and Copy

*Source:* `stories.yaml` story 14; CAP-20

As a user moving a payload between two phones,
I want a plain-text alternative to the QR code on every hand-off plate,
So that I can paste it by hand if scanning is inconvenient, without losing any of the QR path's own checks.

**Acceptance Criteria:**

**Given** the Request, Data to Sign, Unsigned, and Signed hand-off plates
**When** the user switches from "QR code" to "Text"
**Then** the raw JSON (carrying the `xrplBench` field) shows, never the `ur:` wire form

**Given** the Text view on the Signed plate
**When** it renders
**Then** a Copy button shows (P-24), present only in Text view on every plate

**And** every paste field that accepts this text checks it exactly as it would check a scanned code — no relaxed path for the typed/pasted form

### Story 31.2: Pasted transaction with no network named

*Source:* `stories.yaml` story 15; CAP-21

As a user pasting a hex transaction blob or JSON missing the `xrplBench` field,
I want it accepted and treated as meant for my Wallet's own Network, with that said plainly before I sign or send,
So that a cold paste from an external source still works, with the limitation disclosed rather than hidden.

**Acceptance Criteria:**

**Given** a hex `tx_blob` paste or Signed JSON without `xrplBench` on Transmit, or Unsigned JSON without it on offline Sign
**When** it is accepted
**Then** text P-74 (or P-82 on the Transmitter) shows above the checks or fields, stating the Network assumption, before Sign or Send (AD-69)

**Given** a paste naming a Network that does not match the Wallet's own
**When** it is checked
**Then** it is refused

**And** a paste that does name its own matching Network shows P-25 unchanged, with no behavior change from before this story

### Story 31.3: Round scan plate: QR code / Text switch and the square camera key

*Source:* `stories.yaml` story 16; CAP-22

As a user scanning a payload into a round,
I want the same QR-code/Text switch on the scan side, with a clearly pressable camera control,
So that scanning and pasting feel like one consistent mechanism across every step of a round.

**Acceptance Criteria:**

**Given** any of the four round scanners
**When** the QR code view renders
**Then** a 4rem square camera key with a drawn camera icon shows, whose accessible name and tooltip read "Scan {payload} with the camera"

**Given** the Text view
**When** it renders
**Then** the paste field is labelled "Paste the text of {payload}" (P-91)

**And** a refused paste clears the field and returns the camera key to being the primary control

### Story 31.4: Round guide when the offline wallet starts

*Source:* `stories.yaml` story 17; CAP-18, CAP-19

As an Offline Wallet owner mid-round,
I want a progress page listing every step's state, a dedicated page per step, and a question page for each waiting step,
So that I always know where the round stands on both phones, and can back out to my Wallet without losing my place.

**Acceptance Criteria:**

**Given** the Offline-builds round (8 steps on the offline phone, 5 on the Transmitter)
**When** the progress page renders
**Then** every step shows Done, Now, or blank, driven by the round's own progress field, never by a separately stored flag (AD-61, AD-67)

**Given** "Back to Wallet" while the Wallet stays unlocked
**When** the user returns to the round later
**Then** it resumes at the same step

**Given** a lock closes on either phone
**When** the round is checked afterward
**Then** it is erased on both phones, with no exception (AD-61)

**And** "Scan n of 3" and the old "I know the result" / "Cancel this transaction" keys are gone, replaced by the step table and "Record the result." as the offline phone's own last step

### Story 31.5: Round guide when the Transmitter starts

*Source:* `stories.yaml` story 18; CAP-18, CAP-19

As a Transmitter owner mid-round,
I want the same step-table/step-page/question-page pattern applied to the Transmitter-builds route,
So that this route behaves identically to story 31.4's, reusing the same components rather than a second design.

**Acceptance Criteria:**

**Given** the Transmitter-builds round (5 steps on each phone)
**When** the progress page renders
**Then** it reuses story 31.4's step-table component unchanged, against `transmitter-builds-round.ts`'s own progress field

**Given** the offline phone's last step on this route
**When** it renders
**Then** it has no retry key, unlike story 31.4's offline-starts route

**And** "Scan n of 2" is gone from this route the same way "Scan n of 3" was gone from the other

### Story 31.6: Validity window on the Transmitter

*Source:* `stories.yaml` story 19; CAP-23

As a Transmitter owner holding a signed transaction mid-round,
I want to see how much of its validity window is left, updating live,
So that I know whether there is still time to finish the round before the transaction can no longer be sent.

**Acceptance Criteria:**

**Given** the Transmitter's progress page or Transmit page, once it knows `LastLedgerSequence`
**When** it renders
**Then** it shows P-51, a progress bar, and a caution lamp (P-80/P-81) that lights at 30 ledgers or fewer remaining (AD-68)

**Given** a failed or stale ledger read (10-second freshness)
**When** the strip re-renders
**Then** it keeps the static "Valid until ledger {n}" line but drops the bar, the lamp, and both ledger-count lines — never a dimmed or partial state, and the send guard itself never relaxes because the read went stale

**And** the offline phone never shows a countdown — this story is Transmitter-only, the narrow exception AD-68 names
