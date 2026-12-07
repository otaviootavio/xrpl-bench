---
id: SPEC-routed-step-flows
companions:
  - affected-flows.md   # SPEC-AUTHORED: which existing flows are in scope today, their current (unrouted) shape, and what each needs
  - ../../planning-artifacts/architecture/architecture-xrpl-wallet-routed-step-flows-2026-12-06/ARCHITECTURE-SPINE.md   # ADOPTED: owned by bmad-architecture — the route.ts/AppShell/WalletScreens design (AD-53 to AD-58) this spec's Open Question asked for
sources: []
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate.

# Multi-step flows as routed pages with visible step progress

## Why

A vision to realize, owner-raised directly: "We should ensure that the steps is a separated page, so when we start the signing process, transmission process the user goes back and forward into the page and see the general step... First we select an action that goes to the step by step page then each step has a action that can be concluded." Today the app's multi-step flows — the offline-signing / Transmitter round guide (OS-FR-1 to OS-FR-24, shipped) and Send's confirm step — are plain tab/panel `useState` inside one route, with no URL per step and no visible hierarchy of done/current/remaining steps. This is also the probable root cause of a separate, already-filed bug (GitHub issue #77): autolock mid-flow drops the user to a default tab with no memory of position, because the whole per-kind subtree unmounts on lock/unlock and nothing survives that remount except the URL — which today carries no step information at all.

The create-wallet quiz (spec-create-wallet-quiz) is explicitly out of scope (owner decision, 2026-12-06): it keeps its existing `QuizShell`/`quizIndex` architecture unchanged. It is chooser-side and not gated by any wallet's lock, so the autolock connection above does not apply to it anyway.

## Capabilities

- **CAP-1** A multi-step flow is routed, one URL per step
  - **intent:** Starting Sign, Transmit, or Send's confirm step from its action opens a step-by-step page; each step is its own address, reachable directly and through browser Back/Forward while the app is already running. A hard reload or a cold direct link is not required to resume a step: it returns to the flow's start screen, the same as every other in-wallet screen does on reload today (owner decision, 2026-12-07 — `rewriteBootLocation()` is not changed; see the architecture companion's *Conflicts For The Owner*).
  - **success:** A browser test starts a flow, advances through several steps, and finds the URL changes each time; pressing Back returns to the previous step's content with its done/current state intact; reloading the page at any point returns to the start screen, not an error and not a silent bounce elsewhere — the same place a reload of any other in-wallet screen lands today.
- **CAP-2** Visible step hierarchy
  - **intent:** The user can see the whole shape of the flow — which steps are done, which is current, which remain — before and during it, building on the round guide's existing (unrouted) progress-page concept rather than inventing a new visual language.
  - **success:** Every step of the active flow is listed with its state (done / current / not yet reached) on the step page itself; a test walking the flow finds each already-passed step marked done and no step marked done before its own completing action ran.
- **CAP-3** The action, not a step, starts the flow
  - **intent:** The Sign/Transmit/Send key on the wallet's own screen opens the step-by-step page at its first step; the action itself carries no progress row.
  - **success:** The step hierarchy (CAP-2) never lists the originating action as one of its own entries; pressing the action from the wallet screen always lands on step 1 of a fresh or resumed flow, never mid-list.

## Constraints

- A lock still erases the round/draft data behind a step the instant it closes, with no exception (OS-FR-13, OS-FR-16; round-guide.md: "A lock erases the round on both phones. The lock rules do not change."). A step's URL may persist across a lock/unlock cycle; the sensitive payload behind it (kept Build, request ID, signed QR, a draft Send's destination/amount) must not. While the app is running, a step's page re-checks whether its data still exists on mount (Back/Forward, an in-app link) and shows a cleared/start-again state when it does not — the URL alone is never taken as proof the data survived. A hard reload does not reach this check at all: it always returns to the start screen (CAP-1), regardless of whether the data survived.
- No secret or sensitive payload (a seed, a built or signed transaction, a draft Send's fields, an unsigned/signed QR payload) ever enters a URL, browser history, or any serializable storage — CLAUDE.md's standing rule applies to routing exactly as it applies to React state and stores today.
- Every ledger read a routed step needs still goes through the one TanStack Query key factory; routing introduces no new ad hoc read path.
- The service worker still caches the static shell only; no step or round data is ever cached, regardless of how many new routes exist.
- `src/lib/route.ts`'s closed Route union is extended, not redesigned: one new `'flow'` screen variant (a 5-value `flow` field plus a `step` field, both data) and a parallel `FlowRoute`/`isFlowRoute` type, holding every invariant `AppShell.tsx`'s `shellReachable`/`resetToHome` and `WalletScreens.tsx`'s `reachable` guard encode — the architecture companion (AD-53 to AD-58) is the contract for exactly how; this spec does not restate it.

## Non-goals

- The round guide's actual steps, questions, Done rules and copy (OS-FR-1 to OS-FR-24) are not re-specced here — this spec is about where they live and how progress is shown, not what they ask or when a step completes.
- Autolock and lock timing are not touched. This spec may end up fixing GitHub issue #77 as a side effect of giving each step a real URL, but is not license to relax when or whether a lock fires.
- The create-wallet quiz is not in scope (owner decision, 2026-12-06): no change to it here or implied by it.

## Success signal

A user opens Sign (or Transmit, or Send), sees a step-by-step page with a visible list of every step and its state, advances through it with each step's own action, and can use the browser's Back/Forward to return to a previous step while the app is running — except once a lock has closed in between, where the page tells them plainly that the round was cleared and they need to start again, rather than silently returning them to a default tab. Reloading the page at any point, mid-flow or not, returns to the start screen — the same place a reload of any other in-wallet screen lands today.

## Assumptions

- Assumed "action" in the owner's words maps to the app's existing entry points into these flows (Sign, Transmit, Send, New transaction) rather than new actions being invented by this spec.
- Assumed "keep track of previous completed step... also see incomplete ones" means a persistent, visible step list (done / current / not yet), modeled on the round guide's existing progress-page concept, not a new visual design system requiring a `DESIGN.md` change.

## Open Questions

- When a step is reached via Back/Forward or an in-app link while running, but its underlying round/draft data no longer exists (a lock closed and erased it), does the step's page show a dedicated cleared/start-again state, or redirect to the flow's first step? (Reload is settled, 2026-12-07: always the start screen, regardless of whether the data survived.)
- Is "Send's confirm step" the only part of Send in scope, or does the whole Send tab (destination/amount/asset entry too) become its own routed flow? (The architecture companion's AD-53..AD-58 hold identically either way.)
- Send's draft today is plain `useState` with no erase-on-lock wiring, unlike Sign/Transmit/New transaction's existing round-data stores (architecture companion, Deferred). It needs an equivalent store before its confirm step can be routed — whether that is its own prerequisite story or part of the same story is for story-cutting to decide.
