# Development verification — 14 December 2026

This report covers the work after the 13 December report: AI fortification before contact, chokes and outposts,
forward and backup bases, re-scouting, settlements and Trade Credits, the Infernal build menu, Machine remote
collectors, the Mindjack Slave ball and chain, and the new player colours. Balance round 9 measures the
civilization pass of 13 December plus this work; see "Balance" below. Balance is still NOT even across all matchups.

## AI: fortifying before the enemy is found

| Area | What changed | Evidence |
| --- | --- | --- |
| Assumed enemy | With no known enemy, the AI probes eight directions (30-70 tiles, never into known water) and treats each reachable direction as a possible attack route, weighted towards the map centre. Chokes and outposts are planned on these routes before contact. | `ai-fortifications`, `ai-defense-access` |
| Chokes | A choke is bought whole (walls, towers, mines) on the most dangerous route, close to home first and then outward. The first choke needs no army; each further one needs 6 + 3 soldiers per choke beyond the first, so chokes stay in proportion to the attacking army. Choke walls stop short of deposits and never stand on one. A hit choke triggers a counter-strike rather than pulling the whole army there. Ramps are preferred; open ground gets an outpost (towers and mines) on each danger route, 18 tiles out plus 8 per outpost already on that route. | `ai-fortifications`, `ai-battle-planning`, `ai-advanced-tactics` |
| Civilizations without walls | Machines and Wizards close a choke with field projectors or arcane sanctums at both ends and the middle; Insects place a Nutrient Extractor at each end (pheromone ground) with a hive tower between. The field line is paid with the choke. | `ai-fortifications` |
| Victory hunt | Unchanged from 13 December: walls, traps, collectors and deep mines do not keep a civilization alive. | `elimination` |
| Watchdog | The stall watchdog no longer wipes the recovery state (it crashed `recover`); it only clears the stall flag and retry time. | `ai-endgame-recovery`, `ai-recovery-operations` (no dedicated watchdog test yet) |

New module `src/ai-bases.js` (loaded after `ai-logistics.js`):

- Forward air base: on maps of 300 tiles and larger, after 8 minutes, when the nearest airfield/aviary is more than
  55 tiles from the target (nearest known enemy building, otherwise the map centre), a worker builds another air
  building 28-55 tiles further out with a tower beside it, so aircraft can refuel on the way.
- Backup fort: on 300+ maps after 15 minutes with at least 10 soldiers, the AI looks for a plateau of one height
  level with 1-5 narrow entrances, 22-80 tiles from home, and builds a headquarters there with chokes on its
  entrances.
- Forward attack base: on 300+ maps after 15 minutes, when the nearest enemy production building is 75+ tiles away
  and at least 12 soldiers exist, two builders with an escort of up to 8 build a production building 28+ tiles
  from the target, then two towers and three mines; after it is lost the AI waits 5 minutes before another.
- Known gap: in the 50-minute big-map checks, forward air bases were built (two per side), but no backup fort or
  forward attack base was built (Ore stayed near zero on Steppes 400; no qualifying plateau was accepted on
  Mountain Passes 400). These two rules are implemented and unit-checked but not yet seen working in a full game.

## Scouting

- AI scouts re-check explored ground: once targets are known, every second exploration order goes to the stalest
  reachable 12x12 area not seen for 4 minutes, scored by age minus distance, avoiding guarded enemy positions.
  This covers an enemy that lands somewhere already scouted.
- Player auto-explore no longer stops when the map is uncovered. It keeps visiting the area unseen longest
  (8x8 sectors, at least 2 minutes old), favouring enemy buildings (x4), deposits (x2) and coast (x1.3); open
  sea is nearly ignored (x0.15). Watching specific attack routes stays a deliberate player order.
  `auto-explore` (5 checks).

## Machines remote collectors

Machines may place a collector on a far deposit and leave it unguarded when its expected yield pays back the
collector plus the deep-mine upgrade 1.5 times over. Expected life is 10 minutes scaled by how far the site is
from the enemy (minimum a quarter). The site must be 20+ tiles from known enemy buildings, away from the likely
enemy areas when no enemy town is known, and the whole 21-tile circle around it must be explored. In two checks:
continental, 21 collectors (4 farther than 30 tiles); steppes, 1 collector.

## Settlements and Trade Credits

Indigenous settlements could not be used by the player: bids and recruits required credits and a unit standing at
the settlement. Now:

- Bids and recruits are priced in Trade Credits (a recruit costs its resources at market value / 10, e.g. 53 Cr
  for an Ironhand). Credits are used first; any shortfall is paid in goods from the largest spare stocks (60 of
  each kept), at market sell price.
- Recruiting needs only the settlement's allegiance; the settlement panel shows each price and why a button is
  disabled. A player outbid loses recruitment; queued recruits are refunded what was actually paid.
- The AI bids when the settlement helps: its units are at least 90% as good as the AI's own infantry, it lies
  towards the enemy, it fills a specialised need, or it offers trade; and when the bid is affordable without
  spending more than a quarter of its goods or dropping Ore below 150.
- Six-game A/B, same seeds, old v new rules: recruits went from 0 in every game to 121 / 51 (Reptilians v Humans),
  32 (Wizards v Insects), 3 (Insects v Wizards) and 13 (Infernal v Primates); Primates never recruited. Outcomes
  changed in 3 of 6 games, so settlements now matter.
- The AI does not hold Trade Credits back for later; it spends them on bids and recruits as soon as they help.
- `settlement-access` (6 checks), `settlement-allegiance`, `settlement-strategy`.

## Interface and art

- Infernal build menu: the Build tab appears only when nothing is selected (Infernal buildings are summoned, not
  built by a worker), and is hidden while units or buildings are selected. `infernal-summon-browser`.
- Mindjack Slaves: slower (speed 1.5, was 1.7), with a ball and chain drawn behind each one that hops when dragged.
  It is a visual effect only and never blocks movement.
- Player colours: the twelve colours are now solid and strong (blue #2f6fd6, red #cc2f2a, green #2c9c46, gold
  #dca514, purple #8c43bd and so on). The flag on buildings and the two stripes on units are gone. Instead the
  colour replaces a real part of each model, chosen from the model's own surfaces:
  - Units: clothing and armour first (uniform, robe, tunic, tank hull), never a part mixed with fur, skin or scale,
    so a centaur shows its tunic and not its horse body. Units that wear nothing get a body section across the
    middle (a saddle on four-legged creatures, a chest band on upright ones); Symbiotes take it in their vein
    lattice, Insects on one body segment.
  - Buildings: the largest upper surface (roof, upper walls, tanks), never stairs or foundations. Insect hives get
    one ring around the main dome; Symbiote buildings take it in their secondary threads. A building whose part
    would cover under a tenth of it falls back to its largest wall surface.
  - Amount: after user review ("noticeable, not commandeering") the colour covers at most about a fifth of a unit
    and an eighth of a building, cut at one height from the top of the chosen part (a tank's turret and upper
    hull, a soldier's chest and shoulders, a roof crest); the rest keeps its original colours.
  - Cost: rendering a sprite with the colour analysis takes about 16% longer (118 v 102 ms per unit view in a
    browser on this machine); sprites are cached, so this is paid once per pose.
  - If the chosen part is hidden in a view (small or facing away), the next parts are added so every view still
    shows the owner. `player-color-browser` checks 2,128 unit views, moving and fallen poses, portraits and the
    art review page.
  - Not yet reviewed one by one: secondary buildings beyond the seven main ones per civilization (houses,
    extractors, markets, docks).

## Unit audio

Unit voices stopped for the rest of a session once the browser suspended the audio (after a tab or window switch,
or a long stall): audio was resumed only by the very first click or key press. Every click, key press, return to
the tab, selection and order now resumes it. Verified in Chrome: audio forced into the suspended state, one click,
the next selection played its line. In a clean profile selection and move responses play for Humans and
Symbiotes (all five Symbiote layers). Still missing, as before: 39 of 276 units have no voice lines (merchant
ships, bombers, the nine auxiliary recruits, the three Elder worker variants and the three Myth offerings).
`neural-audio-browser` and `audio-neutral-browser` time out clicking the field-manual button before reaching any
audio; these tests need updating for the current menu.

## Tests

- All 121 node test files were run: 109 pass. The 11 that already failed at 971529f still fail
  (ai-challenging-calibration, ai-ladder-behavior, ai-opening-delivery, ai-recovery, build-placement, collectors,
  combat-orders, map-layouts, maps, motion-detail, unit-counters). `ai-long-session` was stopped by the 25-minute
  limit of that run (it needs about 40 minutes alone) and was not rerun.
- Fixed during this pass: `ai-fortifications` and `ai-sustainability` crashed when danger routes contained a
  neutral settlement (owner without a player); `ai-fortifications` now counts the Insect field-line extractors as
  part of the paid defense.
- Browser: `player-color-browser` (2,128 unit views, moving/fallen poses, portraits, art review),
  `infernal-summon-browser` and `settlement-access` pass.

## Balance

Round 8 (65 of 66 games; code from before this pass and before the 13 December balance changes) ranked Myth
first (score 0.78) and Dragons (0.25), Elders (0.32) and Night (0.34) last. Round 9, which measures the current
code, was started and stopped after 6 games: it was launched with every layout (198 games, about 9 hours) and its
three workers made the game stutter for the user playing on the same machine. No numerical balance change was
made in this pass; Trade Credit prices were not changed either, since no round has measured them yet.

## Qualitative rounds 10-11 and fixes (14 December 2026)

Rounds are six random two-civilization matches (random maps, sizes, resources, 50-minute cap) run with
`node tests/qualitative-round.cjs --round N`; results land in docs/qualitative/round-N (the large
`*.analysis.json` files are git-ignored). Two new tools judge balance on full cost (resources, build time,
population and the tech chain behind a unit): `tests/unit-efficiency.cjs <round dirs>` (field-fight exchange
per civilization and unit, losses near a home excluded) and `tests/unit-tiers.cjs` (advanced units against the
basic line).

AI fixes:
- Armies no longer idle when no enemy base is known: pickets hold the likeliest approaches (choke plans, then
  danger routes) while sweep teams fan out, sized by army; scouts aim at the likely enemy areas, with far spokes on
  large maps, until every opponent's base is found.
- Labyrinth / no-starting-resources freeze (round 11 game 2): a worker searching for Ore walks straight to Ore it
  has seen; frontiers that reveal nothing are dropped for 15 minutes; when exploration stops revealing ground,
  scouts probe the dark ground around home. Capture Pens wait for an Ore collector.
- Huge idle surpluses (over 1,500) are sold to the market down to a fifth of base price to buy Ore.
- Settlement recruits are bought at 75% (was 90%) of the AI's own infantry value per cost.

Balance:
- Shared templates: elite 240/35 armor 2 -> 560/74 armor 3 (build 30 s), heavy 200/24 -> 245/28, stealth 95/24 ->
  125/30. Per full cost elites now sit about 1.2-1.3x the basic line (was about 0.5x), heavies about 1.1x.
- Wizards (field exchange 3.6): Mana ward 20% -> 15% of health (Protective Weaving 40% -> 30%); Arcane Bolt 35 -> 28.
- Machines (0.40): Blade Drone and Pulse Sentry +10% health and damage.
- Draconic Civilization (0.29): Kobold Slinger gets back full health, keeps its 15% discount. Dragons (only dragons)
  hatch at 60% size and 65% health and attack and grow over 20 minutes.
- Settlement auxiliaries cost 80% (was 60%) of the unit they copy; the siege copies lose their 1.8 splash.

Not verified: these changes are measured on two rounds of twelve games; no all-matchup balance is claimed.
Known failing tests unchanged: combat-orders, motion-detail.

## Qualitative rounds 12-17 and fixes (14-15 December 2026)

Six rounds of six games (challenging AI, random maps, sizes and resources, 50-minute cap), reviewed with
`tests/qualitative-digest.cjs`, `tests/unit-efficiency.cjs` and the new `tests/kill-matrix.cjs`, which sorts every
traceable unit kill into counter (damage multiplier at least 1.15), even, or against the odds (below 0.85), so a
counter unit winning its matchup is told apart from a unit that is simply too strong. From round 14 on,
`tests/qualitative-round.cjs` picks opponents to avoid rematches: each earlier pairing is weighted by how recent it
was, and the cheapest of 4,000 random pairings is played.

Recurring faults fixed (seen in two or more rounds unless noted):
- Machines: remote site weights now follow need (Ore first when Ore is short); no extra collector for a resource
  already over 600; the builder crew grows with the economy (up to four busy builders plus the two nearest idle);
  builders search for Ore when no Ore is known; hunting scouts are limited to one per four soldiers (a Machine AI had
  bought 24 Command Relays).
- Reptilians: the population-capacity rule was switched off whenever the base was threatened; it now runs under
  threat when Ore is above 300.
- Elder Races and others: idle workers all search when no Ore is known.
- Primates and all: on a half-seen first Ore site, scouts chart the way instead of buying an Oil well; no Oil,
  Aetherite or Rift collector before the first Ore collector; Ore searchers sweep from home and ignore the
  mirror-point enemy guess.
- Patrons and powers wait for an Ore collector (the pledge waits at most five minutes).
- The surplus market was reserved but never ordered; it is now built at a 350 surplus, and surplus is sold down to
  250 above the plan's needs. The speculative trade route (two markets and a merchant) waits five minutes unless the
  player has no income at all.
- The first-income guard tower is planned only when its prerequisite stands (it had frozen all spending).
- Scouting: two or three soldier scouts fan out to different likely areas; half of them (all after ten minutes)
  march straight into unexplored ground toward their area.
- Invasions: convoys of up to six ships (about 60 troops) once 60 troops wait with Ore to spare, and other ships sail
  while one ferries workers.

Balance:
- Anti-air infantry back to a counter role (round 12 kill matrix: Spear Warriors made 114 of 116 kills against the
  odds): against infantry 0.5-0.55, armor and creatures 2.2-2.3, aircraft 2.2; template 27 -> 24 damage, range
  6.4 -> 6.1.
- Draconic Civilization: hoard divisor 30 -> 18 (round 12), and each Treasure Vault houses 15 (round 14), which the
  AI builds like houses; in a replay the Dragon army reached 111 by minute 12 instead of 73.
- Wizards (round 12): Fireball 60 -> 45, Hexer damage x0.88.
- Broods (round 16): each body has its share of the health plus 20%. Soldier Ants, Talons and Spore Darts had
  traded at 0.06-0.76 of full cost in rounds 10-16; in round 17 Talons traded at 1.23 and Spore Darts at 0.88.

Left as they are, with the reason:
- Siegeback Rocketeer (settlement siege) kills massed broods: artillery doing its job.
- Wizards: strong (field exchange often above 2) but two wins and four time limits in rounds 10-15; watched, not cut.
- Losses after raids on undefended workers or mines are resource denial, not code faults.

Round 18 (last of the series): the economy planner only considered the 48 known deposits nearest home, so on a
fjord map a Human Ore collector on a full 1,200-Ore deposit was never worked; deposits under the player's own
collectors are now always included. The surplus market is also ordered while the deposits under the collectors run
low, before Ore runs out. Draconic field exchange in rounds 15-18 was 2.8, 1.5, 1.2 and 1.2 (wins came from larger
armies), broods traded above 1.0, and an Infernal Hellfire Siege Barge killed 34 Machine Pulse Sentries from a
river without loss: a counter working as designed against a side with no navy or air, noted for later rounds.

Unresolved: on very large maps (500-700) armies still take 20-30 minutes to find each other; island and river
maps remain slow. Not verified: no all-matchup balance is claimed from 36 games.
