---
target: offline signing round mocks
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/otavio/xxx/xrpl-wallet/_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/mockups/key-round-offline-starts.html"
target_fingerprint: "sha256:4a1d97a933ec37ee252902ff12eae8d101767ba15abbeca242fb2cff3ce399ad"
target_path: /home/otavio/xxx/xrpl-wallet/_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/mockups/key-round-offline-starts.html
timestamp: 2026-11-15T22-57-16Z
slug: t-2026-11-07-mockups-key-round-offline-starts-html
---
Method: dual-agent. Score 26/40 (Acceptable); reviewer variance — new areas examined, earlier fixes held (QR 281px, primary 48px, nothing <11px, no overflow, contrast passes on live text; dimmed confirm backdrop intentional).
Heuristics: 1=3 2=3 3=3 4=2 5=3 6=3 7=2 8=2 9=2 10=3.
Priority issues:
- [P1] Send (.k.commit) 73x36 left-aligned, smaller than the opener (314x48) and Sign (281x48). Fix: wide 3rem Send, commit orange.
- [P1] Pasted hex: P-74 plain bold paragraph; check list shows "Network: Mainnet" as if checked. Fix: Caution alert above checks; mark network as assumed for hex; document live Sequence comparison.
- [P2] After-shown progress page: filled next-step key under a heavier hand-over line and Now on the other phone. Fix: pair hand-over with the Show outline key at body weight, or P-78 above.
- [P2] Offline step 5: 5-6 actions, I know the result buried under the guide. Fix: Kept plate above the guide.
- [P2] Transmitter outcome weak (11px Validated). Fix: readout well with amount and lamp+Validated.
Minor: two widths of Back to the steps; P-25 lines lack per-line marks; small filled Use the pasted text; text box overflow not signalled; fee XRP vs drops.
Detector: degraded CLI 22 (18 false font, 2 lamp glow, 2 transparent-border false positive); overlay 102/88 mostly storyboard/phone-frame artifacts.
