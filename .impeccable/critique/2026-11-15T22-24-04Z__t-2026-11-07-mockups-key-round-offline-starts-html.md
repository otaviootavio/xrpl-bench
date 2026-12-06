---
target: offline signing round mocks
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/otavio/xxx/xrpl-wallet/_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/mockups/key-round-offline-starts.html"
target_fingerprint: "sha256:03fb7539ab410140e2f2f1a40109d6d1ed683141f714894b409c7c343af00a58"
target_path: /home/otavio/xxx/xrpl-wallet/_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/mockups/key-round-offline-starts.html
timestamp: 2026-11-15T22-24-04Z
slug: t-2026-11-07-mockups-key-round-offline-starts-html
---
Method: dual-agent. Score 29/40 (Good). Owner decisions excluded from scoring; known open questions counted as known.
Heuristics: 1=3 2=3 3=3 4=3 5=3 6=3 7=2 8=3 9=3 10=3.
Priority issues:
- [P1] No DestinationTag row on signing review, Transmit page, kept plate. Fix: always show DestinationTag with "None." when absent.
- [P1] Showing phone's filled key points to a usually-done step; next own step is outline. Fix: equal weight or next own step first once the other phone could be done.
- [P2] Dark finish: filled key mid-grey looks disabled; selected tab grey vs bright unselected. Fix: stronger step, measured in check:contrast.
- [P2] P-24 lights a whole sentence (three lines of tracked caps). Fix: light only WARNING, rest as body (same words); app WarningSentence may share it.
- [P3] Hash not grouped. Fix: group by 4/8.
Minor: code-read frame still shows Stop the camera; Sign tab title repeats scan plate; refusal alerts not in Alert anatomy; 150 ledgers vs 10 minutes (OQ15); Real funds wraps on Transmitter bar.
Detector: degraded CLI 20 warnings (18 false font, 2 lamp glow); overlay 102/82 mostly storyboard/phone-frame false positives; real: span.lt cramped padding, .confirm 24px blur shadow, step label overflow ~6px at 320/200%. QR 281px, primary keys 48px, nothing under 11px, contrast min 4.72.
