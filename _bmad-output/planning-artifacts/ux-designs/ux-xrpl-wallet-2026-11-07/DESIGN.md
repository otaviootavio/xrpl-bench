---
name: XRPL Bench — Offline Signing (delta)
description: Visual delta for Wallet kinds, the Transmitter Wallet, the two QR routes, the Transmit step and the key warnings. Inherits the repo-root DESIGN.md (The Bench Panel) and the 2026-10-19 chooser delta in full; adds no colour, face or radius token.
status: final
updated: 2026-11-15
inherits:
  - DESIGN.md (repo root)
  - _bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-10-19/DESIGN.md
contract: _bmad-output/specs/spec-offline-signing/SPEC.md
# No new colour tokens. Every {colors.*} below is defined in the repo-root
# DESIGN.md, so `bun run check:contrast` gains no pairs from this delta. If a
# build adds a token, it adds the token's pairs in the same change
# (Measured-Not-Judged Rule).
typography:
  # One composed role. It is the readout face, used for one word: the Network
  # the offline device signs for. It is not a second readout tier; it IS the
  # screen's one readout (Barbell Rule kept).
  signing-network:
    fontFamily: "{typography.readout.fontFamily}"
    fontSize: "{typography.readout.fontSize}"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.035em"
    note: "Network label exactly as NETWORKS[n].label (Mainnet / Testnet / Devnet). No text-transform."
components:
  kind-stamp:
    backgroundColor: "transparent"
    textColor: "{colors.enamel-ink}"
    typography: "{typography.legend}"
    rounded: "{rounded.sm}"
    padding: "1px 0.375rem"
    note: "Badge variant `outline`: control-edge border, ink legend. Words: Online / Offline / Transmitter. A fixed label, so a stamp, never a lamp."
  was-online-stamp:
    backgroundColor: "{colors.lamp-caution-enamel}"
    textColor: "{colors.lamp-caution-enamel-legend}"
    typography: "{typography.legend}"
    rounded: "{rounded.sm}"
    padding: "1px 0.375rem"
    note: "Badge variant `warning` (the 'Real funds' pair). Words: Was online. Always followed by its one sentence in caption text; the stamp never stands alone."
  signing-network-well:
    backgroundColor: "{colors.enamel-readout}"
    textColor: "{colors.enamel-readout-ink}"
    typography: "{typography.signing-network}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1rem 1rem"
    note: "readout-well. Line 1 'You are signing for' in {typography.mark} on {colors.enamel-readout-muted}; line 2 the Network in {typography.signing-network}. One accessible string."
  qr-handoff-plate:
    backgroundColor: "{colors.enamel-plate}"
    textColor: "{colors.enamel-ink}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1rem 1rem"
    note: "card-plate holding, in this order (2026-11-16, owner: an instruction under the code is not read): placard title, Network stamp row, the plate's lines (the instruction: P-9, P-33, P-57, P-12, body 0.875rem ink, 6px apart), the QR / Text switch, then the line that belongs to one view directly above its code (P-64 for an animated code, P-72 for the Text), the white QR plate (QrCode, bg-white, unchanged) or the raw-text box, Pause / Next frame under the code, the signed plate's hash (data, not an instruction), then the Copy key with its status. No scan count caption (2026-11-15: the round-guide replaces it). Size on a round step page (2026-11-15, critique 2 P2): the white QR plate fills the plate's content width, square (about 280px in a 340px phone, 214px at a 320px screen; was about 155px), with a one-module quiet zone inside the image (the shipped margin 1) and no extra padding; module edges crisp (crispEdges in the mock; the build draws the PNG at least that wide and shows it at 100% width, the imgStyle mechanism of P-59). Pause / Next frame stay under it, left-aligned with the plate; the P-64 caption sits directly above it (2026-11-16, instruction before the code). The mock's annotation filmstrip stays small (storyboard chrome, not a screen)."
  round-guide:
    backgroundColor: "{colors.enamel-plate}"
    textColor: "{colors.enamel-ink}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1rem 1rem"
    note: "card-plate with an ol. Each step: number in {typography.data} muted, who-acts word (P-68 device, or P-86 'Both' on the last step; withdrawn 2026-11-15, see the end of this note) in {typography.legend} (0.6875rem, tracking 0.12em) in {colors.enamel-ink}, not muted: the device is the key fact of a step, so it departs from the muted Placard Legend on later rows; on the Now row it is a {components.kind-stamp}. Step words in body text, mark word (Done / Now) in {typography.legend}. No text in the guide is under 0.6875rem (11px). Done: {colors.enamel-ink-muted}. Now: {colors.enamel-recess} row with field-recess shadow, words semibold, mark as an ink-filled legend tag ({colors.enamel-ink} fill, {colors.enamel-chassis} legend; steel the same roles), because a key-coloured tag on the steel recess measured 1.16:1. Device tag on its own line above the words at every width, except on Done rows (2026-11-15 polish): the device word stays on every step, but on a Done row it is muted, weight 500, and sits inline before the step words, wrapping under them when the row is narrow, so the done part of the list stays calm. When the list is narrower than 14rem (320px at 200% text) the mark drops under the words instead of crushing them (container query). No new token; no colour carries meaning alone (the words Done / Now do). Per-phone lists (2026-11-15, owner): each phone's list holds only its own steps and its waiting steps; the who-acts word (P-68 device, P-86 Both) is withdrawn, so a row is the number, the words and the mark (the rules above for the device word no longer apply). The current row is expanded in place and is the page's working area (point a): first line the number and the ink-filled Now tag (left, beside the number), then on a waiting step its words (semibold 1rem, line-height 1.35), then the keys in a column (8px apart): the filled primary key (3rem, ink edge, full width of the words column) and the standard outline 'Show …' key under it. On an own step the filled key is the row's label (no words beside it). Row padding 10px 10px 12px 8px, 4px margin, the recess and its shadow as before. A waiting row at rest looks like any row: its words ('Wait for the …') carry it, no colour, no icon. When the list is narrower than 14rem (320px at 200% text) the keys span the whole row under the number; when the key column is narrower than 15rem the keys drop their tracking (container query, word-boundary wrapping). No new token. *Superseded 2026-11-16 (owner: \"the steps should feel like a table\"):* the list is a step table (role=table labelled by the P-66 legend; each row role=row; the step cell role=rowheader; the other cells role=cell; a div grid, not native tr/td, so a container query can move cells without dropping table semantics). Every row has the same four cells: number ({typography.data}, muted, with the \"Step n of N.\" name), step (row header), status (Done / Now in {typography.legend}; blank for a later row), action. Rows are ruled by 1px {colors.enamel-scribe} hairlines (one above the first row, one under each row), padding 8px (Done rows 5px vertical), so the columns read as a table and no row is a card. Done rows quiet: words {colors.enamel-ink-muted} at 0.8125rem. Later rows plain ink, body size. The current row is the one {colors.enamel-recess} band with the field-recess shadow, edge to edge across the table (no margin, no radius, no side stripe), aria-current=step, words semibold 1rem (0.9375rem in a table under 14rem), and the ink-filled Now tag in the status column, right-aligned on the words line. Only the current row has keys. Waiting row: the words are the row header; the action cell holds the P-88 filled key and the outline re-show key under it. Own row: the filled key is the row header (its legend is the step words, approved P-37 / P-57 or drafts P-77 / P-83), so the words show once; the action cell holds only the outline re-show key, when there is one. Layout: in a phone-width table the action cell is the row's second grid line, under the step words and status; from 34rem the action takes its own column at the row's end; under 14rem (320px at 200% text) the status drops under the words and the action spans the row. Status stays a word, never colour alone (\"Waiting\" is not added: STE has no progressive form, and the waiting words already begin \"Wait for\"). No column headers (they would be three new strings; the status words name themselves). No new token."
  round-chrome:
    note: "Focus mode: one compact bar replaces the nameplate, the wallet heading and the tab bar on every round page (both kinds). Row: 'Back to Wallet' outline sm key, then the kind stamp, the wallet name (semibold 0.875rem), the Network label and Real funds on Mainnet, wrapping as one flex row; a scribe hairline under it. About a third of the shell's height. 2026-11-15 polish: in the identity line each stamp and the Network label is one unbreakable unit (no wrap inside 'Real funds'), tracking 0.08em, stamp padding 1px 5px, gaps 4px 6px, so kind, name, Network and Real funds fit on one row in a 390px phone for 'Offline' (critique 3 minor, 2026-11-15: the 'Transmitter' line too, so both phones' bars have the same height; tracking 0.05em, stamp padding 1px 4px, gap 4px, the kind stamp at 0.75rem, tracking 0.08em, padding 2px 5px; a long wallet name still wraps); at 320px and 200% text they wrap a whole unit at a time and only the name may break. Kind first (2026-11-15, critique 2 P3: the two phones looked alike): the kind stamp leads the line, before the name, at 0.75rem legend (was 0.8125rem, tracking 0.12em, padding 2px 7px; reduced by critique 3 so the Transmitter line fits one row at 390px) with a 2px ink edge; the same treatment for every kind, so only the word differs (Wallet kind is not a colour). Units still wrap whole; at 320px and 200% text the kind stamp may break inside its word only when it cannot fit. The guide's Now-row device tag is unchanged. *Superseded 2026-11-16 (owner: the one-line stamp row \"is just ugly\"):* the round chrome is the shipped app header row (nameplate \"XRPL Bench\" left, the exit key in its fixed right-hand slot, one scribe hairline under it), then the wallet identity in the shipped WalletCard anatomy: the wallet name as the primary text (semibold 1rem, line-height 1.25, may wrap), and under it one quiet row, 4px 8px gaps: the kind as the shipped outline KindStamp (1px {colors.enamel-edge}, 0.6875rem legend, no 2px ink box), the Network label, and the Real funds stamp on Mainnet (kept: a safety signal). No hairline under the identity; 24px to the page content. Kind-first and the 2px ink kind stamp are withdrawn; the kind is still told by its word only. The plate's own Network row on a step page stays (it names the network of the code)."
  step-header:
    textColor: "{colors.enamel-ink}"
    note: "Top of a step page (changed 2026-11-15, owner point a: the step words and a key sat together at the top and repeated each other). Line 1 P-75 'Step 4 of 8' in {typography.legend} muted (no device: per-phone lists); line 2 this phone's step words as the page's one heading (h1, semibold 1.1875rem, line-height 1.25), which takes focus. No key in or under the header repeats it: the content follows (the QR plate, the scan plate with no title of its own, the signing review, the Transmit plate, the result plate). Only own steps have a step page. The Both part and device-first variants are withdrawn. No plate around it. 'Back to the steps' is an outline key at the page's end. Exception (2026-11-15, money safety): on a page whose plate ends in a commit key (the Transmit step), and on the signing review and the result page, it is not full-width and sits apart under a scribe hairline with about 24px above it, so it never reads as a second key under Send, Do not sign or a result key."
  handover-line:
    textColor: "{colors.enamel-ink}"
    typography: "{typography.body}"
    note: "Withdrawn 2026-11-15 (owner, per-phone lists): P-69 shows on no screen; a waiting step in the list says what the other phone must do, with its key. Kept here as the record: it was one sentence (P-69), semibold 1.0625rem, the lead line of a progress page whose Now was the other phone's own step."
  validity-window:
    backgroundColor: "{colors.enamel-recess}"
    textColor: "{colors.enamel-ink}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 0.625rem 0.625rem"
    note: "Transmitter only (2026-11-15, owner priority 1). A recessed strip (field-recess shadow), not a readout well (Barbell Rule: one readout per screen). Line 1 P-51 'Valid until ledger {n}', semibold 0.875rem, the number in {typography.data}. Then an 8px bar: {colors.enamel-chassis} track, control-edge border, {colors.enamel-ink} fill for the ledgers left (it drains), a scale mark every 30 ledgers (five segments of 150) in the edge colour; aria-hidden. Then one wrapping row: the lamp disc beside P-81 '{n} ledgers until the time limit' (ink, semibold 0.8125rem; Lamp-Plus-Word rule), and P-80 'Last validated ledger: {n}' in {typography.data} 0.75rem muted (enamel 4.72:1, steel 5.36:1 on the recess). Live lamp while open; caution lamp at 30 ledgers or fewer [ASSUMPTION]; the fill stays ink (a caution fill measured 1.61:1 against the enamel track). On the Transmit page it sits inside the P-25 check recess under the 'Time limit' line, without its own recess or line 1. Never on the offline phone. No new token."
  view-switch:
    rounded: "{rounded.sm}"
    note: "Two-tab segmented switch, tablist semantics (the build needs a segmented variant of the in-repo Tabs, not a radiogroup). Built as the Range Selector of repo-root DESIGN.md: a recessed track ({colors.enamel-chassis} ground, field-recess inset shadow, control-edge border, 2px inset); the selected tab is a raised key cap ({colors.enamel-key} fill, {colors.enamel-key-legend} legend at weight 700, a 1px {colors.enamel-ink} edge plus a 2px ink detent along its foot, inner top highlight, drop shadow); the other tab's legend is {colors.enamel-ink-muted} at weight 600 (2026-11-15, critique 3: the Navigation convention, muted at rest and ink when active, and the Muted Ink role 'unselected selector legends'; this is a tablist, not the Range Selector's radiogroup, so its 'full-strength ink' rule does not apply). Muted still clears 4.5:1 on the track, so the other tab reads available, not disabled. Legend type. Sits under the Network row, left-aligned. 2026-11-15: a plate track measured 1.40:1 between the tabs in steel; the chassis track gives 1.63:1 plus the cap shadow."
  raw-text:
    backgroundColor: "{colors.enamel-recess}"
    textColor: "{colors.enamel-ink}"
    typography: "{typography.data}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 0.625rem"
    note: "Recessed pre box with field-recess shadow, selectable, focusable, scrolls inside itself after eleven lines. One line per frame for an animated code. Critique 3 minor, 2026-11-15: each JSON line wraps with a hanging indent (a wrapped value continues under itself), a long value breaks anywhere inside it, and its last character stays joined to its closing quote and comma, so no line holds a lone comma (no added character: a selection is the exact JSON). The box is exactly eleven lines tall with an 8px top padding and an 8px recess band at the foot that is not scroll area, so at rest it shows whole lines, never half a field."
  scan-plate:
    backgroundColor: "{colors.enamel-plate}"
    textColor: "{colors.enamel-ink}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1rem 1rem"
    note: "card-plate holding QrScanner (camera key and paste field, unchanged) and a line naming what is expected. 2026-11-15 polish: on a scan step page the camera key is the page's primary key (filled, wide, 3rem, as the progress page primary); with the camera on, 'Stop the camera' is the outline sm key. Once text is pasted, 'Use the pasted text' is the filled key and the camera key drops to outline sm, so the page never has two filled keys. After a refused paste (2026-11-15 polish) the field is cleared and the camera key is the primary again. A complete read (critique 3 minor, 2026-11-15) is the instant before the progress page: the camera is off, so the view and 'Stop the camera' are gone; the full meter and P-65's complete words 'The app read the code.' are all the plate shows. On the offline Sign tab, P-3 is the screen's heading (semibold 1.0625rem, outside any plate, takes focus), so the screen has one plate, the scan plate; no empty placard plate above it."
  tx-field-list:
    typography: "{typography.data}"
    textColor: "{colors.enamel-ink}"
    note: "dl inside a plate. Term in {typography.legend} muted; value in {typography.data}. One row per field and flag, in words. On the signing review and the Transmit step page (2026-11-15, critique 2 P1): terms are ledger field names in their ledger spelling (TransactionType, LastLedgerSequence) in {typography.data} at 0.75rem muted, no uppercase; values in {typography.data} in three sizes, order and full list kept: Amount at the Scale Mark size (1.125rem, 500), Destination full and grouped at 0.9375rem (500), Account and TransactionType at Data (0.8125rem), protocol fields (Fee, Sequence, LastLedgerSequence, Transaction hash) at 0.75rem under a scribe hairline above Fee. Same classes on both pages. 2026-11-15 polish: the round outcome (Destination, Amount, Transaction hash at the Data size) and the 'Signed by this wallet' record (P-52 terms, words unchanged) use the same term and value faces."
  consequence-block:
    typography: "{typography.body}"
    note: "A plate: plain lines as a list in body text, each WARNING line as an inline Alert (caution) with its own acknowledgement checkbox below it."
  earlier-signing-record:
    backgroundColor: "{colors.enamel-recess}"
    typography: "{typography.data}"
    rounded: "{rounded.md}"
    note: "A recessed dl (field-recess shadow) inside the retry plate: Sequence, transaction hash, LastLedgerSequence, time signed."
---

# XRPL Bench — Offline Signing, Visual Delta

> Delta. The repo-root `DESIGN.md` is the visual system and stays authoritative;
> nothing here overrides it. This file names the few new devices the offline
> signing screens need, all composed from existing tokens. Where a mock in
> `mockups/` disagrees with this file or with `EXPERIENCE.md`, the spines win.

## Brand & Style

Unchanged: The Bench Panel. The feature adds a second instrument to the bench.
An offline phone and an online phone sit side by side, and every screen on each
says which instrument it is and which Network both are set to. The round is
deliberate (OS-SM-C1). The screens are not made quicker by dropping a confirm,
and nothing on them is decorative.

## Colors

No new token. Three rationing decisions, all owner-confirmed on 2026-11-07:

- **Commit orange is spent only where funds leave.** That is the Transmitter
  Wallet's **Send** key at the Transmit step. It shows every round, after the
  checks, and the scan never sends by itself. It is also on the "Send it to
  the ledger?" key when "Show the signed transaction before sending" is on. On
  an Online Wallet with the setting off, it stays where it is today: the Send
  dialog's confirm. The offline **Sign** key is a `default` key. It makes a
  valid blob but sends nothing. All of this was decided by the owner on
  2026-11-07 (memlog). There is still one commit key per screen, never two.
- **Wallet kind is not a colour.** The kind stamp is the neutral `outline`
  badge with the kind's word. Online, Offline and Transmitter look the same
  except for the word.
- **"Was online" is a caution stamp.** It uses the existing `warning` fill pair,
  the one "Real funds" already uses, and always has its sentence beside it.

Refusals use the alert tone. Warnings, including W1–W5, the risky-field
warnings and the consequence-text WARNING lines, use the caution tone. Both are
the existing inline `Alert`, and the tone word is in the lit legend.

## Typography

One composed role, **signing-network**. It is the readout face set on one
word, the Network. It appears in exactly one place: the offline review before
the Signing Check, on both routes. There the Network **is** the screen's
readout, and the amount and fee move into the field list below the well. The
Barbell Rule holds: one panel-scale reading per screen, and no mid-size
heading.

The fixed string "You are signing for Mainnet" is one accessible string. It is
typeset on two lines: "You are signing for" in the mark face, muted, then the
Network in the readout face. No `text-transform`, so the words are those
approved.

Addresses, hashes, Sequences, ledger indexes, fees and amounts on every new
screen use the data face, as everywhere else.

## Layout & Spacing

Inherited ladder; no new spacing token.

- **Every route screen is a task screen** (`TaskScreen`) inside the wallet
  chassis: one column, `max-w-lg`, the plates stacked in reading order. The
  same order at 320px and on a desk.
- **A QR plate puts the code first in its plate**, under the title and Network
  row, centred, drawn at `qrDrawSize()`. Explanatory lines go under the code,
  never beside it, so the code stays large at 320px. *Round hand-off plates,
  2026-11-16 (owner):* the instruction comes before the code it instructs:
  the plate's lines sit between the Network row and the switch, and a
  view's own line (P-64, P-72) sits directly above its code; never beside it. On a round step page
  (2026-11-15) the code fills the plate's content width: `qrDrawSizeForVersion`
  draws at least 220px and `max-w-full` only shrinks it, so the step page needs a
  width-filling image style (as P-59's `imgStyle`), drawn at least that wide.
- **Each Wallet type has its own screens** (EXPERIENCE.md, "Screens by
  type"). They share the function-selector primitive and the panel
  vocabulary, and nothing else: no type shows another type's screen with its
  readings removed.
- **New transaction opens with the type** as a row of `outline` keys with the
  chosen one in the `default` fill (radiogroup semantics, like the Range
  Selector), then the type's form below it.
- **The two devices are separate screens.** The side-by-side frames in
  `mockups/` are for review only. No screen depends on the other being visible.

## Elevation & Depth

No new shadow. The earlier-signing record is a recessed list (field recess),
because it is a record held on the device, not a control. The signing-network
well uses the existing well recess.

## Shapes

Inherited. The machined 0.125rem radius applies to every new plate, stamp and
QR frame. The QR's white plate keeps its square corners.

## Components

- **Kind stamp** (`{components.kind-stamp}`). On the chooser card's Network row,
  first, before the Network label: `[Offline] MAINNET [Real funds]`. Also in the
  Local settings heading row. Wraps; never truncated.
- **Was-online stamp** (`{components.was-online-stamp}`). After the kind stamp
  on an Offline card, and at the top of the "Wallet kind" plate in Local
  settings, each with its one sentence in caption text (OS-FR-7).
- **Signing-network well** (`{components.signing-network-well}`). The readout
  well, legend "Network" top left, no lamp: the offline device cannot know a
  live state. Below the well's hairline rule, as scale marks: the window (P-13)
  and the valid-until ledger (P-51). The values are in the data face.
- **Progress page reading order** (changed 2026-11-15, owner: per-phone lists and point a). Top to bottom: the validity window (Transmitter, when it knows the window), then this phone's list with the current row expanded in place, then the round-level keys apart. The current row holds the page's one filled key (3rem, 0.875rem legend) and, under it, the standard 2.25rem outline "Show …" key when there is one; on a waiting row the words come first. Nothing above the list repeats the current step (the top key block and P-69 are withdrawn). Primary and secondary still differ in height, fill and position, so the weight never depends on colour alone. *Earlier the same day:* the filled key led the page above the list, and P-69 led it when Now was the other phone's step. See `{components.round-guide}`, `{components.step-header}`.
- **Long key legends wrap at word boundaries** (2026-11-15, 320px at 200% text; per-phone lists: the current row's keys, and the scan plate keys such as "Scan the unsigned transaction with the camera", added the same day). The progress keys, the scan plate keys and the last step's result keys never break inside a word: the key column is a size container, and when it is narrower than 15rem (rem follows the user's text size) those keys drop their legend tracking and keep 8px side padding, so the longest legend word, TRANSACTION, fits on one line. Above that width the legend face and tracking are unchanged.
- **Small labels and dark-finish weight** (2026-11-15, critique P2). Typeset: the guide's device word and Done / Now mark move from 10px to the 0.6875rem legend (no text in a round phone is under 11px, measured), and the device word is ink. Colorize, existing tokens only: (1) the Now tag is ink-filled with chassis legend (steel: tag vs recess 10.62:1, text vs tag 14.92:1; enamel 12.17:1 and 13.78:1; the old key tag on the steel recess was 1.16:1); (2) the QR / Text switch takes the Range Selector form (selected vs track: steel 1.63:1, was 1.40:1 on plate; enamel 12.37:1; the selected state gained an ink edge and a muted other tab in critique 3, see the next item); (3) on round pages the outline key takes its ground (transparent fill, control edge kept), so the filled primary key is the only filled key on the chassis (steel fill vs ground 1.63:1, was 1.40:1 against the plate-filled outline). Steel keys stay deliberately low-contrast (index.css: a raised dark cap, never a light slab), so size (3rem vs 2.25rem), position and the words carry the primary key; colour adds weight, not meaning. Build notes: a hollow outline is a Button variant (decisions §4), not a call-site override, and it is the one outline treatment on a round page; no new colour token, so `check:contrast` needs no new pair (ink/chassis is the measured foreground/background pair).
- **Dark-finish key and tab state** (2026-11-15, critique 3 P2). In steel the filled key (0.36 cap) measured 1.63:1 against the chassis and looked almost disabled beside the outline keys; the selected QR / Text tab was the grey cap while the other tab was bright ink. A light-filled key stays ruled out (index.css dark block: "a raised dark cap, not shadcn's light-slab inversion ... nothing may compete with the reserved commit colour"; repo-root DESIGN.md Panel Key), so the fill is unchanged and the state moves to non-colour cues with existing tokens: (1) the round pages' filled primary key (never commit, danger or outline) takes a 2px {colors.enamel-ink} edge, a stronger inner highlight (0.24) and a deeper drop; (2) the selected tab takes a 1px ink edge, a 2px ink detent along its foot and a 700 legend, and the other tab's legend drops to muted ink at 600. Measured at 390px (canvas sRGB, WCAG): steel key fill vs chassis 1.63:1 (unchanged by design), key edge vs chassis 14.92:1, edge vs fill 9.16:1, legend vs fill 9.75:1; outline key edge vs chassis 3.80:1, so the filled key's edge is four times louder. Steel tab: selected fill vs track 1.63:1, selected edge vs track 14.92:1, selected legend vs fill 9.75:1, other legend vs track 7.50:1, selected vs other legend 2.12:1 plus the weight step. Enamel (where the dark cap already led): key fill vs chassis 12.37:1, legend vs fill 14.39:1, the ink edge is 1.11:1 against the fill, so it adds nothing there and the key logic stays the same in both finishes; tab other legend vs track 5.35:1, selected vs other legend 6.22:1. Build notes: the ink edge is a primary-key size or variant in `Button` and a selected style in the segmented Tabs variant (decisions §4), never a call-site override; the app's `default` key in steel has the same weak state today, so the build should apply the edge there too, which needs the owner's word because it touches every key. No new colour token: ink/chassis, ink/card and muted-foreground/background are pairs `check:contrast` already measures.
- **Bearer warning, lit word only** (2026-11-15, critique 3 P2). P-24 lit its whole first sentence ("WARNING: This signed transaction is valid until ledger 91204377.") as three lines of tracked caps in the caution fill, which is a washed field by another name (Annunciator Rule). Now only "WARNING:" is the lit legend; the rest of P-24 is body text under it in {colors.text-caution} (enamel 6.85:1, steel 7.91:1 on the plate), its first sentence semibold because the deadline is the fact, the second regular. Words unchanged and WARNING once: the page text strips to P-24 exactly (checked by script; verify.py does not cover P-24). The legend padding moves from 2px 6px to 4px 7px with 8px under it (one line, 23px tall). Build notes: (1) the app's `WarningSentence` lights the whole first sentence (`AlertTitle`), so it has the same defect: light only the leading "WARNING:" and keep the rest in `AlertDescription`, words unchanged. `WarningAlert` (Texts C and D, split at their approved bold sentence, with the acknowledgement names of EXPERIENCE.md) has the same lit-sentence pattern; whether it changes is the owner's decision, and the Do on WARNING lines still holds; (2) the 2px vertical padding is the shared `ANNUNCIATOR_LEGEND` constant (`py-0.5`) in `ui/alert`, so the fix belongs there, for every lit legend, not in one call site.
- **Key size (owner 2026-11-16: "the buttons are comically big").** Round keys use the system key size: 2.25rem tall, 0.8125rem legend, width fitted to the words (not full plate width), left-aligned; the filled key keeps its ink edge as its only extra cue. On coarse pointers the build raises every key to 44px as the app already does. Supersedes the 3rem full-width primary and Send keys in the notes below.
- **Progress page vs step page (owner 2026-11-15).** The progress page carries only the step list and this phone's keys; any step's content (Kept transaction summary, result keys, confirm) sits on that step's page. Earlier notes placing the Kept plate on the progress page are superseded.
- **Round pages, layout pass 2026-11-16** (owner: "the layout and the visual hierarchy feel wrong"). Causes found: the list was not a table (the status sat at the row end on Done rows but beside the number on the Now row, and the Now row changed its anatomy); later rows outweighed the Done rows; the identity line set four different treatments on one baseline and led with the kind; the plate's instruction came after a 280px code; three hairlines stacked at the top. Fixes: the step table (`{components.round-guide}`), the WalletCard identity (`{components.round-chrome}`), instruction before the code (`{components.qr-handoff-plate}`; the scan plate already led with its line, and every plate line is now body 0.875rem ink, not 0.75rem caption), one hairline under the header and none under the identity or above the list's legend, 24px between the identity and the page, the round-level keys 8px under the table's last rule. One filled key per screen, unchanged.
- **Pressable rows, later 2026-11-16** (owner: "the button inside the table … is terrible … just make the row clickable"). No key sits inside a step row. The current own row is the call to action: `{colors.key}` fill, `{colors.key-legend}` words (semibold 1rem), the Now tag inverted, a 16px chevron in the action cell, a lighter fill on hover and an inset shadow on press. An earlier "Show …" Done row, where the round lets the code be shown again, keeps its quiet Done look and adds a 14px muted chevron, a scribe underline and a 6% ink hover tint; the chevron is the non-colour cue. The waiting current row is pressed the same way, with its waiting words (P-87) as the legend; it opens a question step page (step header, the question semibold 1.0625rem in a card-plate, then "Yes" filled and "No" outline, each at least 5.5rem wide). Every row keeps the same four columns at every width: number, step, a fixed 3.5rem status column (an invisible empty cell on later rows) and a 16px action column that is empty on most rows; the status tags share one padding and are centred in their column, and the status and the chevron are both centred on the row's height (owner, same day: "the status should be centered just as the actions icons"), so "Done" and "Now" share one centre line and the step words wrap at one line on every row (owner, same day: "the clickable button makes the done status not aligned"; "the rows that do not have been filled must have the row, but as invisible").
- **Mock chrome follows the shipped patterns, 2026-11-16** (owner). The function selector in the round mocks copies the shipped `TabsList` nav layout for five functions below `sm` (third-width triggers that grow and wrap by label width, the 2px ink detent on the strip's bottom border), not a free flex row. The scan plate takes the hand-off plate's QR code / Text switch (`{components.qr-handoff-plate}`): QR code holds the camera key, then the viewfinder; Text holds the paste field and "Use the pasted text". One view at a time. In the Text view the field legend drops "Or": "Paste the text of {payload}" (a draft; the shipped `QrScanner` still says "Or paste the text of {payload}").
- **Round mocks detail pass, 2026-11-16** (owner). Every key centres its legend on both axes (an inline flex box), so a legend never sits on the top of a min-height key ("Copy the text", the Type keys, "Stop the camera", "Pause", "Next frame"). The camera key in the scan plate's QR code view is a 4rem square primary key holding a 28px drawn camera (1.75 stroke, the shipped icon set); its accessible name and tooltip keep the words "Scan {payload} with the camera". "Copy the text" shows only in the Text view of a hand-off plate, never under the QR code. The ledger check line is two lines: "Checking on {Network}", then the address in the data face. The press element is a button in the row-header cell whose `::after` covers the row, so the table keeps its row and cell roles; the row takes the 2px ink focus ring through `:has(:focus-visible)`. The outline "Show …" key of the current row is withdrawn.
- **Round pages, layout pass 2026-11-15.** What to do now leads; the list is the map below it; round-level keys sit apart. The exit key keeps one slot on every screen. See `{components.round-chrome}`, `{components.round-guide}`, `{components.step-header}`.
- **Money fields on round pages** (2026-11-15, critique P0). The signing review and the Transmit step page show every address in full, never truncated, in the data face and in groups of four as the shipped serial plate (`AddressDisplay`, repo-root DESIGN.md); the groups are spans with no text between them, so a copy is the exact address. The Transmit step page is one plate: title and Network row, P-74 for a pasted hex blob (since critique 4: a Caution alert in the repo Alert anatomy, lit "Caution" legend and body, `role="status"`, and the check list's network line becomes P-82 "Network: {Network}, not checked") the P-25 check lines in a recess (values in the data face), then the complete decoded field list as on the Online show-before-sending screen (TransactionType, Destination, Amount, Fee, Sequence, LastLedgerSequence, Transaction hash in full), then the commit "Send" alone in its row (since critique 4: the same wide 3rem key as Sign, see "Money facts loudest"). "Back to the steps" sits apart (see `{components.step-header}`). Both storyboards show this page.
- **Money facts loudest** (2026-11-15, critique 2 P1). On the signing review and the Transmit step page, Amount and Destination are the loudest facts after the Network, as on the shipped Send confirm (amount in the title, destination in the line under it). Size and weight inside the data face carry it, never a second well: Amount takes the repo's Scale Mark size, Destination a step under it, the protocol fields drop to 0.75rem below a hairline (see `{components.tx-field-list}`). No new tier: the Barbell Rule holds, and nothing comes near the signing-network readout. On the review, Sign is the filled primary key (wide, 3rem, never commit orange) and Do not sign is the outline key under it with 28px between them, so a thumb cannot take the wrong one; "Back to the steps" sits apart under a hairline, so it never stacks against Do not sign. Send on the Transmit step page (2026-11-15, critique 4 P1) is the same key as Sign: `wide`, 3rem tall, 0.875rem legend, the full plate width, in commit orange (the only orange on the screen, and the screen's one commit key). Before, it was a 36px key at the left (73×36), smaller than the progress key that only opens the page; the act that moves funds is now at least as big as every key before it. It keeps no ink edge (that edge is for the filled primary key only). "Back to the steps" stays apart under its hairline.
- **Validity window** (`{components.validity-window}`, 2026-11-15, critique 2,
  owner priority 1). The online Transmitter shows the time limit against the
  ledger it reads: the valid-until line (P-51), a draining bar with scale
  marks, the lamp beside the ledgers-left words (P-81) and the last validated
  ledger (P-80). Progress page: between the keys and the guide. Transmit page:
  under the P-25 time-limit check, in the same recess. The words and the
  number carry the state; the lamp colour (live, caution near the end) adds
  weight, never meaning. The offline phone has no such strip: it cannot know
  the current ledger, so its well keeps only P-13 and P-51.
- **Round guide** (`{components.round-guide}`, 2026-11-15; per-phone lists
  the same day). Each phone's own list: its own steps and its waiting steps
  ("Wait for the … to …", P-87). The current step sits in a recess with the
  word "Now" and holds its key(s); done steps are muted with "Done"; later
  steps are plain. Only the current row has keys, so the rest reads as a
  list, not as keys. It is the progress page (see "Progress page reading
  order"); each own step has its own page with the step header
  (`{components.step-header}`), the content, and an `outline` "Back to the
  steps" key. → `mockups/key-round-offline-starts.html`,
  `mockups/key-round-transmitter-starts.html`.
- **Codes section of the round mocks** (2026-11-15 polish, storyboard only).
  One full set per flow page for the largest payload (the signed transaction:
  SigningPubKey and TxnSignature make it the longest JSON on both routes),
  with phone frames, filmstrip and the read frame; every other code shows
  the same four views (QR, Text, animated, camera at 50 percent) as bare
  plates at 260px, without the phone frame.
- **Round outcome and failures** (2026-11-15, critique P1-4). The outcome is
  one plate: the shipped lamp-plus-word legend (Lamp-Plus-Word rule) as the
  heading, then a `dl` with Destination (full, groups of four), Amount and the
  full Transaction hash as a link in the data face (underline in `--scribe`,
  3px offset, the external-link icon at 60%, wrapping anywhere). *Changed
  2026-11-15 (critique 4 P2):* the outcome spends the screen's one readout
  (Barbell Rule: the outcome page has no validity window and no other well)
  on the result, in the repo-root Readout Well anatomy: the engraved legend
  "Amount" top left in readout-muted, the lamp plus its shipped word at the
  opposite corner as the heading (takes focus; the word in `--readout-ink`,
  0.75rem semibold tracked uppercase, the disc lit live or caution; on the
  dark well the `--t-*` text tokens would not hold contrast; the repo Lamp's
  one documented divergence uses `--readout-muted`, so readout ink here is a
  step beyond that precedent and a second call site, chosen because the
  outcome word is the screen's answer: it needs the owner's word before a
  build), the corner row wraps (flex, not absolute) so
  Expired's sentence takes its own line at 320px/200%; then "25" at readout
  scale (clamp 2.25–3rem, data face) with "XRP" as a tracked legend on the
  baseline. Under the well: Destination (full, groups of four),
  DestinationTag, the full hash link (not on Expired). Unknown's shipped line
  sits between the well and the `dl`. Word vs well, computed from the OKLCH tokens: enamel about 16.7:1, steel about 19:1. The lamp disc does not shrink when the word wraps. No new token. A refusal or
  a lock notice is an inline Alert in the repo-root Alert anatomy (critique 3
  minor, 2026-11-15; was a lamp disc beside red text with no lit legend): a
  short lit legend in the tone's fill with its dot, the shipped Annunciator
  state word ("Error" for a refusal, "Caution" for the P-58 lock notice,
  `src/lib/notify.tsx`), then the body in the tone's text token. In a
  refusal the approved heading (P-16, P-36, P-55) is the body's first line,
  semibold, and the reason (P-17, P-55's second sentence) follows it; words
  unchanged. It still sits under the scan plate with `role="alert"`. The P-61
  confirm is a plate over the dimmed guide in the repo's dialog elevation
  (critique 3 minor: the Swung-out module shadow `0 8px 28px -8px rgb(0 0 0 /
  0.45)`, a scribe edge and the 4px dialog corner, was a 24px blur with an
  edge-colour border), Erase in the saturated
  `destructive` fill (the confirm key inside a destructive dialog, repo-root
  Reservation Rule; 2026-11-15 polish, was `danger`; the existing gated pair
  "destructive fill label": light 5.27:1, dark 6.40:1) and `outline` Keep it.
  "The transaction was not sent" (last step, 2026-11-15; was "Cancel this
  transaction"), which only opens it, stays `danger`. *Polish
  2026-11-15:* the outcome `dl` and the "Signed by this wallet" record use the
  `{components.tx-field-list}` style (terms in the data face, no uppercase,
  words unchanged; on the outcome the hash keeps the Data size, no protocol
  hairline). No new token.
- **Kept transaction plate after signing** (2026-11-15, critique 2 P2). It
  opens with what is in flight: a `dl` with Amount then the full Destination
  (groups of four), the tx-field-list terms and data face, one step smaller
  than on the review (1rem / 0.875rem). Then the P-18 line. Keys in P-18 order,
  grouped by consequence: "I know the result" and "Start the request again" as
  `outline` in one row; "Cancel this transaction" alone under a scribe
  hairline (16px above, 12px below), `danger` (it opens the P-61 erase:
  Reservation Rule). The progress page's one filled key stays "Show the
  signed transaction". The P-61 confirm repeats the same Amount and
  Destination above its question. No new token. Position (critique 4 P2,
  2026-11-15): directly under the progress page's primary key area, above
  the guide, so the in-flight transaction and "I know the result" are above
  the fold at 390×844; the guide follows as the map. *Changed 2026-11-15
  (owner, step 7):* the plate on the progress page has **no keys** (summary
  and P-18 line only; the guide stays omitted after signing). Its keys move
  to the last step's page (below).
- **Last step page, "Record the result."** (2026-11-15, owner; drafts P-83 to
  P-85). The offline phone's last step (per-phone lists, 2026-11-15: the
  header reads "Step 8 of 8", then "Record the result."). Offline-builds step 8: the step header, then the Kept transaction
  plate (summary with the full grouped hash, P-18 line), P-85 as a `cap2`
  line in ink, then the keys stacked full width, 8px apart: "The transaction
  was sent" the page's one filled `wide` primary (3rem), "Start the request
  again" `outline` wide (2.25rem); then under a scribe hairline (16px above,
  12px below) "The transaction was not sent", `danger` wide (it opens the
  P-61 erase confirm: Reservation Rule). Transmitter-builds step 5: the same
  summary in an untitled plate, P-85, then the primary "sent" key and an
  `outline` wide "not sent" (no erase, so no `danger`, no hairline). "Back to
  the steps" apart under a hairline. The outcome page has **no** hand-over
  line (P-69 withdrawn 2026-11-15): the offline phone's own list waits on
  it with its waiting step. No new token.
- **DestinationTag row and the grouped hash** (2026-11-15, critique 3 P1 and
  P3, owner). Every money page (signing review, Transmit step page normal and
  from hex, the offline Kept transaction plate and the P-61 confirm) has a
  `DestinationTag` row directly under Destination, in the tx-field-list term
  face and at the Destination size (0.9375rem, 500; 0.875rem in the kept
  summary), so where the money goes reads as one group. No tag shows the word
  "None." in the body face (a word, not a datum); a tag shows its number in
  the data face. The transaction hash, wherever it shows (Transmit page,
  outcome link, kept plate, the offline Signed transaction step page,
  "Signed by this wallet"), is the full 64 characters in eight groups of
  eight, data face, as spans with no text between them (a copy is the exact
  hash), one helper so the grouping cannot drift; on the outcome link each
  group carries the scribe underline (an underline does not reach into
  inline-block groups). On the kept plate the hash sits under a scribe
  hairline after the money rows; on the signed step page it sits under the
  code and its lines, above Copy, so the QR still follows the switch. One
  hash value per flow. No new token.
- **QR hand-off plate** (`{components.qr-handoff-plate}`). Title (the payload's
  name), a row with the Network label and its stamp, the QR / Text switch
  (`{components.view-switch}`), the code or the raw text
  (`{components.raw-text}`), the lines, then an `outline` Copy key. *Changed
  2026-11-16:* the lines move above the switch (see the component note). *Changed
  2026-11-15:* no scan count caption. *Polish 2026-11-15:* the switch stays
  above the code (it changes what the face shows, and keeps one place in both
  views), and Copy moves under the code and its lines, with P-71's status and,
  on the signed plate, P-24 under it, so the QR comes right after the switch.
  P-24 is a caution Alert whose lit legend is only "WARNING:" and whose body
  is the rest of P-24, words unchanged, so the word WARNING appears once (no
  extra "Warning" label). *Critique 3, 2026-11-15:* it no longer lights the
  whole first sentence; see "Bearer warning, lit word only" and its build
  note on `WarningSentence`. In the round mocks a key
  and a field-list term may break inside a word only when it cannot fit
  (320px, 200% text: "LastLedgerSequence", "The transaction was not sent"). On the signed plate the lines are
  the not-sent and valid-until lines (OS-FR-11). An animated code (OS-FR-24)
  keeps the same white plate and size. Below it are an `outline` Pause key and
  a Next frame key, and the P-64 caption. Nothing else moves on the screen.
- **Scan plate** (`{components.scan-plate}`). Today's `QrScanner` (camera key,
  paste fallback), with one line naming the payload it accepts. What it
  rejects is an inline error Alert under it. The scanner stays mounted, so a
  second try needs no extra press. While it reads an animated code, a
  progress line in the data face (P-65) sits under the camera view.
- **Transaction field list** (`{components.tx-field-list}`). One row per field
  and per flag. A risky row carries an inline caution Alert directly under it,
  inside the list. A refused row stops the list and shows the refusal Alert in
  its place. Nothing after it is shown as signable.
- **Consequence block** (`{components.consequence-block}`). Texts A–E. Plain
  lines are a bulleted list in body text. Each WARNING line is its own caution
  Alert, and the acknowledgement checkbox (P-6 in EXPERIENCE.md) follows it when the spec
  requires an acknowledgement. Text C's three steps are an ordered list. The
  words are copied from `consequence-texts.md`: no reflow into other
  sentences, no summary line in their place.
- **Earlier-signing record** (`{components.earlier-signing-record}`). Recessed
  dl with the P-52 terms: Sequence, the transaction hash (full, wrapping, data
  face), the valid-until ledger and the time signed (local time).
- **Keys.** Inherited variants. `commit` per §Colors. On a round page the commit Send is a `wide` 3rem key, the full plate width, like Sign (critique 4, 2026-11-15). "Change to an online
  wallet" and "Turn off the master key" open their confirm with a `danger`
  key. Each opens a task screen, not a dialog. The typed phrase field sits
  inline, and the final key stays `aria-disabled` until the phrase is typed.
  It is the existing master-key pattern moved onto the task screen. The
  Signing Check follows. "Change to an offline wallet" uses an `outline` key
  and a plain confirm on its task screen.
- **Other new plates** (Delegates, Key state, Synced address, Before sending,
  Signed by this wallet, the Transmitter's check results) are a plain
  `card-plate` with a `dl` under the root rules. They have no device of their
  own. A plate title never holds an address: the address is a `dl` row in the
  data face.

## Do's and Don'ts

### Do:

- **Do** show the Network on every route screen of both devices: a Network row
  on every QR and scan plate, and the signing-network well before signing.
- **Do** put the kind in words on every card and in every Local settings
  heading.
- **Do** keep each WARNING line of an approved text as its own caution Alert,
  with the "WARNING:" words kept inside its body.
- **Do** spend commit orange on a send key only.

### Don't:

- **Don't** colour-code Wallet kinds, and don't use a lamp for a kind. A kind
  is a fixed label.
- **Don't** render, on an Offline Wallet, a value that the online screen
  *reads* (balance, spendable, a trust-line list, the fee estimate). In its
  place the offline screen shows P-1. Values that arrived in Data to Sign or
  an Unsigned Transaction (Sequence, Fee, LastLedgerSequence) are shown as
  numbers on the signing review.
- **Don't** put a second panel-scale number on the signing review. The Network
  is its readout.
- **Don't** place the QR code beside text at any width.
- **Don't** reword, shorten or merge any approved string, and don't change its
  characters in the DOM. The inherited key legend and placard may set it in
  uppercase by CSS `text-transform`, because that face is the system's. An
  approved string longer than a key legend or title, such as a sentence in a
  text block or an Alert body, is never uppercased.
