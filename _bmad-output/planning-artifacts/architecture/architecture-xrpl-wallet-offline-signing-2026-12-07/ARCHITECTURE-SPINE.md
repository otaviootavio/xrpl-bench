---
name: 'XRPL Bench — Offline Signing (Wallet Kinds, Round Guide, Animated QR)'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'layered, two sealed boundaries (inherited) — a third Wallet kind (Transmitter) with no signing capability at the type level, a dedicated module-level round store per round-bearing flow, and one shared QR codec/chrome layer reused across every hand-off'
scope: 'Retroactive documentation of the already-shipped offline-signing feature (PR #66, merged; PRD OS-FR-1..24; spec-offline-signing SPEC.md CAP-1..23; stories.yaml 1-19, all done). Records the architecture the shipped code embodies — Wallet kinds, Signs-for, the four round stores and their lock-erasure rule, animated-QR fountain codes, the Transmit choke point, Regular Key/Master Key warn-never-refuse, retirement of the two older per-account-control mechanisms, the round-guide chrome, and the validity window. No design decision is made here; every AD is derived from reading the real code, not invented.'
status: final
created: '2026-12-07'
updated: '2026-12-07'
binds: [AD-59, AD-60, AD-61, AD-62, AD-63, AD-64, AD-65, AD-66, AD-67, AD-68, AD-69]
sources:
  - _bmad-output/planning-artifacts/prds/prd-offline-signing-2026-11-07/prd.md
  - _bmad-output/specs/spec-offline-signing/SPEC.md
  - _bmad-output/specs/spec-offline-signing/stories.yaml
  - _bmad-output/specs/spec-offline-signing/round-guide.md
  - _bmad-output/planning-artifacts/architecture/architecture-xrpl-wallet-2026-09-12/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/architecture/architecture-xrpl-wallet-passkey-signing-2026-10-10/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/architecture/architecture-xrpl-wallet-chooser-2026-10-19/ARCHITECTURE-SPINE.md
companions: []
---

# Architecture Spine — Offline Signing

Inherits all three prior spines (main AD-1..17, passkey-signing AD-18..30 plus AD-52, chooser AD-31..51) as binding and read-only; only the subset germane to this feature is restated below. New decisions continue at **AD-59** — `routed-step-flows` (dated 2026-12-06, one day *before* this spine, though its own design work happened weeks after this feature shipped) already claimed AD-53..58; ids are a global, monotonic, never-reused counter across every spine in this repo, not a timeline, exactly as passkey-signing's AD-52 already sits chronologically after chooser's AD-31..51. Every AD below records what the shipped code (PR #66, all 19 stories done) already does, derived from reading `src/` directly plus the PRD/SPEC/stories.yaml/round-guide.md, not a forward design choice — each heading below is marked `[as-built]` to say so explicitly.

**Why this run exists.** This feature shipped with a PRD and a spec+stories.yaml, but — unlike every sibling feature of comparable size — stopped there: no architecture spine, no `epics-offline-signing.md`, and no entries in `sprint-status.yaml`. This spine is the first of those three missing pieces. Nothing here changes behavior; it is the record that should have existed alongside the code from the start.

## Inherited Invariants

| Inherited | From parent | Binds here |
| --- | --- | --- |
| AD-3 (sealed key boundary) | main spine | A Transmitter Wallet holds no Seed at all (AD-59); its Open Check is proven by decrypting known ciphertext the architecture already provides, the same proof shape every other lock uses, with no key material behind it to protect. |
| AD-4 (one key factory, `[GATED]`) | main spine | Every ledger read the round guide and the Transmit step need (destination/reserve/trust-line checks, the validated-ledger poll, the key-state read before a Regular Key/Master Key action) goes through the one factory; AD-68's validity-window exception is scoped exactly as AD-4 already requires any exception to be — named, not silent. |
| AD-18 (Seed record vs Wallet view) | passkey spine | `KeyWalletMeta`'s `address` is the Account (the one ledger identity, per AD-18); `keyAddress` is what the Seed itself derives — the two differ only under Signs-for (AD-60), which is the as-built replacement for AD-18's `addControlledView` relationship. |
| AD-21 (one Open Key per lock) | passkey spine | A Transmitter Wallet gets its own lock like any other Wallet; Sync does not share a lock with the Wallet it reads. |
| AD-32 (one route type; `RETIRED_SEGMENTS`) | chooser spine | `RETIRED_SEGMENTS = ['two-device', 'control']` already names exactly what AD-66 describes being retired — this spine does not add to that list, it explains why those two entries exist. |
| AD-47 (one Network per Wallet) | chooser spine | A Transmitter Wallet has one Network for life like any other Wallet (OS-FR-3); its Synced address is a device-held reference, not a second view with its own Network. |
| CLAUDE.md; the lock-erasure rule (round-guide.md: "A lock erases the round on both phones. The lock rules do not change.") | repo / this feature's own spec | Carried forward verbatim into AD-61/AD-67, and already cited as non-negotiable by `spec-routed-step-flows`'s own architecture pass (this repo, dated 2026-12-06) when it designed routing on top of these same round stores. |

## Invariants & Rules

### AD-59 — A Wallet has exactly one of three mutually exclusive kinds, enforced at the type level `[as-built]`

- **Binds:** `src/lib/crypto/keystore.ts`, `src/lib/wallet-meta.ts`, `src/pages/kind/*`, `src/pages/Main.tsx`
- **Prevents:** a Transmitter acquiring signing capability through a shared shape with a key wallet (a flag that could be forgotten, rather than a field that doesn't exist); a screen checking `kind` as a string instead of narrowing through one function; two kinds disagreeing about which screens exist for a wallet.
- **Rule:** `KeyWalletMeta extends WalletMetaBase` (`kind: 'online' | 'offline'`) carries `address`, `keyAddress`, `algorithm`, `seedMethod`, `signingCheck`, `writtenSeedConfirmedAt?`, `wasOnline?`. `TransmitterMeta extends WalletMetaBase` (`kind: 'transmitter'`) carries only `address: string | null` (the Synced address; `null` means unsynced, and nothing account-scoped mounts for it) — no `keyAddress`, no `algorithm`, no `seedMethod`, no `signingCheck` field exists on this type at all, so a Transmitter cannot hold signing capability by construction, not by convention. `WalletMeta = KeyWalletMeta | TransmitterMeta`; `isKeyWallet(w): w is KeyWalletMeta` lives in `wallet-meta.ts`, apart from `keystore.ts`, so a screen can narrow without loading the keystore module. Each kind owns its own screen set: Online unchanged (`Main.tsx`); Offline (a signer) gets New transaction, Sign, Receive, the signed list, and Local settings, never a balance or history screen; Transmitter (a carrier) gets Transmit and Local settings when unsynced, plus a read-only Account view and New transaction when Synced — its panel set literally changes shape on a Sync change, both wired through the shared `KindShell` (`src/pages/kind/KindWallets.tsx`). A Transmitter's kind never changes (it holds no key, so it cannot become Online or Offline).

### AD-60 — "Signs for another account" is two fields on the one record, not a second stored view `[as-built]`

- **Binds:** `keystore.ts` (`setSignsFor`, `assertStillSignsFor`), `src/lib/signs-for.ts`; replaces passkey spine's `addControlledView` (AD-18, as noted in Inherited Invariants)
- **Prevents:** the retired Controlling-Wallet mechanism's own failure mode — a second stored view that could drift from the record it points at; a key wallet's signing path trusting a Signs-for relationship that was only ever inferred, never asserted at the point of signing.
- **Rule:** `address` is the Account a `KeyWalletMeta` reads and signs for everywhere in the app (the one ledger identity, per AD-18). `keyAddress` is what the Seed itself derives. They are equal for an ordinary Wallet and differ only when the Wallet Signs For another Account via that Account's Regular Key. `signsForTarget(wallets, set, openLocks)` in `signs-for.ts` offers a `KeyWalletMeta` whose `keyAddress` equals a just-set Regular Key as the one that may adopt the new `address`; `keystore.setSignsFor(walletId, account)` is the sole writer; `assertStillSignsFor` is a runtime guard inside the signing path itself, not only a UI-level check.

### AD-61 — Every round-bearing flow owns its own dedicated module-level round store; `now` against a static step table is the one source of step Done-ness `[as-built]`

- **Binds:** `src/lib/offline-round.ts`, `offline-sign-round.ts`, `transmitter-round.ts`, `transmitter-builds-round.ts`, `src/lib/round-steps.ts`; the lock-close teardown path
- **Prevents:** two round-bearing flows sharing a store whose shape fits neither (explicitly rejected in-code for `offline-sign-round.ts`: "neither existing store's shape fits" — a third, dedicated store was written instead of forcing a reuse); a step's done/current/pending state stored as a separate flag that could disagree with the round's own position; round data surviving a lock close in any form.
- **Rule:** Each flow's store is a `Map<walletId, Round>` module-level singleton with its own `subscribe`/`notify` pub-sub and its own `reset*Rounds()` test seam — four stores, not one generic one, because each flow's `phase` shape is genuinely different. Every `Round` carries a `now: number` field, meaningful only against its own matching static `StepTable` in `round-steps.ts` (`OFFLINE_STEPS` 8 rows, `TRANSMITTER_STEPS` 5, `TRANSMITTER_BUILDS_TRANSMITTER_STEPS` 5, `TRANSMITTER_BUILDS_OFFLINE_STEPS` 5), through the one pure `rowStatusOf(now, id)` function (`done`/`now`/`pending` by `id < now` / `=== now` / `> now`) — "static step table, not stored flags" is a named frozen boundary, meaning no second, independent "is this step done" flag exists anywhere to drift from `now`. `phase` is a separate discriminated union carrying business state (what has actually happened), with deliberately distinct named variants rather than a collapsed optional-fields shape, so a check like `phase.name === 'result'` is reliable (used by wake-lock logic and by "Back to Wallet clears a terminal round"). Every store is wiped wholesale the instant its Wallet's lock closes, called from the lock-close teardown path, never persisted, with no exception (OS-FR-13, OS-FR-16) — this "no exception" is scoped to these four round stores specifically; the signed list (AD-62) is a deliberately separate, non-round module that survives a lock on purpose, not a quiet carve-out of this rule.

### AD-62 — Retry-without-paying-twice is content-hash based, not round- or request-id based `[as-built]`

- **Binds:** `offline-round.ts` (`buildHashOf`), `signed-list.ts` (`SignedRecord`, `latestSameBuild`, `retryCaseOf`)
- **Prevents:** a retried round being treated as a wholly new transaction to sign and submit, which would let the same intended payment go out twice under two different Sequences; a lock close (which erases the round itself, AD-61) also erasing the retry's own memory and losing the protection exactly when a lock/reopen is the likely reason a retry is happening at all.
- **Rule:** `buildHashOf()` hashes a fixed-field-order array per build type (Payment, Trust Line, Regular Key, Master Key). The signed list is deliberately **not** part of the round store AD-61 describes: it is kept on the Wallet's own view, surviving a lock and a reload, while the kept Build itself does not (`signed-list.ts`'s own doc comment). A re-typed Build that hashes identically to a `SignedRecord` already in this list — found via `latestSameBuild`, scoped by Account (OS-FR-20) — is the Same Build, regardless of how many locks or rounds separate the two signings: its earlier Sequence is shown and reused, not silently, requiring the user to explicitly confirm "this is a new payment" to override. `retryCaseOf` names three retry cases, not two: `higher` (the received Sequence is higher than the earlier signing's — its own `phase.name === 'retry-higher'`, nothing re-signed unless the user confirms "this is a new payment," P-20); `passed` (an equal received Sequence, but the received ledger index has already reached the earlier signing's `LastLedgerSequence`, so that earlier signing can never apply, P-21); `same-sequence` (an equal received Sequence with the earlier window still open, or any *lower* received Sequence — impossible on a correct ledger, so that case is handled defensively by reusing the earlier Sequence rather than trusting the ledger index that came with it to prove anything — so this one reuses its Sequence with no new one offered (owner, 2026-11-08 — attributed in `signed-list.ts`'s own comment), P-22). The latter two are carried as `phase.retry: 'passed' | 'same-sequence'`, a flat field on the `{name: 'signing'}` phase variant (not nested under a `signing` key), while `higher` is its own phase name, `retry-higher`. No signed blob is ever stored in the list — only public ledger facts (Sequence, hash, LastLedgerSequence, ledger index, Account).

### AD-63 — Every QR hand-off is a Uniform Resource with fountain codes, through one shared encode/decode and one shared scan-accumulation class `[as-built]`

- **Binds:** `src/lib/ur/{bytewords,ur,fountain,xoshiro}.ts` (hand-rolled, in-repo — no new UR/fountain-code library), `src/lib/qr-frames.ts`, `src/lib/qr-codec.ts`, `src/lib/qr-scan-session.ts`, `src/components/wallet/PayloadQr.tsx`
- **Prevents:** a per-screen choice of still-vs-animated (and therefore four slightly different size thresholds or frame rates); a scanner that can't tolerate a stray frame from a different payload without losing all progress on the real one; the old two-device codec's hard single-QR byte cap recurring for a larger payload.
- **Rule:** Every payload (Data-to-Sign Request, Data to Sign, Unsigned Transaction, Signed Transaction) is a UR (BCR-2020-005). One shared decision point, `qr-frames.ts`'s `planQr(text)`, picks a still code when the UR's CBOR message is ≤500 bytes, animated otherwise (250-byte fragments, `ur:<type>/<seqNum>-<seqLen>/<bytewords>`, fountain-mixed past `seqLen`). `FRAME_INTERVAL_MS = 350` (under the WCAG 2.3.1 three-flashes/sec threshold); Pause/Next-frame controls and a reduced-motion-starts-paused rule are shared UI in `PayloadQr.tsx`'s `AnimatedQr`, not reimplemented per screen. `qrcode` (^1.5.4) rasterizes each frame's image, unchanged from before this feature. `@noble/hashes` (2.4.0) supplies `xoshiro.ts`'s SHA-256; `package.json` lists it as a direct dependency, but story 13's own file notes it was already present transitively (through `xrpl`) and was promoted to direct rather than newly added. The UR/bytewords/fountain-code logic itself is first-party code written in-repo, not an adopted library — the "no new dependency" decision is about not taking on a UR/BCR implementation as a package, not a claim that `package.json` gained nothing at all. On the scan side, one shared class, `qr-scan-session.ts`'s `ScanSession`, accumulates frames via a `URDecoder` until a CRC-32-checked complete payload assembles, tolerating `SWITCH_AFTER_FOREIGN = 3` stray frames from a different payload before restarting on the new one — so one crossed camera read never silently drops real progress. `qr-codec.ts` is the one encode/decode module for all four payload kinds plus their raw-text (non-`ur:`) views for the Text-view/Copy fallback; the raw JSON carries an `xrplBench: {network, ledgerIndex}` field the receiving screen reads and strips before any check — never signed, never sent. `stories.yaml` story 13's own text originally called for picking and auditing an existing JavaScript UR library; the hand-rolled approach actually shipped is a recorded change of plan ("library decision of 2026-11-08," the story's own file — not attributed to the owner by name there), not an undocumented drift — wire-compatibility is proven by embedding the Blockchain Commons `bc-ur` reference implementation's own `test.cpp` vectors (21 cases) rather than depending on that library at runtime.

### AD-64 — The Transmit step is the one choke point for every write, from every Wallet kind `[as-built]`

- **Binds:** `src/lib/xrpl/writes.ts` (`checkSignedBlob` — the no-ledger-read checks: Network, signature, Account, partial payment, fee cap; `checkSignedTransaction`, which adds `assertWindowOpen`'s ledger-validated `LastLedgerSequence` check on top; the private `transmit()`, which calls both and then submits; `previewSignedTransaction` and `transmitSignedTransaction`, its two public callers — together the choke point's actual re-verification logic, doc-commented in-code as "The Transmit step's core (OS-FR-9): the one place a Signed Transaction is submitted and its outcome classified, whatever signed it"); `src/lib/transmit-step.ts` (`readySigned`/`sendReady`, the Transmitter-scan-side screen wrapper that calls `transmitSignedTransaction`); replaces the retired two-device codec's own choke point (decisions.md §15.3, same shape re-applied)
- **Prevents:** a signing device's claimed Sequence, Account, Network, or expiry being trusted at send time instead of re-verified; two different submit paths for Online vs Offline/Transmitter-produced signatures.
- **Rule:** Every signed transaction, regardless of which Wallet kind produced it, passes through this one shared verification before submission: `checkSignedBlob` re-verifies the signature, the expected signing Account (the Synced address if one exists, else the answered request's Account, else a user-confirmed value on screen), Network match, and partial-payment/fee-cap; `assertWindowOpen` (called from `checkSignedTransaction`) then checks `LastLedgerSequence` against a validated-ledger index — the caller's own just-read index if it has one (`validatedIndex`), else a fresh read taken at this point — never from a value merely carried along with the signed payload, and a failed read refuses rather than passing. This shared core lives in `writes.ts`, not in `transmit-step.ts`: an Online Wallet's own locally-built-and-signed send reaches it through `submitAndClassify` (also in `writes.ts`; AD-9 inherited), which calls the same private `transmit()` directly, never through `transmit-step.ts`, which exists only for the Transmitter's scan-and-send screen. `showBeforeSending` (Online/Transmitter only, off by default) is the one optional extra confirm layered on top. **Known, owner-accepted residual risk**, carried forward unsolved: on Mainnet, Testnet and Devnet the signature itself does not encode which Network it was made for, so this check stops a mistake, not a Transmitter that is deliberately compromised and submits elsewhere (PRD fact-check case 1, 2026-11-07).

### AD-65 — Regular Key and Master Key changes are warn-never-refuse; a key change is only trusted once the ledger has validated it `[as-built]`

- **Binds:** `src/lib/key-actions.ts`, `key-warnings.ts` (W1–W5 plus `blackHoleLockout`, a sixth, separately-decided gate — see below), `transmit-step.ts`'s `regularKeySetBy`; replaces the retired `lib/master-key.ts`/`MasterKeyControl.tsx` (decisions.md §15.2)
- **Prevents:** the app inventing a refusal the ledger itself doesn't make (which would make an experienced user's own, informed key change unreachable through this app); the Signs-for adoption flow (AD-60) being offered on the strength of an unsent, merely-signed blob, which could never actually take effect.
- **Rule:** The app adds no refusal of its own beyond the ledger's own (`temBAD_REGKEY`, `tecNO_ALTERNATIVE_KEY`, `tecNEED_MASTER_KEY`), surfaced in plain words, never a raw code. `key-warnings.ts`'s W1–W5 are warnings only — e.g. `endsSetRegularKey` (W5) fires only when a previously **read** key state shows a Regular Key is set and the transaction changes or removes it; an unread/unknown state or re-setting the same key warns nothing. `transmit-step.ts`'s `regularKeySetBy(tx, outcome, network)` returns a result only when `outcome.status === 'validated'` — a Signs-for adoption offer is never made from a signed-but-unsent blob, only from a ledger-confirmed outcome. Master-key-off stays irreversible-class (typed/held confirm plus the Signing Check), the same treatment offline-to-online gets. A **second, distinct irreversible-class gate** exists beyond the five named warnings: `blackHoleLockout(newKey, keyState)` fires a Mainnet typed-phrase confirm (the same shape as master-key-off's) when a `SetRegularKey` targets a known black-hole address while the master key is known off and no signer list exists — owner-decided 2026-11-15, after W1–W5 were already named, and wired into both `OfflineNewTransaction.tsx` and `TransmitterNewTransaction.tsx`. This is still warn-never-refuse in character (a disabled Send/Build button gated on a typed phrase, not a hard application-level refusal), not a sixth entry in the W-numbered list, which stays at W1–W5.

### AD-66 — The two older per-account-control mechanisms are retired at the route level, with no migration `[as-built]`

- **Binds:** `route.ts`'s `RETIRED_SEGMENTS` (already present, inherited AD-32); replaces `lib/control.ts`/`addControlledView` and `lib/two-device.ts`/`TwoDeviceSign.tsx` (decisions.md §15.1, §15.3)
- **Prevents:** a dedicated compatibility branch for the old `xrplbench:1:<u|s>:` wire format, which would keep two parallel signing protocols alive indefinitely; a converted/migrated record silently carrying old assumptions (a 2331-byte single-QR cap, a different relationship shape) into the new kind model.
- **Rule:** `two-device` and `control` are parsed by `parseRoute` straight to the Wallet's own shell, never as a distinct screen — not specially detected, simply unrecognized, exactly like any other stale segment. A code in the old wire format reaching the new Transmit step is answered the same way any other malformed payload is: "from a version this one does not understand." No record is converted: a Wallet that operated another account before this feature ships is not migrated; the operator re-creates the setup under the new kinds (no-backward-compat, consistent with the project's standing no-migration stance elsewhere, e.g. chooser spine AD-48).

### AD-67 — The round guide's chrome is one reusable pattern, applied identically across both routes' four step tables `[as-built]`

- **Binds:** `src/components/wallet/StepTable.tsx`, the shared step-page and waiting/question-page shapes, `src/store/round-focus.ts`
- **Prevents:** four bespoke progress-page/step-page implementations (one per flow) drifting from each other in exactly the places a user would notice — row status wording, which rows stay pressable, what Focus mode hides.
- **Rule:** One `StepTable.tsx` renders every flow's progress page (`role="table"`, `aria-current="step"` on the current row); a "Show …" row stays pressable on an earlier Done row until the other phone's own read proves it, except Make/Sign/Send rows, which are never re-pressable once Done. One shared step-page shape: header "Step {n} of {total}" with the step's own words as the one focus-taking heading, then content, then a "Back to the steps" footer. One shared waiting/question-page shape: one Yes/No question per wait row, where "Yes" is "the person's word, not a proof" — the *next own step's own read* is what actually proves the wait resolved, never the Yes answer itself. `useRoundFocus()` (a UI-state concern, not a route) hides the kind's tab selector while any round view is active, replacing it with "Back to Wallet" plus the wallet's own identity (name, kind stamp, Network, "Real funds" on Mainnet). The lock-erasure rule from AD-61 is absolute here too, stated verbatim in `round-guide.md`: a round survives "Back to Wallet" while unlocked and resumes at the same step, but a lock erases it on both phones with no exception — `spec-routed-step-flows`'s own architecture pass (this repo, dated 2026-12-06 but designed weeks after this feature shipped) cites this exact sentence as a non-negotiable constraint it must preserve, not re-decide.

### AD-68 — The validity window is one narrow, explicitly scoped exception to "Transmit reads the ledger only on an explicit scan/Send" `[as-built]`

- **Binds:** `src/hooks/useValidatedLedgerIndex.ts`, `src/lib/validity-window.ts`, `src/components/wallet/ValidityWindowStrip.tsx`
- **Prevents:** a second, undocumented place that polls the ledger outside an explicit user action, which the standing rule (stated in `Main.tsx`'s and `KindShell`'s own doc comments, both updated to name this one exception) exists to rule out; a stale or failed read being shown as if it were still live.
- **Rule:** `useValidatedLedgerIndex` is network-scoped, not account-scoped (a named exception in `query-keys.ts`), polling every 4 seconds, mirroring `useRecommendedFee.ts`'s existing shape. `ledgersLeftOf(lastLedgerSequence, lastValidatedLedger)` is pure subtraction with no internal flooring — a negative or implausibly large value passes through unaltered; any flooring is a display-only concern layered on top, never baked into the number itself. `ValidityWindowStrip` is mounted, and therefore only polls, while actually on screen: both routes' progress pages from the point a signed transaction exists through sending (never on the terminal result step), and the shared Transmit (Send) page, gated by a `showValidityWindow` prop that is `false` on the Transmitter's own pre-round cold-paste entry point. A stale read (10-second freshness) or a failed one drops the progress bar, the caution lamp, and both ledger-count lines immediately, keeping only the static "Valid until ledger {n}" line — never a dimmed or partial state — and the send guard itself never relaxes because the read went stale.

### AD-69 — A payload naming no Network is taken as the Wallet's own, disclosed, not solved `[as-built]`

- **Binds:** the hex/cold-paste acceptance path in the Transmit and Sign screens (OS-FR/CAP-21); the same residual-risk family as AD-64
- **Prevents:** treating "no Network named" as equivalent to "safe to assume nothing," which would hide a real, already-identified limitation behind a silent default.
- **Rule:** A cold hex `tx_blob` paste, or JSON missing the `xrplBench` field, is taken as the Wallet's own Network, with its own disclosure copy shown before Sign/Send. This is an accepted limitation the owner kept deliberately (2026-11-15) rather than refusing the paste outright: a blob meant for another network can still apply here if the same Account and Sequence happen to exist there too. Not a separate bug to fix — the same underlying ledger fact as AD-64 (no Network bound into the signature on these networks) surfaces here a second time, bounded and disclosed rather than solved.

## Stack

One dependency promoted, none newly added for the UR/fountain-code logic itself: `@noble/hashes` (2.4.0) moves from transitive (already pulled in through `xrpl`) to a direct `package.json` dependency, feeding `src/lib/ur/xoshiro.ts`'s SHA-256. `qrcode` (^1.5.4) is unchanged from before this feature and still only rasterizes QR images; it carries no UR/BCR awareness. No UR/BCR-2020-005 or fountain-code package was adopted — that logic is first-party, in `src/lib/ur/`, wire-tested against the Blockchain Commons `bc-ur` reference implementation's own vectors rather than depending on it at runtime (a recorded change from `stories.yaml` story 13's original "pick and audit a library" plan).

## Structural Seed

```text
src/lib/crypto/keystore.ts        # WalletMeta = KeyWalletMeta | TransmitterMeta; setSignsFor, assertStillSignsFor
src/lib/wallet-meta.ts            # isKeyWallet(w)
src/lib/offline-round.ts          # Round, OfflineBuild (Payment|TrustLine|RegularKey|MasterKey), buildHashOf, now/phase
src/lib/offline-sign-round.ts     # OfflineSignRound (3rd dedicated store, Transmitter-builds route, offline side)
src/lib/transmitter-round.ts      # TransmitterRound (Offline-builds route, transmitter side)
src/lib/transmitter-builds-round.ts  # TransmitterBuildsRound (Transmitter-builds route, transmitter side)
src/lib/round-steps.ts            # OFFLINE_STEPS, TRANSMITTER_STEPS, TRANSMITTER_BUILDS_{TRANSMITTER,OFFLINE}_STEPS, rowStatusOf
src/lib/signs-for.ts              # signsForTarget
src/lib/key-warnings.ts           # W1-W5 (endsSetRegularKey, isBlackHole, keyWalletHere, masterOffToBlackHole, regularKeyTester) + blackHoleLockout (2nd irreversible-class gate, not W-numbered)
src/lib/key-actions.ts            # Regular Key / Master Key write actions
src/lib/transmit-step.ts          # Transmitter-scan-side wrapper around writes.ts; regularKeySetBy (ledger-validated gate)
src/lib/xrpl/writes.ts             # checkSignedBlob/checkSignedTransaction/transmit/previewSignedTransaction/transmitSignedTransaction/submitAndClassify -- the choke point's actual core; submitAndClassify (AD-9) is the Online path into the same private transmit()
src/lib/qr-frames.ts              # planQr, FRAME_INTERVAL_MS, STILL_MAX_MESSAGE_BYTES, FRAME_MAX_FRAGMENT_BYTES
src/lib/qr-codec.ts               # encode/decode for request/data-to-sign/unsigned/signed, raw-text views
src/lib/qr-scan-session.ts        # ScanSession, SWITCH_AFTER_FOREIGN
src/lib/ur/{bytewords,ur,fountain,xoshiro}.ts  # first-party UR/fountain-code implementation; xoshiro.ts uses @noble/hashes (direct dep, 2.4.0, already transitive via xrpl)
src/lib/validity-window.ts        # ledgersLeftOf, VALIDITY_WINDOW_FRESHNESS_MS
src/lib/offline-window.ts         # OFFLINE_LEDGER_WINDOW (150)
src/hooks/useValidatedLedgerIndex.ts  # network-scoped poll, mirrors useRecommendedFee.ts
src/components/wallet/StepTable.tsx   # shared progress-page table, beforeTable slot (validity strip)
src/components/wallet/ValidityWindowStrip.tsx
src/components/wallet/PayloadQr.tsx   # still/AnimatedQr switch
src/components/wallet/QrScanner.tsx
src/components/wallet/ChangeKindScreens.tsx  # ChangeToOfflineScreen, ChangeToOnlineScreen (TaskRoute, inherited AD-32)
src/components/wallet/AddTransmitterScreen.tsx  # chooser-side, ADD_TRANSMITTER_PATH (not a TaskRoute)
src/store/round-focus.ts          # useRoundFocus (Focus mode)
src/pages/kind/KindWallets.tsx    # KindShell (shared Offline/Transmitter), OFFLINE_SCREENS/TRANSMITTER_SCREENS
src/pages/kind/{OfflineNewTransaction,OfflineSign,OfflineReceive,OfflineSigned,TransmitScreen,TransmitterNewTransaction,TransmitterAccount}.tsx
src/lib/route.ts                  # RETIRED_SEGMENTS = ['two-device', 'control'] (inherited AD-32)
```

## Capability → Architecture Map

| Capability / FR group | Lives in | Governed by |
| --- | --- | --- |
| OS-FR-1 (Wallet kinds), CAP-1 | `keystore.ts`, `wallet-meta.ts`, `pages/kind/` | AD-59 |
| OS-FR-2/7/8/12 (kind at creation, Was-online, Offline = Stored Seed only, texts A/B/E), CAP-2 | create/import quiz (unchanged architecture per `spec-create-wallet-quiz`), `keystore.ts`, `consequence-texts.md` | AD-59 (inherited quiz architecture, not re-described here) |
| OS-FR-3/4 (Transmitter Wallet, Sync), CAP-3 | `keystore.ts`, `AddTransmitterScreen.tsx` | AD-59 |
| OS-FR-5/6/7/12 (change of kind, Was-online mark, texts C/D), CAP-4 | `ChangeKindScreens.tsx`, `WalletScreens.tsx`, `consequence-texts.md` | inherited AD-32 (TaskRoute) |
| OS-FR-9/10 (Transmit step, show-before-sending), CAP-5/6 | `writes.ts` (core: `checkSignedBlob`, `checkSignedTransaction`, `transmit`, `submitAndClassify` for the Online path), `transmit-step.ts` (Transmitter wrapper) | AD-64 |
| OS-FR-11 (Offline never transmits), CAP-7 | `pages/kind/Offline*` | AD-59 |
| OS-FR-13/14 (Build + Request), CAP-8/9 | `offline-round.ts` | AD-61, AD-62 |
| OS-FR-15 (Transmitter reads + Data to Sign), CAP-9 | `transmitter-round.ts` | AD-61 |
| OS-FR-16 (sign + retry), CAP-10 | `offline-round.ts`, `signed-list.ts` | AD-61, AD-62 |
| OS-FR-17/18 (Transmitter-builds route both sides), CAP-11 | `transmitter-builds-round.ts`, `offline-sign-round.ts` | AD-61 |
| OS-FR-19 (retirement), CAP-12 | `route.ts` | AD-66 |
| OS-FR-20 (Signs for), CAP-13 | `signs-for.ts` | AD-60 |
| OS-FR-21 (Regular/Master Key warnings), CAP-14 | `key-warnings.ts` (W1-W5 + `blackHoleLockout`), `key-actions.ts` | AD-65 |
| OS-FR-22 (delegates shown), CAP-15 | Transmitter Account view | not separately modeled — a read, governed by AD-4 (inherited) |
| OS-FR-23 (one Seed, one Network warning), CAP-16 | quiz/import, every kind | inherited AD-47 |
| OS-FR-24 (animated QR), CAP-17/20/22 | `qr-frames.ts`, `qr-codec.ts`, `qr-scan-session.ts`, `ur/` | AD-63 |
| CAP-18/19 (round guide chrome, lock erasure) | `StepTable.tsx`, `round-focus.ts` | AD-67 |
| CAP-21 (no network named) | hex-paste acceptance path | AD-69 |
| CAP-23 (validity window) | `validity-window.ts`, `ValidityWindowStrip.tsx` | AD-68 |

## Deferred

(Carried forward from the PRD's own Non-goals and SPEC.md's own Non-goals — not re-opened by this spine, listed here so the record is complete.)

- **Multi-signing.** Explicitly out of scope; a later PRD.
- **Making the device provably offline.** The app cannot disable radios or prove a device is offline; "Offline Wallet" names a role, not a verified device state.
- **Hardware wallets** (Ledger, Keystone, etc.). Out of scope.
- **Signing ahead of time / multiple transactions per round (Tickets).** Out of scope; "one transaction per round" holds even across an animated QR's many frames (AD-63).
- **A server or relay between devices.** QR (or raw text) only, no backend, by design.
- **Setting or removing delegates** (`DelegateSet`). Delegates are shown (OS-FR-22) but not managed here.
- **Migrating today's controlled accounts.** No migration; see AD-66.
- **Defending against a compromised online device beyond the decided checks.** Named and accepted (AD-64, AD-69), not solved.

## Documentation gaps this spine closes, and three it does not

This spine is the first of three missing artifacts for this feature; `epics-offline-signing.md` and the `sprint-status.yaml` entries have since landed alongside it, as separate files/edits from this one. Three things noticed while writing this that are **not** fixed here, per the instruction not to touch `spec-offline-signing/` itself:

- `SPEC.md`'s own header line still reads "stories 1 to 13 … are built; the round guide … is planned," which is stale — all 19 stories are done (confirmed by `stories.yaml`, CLAUDE.md's sprint table, and the PR #66 merge). Worth a one-line fix the next time anyone is inside that file for an unrelated reason, but out of scope for this pass.
- `SPEC.md`'s CAP-14 text still describes only W1-W5; it does not mention `blackHoleLockout`, the second irreversible-class gate the owner approved 2026-11-15 (recorded only in story 11's own file, as a documented SPEC deviation). The same one-line-fix-later treatment applies.
- No `docs/decisions.md` section describes this feature; the only adjacent content is §15, which records what offline signing *retired* (AD-66), not what it built. This spine is that missing description; whether it should also be cross-linked from `docs/decisions.md` is an editorial call for the owner, not made here.
