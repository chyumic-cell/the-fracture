# Challenging versus Standard: calibration work

Scope: upgrade Challenging first, holding Standard and every other difficulty
profile fixed. The requested adjacent-tier target is **80–95% higher-tier wins**.
This is an empirical target, not a guaranteed outcome for an individual match.
The ladder is not yet certified.

## Decisions improved

- Secure the first remote Ore operation before expanding its workforce in
  openings without starting resources. Towers cost their normal price.
- Size resource-operation defenses against the observed attacking force instead
  of applying the small distant-garrison cap to a critical economic battle.
- Budget the real deep-collector extension and its prerequisites, and recognize
  already queued upgrades. This is covered for all twelve civilizations.
- Replace essential lost infantry production during an observed attack; defer
  speculative research while the existing army cannot repel it.
- Fund transport infrastructure for a stranded army, and release an idle combat
  ferry after unsuccessful expansion searches. Active worker voyages retain it.
- Coordinate passengers' shore approach with the approaching ship. Normal
  movement, capacity, cliff checks, and boarding distance remain in force.
- Use only troops with discovered routes to an attack objective. A disconnected
  soldier no longer vetoes an otherwise viable landed army's attack.
- Bound stale-intelligence reconnaissance waits per target. An unsuccessful
  scouting attempt no longer renews the waiting deadline indefinitely.
- Use existing volley allocation, cooldown maneuvering, and threat-efficient
  target selection in Challenging.
- Fund a selected trade-recovery plan before saving for the drilling chain that its future income will finance. Opportunistic recruitment respects that concrete reserve.
- Retain the merchant's purchase cost when planning a second market. When Ore
  is exhausted and the economy stalls, consider liquidating spare materials
  for a first merchant only where a safe connected trade route exists and the
  projected proceeds can pay for it. All exchanges use the shared market.

No unit statistics, prices, vision, gathered income, production rates, or
decision frequencies were changed. Standard's profile is byte-for-byte
equivalent as an object to the GitHub baseline. The temporary competence-test
exception documents that Challenging is being calibrated before Veteran;
it does not claim that the remaining ladder is calibrated.

## Evaluation

The authoritative starting revision is `e34959e`. The D-drive checkout also has
uncommitted collector-economy changes; those are a separate gameplay revision
and are not included in this calibration's source hashes.

The AI changes were also integrated into `D:\TheFracture`, retaining those local
collector edits. The merged local game passes 41 simulation checks, 11 legacy
checks, 23 collector checks, and the new AI calibration regressions. These
compatibility checks do not transfer the GitHub-version win rates to the
different local collector rules. The pre-existing edits remain uncommitted,
with a patch backup and the merge autostash retained.

The harness runs paid matches with each player's private fog and side-swapped
starts. The 24-game schedules rotate all twelve civilizations and eleven map
layouts on 100-cell maps, varying resource abundance, placement, and nearby
starting resources. This does not establish results for all map sizes or FFA.

Reports record source hashes, runner hashes, match settings, actual victories,
losses, and unresolved games. A timeout is never scored as a win. The final
comparison and confirmation batches use a uniform 3,600-second game limit;
earlier screens used 1,800 seconds. They must not be combined as one sample.
Resuming a failing save is a regression check, not a new calibration victory.

Current-source batch reports:

- `challenging-comparison25-20261201.json`
- `challenging-confirmation25-20261201.json`

See their `completed`, `planned`, and `summary` fields for progress and results.
Only complete batches can support a completion claim. Confidence bounds are
reported by the harness; a small observed win rate is not a universal guarantee.

## Regression coverage

The simulation, legacy gameplay, difficulty, strategy, sustainability, recovery,
advanced tactics, firing discipline, battle planning, operational decisions,
operational recovery, surplus counters, decision competences, and operation
repair suites were run. New calibration and logistics cases exercise the
behaviors listed above with normal prices and physical movement.

No artwork, renderer, campaign, map generator, or human-player rules changed.
