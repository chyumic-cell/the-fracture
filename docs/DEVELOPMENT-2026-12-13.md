# Development verification — 13 December 2026

This report covers the civilization overhaul (Codex's implementation, then Claude's completion pass), the AI
economy repairs that came out of the two user saves and the balance rounds, and the balance campaign so far. It
replaces an earlier version of this file that described the overhaul as largely unimplemented. Balance is NOT yet
even across all matchups; see "Balance" below.

## What the overhaul contains

| Area | State and evidence |
| --- | --- |
| Reptilians | Only Mindjack Slaves as workers: 12 at the start, half cost and health, 85% gather/build, one-third population, made at Capture Pens with a Captive. Four per resource site, eight per deep mine. Human model with chains and mindjack helmet. `civilization-maturation-labor`, `worker-productivity`, `mindjack-slave-browser`. |
| Machines | No conventional worker; start with two Blade Drones and one Pulse Sentry, which build and repair. Collectors and deep mines run visibly and stop when the deposit is spent. `overhaul-economies`, `building-activity`. |
| Insects | One builder becomes the cocoon and is consumed; helpers survive. Pheromone ground grows and recedes linearly over 1,200 s and changes the terrain itself. `building-activity`, `field-terrain-revision`, `connected-fields-browser`. |
| Machines and Wizards fields | Connected fields merge into one rounded region; ranged reach and fields extend downhill and shorten uphill (melee unchanged). The Machine freeze (negative scan index) is fixed. `field-terrain-revision`, `machine-field-render`, `machine-field-browser`. |
| Wizards | Collaborative spells consume every participant's cooldown; academy study with capacity. `overhaul-economies`, `overhaul-integration`, `worker-activity-analysis-browser`. |
| Infernal | Temple worship; buildings are summoned near demons. `infernal-summon`, `worker-activity-analysis-browser`. |
| Dragons | Smooth maturity 0/50/75/90/100% at 0/5/10/15/20 minutes. `civilization-maturation-labor`. |
| Symbiotes | Breathing buildings, per-unit scale audit. `symbiote-scale-browser`, `building-activity-browser`. |
| Aircraft | Plane-like craft fly continuously and circle their destination; helicopters and birds hover; bombers release on an overflight. `src/air-flight.js`; `overhaul-economies`, `overhaul-integration`, `bomber-weapons`. |
| Settlements and trade | Neutral settlements with Trade Credit bids, allegiance, specialization, merchants and auxiliary recruits; nine original auxiliary units. `settlement-allegiance`, `settlement-strategy`, `indigenous-browser`. |
| Match analysis | Automatic match recording with an export for AI analysis. `match-analysis`, `worker-activity-analysis-browser`. |

## Fixes in Claude's completion pass

- Technology tree: two Elder Goblin halls produced identical upgrade names. Upgrades of a hall whose unit word is
  shared now use the hall's name. IDs, costs and effects are unchanged.
- Group movement: columns were ordered by unit ID, so units crossed over each other on a water detour (17 U-turns).
  The column order is now fixed by forward position when narrowing starts (11 U-turns; the test limit is unchanged).
- Line endings restored on 12 files whose whole-file diffs came only from CRLF changes.
- AI economy (from the user's saves with starting deposits off, and from balance rounds 4-6):
  - The first Ore collector is funded before docks, transports or research; every AI module respects the Ore held
    for it (`keepsOreReserve` in civ-mechanics.js), and docks are bought only when no Ore is reachable over land.
  - Primates and Dragons have no houses; their supply plan crashed every AI update.
  - A Rift collector lookup could pick the deep mine, which cannot stand on a live deposit.
  - Units standing on a collector site are moved aside; a 0.02-tile route shortfall no longer rejects a site.
  - Infernal summoners walk toward an out-of-reach site instead of failing forever.
  - Sea expeditions carry Ore first, need two workers instead of eight, accept the dock-side pickup point and
    retry a failed landing build.
  - A large idle surplus (500 above needs) is sold for Ore at the market when Ore runs short.
  - The next Ore collector is planned when fewer than 400 Ore remain under the current ones; its price is held
    when fewer than 150 remain.
  - Oil, Aetherite and Rift collectors move to a fresh deposit when fewer than 250 remain (was 60).
  - Deep Ore mining is started from the Ore really available (own collectors and unclaimed deposits within 20
    tiles), not from every known deposit on the map.
  - With no usable Ore known, two workers scout for it; deposits under an enemy collector are not chosen.
  - A top plan vetoed by a spending rule steps aside for 15 s instead of blocking every plan below it.
  - Home Ore deposits hold 1,400 instead of 900 for every civilization, so the deep-mine path is affordable.
- AI attacks: a force wiped out is remembered as a failed attack; after a failure the next attack must be 35% larger
  plus two units; reinforcements leave in groups of at least four or a third of the original force.
- Balance harness: `--resources`, `--deposits`, `--settlements`, `--placement`, `--theme`; per-game idleness,
  stall and economy-milestone measurements; the report shows them per civilization.

## Tests

- 27 targeted and 28 additional overhaul suites (`tests/.overhaul-targeted-run.cjs`,
  `tests/.overhaul-additional-run.cjs`) pass, as do simulation, legacy-gameplay, group-movement, tech-tree and the
  AI suites changed here. `browser-gameplay.cjs` passes. The two-hour `ai-long-session` test passes when given
  enough wall time (about 40 minutes on this machine).
- Five older tests were updated because the overhaul changed what they assumed (Machines have no worker,
  auxiliary units carry `brood:1`, slaves gather at 85%, saved statistics drop undefined fields); one AI test's
  window was extended from 600 s to 1,200 s because the AI now opens towards deep mining.
- Eleven test files already failed on the committed HEAD (971529f) before this work and still fail:
  ai-challenging-calibration, ai-ladder-behavior, ai-opening-delivery, ai-recovery, build-placement, collectors,
  combat-orders, map-layouts, maps, motion-detail, unit-counters. They are not part of the overhaul gate.

## Balance

Rounds 4-7 are logged in [balance-campaign/LOG.md](balance-campaign/LOG.md) with full settings in the round files.
Each round is one game per pairing (66 games) at Challenging difficulty, so a civilization plays about 11 games per
round and any single rate is uncertain by about ±30 points. The first numerical changes were made after round 6.
These rounds cover two-player games on standard resources with starting deposits and settlements on; FFA and team
games, other resource levels and deposits-off games are not yet covered by full rounds.
