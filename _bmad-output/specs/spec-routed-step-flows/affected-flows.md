# Affected flows

What CAP-1/CAP-2 would apply to, and each one's current (unrouted) shape, as found by reading the code. Not a design for the new shape — that is architecture-level work (see SPEC.md Open Questions).

| Flow | Entry action | Current shape | Steps today | Round/draft data and its lifetime |
|---|---|---|---|---|
| Offline Wallet: Offline-builds round | "New transaction" on the Offline Wallet's own tab | `src/pages/kind/OfflineNewTransaction.tsx`, a panel inside `KindShell`'s tab `useState` (`src/pages/kind/KindWallets.tsx`) | 8, per round-guide.md ("Make the transaction" through "Record the result") | The kept Build, request ID: in-memory only (`src/lib/offline-round.ts`'s `rounds` Map), erased the instant its lock closes (`eraseRoundsOfLocks`, `src/hooks/useClearCacheOnLock.ts`) |
| Transmitter: Transmitter-builds round | "New transaction" on the Transmitter's own tab | `src/pages/kind/TransmitterNewTransaction.tsx`, same `KindShell` tab pattern | 5, per round-guide.md | `src/lib/transmitter-builds-round.ts`; same erase-on-lock rule |
| Offline Wallet: Sign (answering a Transmitter's request) | "Sign" | `src/pages/kind/OfflineSign.tsx`, same `KindShell` tab pattern | per round-guide.md's Offline-side steps | `src/lib/offline-sign-round.ts`; same erase-on-lock rule |
| Transmitter: Transmit | "Transmit" | `src/pages/kind/TransmitScreen.tsx`, same `KindShell` tab pattern | per round-guide.md's Transmitter-side steps | `src/lib/transmitter-round.ts`; same erase-on-lock rule |
| Online Wallet: Send | "Send" tab | `src/pages/tabs/SendTab.tsx`, a panel inside `OnlineWallet`'s tab `useState` (`src/pages/Main.tsx`) | Not a named round today: typed fields, then one confirm step (`confirmingFor` state) before submit | Plain `useState` (destination, amount, destination tag, `confirmingFor`). No erase-on-lock rule found for this one — it is wiped by the same subtree-unmount mechanism as everything else, but nothing in the codebase or specs says it must be |

**Out of scope (owner decision, 2026-12-06):** the create-wallet quiz (`QuizShell` driving `quizIndex` `useState` in `CreateWalletFlow.tsx` / `AddTransmitterScreen.tsx`, per `_bmad-output/specs/spec-create-wallet-quiz/quiz-steps.md`) keeps its current architecture unchanged. It is chooser-side and not gated by any wallet's lock, so it was never a candidate for the GitHub issue #77 fix this spec may provide for the other rows.

## Shared chrome already shipped, unrouted

- **Progress page** (round-guide.md): the step table, current-step marker, "Change the transaction" action — already exists as a concept for the round guide specifically, not for Send, and not addressable by URL.
- **Focus mode** (round-guide.md "Focus mode", `src/store/round-focus.ts`): hides the tab bar while a round view is active, replacing it with "Back to Wallet" in the header. Currently a module-level singleton (`setRoundFocus`/`clearRoundFocus`), not route-driven — an existing precedent for state that lives outside the unmounted subtree, worth considering as a pattern (not a decision) for whatever a routed version keeps alive across a remount.

## What is already route-guarded today, for reference

- `src/lib/route.ts`'s `Route` union: `chooser`, `settings`, `add-wallet`, `add-transmitter`, `wallet`, `edit-checks`, `change-to-offline`, `change-to-online`. No step-level screen exists in this union.
- `src/pages/WalletScreens.tsx`'s `reachable` guard (`target !== null && target.lockId in openLocks`) already models exactly the "is this task screen's wallet still open" check a per-step route would need — the nearest existing precedent for a routed task screen's reachability rule.
