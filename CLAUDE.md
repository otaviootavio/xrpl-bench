# XRPL Bench (`xrpl-bench`)

A **self-custody XRP Ledger (XRPL) wallet**, intended to hold real Mainnet funds.
Functional scope only — no exchange/custodial features (no swaps, no fiat
on/off-ramp, no staking, no KYC).

React 19 + Vite + Tailwind v4 + shadcn-in-repo + xrpl.js, shipped as a PWA.
No backend: the ledger is the only server.

**Licence: `FSL-1.1-ALv2` — source-available, NOT open source.** Never
describe this project as open source, in code comments, README, repo
description, or UI copy. It converts to Apache 2.0 two years after each release.
See `PRODUCT.md` `## Licence`.

**Updates are never automatic.** The user decides when the signing code changes.

**Branches:** `dev` → `stage` → `prod`. `prod` is the default branch and the
deployed one; there is deliberately no `main`.

## Read these before you start

Five documents, in this order. They do not overlap; each is authoritative for
its own layer.

| Document | Authoritative for | Read when |
|---|---|---|
| **[docs/agents/INDEX.md](docs/agents/INDEX.md)** | **how to behave** — per-scenario do/never rules, and the anti-patterns this repo has actually hit | **always, first** |
| [docs/user-stories/INDEX.md](docs/user-stories/INDEX.md) | what the wallet does and does not do, plus the XRPL facts any implementation must respect (reserves, trust lines, sequence numbers, endpoints, explorer URLs) | any feature work |
| [docs/decisions.md](docs/decisions.md) | what was decided and **why** — the stack, resolved product decisions, and the §3 guardrails / §4 enforced patterns | before writing code |
| [DESIGN.md](DESIGN.md) | the visual system as shipped — tokens, the panel vocabulary, and its named rules | any visual change |
| [docs/sprints/](docs/sprints/) | **what is planned but not built** — findings, sequencing, and the decisions each sprint is blocked on | before proposing new work |

`docs/agents/` tells you how to act. `docs/decisions.md` tells you why the rule
exists. When in doubt about a rule's reasoning, follow the link rather than
re-deriving it — and never restate one document inside another.

## The rules that are never negotiable

Stated here only because ignoring any one of them loses money or keys. Each is
expanded in `docs/agents/`.

- Money is strings/`BigInt` end to end; formatting happens only at the render
  boundary. Never `Number()` a drops value.
- No secret ever enters `localStorage`, React state, a store, the URL, or
  anything serializable — not even in development.
- An unlock is proven by decrypting known ciphertext, never by deriving a key. A
  Passkey-Derived Seed has no ciphertext: its proof is that the address the
  passkey derives equals the Wallet's recorded address.
- Every ledger read goes through a TanStack Query hook whose key comes from the
  one key factory. An account-scoped key includes the active wallet *and* the
  active network; a ledger-wide or device-scoped read is a named exception on
  that factory, never an undeclared literal.
- A failed read is never rendered as an empty one or as a current one, and never
  relaxes a guard on a money-moving action.
- The service worker caches the static shell only. Never an RPC response.
- Nothing styles `:focus`; `outline-none` is banned.
- Colour never carries meaning alone, and `bun run check:contrast` is the gate.
- The app never updates itself. A new service worker installs and **waits**;
  only an explicit user action activates it.

## Planned work

Specs exist for things not yet built. Read the spec before designing the
feature, and do not re-derive it.

| Plan | Status |
|---|---|
| [docs/sprints/cicd-sprints.md](docs/sprints/cicd-sprints.md) | **Complete** (S13–S15, 2026-09-02). Repository, branch model, and deploy pipeline are live; decisions recorded in `docs/decisions.md` §8. |
| [docs/user-stories/app-versioning-and-updates.md](docs/user-stories/app-versioning-and-updates.md) | **Complete** (2026-09-02). All nine stories shipped; see `docs/decisions.md` §10 for the implementation notes on US-2/US-4/US-5/US-6/US-8/US-9 (US-1/US-3 shipped earlier, in S15) plus two gaps a literal re-read of the acceptance criteria found and closed in the same pass — US-6's bump-based prominence had no effect outside Settings, and US-1's build stamp was unreachable before unlock (§10.1, §10.2). |
| [docs/user-stories/in-app-notices.md](docs/user-stories/in-app-notices.md) · [docs/sprints/notices-sprints.md](docs/sprints/notices-sprints.md) | **Complete and visually verified** (2026-09-02). N1–N4 decided and Sprint 16/17 built in `docs/decisions.md` §9; a later pass with a real browser confirmed the visual acceptance criteria and fixed two defects gates alone had missed (§9.5). |
| [docs/sprints/bugfix-sprints.md](docs/sprints/bugfix-sprints.md) · [interface-sprints.md](docs/sprints/interface-sprints.md) | Complete. Kept as the record of what was found and decided. |
| [docs/sprints/mobile-chrome-sprints.md](docs/sprints/mobile-chrome-sprints.md) | **Complete** (2026-09-09). A pale status bar above the dark panel on a dark-mode home-screen install: an installed PWA ignores the `media` form of `theme-color` and takes the manifest colour, which cannot carry a media query — and all four browser-surface hex literals had drifted from `--background` besides. `index.html` now writes one theme-color tag from a head script (the form an installed app *does* honour, so the bar follows the finish and a live switch); the manifest bakes dark as the floor; `check:contrast` measures all four literals. The Android install itself was not verifiable from this machine — see the file's Verification table. |
| [_bmad-output/specs/spec-wallet-chooser/](_bmad-output/specs/spec-wallet-chooser/) | **Complete** (Epics 17 to 19, stories 1 to 17). The chooser, per-wallet Configure screen and a Settings reduced to app-level items (Address book, Version and updates, Remove all). Settings test mapping: `stories/17-settings-reduced-to-app-level.md`. The full real-browser pass and UX Key Flows 1 to 6 are run by the orchestrator. |
| [_bmad-output/specs/spec-create-wallet-quiz/](_bmad-output/specs/spec-create-wallet-quiz/) | **Complete** (Epic 20, stories 1 to 8; PRD FR-91). The Create and Import screen is a one-question-at-a-time quiz: Create or Import with Label and Network first, then every setting, then a Review. No shortcut. Network is locked after step 1 (Back to step 1 changes it and resets later answers). Check wording lives in `check-words.ts`. |
| [_bmad-output/specs/spec-configure-owns-rename-remove/](_bmad-output/specs/spec-configure-owns-rename-remove/) | **Complete** (Epic 21, stories 1 to 3; PRD FR-92). Rename and Remove are sections of the wallet's settings (the Configure screen, replaced by Local settings in Epic 23). A chooser card shows Open, and Lock while open, and nothing else. |
| [_bmad-output/specs/spec-one-network-per-wallet/](_bmad-output/specs/spec-one-network-per-wallet/) | **Complete** (Epic 22, stories 1 to 5; PRD FR-93). A Wallet is one address on one Network for life. A chooser card shows name, address and Network. The same Seed can be two Wallets on two Networks, and the same address on the same Network is refused. No backward compatibility: older multi-network wallets are not supported. |
| [_bmad-output/specs/spec-settings-split-by-owner/](_bmad-output/specs/spec-settings-split-by-owner/) | **Complete** (Epic 23, stories 1 to 3; PRD FR-94). Every setting is the Wallet's or XRPL Bench's. Inside a wallet, Local settings holds its settings and its own Address Book; on the chooser, Global settings holds Version and updates and Remove all wallets. There is no Configure screen. |
| [docs/sprints/passkey-signing-sprints.md](docs/sprints/passkey-signing-sprints.md) | **Complete** (stories 1 to 11, merged 2026-10-17, PR #49). Per-Wallet key setup and passkey-gated signing, PRD §4.14. Contract: `_bmad-output/specs/spec-passkey-signing/`. The file is kept as the sequencing record. |
| [_bmad-output/specs/spec-offline-signing/](_bmad-output/specs/spec-offline-signing/) | **Complete** (stories 1 to 19; feature PRD OS-FR-1 to OS-FR-24, CAP-18 to CAP-23). Online, Offline and Transmitter Wallets, one Transmit step, the Offline-builds and Transmitter-builds routes by animated QR, Signs for and the key warnings, the round guide (a progress page, step pages and waiting-step question pages on both routes, story 17-18) and the Transmitter's live validity window (story 19). It retired Operating another account (FR-75) and Two-device signing (FR-78): older controlled Wallets are dropped, not migrated. |

**Every plan above is built.** The tables above are the record of what was found,
decided, and shipped — read one before touching its area, because the reasoning
is the load-bearing part.

## Gates

`bun run lint` · `bun run build` (includes `tsc -b`) · `bun run test` ·
`bun run check:contrast`

All four green means nothing is *provably* broken — not that a change works. If
the change was visual, see
[docs/agents/verifying-your-work.md](docs/agents/verifying-your-work.md).
