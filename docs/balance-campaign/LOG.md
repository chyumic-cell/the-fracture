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
