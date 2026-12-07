---
name: 'XRPL Bench — Routed Step Flows (Sign, Transmit, Send)'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'layered, two sealed boundaries (inherited) — one new in-wallet screen kind, `flow`, carrying its own step, dispatched per kind exactly where the existing task-screen early return already sits'
scope: 'Whether routing Sign, Transmit, and Send''s confirm step as one URL per step needs a change to the closed Route union, and whether that change holds every invariant AppShell.tsx''s shellReachable/resetToHome and WalletScreens.tsx''s reachable guard encode. The create-wallet quiz is out of scope (owner decision, 2026-12-06) and untouched by anything here.'
status: final
created: '2026-12-06'
updated: '2026-12-07'
binds: [AD-53, AD-54, AD-55, AD-56, AD-57, AD-58]
sources:
  - _bmad-output/specs/spec-routed-step-flows/SPEC.md
  - _bmad-output/specs/spec-routed-step-flows/affected-flows.md
  - _bmad-output/specs/spec-routed-step-flows/.memlog.md
  - _bmad-output/planning-artifacts/architecture/architecture-xrpl-wallet-2026-09-12/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/architecture/architecture-xrpl-wallet-passkey-signing-2026-10-10/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/architecture/architecture-xrpl-wallet-chooser-2026-10-19/ARCHITECTURE-SPINE.md
companions: []
---

# Architecture Spine — Routed Step Flows (Sign, Transmit, Send)

Inherits all three prior spines (main AD-1..AD-17, passkey AD-18..AD-30 plus AD-52, chooser AD-31..AD-51) as binding and read-only; only the subset germane to routing is restated below. New decisions continue at **AD-53**. `[ADOPTED]` marks a call already settled by existing code or the owner's 2026-12-06 scoping. This spine went through the full Reviewer Gate (lint + 3 parallel lenses: tech-currency, adversarial divergence, rubric); every lens independently surfaced the same critical gap, now recorded under *Conflicts For The Owner* rather than silently resolved, plus several findings folded into AD-53/55/56/57 in place and one new AD-58.

**The question this spine answers:** routing the round-bearing flows (New transaction on an Offline or Transmitter wallet, Sign, Transmit, and Send's confirm step) as one URL per step needs exactly **one new `Route` variant** (`'flow'`, carrying `flow` and `step` as data) plus a parallel `FlowRoute`/`isFlowRoute` pair — not a sub-router, not search params on the existing `wallet` route, and no router-library dependency. `AppShell.tsx` needs **zero code changes**. `WalletScreens.tsx` needs **zero code changes** either — it stays an unchanged sibling; a new per-flow reachability check reuses its three-layer shape (kind, wallet/lock, and a new flow-specific data-exists layer the lock-erasure constraint requires) rather than only the one layer the first draft of this spine reused. One real conflict with an existing, standing invariant was surfaced and then resolved by the owner (2026-12-07, below): `rewriteBootLocation()` is not changed, and a reload mid-step is not required to resume — it returns to the start screen, the same as every other in-wallet screen today.

## Design Paradigm

**Layered, two sealed boundaries (inherited) — a `flow` screen is a third wallet-side screen kind, dispatched exactly where `TaskRoute` already is.** The app shell (lifecycle hooks, header split) is unchanged and sits above everything. Inside the wallet side, three screen kinds now coexist under `isWalletScreen(route)`: the bare wallet shell, the existing `TaskRoute` screens (shared across kinds, rendered by `WalletScreens.tsx`), and the new `FlowRoute` screens (kind-specific — Sign/Transmit only apply where `KindShell` renders, Send only where `OnlineWallet` renders). Each kind's own tab-switch component keeps its existing early-return shape, now checking two guards instead of one.

```mermaid
graph TD
  appshell["AppShell — lifecycle hooks, header split (unchanged, AD-31/AD-45)"]
  subgraph walletside["Wallet side — isWalletScreen(route) true"]
    shell["Wallet shell — tabs (unchanged)"]
    subgraph online["OnlineWallet (Main.tsx)"]
      task1["isTaskRoute(route) → WalletScreens (unchanged)"]
      flow1["isFlowRoute(route) && flow==='send' → Send step screens (new)"]
    end
    subgraph kind["KindShell (KindWallets.tsx) — Offline / Transmitter"]
      task2["isTaskRoute(route) → WalletScreens (unchanged)"]
      flow2["isFlowRoute(route) && flow in {'sign','transmit'} → Sign/Transmit step screens (new)"]
    end
  end
  appshell --> shell
  appshell --> online
  appshell --> kind
```

## Inherited Invariants

| Inherited | From parent | Binds here |
| --- | --- | --- |
| AD-32 (one route type; may name a wallet but never select) | chooser spine | `isWalletScreen(route)` stays the one chooser-side/in-wallet split; the new `'flow'` variant joins it additively. `parseRoute` stays total. A path still carries a screen name and at most a walletId — `flow` and `step` are additional screen-identifying data, not a second secret-bearing field (AD-53). |
| AD-33 (one unwind to the chooser, depth-driven) | chooser spine | A flow-step transition is one more `navigate()` call; no second history mechanism (AD-57). |
| AD-34 (`activeWalletId` is selection; `enteredWalletId` is derived) | chooser spine | A flow screen reads `enteredWalletId` exactly as every other wallet-side screen does; it does not become a second selection source. |
| AD-35 (only the entered wallet's lock counts activity) | chooser spine | Unchanged; a flow step is wallet-side, so being on one counts as activity for that wallet's lock exactly as the existing tabs do. |
| AD-45 (header splits in two on `isWalletScreen`) | chooser spine | A flow screen gets the wallet header by default; hiding tabs for a focused step view is the screen's own rendering choice (as `round-focus.ts`'s unrouted Focus mode already does today), not a new AppShell branch (AD-54). |
| AD-51 (the `TaskRoute` precedent: launched from the Wallet tab, rendered in place of the tabs, Back returns with tab state preserved) | chooser spine | The template this spine's `FlowRoute` pattern reuses in shape, not by merging into the same type (AD-53). |
| CLAUDE.md; `docs/decisions.md` §3/§4; the lock-erasure rule in `round-guide.md` ("A lock erases the round on both phones. The lock rules do not change.") | repo / spec-offline-signing | No secret or sensitive payload ever enters a URL or history state; every ledger read through the one query-key factory; the service worker caches the static shell only; a lock's erasure of round/draft data has no exception, routed or not. |

## Invariants & Rules

### AD-53 — One new `Route` variant, `'flow'`, carrying `flow` and `step` as data; a parallel `FlowRoute`/`isFlowRoute`, not a merge into `TaskRoute`

- **Binds:** `src/lib/route.ts`, `src/pages/Main.tsx` (`OnlineWallet`), `src/pages/kind/KindWallets.tsx` (`KindShell`); CAP-1
- **Prevents:** pulling in a router dependency the project's own stated style doesn't yet require, even at ~20 new step segments across 3 flows (the existing `SEGMENTS`/`parseRoute` scheme just gains one more branch, not a different parsing model); conflating the bare wallet screen's reachability semantics with a full-bleed step page under one screen tag (the rejected alternative: search params on `wallet`, e.g. `/wallets/:id?flow=sign&step=review` — rejected because it would force `AppShell`'s `shellReachable` to either ignore the step entirely or grow a second meaning, and because every other distinct full-bleed task view in this codebase already gets its own `screen` discriminant, not a query string); Sign/Transmit and Send sharing one dispatcher despite having disjoint kind-applicability (Sign/Transmit only where `KindShell` renders Offline/Transmitter; Send only where `OnlineWallet` renders Online) and disjoint rendering components, unlike the 3 existing `TaskRoute` screens which are genuinely shared across kinds through one `WalletScreens.tsx`.
- **Rule:**
  - `Route` gains exactly one new member: `{ screen: 'flow'; walletId: string; flow: 'offline-builds' | 'offline-sign' | 'transmitter-builds' | 'transmit' | 'send'; step: string }`. Not one union member per step, and not one per flow — `flow` and `step` are data, keeping the union's size fixed regardless of how many steps a flow later grows or loses. Five values, not three: `affected-flows.md` lists five distinct round-bearing actions, not one per kind — the Offline wallet alone has two (`offline-builds`, its own "New transaction"; `offline-sign`, answering a Transmitter's request), and the Transmitter has two of its own (`transmitter-builds`; `transmit`).
  - `SEGMENTS` (the flat one-literal-per-screen map) is untouched for the 4 existing fixed screens. A new, parallel `FLOW_STEPS: Record<FlowName, readonly string[]>` registry (one ordered step-id list per flow) backs a new 4-part-path branch in `parseRoute` (`/wallets/:id/:flow/:step`) and a new `flowStepPath(flow, walletId, step)` builder beside `walletScreenPath`. The flow segment itself is matched the same way `SEGMENTS` keys are today — a fixed, known literal — before `step` is looked up in that flow's `FLOW_STEPS` list.
  - `isWalletScreen(route)`'s body (route.ts:52-58) is a literal `screen === '...' || ...` chain, **not** a structural test derived from the `Route` type — confirmed by reading it, corrected from this spine's own first draft. Adding `'flow'` to the `Route` union does **not** make `isWalletScreen` return `true` for it: TypeScript's structural typing is satisfied either way (`Extract<Route, { walletId: string }>` matches regardless of what the function's runtime body checks), so a forgotten case here is a silent miss, not a compile error. The function's body must gain an explicit `|| route.screen === 'flow'` clause in the same change that adds the `Route` variant; this is named here precisely because it is easy to skip.
  - A new `FlowRoute = Extract<Route, { screen: 'flow' }>` type and `isFlowRoute(route): route is FlowRoute` guard are added **beside**, not inside, `TaskRoute`/`isTaskRoute`. `OnlineWallet` and `KindShell` each gain their own early return — `if (isFlowRoute(route) && route.flow === 'send') return <SendFlowScreens route={route} />` in `OnlineWallet`; the Sign/Transmit/New-transaction equivalent in `KindShell` — reusing the exact shape of today's `if (isTaskRoute(route)) return <WalletScreens route={route} />`, with no change to how the `Tabs` themselves render.

### AD-54 — `AppShell.tsx` needs zero code changes

- **Binds:** `src/components/AppShell.tsx`; depends on AD-32, AD-45 (inherited)
- **Prevents:** two disagreeing reachability implementations — `AppShell`'s `shellReachable` and a flow screen's own check landing on different verdicts for the same route; `resetToHome()` firing for a transient "this round was cleared" condition that must instead render a named start-again state in place, never a silent bounce to the chooser.
- **Rule:** The new `'flow'` screen is **not** `shellRoute` — exactly like `edit-checks`/`change-to-offline`/`change-to-online` today, which `AppShell` also does not gate on `shellReachable`. `AppShell`'s existing `isWalletScreen(route)` branch already renders `<Main/>` with the wallet header for *any* in-wallet screen without inspecting which one it is, so **no new branch, no new field read on `shellWalletId`/`chooserSide`/`walletSide`, and no new `useEffect` is added to `AppShell.tsx`.** The header split (AD-45) applies unchanged; a flow screen that wants to hide the tab bar while it's active does so the same way `round-focus.ts`'s existing (unrouted) Focus mode already does — a rendering choice the screen itself makes — not a new AppShell concern. This rule is about `AppShell.tsx` specifically; it does not touch `rewriteBootLocation()` (a different function in `route.ts`, not in `AppShell.tsx`), which is its own, separate, owner-level conflict — see *Conflicts For The Owner*.

### AD-55 — Flow-step reachability is three layers: kind-applicability (reused from `WalletScreens.tsx`), wallet/lock (reused shape, same outcome), and flow-data-exists (new, a different outcome)

- **Binds:** the new `SendFlowScreens`/`SignFlowScreens`/`TransmitFlowScreens` (or equivalent) components; the spec's lock-erasure constraint; `WalletScreens.tsx` itself is untouched — a sibling, not a dependency
- **Prevents:** conflating "wallet unreachable" (→ `resetToHome()`, same as today) with "wallet reachable but this round/draft was cleared by a lock" (→ a dedicated cleared/start-again state on the step page, per the spec's CAP-1 success signal, which explicitly forbids a silent bounce to a default tab); a routed step silently trusting its own URL as proof the data behind it survived; a `flow` route whose flow doesn't belong to the target wallet's kind (e.g. a `transmit` URL reaching an Offline wallet) falling through to the ordinary tabs with a dead URL in the bar, because the first draft of this AD reused only one of `WalletScreens.tsx`'s guards and dropped its kind check.
- **Rule:** Each new flow-screen component runs a reachability check with three layers, in order:
  1. **Kind applicability** — does `route.flow` even apply to `target`'s kind (`offline-builds`/`offline-sign` only for an Offline wallet, `transmitter-builds`/`transmit` only for a Transmitter, `send` only for an Online wallet)? This reuses `WalletScreens.tsx`'s own `kindHasScreen → resetToWalletShell(route.walletId)` precedent exactly — the same function, the same outcome it already uses for its own kind mismatches (e.g. Edit checks on a Transmitter) — not a new cleanup path invented for flows.
  2. **Wallet/lock** — `target = wallets.find(w => w.id === route.walletId)`, `reachable = target !== null && target.lockId in openLocks`. This is the identical shape and the identical failure action (`resetToHome()`) as `WalletScreens.tsx`'s own `reachable` guard — reused by pattern, not by import, since the two live in different, kind-specific components.
  3. **Flow-data-exists** — only once layers 1 and 2 pass: does this flow's round/draft data for `route.walletId` still exist? For the four existing round-bearing flows this reads the existing per-wallet round modules (`offline-round.ts`, `offline-sign-round.ts`, `transmitter-builds-round.ts`, `transmitter-round.ts`), already erased on lock-close by `useClearCacheOnLock.ts` with no change needed. For Send, this needs an equivalent store to exist first (see Deferred). When layers 1-2 pass and layer 3 fails, the step page renders its **own named cleared/start-again state** — never `resetToHome()`, never a silent fall-through to a default tab.
  - A stale `route.step` that doesn't match the round's own real current step is governed by AD-58, not by this AD — it is not a reachability failure.

### AD-56 — A stale or invalid step id falls back to that flow's own first step, never all the way to the wallet shell

- **Binds:** `route.ts`'s new `parseRoute` branch; extends the existing `RETIRED_SEGMENTS` precedent one level narrower
- **Prevents:** a future renamed or removed step id (a later story's concern, not this pass's) rendering blank; an over-broad fallback to the bare wallet screen that discards which flow the user was mid-way through, when the flow itself is still perfectly valid.
- **Rule:** `parseRoute`'s new 4-part-path branch validates `step` against `FLOW_STEPS[flow]`. An unrecognized **flow** segment is treated the same as any other unrecognized 3-part segment is today: `parseRoute` falls all the way back to `{screen: 'chooser'}`, losing `walletId` — corrected from this spine's first draft, which overstated the precedent. Only the two hardcoded `RETIRED_SEGMENTS` values (`two-device`, `control`) get the narrower fallback to `{screen: 'wallet', walletId}`, and that stays unchanged. An unrecognized **step** within a recognized flow instead resolves to `{ screen: 'flow', walletId, flow, step: FLOW_STEPS[flow][0] }` — that flow's own step 1. This is intentionally **more generous** than today's unknown-segment handling, not an extension of it at the same breadth: it is justified because the flow segment itself was still valid and recognized, unlike a wholly unknown path. This fallback is routing-only: it must not invoke any round-clearing function (e.g. a `clearRound`-style call) as a side effect — landing on step 1 renders that step, it does not reset or discard a live round's data, which only a lock-close may do (the lock-erasure constraint).

### AD-57 — The history/depth/overlay/leave-blocker mechanics in `route.ts` need no change

- **Binds:** `navigate`, `leaveScreen`, `leaveToChooser`, `blockLeaving`, the `depth`/overlay bookkeeping
- **Prevents:** a second, parallel history-tracking mechanism invented for flow steps, which would desynchronize `depth` counting between flow and non-flow screens and break the single `leaveToChooser()` unwind (AD-33).
- **Rule:** Advancing a step is one more `navigate(flowStepPath(flow, walletId, step))` call — exactly like any other in-app screen change today. Back is the existing browser/hardware Back, already wired through `onPopState` and the `depth` decrement; no new field is added to `history.state` (it still carries only `{screen, depth}` and the overlay marker, per AD-32/AD-33's "never a secret, never form data" rule, which a `flow`/`step` pair in the *pathname* — not the state object — does not touch). A flow step performing a sensitive in-flight write (mid-sign, mid-transmit) calls the existing `blockLeaving()`, exactly as today's task screens already do for their own in-flight writes — no new blocking primitive for that case.
  - **Two primitives are genuinely new**, corrected from this spine's first draft, which claimed no change at all: **`leaveFlow()`**, alongside `leaveScreen()`/`leaveToChooser()`, for a flow's own Back-to-Wallet/Done action. `leaveScreen()` pops exactly one entry; after `N` step-pushes it would strand the user at step `N-1`, not the wallet shell. `leaveFlow()` unwinds every entry the flow itself pushed in one `history.go`, using the same depth-counting math `leaveToChooser()` already applies for its chooser-wide unwind, but stopping at the wallet shell's own entry instead of the chooser's. **`replaceFlowStep()`**, built the same way `resetToWalletShell()` already replaces the current entry rather than pushing, is the redirect primitive AD-58's stale-step case needs — not `navigate()`, which silently no-ops while `blockLeaving()` is active and would otherwise fail a mid-write redirect with no error.

### AD-58 — The round module's own progress counter is the one source of truth for step state; `route.step` is a request, never an override

- **Binds:** the new flow-screen components' rendering of CAP-2's done/current/not-yet-reached state; the existing per-flow round modules (`offline-round.ts`'s `now`, `offline-sign-round.ts`'s `phase`, `transmitter-builds-round.ts`'s `now`, `transmitter-round.ts`'s `now`); a to-be-added equivalent for Send
- **Prevents:** two independently built flow screens disagreeing on what `route.step` means — one deriving CAP-2's visible step list from the URL (so Forward, a typed URL, or a stale link could show a step marked done ahead of its real completion, or render content for a step the round hasn't reached), the other deriving it from the round's own counter and treating the URL as advisory. This is money/key-adjacent (a Sign or Transmit round's real progress) and must not be left to differ per builder.
- **Rule:** Each round module's own existing progress field (`now`, `phase`, or equivalent) is the one source of truth for which step is done/current/not-yet-reached and for what content renders. `route.step` is read once, on mount, purely to know which step the user is trying to view; it is never written back into the round, and it never overrides the round's own counter for CAP-2's rendering. When `route.step` does not match the round's real current step, the screen redirects — `replaceFlowStep()` (AD-57), not `navigate()` — to the path matching the round's own counter, rather than rendering the mismatched step's content. Viewing an already-completed step's content via Back is allowed read-only, without advancing the round; only an attempt to progress past the round's actual current step is what the redirect guards against.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | The new screen is `'flow'`, never `'sign'`/`'transmit'`/`'send'` as separate `screen` values — those are the `flow` field's values, keeping `isWalletScreen`/`isFlowRoute` dispatch flat (AD-53). |
| Routing | `navigate`, `leaveScreen`, `leaveToChooser`, `blockLeaving`, `flowStepPath` only; no direct `history.*` call outside `route.ts` (unchanged project-wide rule). |
| Reachability | Kind mismatch → `resetToWalletShell()`; wallet/lock failure → `resetToHome()` (both reused from `WalletScreens.tsx`'s shape). Flow-data failure with the first two layers OK → the step's own cleared/start-again state, never `resetToHome()` (AD-55). |
| Dispatch | Each kind's own tab-switch component (`OnlineWallet`, `KindShell`) owns its own `isFlowRoute` early return for the flows relevant to it; no shared cross-kind flow dispatcher is introduced (unlike `WalletScreens.tsx`, which is deliberately shared because its 3 screens are kind-agnostic). |
| Step authority | A round module's own counter (`now`/`phase`), never `route.step`, decides done/current/not-yet-reached and what renders (AD-58). `route.step` is a request read once on mount. |
| Tests | AD-53 (the new Route variant parses and builds paths both ways, and `isWalletScreen` is edited, not assumed free), AD-55 (a kind mismatch resets to the wallet shell; a flow screen with layers 1-2 OK but round data gone renders the cleared state, not `resetToHome`), AD-56 (a stale step falls back to the flow's step 1, not to `wallet`, and clears no round data), and AD-58 (a `route.step` behind the round's real step redirects rather than rendering) each get a test that fails when the rule is removed, matching this codebase's existing convention for a routing invariant. |

## Stack

No new dependency. Everything is on the parents' pinned stack; `route.ts` stays dependency-free (AD-53 explicitly keeps it that way rather than adopting a router library).

## Structural Seed

```text
src/lib/route.ts                        # + 'flow' Route variant (5-value flow field), FLOW_STEPS registry, flowStepPath(),
                                         #   FlowRoute, isFlowRoute(); + isWalletScreen() body edited (NOT free, AD-53);
                                         #   + leaveFlow(), replaceFlowStep() (AD-57); rewriteBootLocation() NOT touched
                                         #   by this spine (see Conflicts For The Owner)
src/pages/Main.tsx                       # OnlineWallet: + isFlowRoute(route) && route.flow==='send' early return
src/pages/kind/KindWallets.tsx           # KindShell: + isFlowRoute(route) && route.flow in
                                         #   {'offline-builds','offline-sign','transmitter-builds','transmit'} early return
src/pages/WalletScreens.tsx              # unchanged — sibling pattern, not a dependency of the new flow screens
src/components/AppShell.tsx             # unchanged (AD-54)
src/lib/offline-round.ts                 # existing offline-builds round-data store; its own `now` is the step authority (AD-58)
src/lib/offline-sign-round.ts            # existing; its own `phase` is the step authority (AD-58)
src/lib/transmitter-builds-round.ts      # existing; its own `now` is the step authority (AD-58)
src/lib/transmitter-round.ts             # existing; its own `now` is the step authority (AD-58)
src/pages/tabs/SendTab.tsx               # today: plain useState draft — needs a module-level store, with its own step-authority
                                         #   field and erase-on-lock wiring, before its confirm step can be routed (Deferred)
```

## Capability → Architecture Map

| Capability | Lives in | Governed by |
| --- | --- | --- |
| CAP-1 (one URL per step — Back/Forward and a direct link, not a hard reload; see Conflicts For The Owner) | `route.ts`'s new `'flow'` variant + `FLOW_STEPS` + `flowStepPath` | AD-53, AD-56, AD-57 |
| CAP-2 (visible step hierarchy) | the new flow-screen components, reusing the round guide's existing progress-page concept; done/current/not-yet-reached is read from the round's own counter | AD-58 fixes the step-authority source; the visual rendering itself is a story-level decision |
| CAP-3 (the action starts the flow, not a step) | `OnlineWallet` / `KindShell`'s existing action keys navigate to `flowStepPath(flow, walletId, FLOW_STEPS[flow][0])` | AD-53, AD-57 |
| Lock-erasure constraint (round/draft data never outlives a lock close) | the flow-data-exists layer (layer 3) of each flow screen's reachability check | AD-55 |
| AppShell/WalletScreens invariants held | no new code in `AppShell.tsx`; `WalletScreens.tsx` unchanged, its 3-layer guard shape reused by pattern | AD-54, AD-55 |

## Conflicts For The Owner

None of these is applied as an override.

- **RESOLVED (owner, 2026-12-07): CAP-1's reload clause against the existing `rewriteBootLocation()` invariant, found independently by all three Reviewer Gate lenses.** `rewriteBootLocation()` (`route.ts`) unconditionally replaces any non-`/` boot location with `/` before the first render — today this already means reloading the plain `/wallets/:id` wallet shell lands on the chooser, not a problem this spec introduces. Of the two ways to close it this spine named, the owner chose **option (a): reload or refresh mid-step sends the user back to the start screen, the same as every other in-wallet screen today.** `rewriteBootLocation()` is **not** changed; a reload does not remember position, and that remains its own, separate, bigger change declined for another day, not folded into this spec. CAP-1 is corrected accordingly: it is about Back/Forward and a direct or typed link landing on the right step while the app is already running, not about surviving a hard reload. AD-53..AD-58 all hold unchanged under this answer, as this spine already said they would under either option.

## Deferred

- **Send's draft needs a module-level store before its confirm step can be routed.** Sign and Transmit's round data already lives outside the component tree (`offline-round.ts` and siblings), already erased on lock-close, each with its own step-authority field (AD-58). Send's draft today is plain `useState` inside `SendTab.tsx`. The erase-on-lock requirement itself is not optional (CLAUDE.md's standing rule, same as every other flow) — only which story builds the equivalent store, and its step-authority field, is open.
- **Whether Send in scope means only the confirm step or the whole tab.** Forwarded from `SPEC.md`'s own open question; AD-53..AD-58 apply identically either way — `FLOW_STEPS.send` simply lists more or fewer steps. A product decision, not an architecture one.
- **The exact cleared/start-again copy and whether it's one shared component across flows or one per flow.** Story-level UX/content work, not fixed here.
- **A stale-but-valid-step redirect's exact UX (silent vs. announced)** — AD-58 fixes that it redirects via `replaceFlowStep()` rather than rendering mismatched content, but whether the redirect is silent or tells the user why is left to story design.
