---
target: offline signing round mocks
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/otavio/xxx/xrpl-wallet/_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/mockups/key-round-offline-starts.html"
target_fingerprint: "sha256:10beee35f82dbac0530ecc81660dedec1bed21629d4ce388369a58546a758b51"
target_path: /home/otavio/xxx/xrpl-wallet/_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/mockups/key-round-offline-starts.html
timestamp: 2026-11-15T21-02-25Z
slug: t-2026-11-07-mockups-key-round-offline-starts-html
---
Method: dual-agent. Score 29/40 (Good), up from 24/40. Targets: key-round-offline-starts.html and key-round-transmitter-starts.html.
Heuristics: 1=3 2=3 3=3 4=3 5=3 6=3 7=2 8=3 9=3 10=3.
Priority issues:
- [P1] Validity window invisible during the round; Transmitter-builds window ~18 ledgers (~1 min) too short for two animated scans and a review. Fix: Transmitter shows current ledger vs LastLedgerSequence on progress and Transmit pages; decide OQ 15 with a realistic window (product decision).
- [P1] Amount and Destination not the loudest on Sign/Send pages; Sign and Do not sign small and side by side. Fix: larger money fields as the shipped Send confirm; separate/stack Sign keys.
- [P2] Post-signing offline frame has up to 6 actions; happy ending is a red Erase confirm. Fix: summary line in Kept plate; set Cancel apart; success-worded confirm (owner words).
- [P2] QR ~155px on 340px phone. Fix: QR fills plate width on step pages.
- [P3] Phones look alike; uppercase legends mangle camelCase field names. Fix: stronger kind in the bar; ledger case for field names.
Minor: Checking line shortens address; "Then scan the signed code" points to absent scanner; bearer warning only after Copy; wrong-kind paste says Scan and keeps text; codes section repetitive.
Detector: degraded CLI 19 warnings (17 false font, 2 lamp glow); overlay 122/85, ~80 storyboard false positives, nested-cards from phone frame; real: span.lt cramped padding; device stamp tight at 320px/200%. No overflow, nothing under 11px, contrast all pass (min 5.35), primary keys 48px.
