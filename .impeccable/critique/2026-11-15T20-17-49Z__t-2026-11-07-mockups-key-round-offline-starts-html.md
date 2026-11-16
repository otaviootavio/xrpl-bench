---
target: offline signing round mocks
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:/home/otavio/xxx/xrpl-wallet/_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/mockups/key-round-offline-starts.html"
target_fingerprint: "sha256:6b4798a2eea2d28c0e81c19dbe27376110f9fac5c8d3f3308314b6cf6f9b9f83"
target_path: /home/otavio/xxx/xrpl-wallet/_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/mockups/key-round-offline-starts.html
timestamp: 2026-11-15T20-17-49Z
slug: t-2026-11-07-mockups-key-round-offline-starts-html
---
Method: dual-agent. Score 24/40 (Acceptable). Targets: key-round-offline-starts.html and key-round-transmitter-starts.html.
Heuristics: 1=3 2=3 3=2 4=2 5=2 6=3 7=3 8=2 9=1 10=3.
Priority issues:
- [P0] Signing review truncates Account/Destination; Transmit step page lacks Destination, Fee, hash. Fix: full grouped addresses; full decoded field list as show-before-sending.
- [P1] Step-page header shows the other phone's order as the bold line; progress page hand-over line precedes this phone's own key. Fix: device dominant when the step is on the other phone; this phone's action first.
- [P1] Transmitter-starts review shows valid-until 91204377 vs signed 91204245; "18 ledgers after 14:02" mixes units. Fix: one value; check against approved P-12/P-51.
- [P1] Outcome bare (no destination, full hash, explorer link, lamp, key forward); offline phone has no end state; no failure-state frames. Fix: harden.
- [P2] Dark finish: primary vs outline key, selected tab, Now tag weak; 10px device/mark labels. Fix: measure in check:contrast; >=11px.
Minor: done rows drop device tag; Text view says "scan this code"; "Data to sign needed" vs "Data to sign"; scan page has no primary key; transmitter storyboard skips Transmit page; Real funds wraps in chrome.
Detector: degraded CLI 16 warnings (14 false font, 2 lamp glow); overlay 131/82, ~60 storyboard false positives, nested-cards from phone frame; real: 10px .mk/.dv, .k < 44px (app raises to 44 on coarse pointers).
