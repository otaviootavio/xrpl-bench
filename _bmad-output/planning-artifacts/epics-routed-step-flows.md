---
stepsCompleted: ['step-01-validate-prerequisites', 'step-02-design-epics', 'step-03-create-stories', 'step-04-final-validation']
inputDocuments:
  - _bmad-output/specs/spec-routed-step-flows/SPEC.md
  - _bmad-output/specs/spec-routed-step-flows/affected-flows.md
  - _bmad-output/specs/spec-routed-step-flows/.memlog.md
  - _bmad-output/planning-artifacts/architecture/architecture-xrpl-wallet-routed-step-flows-2026-12-06/ARCHITECTURE-SPINE.md
---

# xrpl-wallet — Routed Step Flows — Epic Breakdown

## Overview

This document decomposes `spec-routed-step-flows` (no PRD exists for this feature; `SPEC.md` is the requirements source, per bmad-spec's own kernel) and its architecture companion (`architecture-xrpl-wallet-routed-step-flows-2026-12-06`, AD-53 to AD-58) into epics and stories. It is a **separate file** from `epics.md` and every other `epics-*.md`, which are left untouched. Epic numbering continues from Epic 23, the last one the tracker holds (`_bmad-output/implementation-artifacts/sprint-status.yaml`): Epics 24 to 26.

Scope, settled and not re-litigated here: Sign, Transmit, Send's confirm step, and the two "New transaction" flows (Offline-builds, Transmitter-builds) — five round-bearing flows, matching `affected-flows.md`'s five rows and the architecture spine's 5-value `flow` field. The create-wallet quiz is out of scope (owner, 2026-12-06), untouched. A hard reload mid-step always returns to the start screen (owner, 2026-12-07); no story here attempts to make reload resume a step, and `rewriteBootLocation()` is not touched.

The routing mechanism (the `route.ts` extension, the shared reachability and step-authority contracts) has no payoff on its own, so it is not its own epic: it rides along with Epic 24, the first epic that needs it, delivered together with the first two real flows it unlocks (the Offline Wallet's). Epics 25 and 26 then reuse that mechanism for the Transmitter's two flows and for Send, each adding only what its own flow needs. Epics 24, 25 and 26 are independently valuable and build in that order only because 25 and 26 reuse what 24 proves out first; 26 additionally carries its own prerequisite (Send's draft store) before it can reuse the mechanism at all.

## Requirements Inventory

### Functional Requirements

(from `SPEC.md`'s capabilities — this feature has no PRD, so these are the spec's own CAP ids, not PRD FR numbers)

CAP-1: A multi-step flow is routed, one URL per step. Starting Sign, Transmit, or Send's confirm step from its action opens a step-by-step page; each step is its own address, reachable directly and through browser Back/Forward while the app is already running. A hard reload or a cold direct link is not required to resume a step — it returns to the flow's start screen, the same as every other in-wallet screen does on reload today.

CAP-2: Visible step hierarchy. Every step of the active flow is listed with its state (done / current / not yet reached) on the step page itself, driven by the round's own progress counter, never by the URL.

CAP-3: The action, not a step, starts the flow. The Sign/Transmit/Send/New-transaction key on the wallet's own screen opens the step-by-step page at its first step; the action itself carries no progress row.

### NonFunctional Requirements

NFR-1 (lock erasure): A lock still erases the round/draft data behind a step the instant it closes, with no exception (OS-FR-13, OS-FR-16). A step's URL may persist across a lock/unlock cycle; the sensitive payload behind it must not. While the app is running, a step's page re-checks whether its data still exists on mount and shows a cleared/start-again state when it does not.

NFR-2 (no secret in the URL): No secret or sensitive payload (a seed, a built or signed transaction, a draft Send's fields, an unsigned/signed QR payload) ever enters a URL, browser history, or any serializable storage.

NFR-3 (one query-key factory): Every ledger read a routed step needs still goes through the one TanStack Query key factory; routing introduces no new ad hoc read path.

NFR-4 (service worker): The service worker still caches the static shell only; no step or round data is ever cached.

NFR-5 (reload): A hard reload at any point returns to the start screen, never an error, never a silent bounce elsewhere, regardless of whether the round survived (owner, 2026-12-07; `rewriteBootLocation()` is unchanged).

### Additional Requirements

(from the architecture spine, AD-53 to AD-58)

- AD-53: `Route` gains exactly one new variant, `{screen:'flow', walletId, flow, step}`, with `flow` a 5-value field (`offline-builds | offline-sign | transmitter-builds | transmit | send`) and `step` a string — not one union member per step or per flow. A parallel `FLOW_STEPS` registry and `flowStepPath()` builder sit beside the existing `SEGMENTS`/`walletScreenPath`. A new `FlowRoute`/`isFlowRoute` pair sits beside, not inside, `TaskRoute`/`isTaskRoute`. `isWalletScreen()`'s literal body needs an explicit `|| route.screen === 'flow'` clause — this is not a free consequence of the type addition.
- AD-54: `AppShell.tsx` needs zero code changes. The new `'flow'` screen is not `shellRoute`, exactly like today's task screens.
- AD-55: Each flow screen's reachability check has three layers, in order: kind-applicability (reusing `WalletScreens.tsx`'s `kindHasScreen → resetToWalletShell` precedent), wallet/lock (reusing its `reachable → resetToHome` precedent), and flow-data-exists (new — when the first two pass but the round/draft data is gone, render a named cleared/start-again state, never `resetToHome()`).
- AD-56: An unrecognized step within a recognized flow falls back to that flow's own step 1, not to the wallet shell and not to the chooser. This fallback is routing-only and must not invoke any round-clearing side effect.
- AD-57: Two new `route.ts` exports: `leaveFlow()` (unwinds every entry a flow pushed, in one `history.go`, back to the wallet shell — `leaveScreen()` alone only pops one entry) and `replaceFlowStep()` (a replace-style redirect, since `navigate()` no-ops while `blockLeaving()` is active).
- AD-58: Each round module's own existing progress field (`now`, `phase`, or equivalent) is the one source of truth for CAP-2's done/current/not-yet-reached state and for what renders. `route.step` is read once on mount and never overrides it; a mismatch redirects via `replaceFlowStep()` to the round's real current step.
- Deferred (architecture spine): Send's draft is plain `useState` in `SendTab.tsx` today, with no module-level store and no erase-on-lock wiring, unlike the other four flows' existing round modules. This is a prerequisite for Epic 26, not assumed away.

### UX Design Requirements

None. This spec's own non-goal: the round guide's existing progress-page concept is reused, not redesigned; no new visual language and no `DESIGN.md` change is implied (`SPEC.md` Assumptions).

### FR Coverage Map

CAP-1: Epics 24, 25, 26 — the routed URL-per-step mechanism, proved out in 24 and reused in 25/26
CAP-2: Epics 24, 25, 26 — the visible step hierarchy, per flow
CAP-3: Epics 24, 25, 26 — each flow's own entry action
NFR-1 (lock erasure): Epics 24, 26 (26 needs its own store before it applies to Send)
NFR-2 (no secret in URL): Epic 24
NFR-3 (query-key factory): Epics 24, 25, 26 (each flow's own reads, unchanged by routing)
NFR-4 (service worker): Epic 24
NFR-5 (reload): Epic 24
AD-53, AD-54, AD-55, AD-56, AD-57, AD-58: Epic 24 (the contract), exercised again by Epics 25 and 26

## Epic List

### Epic 24: Routing reaches the Offline Wallet — the mechanism, and its first two flows
Extends `route.ts` with the `flow` screen and its history/reachability/step-authority contracts, then uses them to route the Offline Wallet's two flows: "New transaction" (offline-builds) and "Sign" (offline-sign). The mechanism stories (24.1-24.5) are infrastructure, each independently tested; 24.6-24.8 are where a user first sees a routed step page.
**Requirements covered:** CAP-1, CAP-2, CAP-3, NFR-1, NFR-2, NFR-3, NFR-4, NFR-5, AD-53, AD-54, AD-55, AD-56, AD-57, AD-58
**Stories:** 24.1 to 24.8

### Epic 25: The Transmitter's two flows get step pages
Reuses Epic 24's mechanism unchanged — only `FLOW_STEPS` gains the two new flows' entries, since `KindShell`'s dispatch (Story 24.5) already recognizes all four `KindShell`-hosted flow values. "New transaction" (transmitter-builds) and "Transmit" become routed, step-by-step pages.
**Requirements covered:** CAP-1, CAP-2, CAP-3, NFR-1, NFR-3
**Stories:** 25.1 to 25.3

### Epic 26: Send's confirm step gets a draft store and a step page
Send needs a prerequisite the other four flows already had: a module-level draft store with its own erase-on-lock wiring. Story 26.1 builds that; 26.2 and 26.3 reuse Epic 24's mechanism to route the confirm step on top of it.
**Requirements covered:** CAP-1, CAP-2, CAP-3, NFR-1, NFR-3
**Stories:** 26.1 to 26.3

## Epic 24: Routing reaches the Offline Wallet — the mechanism, and its first two flows

Stories 24.1-24.5 extend `route.ts` and establish the reachability/step-authority contracts every later epic reuses; each is independently tested and does not yet change what a user sees. Stories 24.6-24.8 are the payoff: the Offline Wallet's "New transaction" and "Sign" become routed step pages.

### Story 24.1: `route.ts` recognizes a `flow` screen and builds its paths

As a developer wiring a step flow,
I want `route.ts` to parse and build `/wallets/:id/:flow/:step` paths,
So that every later flow screen has one shared, tested path scheme instead of five bespoke ones.

**Acceptance Criteria:**

**Given** a path `/wallets/:id/:flow/:step` where `:flow` is one of `offline-builds`, `offline-sign`, `transmitter-builds`, `transmit`, `send` and `:step` is listed in that flow's `FLOW_STEPS` entry
**When** `parseRoute` runs
**Then** it returns `{screen:'flow', walletId, flow, step}` (AD-53)

**Given** a path whose `:flow` segment is not one of the five known values
**When** `parseRoute` runs
**Then** it falls back to `{screen:'chooser'}`, the same breadth as any other unrecognized 3-part segment today (AD-56)

**Given** a path whose `:flow` segment is recognized but whose `:step` is not in that flow's `FLOW_STEPS` list
**When** `parseRoute` runs
**Then** it returns `{screen:'flow', walletId, flow, step: FLOW_STEPS[flow][0]}` — that flow's own step 1 — and this resolution does not call any round-clearing function (AD-56)

**Given** a `flow` and `step` value
**When** `flowStepPath(flow, walletId, step)` is called
**Then** it returns the matching path, and `parseRoute(flowStepPath(...))` round-trips back to the same `{screen:'flow', ...}` route for every entry in `FLOW_STEPS`

**And** `isWalletScreen(route)`'s body gains an explicit `|| route.screen === 'flow'` clause (not inferred from the type) and a test fails if that clause is removed while the `Route` union still includes `'flow'` (AD-53)

**And** `FlowRoute = Extract<Route, {screen:'flow'}>` and `isFlowRoute(route): route is FlowRoute` are added beside, not inside, `TaskRoute`/`isTaskRoute`

*Checkpoints:* spec review before work starts (this story fixes the shape every other story in Epics 24-26 builds on).

### Story 24.2: Leaving a flow unwinds every step it pushed; a stale step redirects without a push

As a user who opened a multi-step flow,
I want its own "Back to Wallet" or "Done" action to return me to the wallet shell regardless of how many steps I advanced through,
So that I never get stranded one step behind where I actually exited.

**Acceptance Criteria:**

**Given** a flow N steps deep (N `navigate()` pushes since entering it)
**When** the flow's own exit action calls `leaveFlow()`
**Then** every entry the flow pushed is unwound in one `history.go`, landing on the wallet shell's own entry — not on step N-1 (AD-57)

**Given** the same N-steps-deep flow
**When** the browser's or the phone's hardware Back is pressed once
**Then** it still pops exactly one entry, returning to step N-1 (unchanged `onPopState`/`depth` behavior)

**Given** a step whose `route.step` does not match where its round actually is
**When** the screen calls `replaceFlowStep(flow, walletId, step)`
**Then** the current history entry is replaced, not pushed (no new Back target is created), and `navigate()` is not used for this redirect (AD-57, since `navigate()` no-ops while `blockLeaving()` is active)

**And** neither `leaveFlow()` nor `replaceFlowStep()` writes any field to `history.state` beyond what `navigate`/`resetToWalletShell` already write today (`{screen, depth}` and the overlay marker) — no secret, no form data (AD-32, inherited)

### Story 24.3: A flow screen's reachability check has three layers, in the right order

As a user who reaches a flow URL that no longer fits (wrong kind, wallet locked, or the round is gone),
I want each case handled distinctly rather than lumped into one failure,
So that a kind mismatch returns me to my wallet, a locked wallet returns me to the chooser, and a cleared round tells me plainly rather than bouncing me to a default tab.

**Acceptance Criteria:**

**Given** a `flow` route whose `flow` does not apply to the target wallet's kind (e.g. `transmit` on an Offline wallet)
**When** the flow screen mounts
**Then** it calls `resetToWalletShell(route.walletId)` — the same function and outcome `WalletScreens.tsx` already uses for its own kind mismatches (AD-55, layer 1)

**Given** the target wallet does not exist, or its lock is not open
**When** the flow screen mounts
**Then** it calls `resetToHome()` — the same shape as `WalletScreens.tsx`'s own `reachable` guard (AD-55, layer 2)

**Given** the wallet is the right kind and its lock is open, but this flow's round/draft data for this wallet no longer exists
**When** the flow screen mounts
**Then** it renders its own named cleared/start-again state — never `resetToHome()`, never a silent fall-through to a default tab (AD-55, layer 3; CAP-1's success signal)

**And** a shared test helper exercises all three layers against a fake flow screen, and fails if any layer is skipped or reordered

*Checkpoints:* spec review on this story (the three-layer order is the architecture spine's central reachability contract).

### Story 24.4: A flow's step content is always driven by the round's own counter, never by the URL

As a user navigating a flow by Back/Forward or a direct link,
I want the step I see to always match the round's real progress,
So that a stale or guessed URL can never show me a step marked done ahead of its real completion, or content for a step the round hasn't reached.

**Acceptance Criteria:**

**Given** a round whose own progress field (`now`, `phase`, or equivalent) says step K is current
**When** `route.step` names a different step
**Then** the screen calls `replaceFlowStep()` to the path matching step K, and does not render the content for `route.step` (AD-58)

**Given** the round's own counter says step K is current
**When** the user presses Back to view an earlier, already-completed step
**Then** that step's content renders read-only, and the round's own counter is not advanced or altered by viewing it (AD-58)

**And** CAP-2's done/current/not-yet-reached list for every step is computed from the round's own counter, never from `route.step` — a test asserts that forging a `route.step` value ahead of the round's real progress does not change which steps the hierarchy marks done

### Story 24.5: `KindShell` dispatches a flow route to a flow screen instead of its tabs

As a developer adding the first routed flow,
I want `KindShell` to recognize `offline-builds`, `offline-sign`, `transmitter-builds`, and `transmit` flow routes with one early return,
So that all four `KindShell`-hosted flows share one dispatch point, exactly as `isTaskRoute` already does for `WalletScreens` — and Epic 25 needs no further change here when it adds the Transmitter's two flows.

**Acceptance Criteria:**

**Given** the current route is `isFlowRoute(route)` true and `route.flow` is one of the four `KindShell` flow values
**When** `KindShell` renders
**Then** it returns the matching flow screen component in place of the tabs, mirroring today's `if (isTaskRoute(route)) return <WalletScreens route={route} />` shape

**Given** the current route is `isFlowRoute(route)` true but `route.flow === 'send'`
**When** `KindShell` renders
**Then** it does not match this early return (Send is `OnlineWallet`'s concern, Epic 26)

**And** `KindShell`'s own tab state is preserved across entering and leaving a flow screen, the same way it is already preserved across today's task screens (not unmounted for the flow's duration)

### Story 24.6: "New transaction" on the Offline Wallet is a routed step page

As an Offline Wallet owner building a transaction,
I want "New transaction" to open a step-by-step page with its own URL per step,
So that I can use Back/Forward through it and see which of its 8 steps are done, current, or not yet reached.

**Acceptance Criteria:**

**Given** the Offline Wallet's "New transaction" action
**When** it is pressed
**Then** it opens at `offline-builds`'s first step (CAP-3); the action itself is not listed in the step hierarchy

**Given** the flow is mid-way through its 8 steps (round-guide.md)
**When** the step page renders
**Then** every step is listed with its state (done / current / not yet reached), read from `offline-round.ts`'s own progress field, not from the URL (Story 24.4)

**Given** the user presses Back while running
**When** the previous step's URL loads
**Then** its content renders as the current step, matching its own done/current state

**Given** a lock closes mid-flow and then reopens
**When** the user returns to this flow's URL while running (not via reload)
**Then** the cleared/start-again state renders (Story 24.3, layer 3) — the round module's existing erase-on-lock behavior (`useClearCacheOnLock.ts`) is unchanged

**And** a hard reload at any step returns to the start screen (NFR-5); no story attempts otherwise

### Story 24.7: "Sign" on the Offline Wallet is a routed step page

As an Offline Wallet owner signing a Transmitter's request,
I want "Sign" to open the same kind of step-by-step page,
So that this flow behaves identically to "New transaction" from a navigation standpoint, with its own step list.

**Acceptance Criteria:**

**Given** the Offline Wallet's "Sign" action
**When** it is pressed
**Then** it opens at `offline-sign`'s first step (CAP-3)

**Given** the flow is mid-way through its steps
**When** the step page renders
**Then** the step hierarchy is read from `offline-sign-round.ts`'s own `phase` field, not from the URL (Story 24.4)

**And** the same Back/Forward, cleared/start-again, and reload behaviors as Story 24.6 hold here, verified by their own tests rather than assumed from 24.6's coverage

### Story 24.8: Exiting either Offline Wallet flow returns to the Wallet's tabs, at the tab it was on

As an Offline Wallet owner who finishes or abandons a flow,
I want to land back on the wallet's own tabs, not mid-flow and not on a default tab,
So that leaving a flow feels the same as leaving any other task screen in this app.

**Acceptance Criteria:**

**Given** either flow is open, several steps deep
**When** its own exit action runs
**Then** `leaveFlow()` is called (Story 24.2), returning to `KindShell`'s tabs at the tab that was selected before the flow opened

**Given** the flow is abandoned via the browser's Back from step 1
**When** Back is pressed
**Then** it returns to the wallet shell exactly as today's task screens already do, with no extra entry left over

**And** this story's test is the one that fails if `leaveScreen()` is substituted for `leaveFlow()` anywhere in either flow's exit path (the N-steps-deep stranding bug AD-57 exists to prevent)

## Epic 25: The Transmitter's two flows get step pages

Reuses Epic 24's mechanism unchanged — `KindShell`'s dispatch (Story 24.5) already recognizes `transmitter-builds` and `transmit`. "New transaction" (transmitter-builds) and "Transmit" become routed, step-by-step pages.

### Story 25.1: "New transaction" on the Transmitter is a routed step page

As a Transmitter Wallet owner building a transaction to transmit,
I want "New transaction" to open a step-by-step page,
So that I can use Back/Forward through its 5 steps and see which are done, current, or not yet reached.

**Acceptance Criteria:**

**Given** the Transmitter's "New transaction" action
**When** it is pressed
**Then** it opens at `transmitter-builds`'s first step (CAP-3)

**Given** the flow is mid-way through its steps
**When** the step page renders
**Then** the step hierarchy is read from `transmitter-builds-round.ts`'s own progress field, not from the URL (Story 24.4)

**And** Back/Forward, the cleared/start-again state on a closed-and-reopened lock, and reload-returns-to-start all hold, the same as Story 24.6, each covered by its own test

### Story 25.2: "Transmit" on the Transmitter is a routed step page

As a Transmitter Wallet owner transmitting a signed round,
I want "Transmit" to open the same kind of step-by-step page,
So that this flow's live validity window (offline-signing story 19) and its step hierarchy are both visible together, not competing for the same screen space tab state used to give them.

**Acceptance Criteria:**

**Given** the Transmitter's "Transmit" action
**When** it is pressed
**Then** it opens at `transmit`'s first step (CAP-3)

**Given** the flow is mid-way through its steps
**When** the step page renders
**Then** the step hierarchy is read from `transmitter-round.ts`'s own progress field, not from the URL (Story 24.4)

**Given** the round's live validity window (offline-signing story 19) is counting down
**When** the step page is showing any step
**Then** the countdown continues to render correctly alongside the routed step hierarchy — this story does not change the validity-window mechanism, only where the steps around it live

**And** the same Back/Forward, cleared/start-again, and reload behaviors as Story 25.1 hold, each verified by its own test

### Story 25.3: Exiting either Transmitter flow returns to the Wallet's tabs, at the tab it was on

As a Transmitter Wallet owner who finishes or abandons a flow,
I want to land back on the wallet's own tabs, not mid-flow and not on a default tab,
So that leaving a flow feels the same as leaving any other task screen in this app.

**Acceptance Criteria:**

Identical in shape to Story 24.8, exercised against `transmitter-builds` and `transmit` instead of `offline-builds` and `offline-sign` — both pairs share the same `KindShell` dispatch (Story 24.5) and the same `leaveFlow()` primitive (Story 24.2); this story is the Transmitter-side regression test for that shared mechanism, not new routing logic.

## Epic 26: Send's confirm step gets a draft store and a step page

Send needs a prerequisite the other four flows already had: a module-level draft store with its own erase-on-lock wiring. Story 26.1 builds that; 26.2 and 26.3 reuse Epic 24's mechanism to route the confirm step on top of it.

### Story 26.1: Send's draft moves into a module-level store, erased on lock close

As a Wallet owner filling in a Send,
I want my draft's lifetime to follow the same lock-erasure rule every other flow's data already follows,
So that a routed Send confirm step has something real to check for "does this flow's data still exist," instead of plain component state that silently vanishes on any remount.

**Acceptance Criteria:**

**Given** a Send draft (destination, amount, destination tag) in progress
**When** the draft is saved
**Then** it is held in a new module-level store, keyed by `walletId`, not in `SendTab`'s local `useState`

**Given** the Wallet's lock closes
**When** `useClearCacheOnLock.ts` runs its existing per-wallet erase sweep
**Then** this new store's entry for that `walletId` is erased in the same sweep, with no exception (NFR-1) — the same non-negotiable rule `offline-round.ts` and its siblings already follow

**Given** the draft store
**When** a flow screen (Story 26.3) asks "does Send's draft still exist for this wallet"
**Then** the store answers that question the same way `offline-round.ts` already answers it for Sign, with its own step-authority field for Story 24.4's redirect contract (AD-58)

**And** `SendTab`'s existing confirm step (`confirmingFor`) continues to work unrouted until Story 26.3 lands — this story does not yet change what the user sees, only where the data lives

*Checkpoints:* spec review before work starts (this is the prerequisite every later Send story depends on, and the one real asymmetry the architecture pass flagged).

### Story 26.2: `OnlineWallet` dispatches a `send` flow route to a flow screen

As a developer routing Send's confirm step,
I want `OnlineWallet` to recognize a `send` flow route with its own early return,
So that Send's dispatch mirrors `KindShell`'s (Story 24.5) rather than inventing a second shape.

**Acceptance Criteria:**

**Given** the current route is `isFlowRoute(route)` true and `route.flow === 'send'`
**When** `OnlineWallet` renders
**Then** it returns the Send flow screen component in place of the tabs, mirroring `KindShell`'s early-return shape (Story 24.5)

**And** `OnlineWallet`'s own tab state is preserved across entering and leaving the Send flow, the same way `KindShell`'s is

### Story 26.3: Send's confirm step is a routed step page

As a Wallet owner sending XRP,
I want Send's confirm step to open as its own step page,
So that it behaves the same as every other flow in this app: its own URL, Back/Forward, a visible step list, and a plain cleared/start-again state if a lock closed mid-flow.

**Acceptance Criteria:**

**Given** the Send action from the wallet's own screen
**When** it is pressed
**Then** it opens at `send`'s first step (CAP-3); the action itself is not listed in the step hierarchy

**Given** the flow is at its confirm step
**When** the step page renders
**Then** its state is read from the Story 26.1 draft store's own step-authority field, not from the URL (Story 24.4)

**Given** a lock closes mid-flow and then reopens
**When** the user returns to this flow's URL while running
**Then** the cleared/start-again state renders (Story 24.3, layer 3), now that Story 26.1 gives this flow real data to check

**And** a hard reload at any step returns to the start screen (NFR-5), and exiting the flow calls `leaveFlow()` (Story 24.2), landing back on `OnlineWallet`'s tabs at the tab it was on
