# Large-map AI continuity — 6 December 2026

Based on GitHub/main f12e87d, including collector-only gathering and the Sandbox–Hard menu. All five playable difficulties share these reliability fixes; no profile statistics, prices, income, vision, or decision intervals changed.

- A progressing scout no longer abandons its destination after 40 seconds. Progress is checked before declaring it stuck, with enough time for slower difficulty decision intervals.
- Every tier can use an available healthy soldier or a worker from its actual workforce target to discover resources and opponents. Transport assignments and defenders are excluded from the soldier fallback.
- All tiers check a bounded set of reachable frontier candidates, rather than repeatedly choosing an inaccessible destination. Fully explored maps receive rotating reconnaissance of ground no longer visible.
- Idle armies conduct small frontier patrols while no enemy base is known. Patrols retain their destinations while moving. Sandbox retains its ten-minute attack delay. Higher-tier search groups no longer path-test thousands of distant cells in one search pass.
- Moving offensives retain their orders beyond the former fixed expiration. Retreat, observed target destruction, and stuck-route recovery remain active.
- Expansion worker prerequisites cannot exceed the controller's own worker target. Spent collectors no longer consume the active expansion-site allowance.

## Validation

Passed simulation (41), legacy gameplay (11), and the recovery, sustainability, strategy, Challenging calibration regressions, ladder logistics, advanced tactics, operational recovery, battle planning, and decision-competence suites.

New `tests/ai-large-map-continuity.test.cjs` checks every playable tier for persistent long scout/attack journeys and idle patrols, bounded frontier selection at all seven grid sizes, and revisiting previously explored areas. These are focused regression fixtures, not seven full matches.

`node tests/ai-large-map-smoke.cjs` runs two reproducible 15-minute development simulations (300 and 700 cells, seed 836651, Hard Machines against an inactive Human player). Recorded output is in AI-LARGE-MAP-CONTINUITY-2026-12-06.json. After tactical playbooks and fortifications were added, the final 700-cell run increased units 22→58, collectors 7→11, gathered Ore 1,968→6,793, and explored cells 5,914→19,230 between minutes 5 and 15. At minute 15 it had 19 wall sections, four towers, ten mines and one converted gate. On 300 cells, units increased 21→41 and collectors 6→9; it built 20 wall sections, one tower, six mines and one converted gate. The report includes runtime source hashes. No free resources were added.

These runs establish continued discovery and development for those starts. They do not establish the difficulty win-rate target, all-layout transport reliability, or an absolute guarantee against every late-game stalemate. A player with no surviving economy and no affordable recovery route cannot recover without cheating.
