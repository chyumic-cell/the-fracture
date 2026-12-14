# Balance campaign log

Each round is a full 12-civilization round-robin (132 games, both seats) on one map, 50-minute games, both
AIs at standard difficulty. Rotation: Natural, Steppes, Rivers, then the nine world maps, repeated.
Sample size per civilization per round is 22 games (about ±10 points); decisions weigh several rounds.

## Round 1 - Natural (rules before the 9 December evening batch)
Decisive win rate: Dragons 73%, Machines 70%, Reptilians 62%, Night 61%, Humans 52%, Myth 48%, Primates 45%,
Elders 45%, Infernal 45%, Wizards 45%, Insects 26%, Symbiotes 25%. 6% of games timed out, 0 errors.
Since round 1 the special attacks recharge about 1.8x slower and pheromone ground spreads slowly.
Changes for round 2:
- Dragons: fire breath 130/170/220% -> 110/140/180% of attack (burn 8 -> 7 for the largest); army damage -5%.
- Machines: force field slow 22% -> 18% base; structure turrets 9 -> 7 damage; army health -5%.
- Insects: army price 130% -> 110%; army health +8%.
- Symbiotes: army price 107% -> 95%; army health +8%.
- Reptilians: army price 100% -> 103%.

## Faster rounds from round 3
- One game per pairing per round (66 games), the starting side alternating between rounds (--sides 1 --flip N),
  so seat advantage still evens out over the campaign.
- Decided games end early: once one side has held 5x the other's value, with the other down to three or fewer
  combat units, for two minutes (after minute 10), it is scored as that side's win (--early-stop; results mark
  "early"). The remaining hunt for the last buildings no longer costs simulation time.
- Profiling one game showed no single hotspot (vision 8%, worker logic 4%), so the simulation itself was left as
  it is.

## Round 2 - Steppes (stopped at 67 of 132 games to switch to the faster method)
Rounds 1-2 combined (199 games): Machines 66%, Dragons 64%, Reptilians 63%, Humans 58%, Night 54%, Wizards 48%,
Primates 47%, Elders 47%, Infernal 46%, Myth 37%, Insects 29%, Symbiotes 23%. Dragons fell to 33% in round 2
after the breath change; Insects and Symbiotes stayed clearly weak.
Changes for round 3, judged on round 2 alone (each round is read on its own from now on):
Round 2 alone (67 games): Humans 64%, Reptilians 64%, Machines 62%, Wizards 57% (7 games), Primates 50%, Elders 50%,
Infernal 50%, Insects 33%, Dragons 33%, Night 33%, Symbiotes 17%, Myth 0% (6 games).
- Insects: army price 110% -> 100%; army health +8% -> +12%; pheromone ground spreads in 30 s (was 45 s).
- Symbiotes: army price 95% -> 88%; army health +8% -> +12%; army damage +5%.
- Dragons: fire breath partly restored (110/140/180% -> 120/155/200% of attack); army damage back to 100%.
- Night: army price 94% -> 90%. Myth: army price 109% -> 103%, army health +5%.
- Machines: army health -5% -> -8%; force field slow 18% -> 16% base.
- Humans: army price 84% -> 88%, army damage -3%. Reptilians: army price 103% -> 107%. Wizards: 85% -> 88%.

## Faster rounds from round 3
- One game per pairing per round (66 games), the starting side alternating between rounds (--sides 1 --flip N),
  so seat advantage still evens out over the campaign.
- Decided games end early: once one side has held 5x the other's value, with the other down to three or fewer
  combat units, for two minutes (after minute 10), it is scored as that side's win (--early-stop).
- Rounds are reported separately (tests/civ-campaign-report.cjs), never pooled, so each change can be judged.

## From round 4
- Unit powers recharge once every 90 seconds: button abilities (toggles excepted), automatic special attacks and
  fire breath (was 25-36 s for automatic specials, 18-24 s for breath, 14-50 s for button abilities).
- Each game records how the AI plays (powers cast by kind, upgrades and power research, patron chosen, civilization
  technologies, units trained, peak army) and flags stalls: 4+ minutes alive with no gathering and no training.
  The report lists these per civilization with warnings.

## Round 3 - Rivers (66 games, one per pairing, 55 decided early, 12% time limits, 0 errors)
Myth 80% (8-2), Machines 78% (7-2), Symbiotes 60%, Reptilians 56%, Insects 55%, Humans 50%, Primates 45%, Wizards 40%,
Elders 40%, Dragons 40%, Night 36%, Infernal 14% (1-6). About 11 games each: +/-15 points of noise.
The Insect and Symbiote changes worked (from 33% and 17%).
Changes for round 4 (alongside the new structural features: Infernal summoning, Dragon hoard population, Night mist,
Reptilian armed structures, Primate tribe size, Myth Offerings creatures, Elder race workers, Human garrisons,
Symbiote crawling buildings, and unit powers every 90 s):
- Myth: army price 103% -> 108%. Machines: army health -8% -> -12%. Infernal: army price 96% -> 92%.

## Round 4 - Natural (66 games, one per pairing, 55 decided early, 12% time limits, 0 errors)
The first round with the overhaul (Mindjack Slaves, workerless Machines, cocoon builders, academies and worship,
dragon maturation, continuous-flight aircraft) and with the AI ore-reserve fixes below. Challenging difficulty,
standard resources, starting deposits on, settlements on.
Reptilians 80% (8-2), Wizards 70%, Insects 60%, Machines 56%, Dragons 55%, Myth 50%, Night 50%, Infernal 50% (3-3,
5 timeouts), Elders 40%, Symbiotes 40%, Primates 27% (3-8), Humans 22% (2-7). About 10 games each: +/-30 points.
Stalls (4+ minutes alive without gathering or training): Infernal 8 games, Humans 7, Elders 5, Night 5, Symbiotes 5.
Before any numerical change, the stalls were traced to two AI economy faults, both fixed for round 5:
- When the worked Ore deposits ran dry, the AI had already spent down to a few Ore, could not pay for a new
  collector and had no market: 13-18 Engineers stood idle until defeat (Humans v Night, seed 21009). The AI now
  plans the next Ore collector once fewer than 400 Ore remain under its collectors, and holds the collector's price
  once fewer than 150 remain.
- Oil, Aetherite and Rift collectors were only moved to a fresh deposit once the old deposit fell below 60. A
  collector on 99-157 left (and barely worked) blocked the move, so Infernal gathered 7,800 Ore but only 900 Oil and
  900 Aetherite, never left tier 1, and spent its Ore on 32 walls and 11 mines. The move now happens below 250, at
  higher priority when the stock is low. Infernal in the same seed now reaches population 73 and wins at 1,037 s.
- Also from the saves: the first Ore collector is now funded before docks, transports or research (start deposits
  off), Infernal summoners walk toward out-of-reach sites, sea expeditions carry Ore first, and a large idle
  surplus (over 500 above needs) is sold for Ore at the market when Ore runs short.
No unit numbers changed between rounds 4 and 5, so round 5 measures the AI fixes.

## Round 5 - Canyonlands (66 games, sides swapped from round 4, 56 decided early, 11% time limits, 0 errors)
Machines 90% (9-1), Wizards 75%, Reptilians 73%, Dragons 73%, Insects 60%, Symbiotes 60%, Humans 44%, Infernal 38%,
Elders 36%, Myth 27%, Night 11% (1-8), Primates 10% (1-9). 59 civilization-games stalled 4+ minutes, nearly all
losses. Traces showed four more AI economy faults, fixed for round 6:
- Home Ore was gone in about five minutes (two 900 deposits), before the deep-mine path (economy research, the
  required building, deep extraction research and the collector upgrade, about 700 Ore) could be paid for. Home Ore
  deposits are now 1,400 for every civilization (Oil and Aetherite stay 900, Rift 220). Myth in seed 22021 went from
  freezing at 1,817 Ore to population 46 and 8,900 Ore by minute 24.
- Deep Ore mining was only started when all known Ore on the map fell below 3,500, so distant and enemy-held
  deposits postponed it until there was no Ore left to pay for it. Only Ore under its own collectors and unclaimed
  deposits within 20 tiles of home now count.
- With no usable Ore known, the AI waited; now two workers go scouting for Ore, and deposits already under an enemy
  collector are no longer chosen.
- Attack discipline: an attack whose whole force died is now remembered as a failure; after any failure the next
  attack must be at least 35% larger plus two units; reinforcements leave only in groups of four or a third of the
  original force (they could be as small as two).
- New per-game measurements: worker and army time idle (no order) and stuck (ordered to move, not moving), share
  of the game spent stalled, number of 4-minute stalls, and when the first deep mine and three working Ore
  collectors were reached.

## Round 6 - Natural (66 games, sides swapped from round 4, 55 decided early, 9% time limits, 0 errors)
Reptilians 82% (9-2), Wizards 73%, Myth 67%, Dragons 67%, Symbiotes 55%, Night 45%, Humans 44%, Machines 44%,
Primates 40%, Elders 40%, Insects 36%, Infernal 0% (0-9). Stalls fell from 59 to 37 civilization-games; Reptilians
and Machines had none.
Idleness: Infernal workers idle 30%, 32% of its time stalled, no deep mine in any of its 11 games. Every
civilization's army was idle about 30-39% of the time. First deep mine (median) 460-715 s; three working Ore
collectors about 315-425 s.
Infernal's deep mine was blocked by an AI deadlock: a top plan vetoed by a spending rule was neither tried nor set
aside, so it blocked every plan below it for the rest of the game. Vetoed plans now step aside for 15 s, and moving a
collector to a fresh deposit counts as income. Infernal in seed 23073 now researches deep extraction by 1,050 s.
First numerical changes, judged on rounds 4-6 together (about 30 games each):
- Reptilians (80/73/82%): army price 107% -> 112%, army health -5%.
- Wizards (70/75/73%): army price 88% -> 93%, ranged reach -5%.
- Dragons (55/73/67%): army damage -3%.
- Infernal (50/38/0%): army price 92% -> 85%, army health +5%, army production 15% faster.
- Primates (27/10/40%): army price 82% -> 78%, army health +5%.
- Elders (40/36/40%): army price 100% -> 94%, army damage +5%.
- Humans (22/44/44%): army price 88% -> 84%, ranged reach +5%.

## Mixed rounds from round 7
- Every game draws its own world from its seed (reproducible, recorded per game): any of 20 layouts (11 standard,
  9 world), map size 100-700 (weighted to smaller maps; 500+ get 50% more time), scarce/standard/rich/abundant
  resources, starting deposits on (about two in three) or off, settlements on or off, and random/balanced/contested
  placement (`--mix`).
- Maps without starting deposits get at least three deposit districts per player, and deposits get 300 placement
  attempts instead of 100: a scarce, contested Labyrinth had produced one Ore deposit for both players.
- Resource starvation is recorded per game: every 2+ minute stretch with no income of a resource while short of it,
  with its cause measured in the game (no collector; deposits spent with no deep extraction research; research done
  but no deep mine; no workers or workers elsewhere; no known deposit; only enemy-held deposits; collector
  unaffordable). The report lists starvation share per resource and every cause with its remedy.
- Fixes found by the first mixed games (scarce Morvane Craters, no starting deposits, both sides frozen once all Ore
  was spent):
  - The Ore reserve for a sea crossing was applied on land maps with no Ore known at all and vetoed the deep-mine
    upgrade (Primates had the research and 388 Ore). It now applies only when Ore is known across water, and never to
    deep-mine research or upgrades; with deep extraction researched no Ore is held back for a new collector.
  - Walls, traps, towers, powers and optional upgrades spent the Ore that deep extraction research needed (Humans
    never saved 280). With the Ore deposits under 1,500 and deep Ore the plan, that Ore (then the upgrade's 180) is
    held from optional spending, and from all other spending once fewer than 400 Ore remain under the collectors;
    workers, collectors, housing and the deep-mine path are never blocked. Both sides now build deep mines there and
    the game is decided at 1,841 s instead of reaching the time limit.

## Lessons from a human-played game (seed 2539217114, Elyndra continental 100, 4-player FFA, standard AI)
The player (Infernal) won against three standard AIs by doing what the AI did not:
- Two Ore collectors by 10 s, a third by 52 s, all four resources open by 106 s; 4,000 Ore gathered by 5 minutes.
- Deep extraction researched at 242 s and two deep mines at 320 s (the AIs: 900-1,050 s, when they got there).
- Workers rebuilt after losses (13 -> 7 -> 29); the AIs fell from 12-16 workers to 0 and never recovered.
- Housing built ahead of need (five houses at once); two AIs sat at a 32 cap for most of the game.
- The player's account: the Primates did not look weak. They attacked constantly and seemed about to overrun the
  player, who counterattacked to survive and only then found them without soldiers. The recording agrees: the
  Primates' army never exceeded 14; 2-8 of their units died at the player's base every 30 s from 6 to 12 minutes
  (about 50 in all), mostly through their defence chasing the player's units into his tower line, with only two
  real attacks (4 and 5 units). The lesson is the AI's: do not feed units into towers one group at a time, and
  keep a home guard. Fix: defenders no longer chase a threat standing under its own towers away from their
  headquarters. Later attacks went in groups of 21-30.
- A mixed army that grew in tier (Footsoldiers, Hellhounds, Siege Fiends, Gargoyles); the AIs trained mostly their
  first two units while their Oil, Aetherite and Rift Crystal sat unused.
Replaying the same setup with four AIs on the current code found and fixed:
- The deep-mine upgrade was never bought below the challenging tier: the plan listed the deep mine but the purchase is
  the collector upgrade, so the reserve check treated it as unplanned spending and refused it every 15 s.
- A collector-saving rule also vetoed the deep-mine upgrade.
- The deep-mine Ore reserve blocked defenders during an attack; defenders now outrank it when the attackers outweigh
  the defenders nearby (a few raiders do not).
- Deep Ore is now planned from 90 s (it was planned only once the home Ore fell under 3,500).
- While the Ore under the collectors runs out, the price of the next collector is held.
- With 12+ workers, more workers no longer spend the Ore the deep mine needs.
- Unit choice prices banked Oil, Aetherite and Rift Crystal as cheap, so stronger units that use them are trained.
Result on the replay: deep mines for three of four AIs (none before); the winner reaches 97 population, 7 deep mines
and its higher-tier units.

## Lessons from the player's saved games (snapshots, D:\Downloads)
Four saves are human games (two more are AI-only spectator games):
- Humans v Symbiotes, Narrows 300, 14 minutes: the player ran a trade economy (2 markets, 10 merchants), five houses,
  five towers and eight walls; 64 population against the AI's 24. 2,059 Ore was banked unspent.
- Elders v Reptilians, Machines and Symbiotes, Narrows 700, 16 and 20 minutes: the player had six deep mines,
  21 workers, three factories and five houses (62/80 population). The AIs were capped at 32-44 population while they
  had built 28 walls and 10 traps (Reptilians), 21 walls and 19 traps (Symbiotes); Reptilians and Machines had no
  deep mine, and every AI's Oil, Aetherite and Rift had stopped at the home deposits (900/900/220 gathered).
- Machines v Insects, Humans and Symbiotes, Mountain Passes 400, 15 minutes: here the Insects AI led (34 workers,
  three deep mines, five houses, 65 population, mixed Acid Spitters, Soldier Ants and Lancers); Humans AI had
  gathered only 1,800 Ore with one factory.
These saves predate today's deep-mine fixes. Round 7 now records walls, traps, towers, houses and markets per game,
secondary deep mines, and games whose Oil and Aetherite never grew past the home deposits.

## Civilization balance, pass after the wall rework (2026-12-13)

Rounds 1-7 agree on one outlier at each end. Reptilians won 56-82% of decided games in every complete round, and
raising their army price from 100% to 112% over four rounds did not move them. Primates (10-50%) and Infernal
(0-50%) trail. Rounds 5-6 predate the deep-mining and starvation fixes, and round 7 was stopped at 21 games,
so these changes target causes visible in the data rather than lever numbers; round 8 (current code before
this pass) is the baseline and round 9 measures the pass.

- Reptilians: their edge is the start, not unit prices. They began with 12 Mindjack Slaves (10.2 workers of
  output at 85%) against the equivalent of 3-5 workers for everyone else, which is why they reached economy tech
  by 215 s and deep extraction by 340 s, the fastest of all twelve. Start reduced to 8 slaves (6.8 workers): still
  the largest workforce, keeping the captive-labor identity. Army price lever left at 112% for now.
- Primates (and every civilization): attacks of 1-4 units after a failure. The "finish a damaged building" and
  "hit exposed construction" shortcuts ignored the escalation rule (2 units, no reserve). Both now respect the
  escalated size after a failed attack (finishing an undefended, nearly dead building with 2 units is still allowed
  when nothing has failed recently). In round 7 Primates sent 3 units
  on median and 82% of their attacks had fewer than 6.
- Infernal: round 6 stalls (8 stalls of 4+ minutes, peak army 13, never a deep mine, Oil/Aetherite/Rift starved
  41-62% of the time) predate the starvation fixes; in round 7 they won 2 of 2. Left unchanged until round 8 shows
  whether the stall is gone.

## Round 8 findings and fixes (2026-12-14)

Round 8 (66 mixed games, new town walls, before the balance pass): 18% of games reached the time limit.
- Victory: walls, traps, resource collectors and deep mines no longer keep a civilization alive; units and every
  other building (headquarters, houses, production, labs, towers, docks, markets) do. The AI's hunt now starts as
  soon as no such building is known (leftover walls and collectors no longer suppress it), pursues remembered
  survivors as well as visible ones, and once the map is explored searches the reachable 10x10 areas its units
  covered longest ago. Buildings of defeated players are no longer attack targets.
- Machines, Insects and Wizards have no walls (force fields, pheromone ground, arcane wards), but the AI looked
  walls up by id and built them anyway (Wizards 31 per game). The engine now refuses walls to civilizations
  without one; their town plans keep four towers (projector, hive tower, sanctum) and mines on the approaches.
- Idle banks: a wanted water crossing stopped all spare-production spending until a transport existed; when no
  shoreline was known the dock was never placed and Machines sat on 13,000+ resources with an army stuck at 26.
  The crossing now holds only the transport and dock price. Still open: the AI does not scout for a shoreline
  when it needs one, so such a player still cannot attack across water.
- Walls in real games: town rings cost 2,000-2,600 Ore; under early pressure Ore goes to the army first and the
  ring is closed only once fighting calms down (traced Reptilians v Humans: 0 -> 26 sections from 600 s to
  1,080 s). Report fix: "time with holes" no longer exceeds 100%.

## Round 8 result and round 9 status (2026-12-14)

Round 8 finished 65 of 66 games (the last game hung and the run was stopped). Scores: Myth 0.78, Insects 0.64,
Symbiotes 0.61, Humans 0.57, Primates 0.55, Infernal 0.53, Reptilians 0.52, Wizards 0.41, Machines 0.39,
Night 0.34, Elders 0.32, Dragons 0.25 (about 11 games each, roughly ±30 points). It predates the balance pass and
the fortification, settlement and base work, so no numbers were changed from it.
Round 9 (seed base 27000) was started without a layout restriction (198 games) and stopped after 6 because it
slowed the game for the user on the same machine. Settlement A/B (6 games, same seeds): recruits rose from 0 to
3-121 per game for five of six sides and outcomes changed in 3 games; credit prices are unchanged pending a round.
