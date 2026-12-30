# File count and itch build - 27 December 2026

The whole game is 885+ files in main (under itch.io's 1,000), because the 9,612 unit voice files are now 13 pack scripts. Playback was checked over http and from file:// with the originals removed; the `neural-audio-browser` and `audio-neutral-browser` tests were already failing (they click a help button the main menu now covers) and were not re-checked. The first voice line of each faction waits for its pack (about 10 MB) to load once.

# Scene direction pass - 27 December 2026

All scenes got a director's pass: close-ups on faces and objects, silences before the hardest lines, screen shake on impacts, letterbox bars, and bystanders who react. Mission 1's opening no longer leaves two idle grafts standing on the farm all mission, and Joss's shooting in mission 3 is now a sustained volley into a crowd of twelve (new townsfolk looks crowd1-12). Spoken lines were not changed. Not done: grafts still stay on the field in some scenes (missions 22, 24, 35) because they may be intended; there is no rotated camera, only zoom and cuts; the new staging has been checked frame by frame only for missions 3 and 19, and by the automated scene tests (every scene plays to the end, skipping matches watching) for the rest.

# Faster loading - 27 December 2026

A match now opens as soon as the first screen has its pictures (src/startup.js). Everything else is ordered through art.order (src/async-art.js) and drawn while you play: by 2 to 5 background workers on the web, or in short slices between frames when index.html is opened as a plain file. The sprite rasterizer is also about a third faster with identical output.

Measured on a two-core machine without a graphics card, before and after: skirmish 18.9 s to 1.5-1.9 s, four players 31.5 s to 1.7-1.8 s, mission 1 29.3 s to 2.6-3.8 s, mission 29 31.6 s to 3.3-4.5 s. All 35 missions and 12 civilizations were opened in a row without errors. In the first seconds of play, frames are slightly less even than before while the background drawing finishes. As a plain file, that takes about a minute and can cause a few short hitches.

New: tests/background-pictures-browser.cjs (626 buildings, extensions, scaffolds and campaign people match the page). These fail before and after this change: motion-detail, sprite-worker-parity-browser (Mindjack Slave only, a tiny difference), and, in the Linux copies used here, browser-gameplay, ruins-gates-browser and extensions-construction-browser.

# The Quiet Thing - 26 December 2026

The 25-mission campaign was replaced by The Quiet Thing: 35 missions and an epilogue, with in-engine scenes and choices that carry forward. The first campaign is archived in legacy/campaign-tarin; its pictures and recordings remain in assets/campaign but the game no longer loads them. Old campaign saves do not carry over. Coverage, tests and known limits are in [CAMPAIGN.md](CAMPAIGN.md). Campaign notes further down this file describe the archived campaign.

Dialogue types itself in with a beep per letter and a portrait, every scene has a chip-style tune, and named people, the Chorus, camps and hospitals are modelled for the campaign instead of being recoloured units. Escorted families wear their own clothes.

Two tests already failed before this change and still do: combat-orders ("Repeated combat movement orders suppressed attacks") and build-placement ("prerequisite").

# Round 24 review - 15 December 2026

Round 24 found Myth stalled for 20 minutes after spending its last Ore on deep extraction it could not use, and two sides that could never earn again but were not counted as beaten. Both are fixed. The game also runs smoother (60 frames a second at minute 12 of a four-player game, from 20), and flying aircraft are drawn above buildings. Still open: Night's ferry relocation beside a renewable Ore source, and AI waves into tower lines. See [DEVELOPMENT-2026-12-15.md](DEVELOPMENT-2026-12-15.md).

# Round 23 review - 15 December 2026

Round 23 found a game that could not end (hidden survivors never searched for), Elders whose first barracks trains only scouts, and Night workers idle beside spent deposits. These are fixed; Night's ferry relocation beside a renewable Ore source is still open. Clicks that drift a few pixels, and clicks on small units, now register. See [DEVELOPMENT-2026-12-15.md](DEVELOPMENT-2026-12-15.md).

# Round 22 review - 15 December 2026

Round 22 found three ways a side could get stuck: a Reptilian side unable to retrain its last builder at the Capture Pens, Symbiotes never searching the far side of a map from an edge home, and Wizards training scouts as an army. All are fixed; see [DEVELOPMENT-2026-12-15.md](DEVELOPMENT-2026-12-15.md). Low Ore income for Machines on some maps remains open.

# Round 21 review - 15 December 2026

Round 21 showed the round 20 fixes holding. It found openings starved by long-term reserves (no soldiers, too few workers) and transports loaded under enemy warships. All are fixed; see [DEVELOPMENT-2026-12-15.md](DEVELOPMENT-2026-12-15.md).

# Round 20 review, button icons, Mana help - 15 December 2026

Round 20 (three four-player free-for-alls) found a false last stand at minute 2 in almost every game, Ore deadlocks beside unsold stock, and melee dying on beaches to a single boat. All three are fixed; see [DEVELOPMENT-2026-12-15.md](DEVELOPMENT-2026-12-15.md). Every tech, power, ability, building wing and deep-mine conversion now has its own icon. Mana (Wizards) and Souls (Infernal) are explained on the worker card, and right-clicking an Academy or altar with workers selected puts them to work there.

# Round 19 review, decisive-battle fixes, two difficulty levels - 15 December 2026

Round 19 (three four-player free-for-alls, all to the 50-minute limit) and 63 decisive AI-against-AI battles from rounds
10-19 were reviewed. Fixes:
- island survey ships, full ferries, per-anchor builders;
- spending while waiting, surplus selling for Ore;
- a two-minute situation assessment;
- a response to stealthed attackers;
- open order against splash and area powers;
- no repeat of a repulsed assault;
- last units attack once a player cannot rebuild.

Player-facing: floating command buttons replace the black side panel, with a unique silhouette icon per unit, building
and order and cost-first hover tips (explanations opt-in via Details); Sandbox and Standard (strongest) are the only levels; a Scatter formation; flashing minimap attack
markers; a spy defector reveals a last enemy once every opponent can no longer rebuild. NOT done: small-island maps
still leave many workers idle; maps, ai-ladder-behavior and ai-challenging-calibration tests already failed before this
change. See [the development report](DEVELOPMENT-2026-12-15.md).

# Qualitative rounds 10-18: AI economy, scouting and unit fixes - 15 December 2026

Nine qualitative rounds of six games each (random maps, sizes and resources, rotating opponents from round 14)
were played and reviewed; after each round the code faults were fixed and 25 regression suites rerun (all pass,
including simulation and legacy-gameplay). Fixed: Ore-first openings, Ore search, Machine builders and collectors,
Reptilian capacity under threat, patron and market timing, surplus selling, a spending freeze from an unbuildable
guard tower, scout overbuying, workers ignoring deposits beyond the 48 nearest, invasion convoys and ferries.
Balance: anti-air infantry is a counter again, the Draconic cap gains 15 per Treasure Vault, broods have 20% more
health, Wizard Fireball and Hexer are lower. NOT done: armies on 500-700 maps still take 20-30 minutes to meet and
island or river maps stay slow; 54 games are not an all-matchup balance measurement. combat-orders and
motion-detail still fail as before. See [the development report](DEVELOPMENT-2026-12-14.md).

# AI fortification, bases, settlements and player colours - 14 December 2026

The AI now fortifies before it finds the enemy (probed attack routes, whole chokes and outposts; field and ward
lines for Machines, Insects and Wizards), builds forward air bases on large maps, and re-scouts explored ground;
player auto-explore keeps patrolling stale areas. Settlements are usable (Trade Credit prices with a goods
fallback, recruiting needs only allegiance) and the AI uses them when they help. Infernal shows its Build tab only
with nothing selected; Machines may place unguarded remote collectors on fully explored, safe deposits; Mindjack
Slaves are slower and drag a ball and chain. Team colour now replaces part of each model (clothing or armour first,
at most about a fifth of a unit and an eighth of a building) instead of a flag and stripes. Unit voices resume after
the browser suspends audio. NOT done: backup forts and forward attack bases are implemented but were not seen in a
full game; balance round 9 was stopped after 6 games, so balance is unmeasured for this code and no numbers changed.
109 of 121 node test files pass; the 11 failing at 971529f still fail and ai-long-session was not rerun. See
[the development report](DEVELOPMENT-2026-12-14.md).

# Civilization overhaul, AI economy repairs and balance rounds - 13 December 2026

The civilization overhaul is implemented and covered by 55 targeted suites: Mindjack Slaves, workerless Machines,
Insect cocoon builders, connected Machine/Wizard fields with elevation-dependent reach, Wizard academies and
collaborative spells, Infernal worship, Dragon maturation, continuous-flight aircraft, neutral settlements with
trade and auxiliaries, and match recording. AI economy faults found in two user saves and in balance rounds 4-6
are fixed (first Ore collector funding, exhausted deposits, deep-mine timing, vetoed plans), home Ore deposits hold
1,400, and AI attacks escalate after a failure instead of trickling. Balance is not yet even: two-player rounds at
Challenging still range from about 0% to 82% per civilization, with about ±30 points of uncertainty per round.
Eleven older test files that already failed at 971529f still fail. See
[the development report](DEVELOPMENT-2026-12-13.md) and [the balance log](balance-campaign/LOG.md).

# Structural civilization rules and unit power pacing - 9 December 2026 (night)

Built the remaining structural differences: Infernal summoned buildings, Dragon hoard population, Primate tribe size
from war halls and Renown, Night buildings hidden in mist, armed Reptilian structures, Human garrisons, Myth Offerings
creatures, Elder race workers and crawling Symbiote buildings (see CIVILIZATION-IDENTITIES.md). Unit powers recharge
once every 90 s. New effect, projectile and cocoon art is drawn with the game's own sprite-mesh renderer. Balance
campaign rounds 1-3 and their changes are logged in docs/balance-campaign/LOG.md; each round is read on its own.
All 21 gameplay suites and the browser test pass. Known failing older tests (build-placement and AI suites listed in
earlier entries) are unchanged.

# Playability and visuals pass - 9 December 2026 (evening)

- Units ignoring orders (4-player colossal save): path finding had one shared budget per moment, so large AI
  armies starved the player's orders. Each player now has its own budget, the human player the largest.
  (tests/path-budget.test.cjs)
- Powers are easy to find: a POWERS button in the top bar (key P) lists the patron choice and every power with
  where it is researched, a Research button and a Cast/Target button.
- Civilization tree (TREE button or key T in game, and a button beside the civilization picker in skirmish
  setup): every building left to right in unlock order with lines to what it needs, its units, technologies by
  tier, extensions, patrons and powers; hover for details; any civilization.
- Tech tab: tiers in rows, extensions and building upgrades (deep mining) in their own section, the miner list
  only on the Orders tab. Single clicks always register (buttons are no longer rebuilt on every refresh).
  Rival patrons cannot be queued together.
- Every combat unit has its own special attack chosen for that unit (16 kinds: volley, charge, pierce, poison,
  snare, cleave, stun shot, burn, ram, chain lightning, shell, bombs, stomp, dive, guard, sprint), recharging
  every 25-36 s; the Chimera breathes fire. No ability costs a unit its own health (Stim Pack, Stim Field,
  Blood Pact and Blood Rite changed; Blood Rite spends Blood). Pop-up text is half size, not bold. Effects no
  longer use canvas blur, and unit area queries use a spatial grid (big battles were slowing down).
- Fields lie on the ground as true circles that follow the terrain; domes and wards reach less far onto higher
  or lower ground and fliers sit higher (Machine force field, Wizard ward). Machines look robotic (double ring,
  emitter nodes, scan beam), Wizards magical (counter-turning rings, chasing runes), Insect pheromone ground is a
  honeycomb carpet that spreads slowly and affects only ground units. (fields.test)
- Insect morphing: the Worker Ant spins a cocoon (same sprite renderer and lighting as the buildings, four
  growth stages, cracks before hatching) and hatches as the building; insect buildings breathe. No scaffolding.
- Workers who build a collector start mining it; after other buildings they walk to the next unfinished site.
  (builder-followup.test) A gate falls as a whole when any of its cells is destroyed. (gate-collapse.test)
  Available and unavailable buttons are clearly different. Every elimination is announced ("X has been
  defeated by Y") and defeated civilizations are struck through on the scoreboard.
- Balance campaign: round 1 (Natural) and its lever changes are in docs/balance-campaign/LOG.md; round 2
  (Steppes) is running. No claim of even balance yet.

# Civilization depth and balance campaign - 9 December 2026

What changed, all tested (tests/*.test.cjs named below) and documented in CIVILIZATION-IDENTITIES.md:
- Favor: every civilization has its own power currency, created by its own play and never mined (Command,
  Captives, Charge, Royal Jelly, Renown, Mana, Accord, Offerings, Dread, Blood, Souls, Biomass). The top bar
  shows its name. (patrons.test)
- Patrons: three per civilization, figures rather than gods; one is chosen. Each has one power, and the three
  cover attack, defense and economy, so the choice decides the kind of power. (patrons.test)
- Powers: nothing is usable at the start; every power is researched. Each civilization also has a signature
  power (Humans Ballistic Missile with a warning marker, Wizards Call Lightning, and ten others). (powers.test)
- Broods: Insects and Symbiotes hatch some soldiers 2, 3 or 5 at a time, each body a fraction of the health,
  damage and population; population is pooled and rounded up. (brood.test)
- Fields instead of walls: Machine force-field domes slow enemies, Wizard wards burn them, Insect pheromone
  ground slows them; each building inside adds half as much as the one before; all are drawn. Machine,
  Wizard and Insect walls are gone; every Machine structure and Wizard academy is armed. (fields.test)
- Every combat unit has a special attack (ability, fire breath, or an automatic one named in its civilization's
  style), explained on the unit panel, with exaggerated effects. (breath.test, auto-specials.test)
- Every building has at least five technologies in tiered themed lines; the Tech tab shows tiers in rows.
  (upgrades.test)
- Gentle slopes can be built on; only cliffs refuse a site. (placement-slope.test)

Balance: the earlier opening-match rounds (docs/civ-balance-round1..7.json) were run before most of these
changes and no longer describe the game. A 20-round campaign on rotating maps with 50-minute games
(docs/balance-campaign/, tests/civ-campaign-report.cjs) is being restarted on the current rules; until it
finishes, no claim is made that the civilizations are even.

Known failing tests, unchanged by this work: build-placement (prerequisite check) and the older AI suites
listed in earlier entries.

# Civilization identities - 8 December 2026

Each of the twelve civilizations now plays by its own rules, in the spirit of StarCraft's races and Age of Mythology's peoples. A shared engine (src/civ-mechanics.js) provides status effects, unit abilities, building powers, exclusive choices and summon-only units; each civilization's rules live in src/civs/<id>.js. Existing buildings and models are reused; some are renamed or repurposed, and a few units moved to the economic building that now trains them. Every civilization keeps markets and merchants, air, ground and sea units, and deep-mining upgrades.

Examples: Humans siege mode, cloak and recon sweep; Machine shields and power network; Insect morphing, pheromone ground and swarm bonus; Primate veterancy and spoils; Reptilian captive labor and domination; Wizard spellbook powers; Elder racial synergy, guild perks and exclusive decrees; Mythological rites and hero bonuses; Draconic hoard power and whelp growth; Night Kingdom corpse raising and lifesteal; Infernal summoning, sacrifice and hellgates; Symbiote shared tissue and infestation. The six shared weapons and armor technologies were replaced by six civilization-specific technologies each. Every economic building has a real purpose. See CIVILIZATION-IDENTITIES.md.

Night Kingdom follow-up: all its mechanics were checked in real combat. They worked, but were hard to notice, so now: Vampire Operatives have Mesmerize and Lycan Trackers have Howl, so early units have buttons; corpses also rise near Blood Mages, so raising works on the attack, not only at home; vampire feeding shows a heal pulse; and the Blood and Feral rules appear on the units that use them. The faction setup card now shows each civilization's 'How it plays' summary.

UI: each unit's ability button shows its name and hotkey Q. Targeted abilities walk into range and cast on the clicked enemy, following it if it moves; a new order cancels the cast. Building powers appear at the top of the Orders tab with cost and recharge, and point powers use a targeting cursor. Tooltips list abilities, traits and powers. The AI uses abilities and powers. Civilization technologies cost mostly Oil and Aetherite. The AI paces them, one every 150 seconds once it has an army, and buys a due one when the plan it is waiting on keeps enough of every resource. In a 15-minute AI-vs-AI smoke match per civilization, 9 of 12 researched them; Primates, Elders and Mythological Peoples did not get there in that window.

Tests: new tests/civ-identities.test.cjs checks that every ability and power changes the game, plus exclusive choices and core rules. tests/tech-tree-reachability.test.cjs now accepts exclusive alternatives and summoned units. The ai-bootstrap-ferry cost check now uses actual prices, because Insect docks are cheaper. civilizations.test.cjs and simulation.test.cjs now expect summoned demons, exclusive choices and the Machine power network, and check branch-specific technologies instead of the removed generic levels. In the full run, 78 of 94 suites pass. The 16 that fail also fail on the previous commit: ai-advanced-tactics, ai-challenging-calibration, ai-defense-access, ai-fortifications, ai-ladder-behavior, ai-opening-delivery, ai-operational-recovery, ai-recovery, ai-trade-reserve, aviation-corridor, build-placement, collectors, group-movement, map-layouts, maps and motion-detail. This is a first implementation: cross-civilization balance has not been calibrated, and the Playwright browser suites could not run (their runtime is missing). The Fireball and Polymorph buttons and targeting were checked by hand in the browser.

# Buildable economic institutions and labelled requirements - 8 December 2026

The civilization progression makes depot buildings (Ember Well, Reclamation Station, Gathering Yard, Resource Hall, Sacred Resource Extractor, Soul Furnace, Digestive Pit, Nutrient Extractor) prerequisites and research hosts, but the game still refused to build any depot and the build menu hid them, so eight civilizations could never reach those buildings or anything behind them (244 unreachable buildings, technologies, upgrades and units). Depots are buildable again and appear under Economy; they still take no deliveries, so each resource continues to go only to its own collector. Their description now says this.

Requirement tooltips and refusal messages name each requirement by type and where to get it, for example 'Building: Ember Well (Economy build menu)', 'Technology: Draconian Scale Harness (research at Furnace Forge)' and 'Extension: Medical Wing attached to this Barracks'. Units paid in Captives or Biomass say how those are earned.

New tests/tech-tree-reachability.test.cjs plays every civilization through real orders (placement, research, extensions, training) and fails if anything is refused for a reason other than battle-earned Captives or Biomass; all twelve pass. ai-challenging-calibration and ai-recovery currently fail with or without this change, against the uncommitted civilization work. The Playwright browser suites could not run because the runtime they load from no longer exists; the build menu, tooltips and an Ember Well build were checked by hand in the browser.

# Civilization institutions, economies and production - 8 December 2026

All twelve civilizations now have distinct building prerequisite graphs, independent scoped military specialties and civilian renewable-extraction paths. Economic research unlocks faction-specific hauling, infrastructure, cooperative labor, discipline or upkeep mechanics; all sides pay ordinary costs. Elder Races and Night Kingdom retain racial institutions, and Wizards use magical disciplines. Existing models and IDs are reused. See CIVILIZATION-PROGRESSION.md for every current producer and exact economic rules.

Production was audited across the entire roster. Twelve misplaced unit definitions now use fitting producers, with local doctrine and extension migration. Night airships and dragon whelps can service at their new institutions. Grand Academy is intentionally advanced-only. AI planning resolves the changed prerequisite graphs, prioritizes upgrades affecting its army and can buy economic support infrastructure.

Simulation (41), legacy gameplay (11), technology panels (144 buildings), and civilization checks (35, including all-unit paid queue validation and all-faction deep extraction) pass. The full browser gameplay suite and the discipline research UI regression also pass. Older saves keep stable entities/research IDs but inherit the revised effects and future production locations. This is a functional faction differentiation pass, not completed cross-faction balance calibration or a two-hour endurance certification.

# Centaur torso attachment - 8 December 2026

Both centaur models now have a continuous tapered abdomen overlapping the horse shoulder and human waist, closing the model-space gap between those surfaces. The connector uses the same pose transform as the rest of the body. Visually inspected both units in idle and attack from all eight directions; the Mythological Peoples roster render check passed 84 renders across four poses. Civilization progression differences are under discussion only; no technology requirements, costs or balance changed in this fix.

# Hidden mines no longer prevent victory - 8 December 2026

Reproduced a match with no enemy units or real buildings remaining, only one concealed mine: winner stayed null and the enemy stayed Active. Mines are stored as building entities but are invisible to opponents and immune to ordinary attacks. They now do not count as surviving forces. One shared predicate drives skirmish victory, individual defeat/score status and general campaign force elimination. Workers, scouts, ships, walls and actual construction still count; specific campaign objective failures remain unchanged.

Regression coverage includes all twelve factions' traps, mine-only allied teams, a surviving scout alongside mines, and save/restore of an unfinished mine-only match. Simulation (41), legacy gameplay (11), match statistics and campaign runtime (18) pass. A browser regression confirms the Victory dialog opens when only enemy mines remain. This reproduces one concrete cause of the reported symptom; the user's specific save was not supplied for confirmation.

# Scout auto-explore and endgame recovery - 7 December 2026

Scouts now have an Auto-explore / Stop exploring toggle in Orders, including naval scout units. They physically reveal fog by moving to reachable charted frontier positions, spread destinations between exploring scouts and reject destinations close to visible threats. No hidden enemies or terrain are exposed. Progress stalls defer that destination; no available frontier leaves exploration waiting for new reachable opportunities. Manual movement, Hold, Stop and transport orders cancel the mode. The mode and progress survive saves. Mixed selections apply the button only to scouts.

AI endgame fixes: visible survivors can be pursued after all known enemy buildings are gone, including a lone soldier finishing a last worker. The scouting fallback no longer diverts that soldier from visible enemy survivors. Expired patrols release their own old movement order so the troops can receive a fresh search destination. Escaped workers without an HQ re-anchor rebuilding at a safe survivor position; a surviving HQ with no workers buys a normal-price worker before optional savings plans. There are no extra resources, units or stat changes.

Construction placement checks now resume from a saved cursor, with at most 256 candidate checks and three approach-path probes per economy update. Deferred work is not blacklisted as failure. Existing route-preservation checks still run for viable candidates; the budget is not a universal cap on every pathfinding call in the game.

Validation: new endgame and exploration regressions, full AI-loop last-survivor victory, real browser toggle/cancellation, full browser gameplay, simulation (41), legacy gameplay (11), difficulty, sustainability, operational recovery/decisions, fortifications, invasion response and generated-map access checks pass. The latest 130-minute river endurance diagnostic retained ongoing gathering and attacks after two hours; its besieged opponent exhausted Ore and did not recover. Protected HQs are an explicit fixture device, not normal match balance. This does not certify every large-map hitch fixed or guarantee a comeback without sufficient funds. Latest record: ai-recovery-validation.json.

# Elimination requires the last unit or building - 7 December 2026

Skirmish defeat and team victory now count every living owned unit and actual building, including workers, housing, walls and construction already begun. An unstarted placement blueprint does not keep an otherwise eliminated player alive. Losing headquarters and production alone no longer disables a player's surviving army or workers. Resignation remains available. Save/load preserves active survivors; already concluded old saves are not reopened.

Campaign general force elimination uses the same surviving-unit/building rule; mission-specific protection and evacuation failure conditions remain in effect. Objective and campaign help text describe the new condition. Simulation, legacy gameplay, match statistics, elimination edge cases, team/trade, campaign runtime and full browser gameplay checks pass.

# Coherent defenses and invasion response - 7 December 2026

Fortifications now connect viable land segments to terrain or existing walls, move gates around obstructions, and give separate same-height land passages their own gates. Mines cannot occupy planned wall cells. Existing paid defensive foundations get builders before further purchases. Known supply routes can identify water/cliff bottlenecks before an enemy town is discovered. Town planning preserves outward friendly routes and uses coastlines as barriers.

Acceptance is route-based: generated natural, rivers and labyrinth fixtures closed all 12/7/6 initially reachable enemy approaches while retaining every tested friendly exit. These charted fixtures fund ordinary construction and finish foundations for planning checks; a separate test uses real workers to finish paid walls and gates. This does not establish that every live town can afford or complete a sealed perimeter, or migrate every old saved perimeter plan.

Invasion response removes the emergency-recruitment cutoff at 12 local soldiers. Stronger controllers recall a sufficient reachable force, exclude stranded island troops, gather scattered reinforcements behind friendly support, then engage once assembled. Recalled raiders cannot overwrite their defense orders. Production, markets and towers extend the defended area. A controlled normal-stat fight of 25 rifle attackers against 20 rifle defenders and two towers ended with no attackers and the defender HQ intact. This is a tactical fixture, not a four-civilization human-play benchmark or ladder win-rate measurement.

Threatened towns can send up to three workers to a known reachable Ore refuge and pay for a replacement headquarters before defeat. This requires existing funds for HQ plus collector and a safe known route; it gives no free workers, resources, hidden intelligence or resurrection. The completed refuge becomes the economic home. Stalled assaults now measure progress toward their target rather than counting oscillation as progress. Placement route checks are lazy to avoid pathfinding before a candidate is usable.

Validation: fortifications, defense access, invasion defense, recovery operations, difficulty, operational decisions, simulation (41) and legacy gameplay (11) pass. Completed 130-minute simulation records and limitations are in ai-defense-validation.json. Combat endurance deliberately protects HQs from damage so matches cannot end early; all other combat and economic rules remain ordinary. The final river run still had an active producing/attacking economy after two hours, but its besieged opponent had exhausted Ore and did not recover. Intermediate large-map testing had multi-second tick spikes and was stopped at 75 simulated minutes; large-map performance and comprehensive late-game recovery remain unresolved. No browser/manual two-hour play or universal balance claim.

# Random skirmish defaults and broader starting positions - 7 December 2026

New setup screens randomize all four civilization slots, world, environment, layout and size before play. Each world retains its valid environment/layout choices, and the collapsed map heading shows the current selection. Returning from a match rerolls those defaults; navigating Back within setup preserves edits. Difficulties, teams and resource rules are not rerolled. Blank seeds use browser crypto randomness over 32 bits (clock/random fallback only if crypto is unavailable); entered seeds remain reproducible.

Starts now sample the usable map interior with a fixed 12-tile border instead of a proportional exclusion zone. Suitable sets are accepted without optimizing all starts toward similar terrain. Minimum separation is 26 tiles or 22% of map width for two players, 18% for three/four, whichever is larger. Maritime relocation preserves the separation rather than moving starts to nearby shore positions only 20 tiles apart. Scripted/ring placements retain their existing compatibility path. Tiny non-menu fixtures can still use the old fallback if spacing is impossible.

Validation: full browser gameplay (including offline launch), simulation and legacy gameplay checks pass; randomized-default browser checks cover valid varied choices and Back persistence. Distribution tests cover interior and edge regions over 80 samples; final dry-start, separation and same-seed reproducibility checks pass for six land/naval layouts at 100 and 300 tiles. Existing scenario browser tests now explicitly select their fixture settings.

# Custom skirmish teams, AI difficulties and trade - 7 December 2026

Skirmish now exposes individual civilization, team and AI difficulty choices for each of its two to four player slots, including one-versus-three and mixed-difficulty allied teams. At least two teams are required. Spectator mode exposes a difficulty for the first slot too. Settings survive count changes; team/difficulty assignments persist in match saves. Existing campaign and legacy global-difficulty behavior are preserved.

Allied trade pays 50% more and indigenous settlement trade pays 75% more than domestic routes at the same distance. Land merchants can now trade repeatedly with discovered indigenous settlements; ships still require docks and connected waterways. AI merchants periodically prefer more profitable reachable partner routes. No new currency or difficulty bonuses.

Non-Sandbox allies protect allied headquarters and resource infrastructure, prefer a reasonably competitive known objective already under allied attack, account for nearby allied combat strength when launching, and briefly synchronize staged attacks on a common target. Waiting ends after at most 15 seconds. Existing team vision supplies intelligence; no unseen enemies are exposed. This is coordination within existing operations, not a new omniscient team commander.

Validation: simulation (41), legacy gameplay (11), advanced tactics (14), market trade (3), naval trade, custom team/trade tests, roster deployment browser, menu browser, and full browser gameplay pass. Custom tests cover settlement payouts, allied defense, target coordination, bounded staging, save/load, allied target rejection and bomb splash protection. No new difficulty win-rate claim. Preserves Claude commit 52fd408 and its AI fixes.

# AI stalls, island crossings and attacks at every playable level - 6 December 2026

Investigated with AI-versus-AI matches (Humans vs Reptilians, seed 42, 20 minutes) at all five playable levels on Tiny, Small, Large, small-islands and large-islands maps, plus Massive for Easy and Hard. Causes found and fixed:

- Income was capped by design: active Ore collectors per resource were limited to 1 (Sandbox, Relaxed), 2 (Easy), 3 (Standard) and 4 (Hard), and one deposit yields about 4.2 Ore/s however many workers it has. Limits are now 3/4/5/6/7. The lower levels also had 6-10 workers, decisions every 10-18 seconds, armies capped at 6-13 and Relaxed needed 11 units to attack with a cap of 12. They now have 16/22/28 workers, decide every 6/4.5/3 seconds, field 20/32/48 units and attack with 4/6/6. Weaker levels stay weaker through slower decisions, no micro, smaller armies and slower technology. Veteran and Expert collection limits rose to keep the ladder ordered.
- Long-term savings (deep-mine plans) blocked workers past 10, new collectors when income had stopped, and defenders while under attack. Workers below target now need only their own price while the workforce has work; income-restoring collectors bypass savings; a base under attack pays for basic defenders first.
- A collector site needing inspection blacklisted itself and the scout was never re-sent, so the AI switched between sites forever. Inspection now counts as progress, the scout is re-sent, and a site still unseen at its deadline is a real failure.
- One unbuildable top choice froze everything below it (housing, barracks). Essential plans now get a turn, and failed sites are briefly skipped at every level.
- Lower levels trained nothing when every available unit scored slightly negative. Every level now trains its best available fighter.
- An AI with at most one working Ore collector keeps the price of the next one (unless under attack; its own collector upgrades and deep mines are exempt), and with no Ore income it can trade surplus at a market or dock at player prices.
- Island crossings: idle ships sail together as a convoy of up to three, each carrying its own group, and assault landings wait for a six-unit group. Extra ships are bought for a large waiting army. Ferried workers build or finish their collector on the far island instead of waiting to gather at a deposit with none. Idle ships survey while no enemy base is known.
- Scouting checks the map centre, the mirror of the home position and its quarter turns, reasoned only from the player's own position; spots drop out once explored or visited by a land unit.

Measured against the code before this pass (25 matching cells; Standard/Hard baseline rows partly include the first worker fix): contact with the enemy rose from 6/10, 6/10 and 5/10 sides to 10/10 for Sandbox, Relaxed and Easy; average stall time fell from 324/300/255/172 seconds to 165/78/84/68 for Sandbox/Relaxed/Easy/Hard; peak workers rose from 6/9/11 to 17/23/25 and peak armies from 7/11/11 to 19/23/20 for the three lower levels. Several matches now end in victories. Two late changes (no Ore floor under attack, defenders before savings) were checked on eight cells, not the full matrix.

Not solved: island maps remain the weakest case. Some 20-minute island games never find the opponent (Standard and Hard on one large-island seed), and small home islands still go idle for several minutes between exhausting home Ore and the first overseas collector. A clearly winning AI can take ten minutes to finish a besieged base. The scouting heuristic is a guess about start positions and its effect varied by map; Standard's stall average rose against the partial baseline because one side was being besieged. Results are single-seed screening, not balance or win-rate evidence. Three stale difficulty-test checks (worker positioning tick, builder positioning tick, deep-mine fixture distance) were updated; deep mining itself works. Validation: 41 AI, simulation, legacy-gameplay and graphics suites pass and the browser gameplay suite passes; ai-ladder-behavior still fails one check (80 vs 90 at line 86) exactly as it does on the previous code.

# Upper-left scores and opaque minimap fog - 6 December 2026

Moved floating scores to the upper-left below the resource bar, preserving their transparent backing and readable glow. Kept the tactical map at the same lower-left position and restored opaque black inside the diamond behind unexplored terrain; outside corners remain transparent. Terrain preparation status is offset to avoid covering scores. Browser checks verify score/map bounds at 900/720/600 pixel heights, black opaque unexplored pixels, transparent outer pixels, mining controls and minimap navigation. Full browser gameplay suite passes.

# Floating left battlefield overview - 6 December 2026

Moved civilization scores and the diamond tactical map out of the command sidebar into a lower-left battlefield overlay. Removed panel and minimap backing fills, added subtle light/dark text shadows for readable scores, retained the diamond outline and camera navigation, and gave the command list the freed vertical space. Score text is pointer-transparent so battlefield clicks pass through; the minimap remains interactive. The overlay scales down on short windows and follows match/setup visibility.

Validation: full browser gameplay suite and miner/minimap browser checks pass. Visual inspection and an additional browser check verified transparent backgrounds, text shadows, score click-through, expanded command space, overlay bounds at 900/720/600 pixel heights, and setup hide/show. No gameplay or artwork assets changed.

# Exploratory gameplay QA - 6 December 2026

Loaded the supplied 700x700 saved match in Chrome, used minimap jumps, inspected screenshots and browser errors, and exercised fresh-game controls plus focused economy/combat fixtures. Fixed two reproduced bugs: contextual right-click commands now prioritize construction/repair of damaged friendly collectors and deep mines before gathering/extraction (with a Repair cursor hint), and landmines no longer detonate on embarked passengers or underground miners. Healthy facilities retain their usual mining commands, and exposed ground troops still trigger mines. No artwork or balance changes.

Validation: new context-repair-browser.cjs reproduces the original failure and verifies real repair health gains plus subsequent gathering/extraction. The hidden-unit mine regression passes. Required 41 simulation, 11 legacy and full browser gameplay suites pass, including all twelve faction renderers and offline launch. Additional passing checks cover 13 combat-order groups, all-faction bombers, formations, cliff production exits, placement, physical naval trade, transport selection, walls, market trading, miner selection, scoreboard, match report, defeat/spectator controls and save/load. Updated stale browser tests for the removed 96-cell menu option, observer restrictions/contextual tabs, and the diamond minimap projection. Restored generated review screenshots instead of committing image changes.

The isolated 500x500 Narrows terrain-pan run completed all visible chunks with no browser errors: p95 frame 33.4 ms, maximum 266.5 ms. A concurrent run peaked at 649.4 ms; it is not used as an isolated performance measurement. Short frame hitches remain, and this exploratory pass is not a claim that every map, match or gameplay interaction is bug-free. See docs/terrain-pan-validation.json for the isolated run.

# Long-session AI recovery - 6 December 2026

The existing AI decision cycle has no match-duration cutoff. Fixed a recovery blind spot: income elsewhere in a town previously prevented stationary, unproductive workers from being released. Recovery now checks individual workers after 90 seconds without progress (35 seconds during an economy-wide stall), while tracking construction/repair progress so productive stationary builders retain their assignments. Moving scouts, transport missions and active deep miners retain their existing dedicated handling. No income, combat, cost or information bonuses were added.

Validation: tests/ai-long-session.test.cjs completed 130 simulated minutes using full simulation ticks, Relaxed Humans and Hard Machines, with six renewable Ore miners each. This controlled fixture starts with mining infrastructure and uses allied economies with victory suppressed; it is not a competitive match or proof of survival under every attack. From minute 120 to 130 each earned another 2,124 Ore; decision counts increased from 706 to 765 and 24,000 to 26,000 respectively. Local recovery was also checked at early, two-hour, four-hour and 24-hour clocks. tests/ai-late-save.test.cjs restores a four-hour clock for every current difficulty and runs another minute. Scouting and progressing offensives pass at two/four-hour offsets; late-game idle patrols and charted-area revisits pass. The 41 simulation, 11 legacy, sustainability, logistics and all-twelve-faction mining-productivity checks pass. This does not claim universal stalemate prevention or calibrated difficulty win rates.

# Saved-game stalls and marching formations - 6 December 2026

Reproduced intermittent stalls using the supplied 700x700 save (10,161 objects and 126 units). Scouting now shares terrain-only frontier candidates and validates known connected routes before committing, including revisits and naval reconnaissance. Landmines scan indexed units instead of every tree/resource/building each frame. Worker approach selection reuses exact known connectivity. Path ring searches visit only the perimeter, and batches of expensive walking/worker route searches defer remaining work to subsequent simulation frames while keeping orders. No unit stats, resources or AI bonuses changed.

March headings turn gradually and line/column transitions blend while walking; near-stationary formation members no longer repeatedly flip their facing to zero. New regressions verify 24-unit arrivals across open ground and a narrow crossing, bounded turn/transition changes, reachable scouting without repeated A*, and deferred orders resuming. The 41 simulation, 11 legacy checks, all-faction worker productivity, AI logistics, seven-size reconnaissance, known-route and map-edge checks pass. The full browser gameplay suite also passes. Long-distance searches use a modest 1.15 goal weighting (short routes retain their original heuristic); this favors faster search over guaranteeing the shortest long route. A final 20-second headless Chrome run after loading and warm-up measured 560 frames, median 16.8 ms, p95 100 ms, maximum 399.9 ms and zero frames at or above 500 ms. Shorter hitches remain; this is not a universal 60 FPS guarantee. Reproduce with node tests/saved-game-frame-pacing.cjs path-to-save.json against localhost:4088. The user save remains untouched; these runtime changes apply when it is loaded.

# Full-pane tactical diamond and remembered enemy buildings - 6 December 2026

The tactical map is now a full-width, equal-diagonal diamond pane with no rectangular border or unused internal margins. The rotated grid fills the diamond without perspective flattening; world rendering is unchanged. Short windows can scroll the command sidebar. Click navigation uses the matching inverse projection. Hollow muted enemy-building markers reuse saved player knowledge outside current sight; they do not reveal hidden movement or destruction and clear when the location is re-scouted. Hovering the map explains solid versus hollow markers. Focused browser tests verify shape, navigation, worker controls, memory persistence, hidden destruction and re-scouting; full browser gameplay checks pass.

# Selectable deep miners and aligned tactical map - 6 December 2026

Selecting an owned deep mine exposes individual assigned workers and Select all miners, including underground workers. Selection preserves extraction; issuing a new order releases the miner. Long selection details no longer overlap commands. The tactical map now projects the cached terrain, fog, entities, campaign markers and camera footprint into the main view's 2:1 diamond orientation. Click navigation uses the inverse projection; empty corners do not move the camera. The main world projection and scoreboard placement are unchanged. Focused browser tests cover miner selection/reassignment and multiple projected camera targets. The full browser gameplay suite passes.

# Skirmish scores, after-action reports and observing - 6 December 2026

The command sidebar lists every player civilization, aggregate score and active/defeated/resigned/winner status. Score is delivered resources plus the ordinary resource cost of hostile units and buildings destroyed; friendly kills and repeated damage to dead entities award nothing. The after-action report includes per-resource collection, battle score, kills/losses, destroyed buildings, peak army, most-trained unit, research count, damage and sampled score history. Major engagements group nearby casualties within 20 seconds and display those with at least three losses or 300 resource value destroyed. Battle history and production totals persist in saves; older saves begin recording detail when resumed.

Losing or leaving a skirmish reveals the battlefield and offers Continue Watching while opponents remain. Observing is read-only; surviving AI teams continue playing and the final report appears when the match ends. Victory offers View Battlefield. Campaign mission-end flows remain separate. Focused simulation and browser regressions cover scoring, save/load, resignation, intermediate defeat, continued time, disabled observer commands and final results. The 41 simulation checks, 11 legacy gameplay checks and full browser suite (including offline launch) pass.

# Independent miners and close same-level work - 6 December 2026

Each deep-mine worker now mines and delivers independently, up to the existing six-worker cap. A controlled 120-second Human Ore test delivered 66, 132, 198, 264, 330 and 396 Ore with one through six workers. All twelve factions pass increasing-throughput checks. Existing loading-area stock is recovered rather than discarded. Workers approach close, walkable collision-edge positions for ordinary collectors, deep mines, construction, repair and unloading; they cannot work from another elevation. Tests cover wrong-level work denial, collector behavior, simulation, legacy gameplay, production exits, browser gameplay and an Elder worker placement screenshot.

# Same-level production exits - 6 December 2026

Ground unit production searches around the building for a clear, continuous exit on its own elevation. It cannot jump cliffs or trenches to another free tile. Ground-production building placement requires a usable exit; completed units remain queued if an existing building becomes blocked, and emerge once an exit opens. Aircraft and dock launching retain their existing rules. Regression tests cover both sides of cliffs across all twelve factions, every ground production building, alternate exits, enclosed-site rejection and queue recovery. Simulation (41) and legacy gameplay (11) checks pass.

# Collector sites and deposit reserves - 6 December 2026

Newly generated deposits reserve level, dry ground for a collector and its working edge, remain clear of starting headquarters, and have enough separation for neighboring collectors. Existing saved deposit positions are preserved. Selected collectors display current and initial deposit quantities, including exhaustion; deep mines display renewable extraction. Generation checks cover every deposit across Labyrinth, Narrows, Rivers, Islands and Mountain Passes at all seven sizes (seed 42). Collector, resource settings, simulation and legacy gameplay regressions pass. Browser checks verify live reserves, exhaustion, renewable deep extraction, and the full gameplay smoke suite.

# Aircraft endurance halved — 6 December 2026

All aircraft, bombers and flying transports now operate for 31.5 seconds per refuel (47.25 with specialization), half the previous endurance. AI transport procurement uses the same endurance calculation. Existing saves halve remaining endurance once; automatic return remains fuel-free and geographic corridor rules are unchanged. Aviation regressions cover all twelve civilizations, refueling, diversion, crashes and save migration.

# AI continuity, tactical playbooks and gated defenses — 6 December 2026

Shared AI reliability fixes keep moving scouts and armies committed on long routes, give idle troops frontier patrols, and remove expansion prerequisites that exceeded the weaker tiers' workforce targets. Exhausted collectors no longer consume active expansion capacity. Relaxed through Hard receive cumulative tactical playbooks; Sandbox receives no new tactical book. Standard and Hard recognize charted narrow passages and construct gated wall lines. All non-Sandbox factions can stage paid town defenses with towers, mines and gates. Economy bootstrap, trade recovery and island relocation take priority over new perimeters. Once a reachable breach exists, an advancing AI redirects toward inner targets and stops automatically acquiring bypassable walls.

All twelve faction defense fixtures pay ordinary costs and retain friendly gate passage. Tests cover five-cell chokepoints, save/load, closed versus breached walls, observed merchant raids, ambushes, flanks, feints and secondary attacks. See AI-TACTICAL-PLAYBOOKS-2026-12-06.md and AI-LARGE-MAP-CONTINUITY-2026-12-06.md. These changes are not win-rate certification; map-wide and long-match balance remains unmeasured.

# Difficulty menu: Sandbox to Hard - 1 December 2026

Players now choose from five opponents: Sandbox (formerly Gentle), Relaxed, Easy, Standard and Hard (formerly Challenging). Hard is the strongest offered setting for now. Veteran, Expert, Master, Nightmare and Apocalypse are no longer offered in Skirmish, and the campaign's Veteran option is now Hard, which falls in the same campaign pressure band. Internal ids are unchanged (gentle, challenging), so existing saves still load. Saves and campaign progress that name a retired tier are played at Hard when loaded through the game. The retired profiles remain in src/ai.js for tests and calibration and can be offered again later. Calibration records written before this change still use the old names.

# Collectors on every deposit; deep-mine upgrade look - 29 November 2026

Every deposit, Ore included, is mined only once its owner's completed collector stands on top of it; a collector on another deposit, an enemy collector or one still under construction does not count. The headquarters no longer takes deliveries: each resource, Ore included, goes only to its own collector or deep mine. Every game starts with 385 Ore (was 320), enough for the first Ore collector on top of the usual opening. A collector still needs room on its deposit (it may shift up to one tile off a cliff or wall). Workers dig standing against the collector's wall, where the deposit's own material is drawn as small heaps that shrink as it is spent; the deposit itself stays hidden under the building. While a collector is upgraded to a deep mine, it shows the normal construction scaffolding and a progress bar, with no side structure. tests/collectors.test.cjs checks the rule for all twelve civilizations; tests/gathering-distance.test.cjs checks that workers stand at the collector's edge. AI (src/ai-economy.js): workers go only to deposits under their own collector; it plans Ore collectors until the covered Ore deposits seat the workforce (an income-restoring Ore collector is exempt from savings reserves), replaces spent Oil, Aetherite and Rift collectors, never cancels a collector to save for deep extraction, and with no soldiers the two lowest tiers may buy one basic soldier. Ten-minute openings on one 64-tile map gathered about as much Ore as before on Standard (6,231 vs 6,424) and more on Gentle, Relaxed and Easy. That is a smoke check only: no ladder or balance claim. tests/browser-gameplay.cjs now builds the Ore collector before gathering and saves docs/collector-workers.png, docs/collector-workers-insects.png and docs/deep-mine-upgrade.png.

Clicking a deposit that has a collector on it selects the collector (right-click with workers still sends them to dig). The command panel offers only the tabs the selection can use: nothing selected shows no tabs or commands; workers get Orders and Build; other units get Orders only; a building shows Train and Tech only when it has units or research, and its Orders tab holds only building commands such as demolish, with no Move, Patrol or formation buttons.

# Market: uncapped prices, ten merchants, distance-scaled trade - 29 November 2026

Shared market prices no longer have a hard ceiling or floor: each lot bought raises the price, each lot sold lowers it, and prices still drift back toward base over a few minutes (a sale always pays at least 1 credit). Each player may keep at most ten market merchants, counting those in training. A merchant delivery pays on the straight-line distance between the two markets, as 30 x (distance / 20)^1.6 credits: 10 at 10 tiles, 30 at 20, 91 at 40, 174 at 60. A far route therefore earns more per minute than a near one, not just the same amount spread over longer trips. Merchant ships and docks use the same payout. tests/market-trade.test.cjs covers the rules. The AI was not re-tuned to seek far markets.

# Per-building tech tree; Colossal performance after it - 25 November 2026

Tech tree: research that unlocks units now happens in the building that trains them (up to two
doctrines per production building, the second needing only the first); no unit needs another
building's research; every production building trains something at once; every building with a
technology panel has research (new: Field Logistics, Expanded Quarters, Reinforced Emplacements, Trade
Contracts, sight surveys, training drills). tests/tech-tree.test.cjs enforces the rules for all twelve
civilizations. Timing and balance were not measured. Details: docs/TECH-TREE-2026-11-25.md.

With the tech tree, computer players field armies sooner. The same headless 4-AI Colossal run (with a
further AI scan fix) measured mean step 13 ms, 99th percentile 112 ms, worst 428 ms; steps of 50-280 ms
cluster in the first minute while four AIs explore at once. The browser figures in the entry below were
measured before the tech tree. Details: docs/COLOSSAL-PERFORMANCE-2026-11-25.md.

Tests: all Node tests pass except the long-standing gathering-distance and motion-detail failures;
browser-gameplay, environments-browser and campaign-browser pass.

# Colossal performance, group movement, collectors at cliffs, market board - 25 November 2026

Four-player Colossal matches stuttered because several systems worked over the whole 700×700 map in single
frames: unreachable-goal path searches, region-map rebuilds on every newly explored cell, whole-map AI
scouting scans, vision bookkeeping, all AIs thinking in the same frame. Headless simulation, 4 AIs: mean step
78 → 7 ms, 99th percentile 1.2 s → 39 ms. Browser after 4 game minutes: 95th percentile frame 16.8 ms, worst
167 ms. Details and remaining limits: docs/COLOSSAL-PERFORMANCE-2026-11-25.md. Group movement: units no
longer walk back to a column place behind them and take the nearest final place on arrival (U-turns on a
detour 27 → 10; head-on crossing no longer strands units): docs/GROUP-MOVEMENT-2026-11-25.md. Collectors may
shift up to one tile off a deposit at a cliff or edge; the deep-mine upgrade no longer asks for an extension
bay; deposits are hidden under their collector; markets show one row per resource; AIs also sell surpluses
on the shared market: docs/ECONOMY-REWORK-2026-11-25.md.

# Difficulty ladder rework: target NOT met overall - 25 November 2026

The shared AI economy now copes with the collector-only rules at every level. It plans Aetherite and Rift collectors when they are needed, stops sending workers to deposits without collectors, builds a collector at a distant Ore field early, keeps an Ore reserve for it, charts routes to known Ore, and only holds back workers for escorts after armed enemies are seen. Standard's profile is unchanged, but these fixes change its behaviour. Challenging and up gain stacked decision competences with no bonuses: a timing attack, economic judgement, a map hunt, army-aware timing, field control, home towers, production growth, a decoy feint and worker targeting. Official calibration on the current rules, including the per-building tech tree, under normal conditions (16 side-swapped games per pair, 144 games, 11 layouts, 12 civilizations, 1800 s): Easy > Relaxed 13-1-2 (81%, in band for the higher level) and Challenging > Standard 12-1-3 (75%). Every other pair is outside the 80-90% / 10-20% band, and Nightmare/Master is inverted. Many games on island and continent maps time out. Do not claim the ladder is calibrated. AI, difficulty, simulation and legacy-gameplay tests pass. See [AI-LADDER-2026-11-25.md](AI-LADDER-2026-11-25.md).

Standard is the fixed baseline and its profile is unchanged. Gentle is unchanged. Easy now plays a smaller paid economy. Challenging through Apocalypse gain stacked decision competences in src/ai.js: drop savings goals with no income, spend down idle banks, protected workforce growth, search sweeps, army-aware attack timing, extra production capacity, and worker targeting. There are no bonuses. On the final economy rules, the official calibration (16 side-swapped games per adjacent pair, 144 games, 11 layouts, 12 civilizations, varied resources, 1800 s) put **no adjacent pair in the requested 80-90% / 10-20% band**. Easy > Relaxed came closest at 12-0 with 4 time limits. Relaxed > Gentle was 16 time limits. Above Standard every pair is roughly even, and in most resolved side-swapped pairs the same start position won both games. The shared AI economy also stalls under the new collector rules at every level, including Standard. Do not claim the ladder is calibrated. AI, difficulty, simulation and legacy-gameplay tests pass. See [AI-LADDER-2026-11-25.md](AI-LADDER-2026-11-25.md).

# Gathering rules, idle workers, build clicks and pick swing - 25 November 2026

Only Ore can be gathered without its own collector; other deposits wait for theirs. Collectors over a deposit are worked from their edge, which fixes small deposits (Rift Crystals) that could not be mined at all once covered. An idle-worker button (and the . hotkey) selects idle workers. Build-menu buttons no longer jump in the page between refreshes, which could swallow a click. Worker picks now swing down until the haft is horizontal on impact. See [ECONOMY-REWORK-2026-11-25.md](ECONOMY-REWORK-2026-11-25.md).

# Interface theme and setup screen fit - 25 November 2026

The interface follows the supplied concept sheets: near-black neutral charcoal panels with brass trim, letter-spaced serif headings, resource icons in the top bar (Ore, Oil, Aetherite, Rift Crystals, population, credits), tile-style command buttons with the icon above the label, and a dark misty setup screen with angled gold-edged buttons. Panels carry no hue of their own, so they sit the same on every environment palette (checked on Hell, Rotmire, Duskbloom, Starfall, Moon, Arctic, Desert and Jungle). The setup panel now fits every window: it never exceeds the viewport, scrolls inside itself, keeps the Deploy button pinned, and compacts or stacks on short and narrow screens (checked at 1920x950, 1440x900, 1366x768, 1280x650, 1024x600 and 800x600 with four players). The HUD layout itself is unchanged (no bottom command bar as in the concept). selection-controls-browser fails because it selects a map size (96) that no longer exists; that is unrelated to this change.

# Economy and technology rework - 25 November 2026

The market is now dynamic and shared: each lot bought raises that resource's price, each lot sold (new) lowers it, and prices drift back over a few minutes; base prices follow rarity. Every civilization gained six named doctrines that gate heavy and support troops, tanks, siege, aircraft, elite troops and giants in turn, and vehicle and air buildings need more prerequisites. Each resource is now delivered only to its own collector (the headquarters also takes Ore); collectors are built on top of their deposit, deep mines come from a paid in-place upgrade, general stores are retired, and deposits take three workers per node and deep mines six. Right-clicking collectors and mines is easier, and the worker build menu is grouped. The AI uses all of these rules without bonuses, but difficulty win rates were NOT re-measured, and AIs still build Aetherite collectors late. See [ECONOMY-REWORK-2026-11-25.md](ECONOMY-REWORK-2026-11-25.md).

# Reptilian flicker fixed; symbiotes rebuilt as converted hosts - 25 November 2026

Reptilian sprites swapped between the old and new looks because the background sprite worker never loaded reptilian-art.js; it does now, and a new browser test requires worker and main-thread sprites to match for every unit pose (783). Every symbiote unit was rebuilt from the supplied concept sheets as a converted human host: amber porous lattice over dark reddish-brown flesh, exposed ribs, spore sacs, whip tendrils, claws and remnant tactical gear. Ground hosts keep human proportions (long legs, narrow waist, broad shoulders, few short tendrils). Each unit has its own lattice colour and a signature feature so they read apart. Ships are living rib-hulls with spore floats and tendril oars, each with its own deck weapon; the carriers are netted spore bladders; the Carapace Beast and Trade Organism are converted quadrupeds. Buildings only received the new palette and keep their old shapes. Stats are unchanged. Pre-existing failures are unchanged (motion-detail; player-color and unit-model failures in other factions). See [SYMBIOTE-HOSTS-2026-11-25.md](SYMBIOTE-HOSTS-2026-11-25.md).

# New environments and Varied on every world - 23 November 2026

Kareth gained Jungle, Elyndra gained Duskbloom, and Morvane gained Rotmire, its first look that is neither red nor grey (a plague bog with cocoon-hung gallows trees). Elyndra (Varied realms) and Morvane (Varied wastes) now have a Varied option like Kareth's Varied climates, banding their own looks across the map. Visual only; resources, navigation and stats are unchanged. Environment suite (205 cases), browser environment, graphics, simulation, legacy gameplay, map and browser gameplay checks pass. See [NEW-ENVIRONMENTS-2026-11-23.md](NEW-ENVIRONMENTS-2026-11-23.md).

# Save-file hitch fixed; three map types per world - 23 November 2026

The user's 300x300 Narrows save froze for 1-2 s every few seconds. Causes were whole-map route searches repeated on a schedule: AI deposit-reachability checks, units with unreachable move orders re-planning every 1.3 s, and walking gatherers re-searching every tick (their edge cache was never written). Cached connected-region maps of each player's known terrain now answer those questions without exhaustive searches; the AI check returns the same answers as before (0 differences over 8,358 compared calls). Same save, 30 s headless: before p99 1.0-1.2 s, max 1.7 s, 7 frames over 1 s, ~20 fps; after p99 67 ms, max 133-150 ms, none over 250 ms, ~57 fps. About five frames per 30 s still exceed 100 ms. One deliberate change: a gatherer more than 3 tiles from its deposit keeps its chosen edge for up to 2 s.

Kareth (Highland Lochs, Canyonlands, Fjords), Elyndra (Wildwood, Ley Terraces, Starfall Lakes) and Morvane (Brimstone Rifts, Crater Field, Spire Wastes) each gained three map types, listed per world in setup beside the shared layouts. No world called Nareth exists; Wildwood is the forest/jungle type. Connectivity and terrain fairness are tested; all-matchup balance on these maps is NOT established. 60 of 62 test files and browser gameplay pass; gathering-distance and motion-detail fail exactly as on the previous commit. See [HITCH-FIX-AND-WORLD-MAPS-2026-11-23.md](HITCH-FIX-AND-WORLD-MAPS-2026-11-23.md).

# Reptilian riot-armour infantry - 23 November 2026

Skink Scout, Legionnaire, Venom Rifleman, Shock Guard, Subjugator and Imperial Guard now use a dedicated renderer (src/reptilian-art.js) that runs before the shared humanoid rig. Earlier reptilian tactical-gear edits in identity-art.js never reached the screen because the shared rig claimed every reptilian infantry unit first. The new troopers wear black plate armour (ballistic helmet and visor with only the snout exposed, gorget, plate carrier with MOLLE rows and pouches, segmented pauldrons, elbow, knee, forearm, thigh and shin guards, gloves and boots) over grey-green fatigues, plus a darker grey-green cape slit for the tail. Team colour appears only on shoulder flashes, a helmet stripe and the riot-shield band. Unit kits: venom-canister rifle; heavy machine gun with ammunition can and belt (Shock Guard); tactical blade and transparent riot shield (Legionnaire); carbine, riot shield, radio and rank chevrons (Imperial Guard); neural rod, chest emitter and helmet antennas (Subjugator); light rig, short cape and javelin quiver (Skink Scout). Stats, abilities and projectiles are unchanged. Laborer and the Thrall units still use the shared rig. Pre-existing test failures, unchanged by this work: motion-detail (attack-pose muzzle anchor 29.47 vs 28) and player-color-browser (29 aircraft, carrier and beast direction entries).

# Frame hitch investigation round two - 23 November 2026

Three measured causes fixed: sprite worker jobs were structured-cloning the whole faction object per job (postMessage now 0.04ms average), vision re-cloned every tree and building several times a second, and target search scanned every combat entity for every unit (now a spatial index). Frame p99 fell from 133ms to 84ms. The reported two-second beat was still NOT reproduced and remaining peaks are render-side. See [ART-REALISM-2026-11-22.md](ART-REALISM-2026-11-22.md).

# Bird bombers, machine tentacles and tentacle-walking machines - 23 November 2026

The bomber variants, which use a separate renderer, now share the feathered bird build. Machines gained radiating nests of segmented tentacles, their warships traded rounded stern pods for a faceted citadel, and Pulse Sentry, Siege Crawler and Command Relay walk on tentacle legs while the Juggernaut keeps its tracks. The art review page gained a Trees & scenery section.

# Workers, flyers, feathers, scales, symbiote direction, queue and performance - 23 November 2026

Workers carry forged picks, scouts carry ranger kits, the shared great-bird carrier and the four industrial aircraft were rebuilt as distinct machines, and birds, dragons and reptiles are now clad in individual feathers and scales. Symbiotes moved from wet vascular tissue to root bark, mycelium and mould. Production queues hold fifteen and shift-click queues or buys five. Two simulation hot spots were fixed, but the reported two-second freeze was NOT reproduced in the harness and remains unverified. See [ART-REALISM-2026-11-22.md](ART-REALISM-2026-11-22.md).

# Unit, building and scenery realism pass - 22 November 2026

Four-legged creatures, lycans, the gargoyle and harpies were rebuilt for connected anatomy and surface density; every civilization now has its own naval hull form and prow ornament. Buildings gained stepped footings, projecting eaves and wall courses through the shared helpers. Trees gained per-leaf lighting, graded canopies, drifted snow and denser conifers. Workers, scouts and most flyers were NOT revisited. See [ART-REALISM-2026-11-22.md](ART-REALISM-2026-11-22.md) for scope, limits and verification.

# Bomber weapons and AI recovery repairs - 22 November 2026

All twelve bomber equivalents now drop explosive bombs; the human unit is named Bomber. All 61 test files and both browser checks passed. AI counter selection, squad coordination, discovered chokepoints and reserve-spending deadlocks were repaired. The 5-10% adjacent difficulty win-rate target is still NOT achieved. See [AI-REPAIR-2026-11-22.md](AI-REPAIR-2026-11-22.md) for measured evidence and limits.

# Dreadhollow horror environment - 22 November 2026

Morvane now offers Hell, Moon and Dreadhollow. Dreadhollow uses blood-dark water, ashen soil and haunted hollow trees. See [DREADHOLLOW-ENVIRONMENT.md](DREADHOLLOW-ENVIRONMENT.md) for scope and verification.

# Elyndra-exclusive environments - 22 November 2026

Aetherland, Osland and Starfall are available under Elyndra. Kareth climates have been removed from that world. See [ELYNDRA-ENVIRONMENTS.md](ELYNDRA-ENVIRONMENTS.md) for palettes, compatibility and validation.

# Model, anatomy and symbiote root revision - 22 November 2026

The live art review and game now share model sources. Humanoid anatomy, distinct architecture/materials and connected symbiote root growth are documented in [MODEL-REVISION-2026-11-22.md](MODEL-REVISION-2026-11-22.md), including test evidence and limitations. This does not mark reference-quality artwork or the AI difficulty ladder complete.

# Operational decision improvements - 15 November 2026

- **The 5-10% adjacent difficulty target is still not achieved.** Do not describe the ladder as finished. Full-match screens and combat fixtures are recorded separately in AI-LADDER-CALIBRATION.md.
- Expert and above prefer nearby reserves when responding to raids, value threatened headquarters/extraction/workers, and subtract only actually detached troops from an assault's casualty baseline. Repeated defensive reviews no longer repeatedly erase that baseline.
- Expert and above reject unsupported pursuits that would enter observed fortification fire. In-range shots and favorable supported attacks remain available. Temporary holds preserve and resume an advance when the contact leaves; save/load retains that state.
- Master and above periodically reassess newly fortified objectives and can redirect the same force toward a reachable, sufficiently valuable and lightly defended alternative. Review intervals, distance limits and an advantage threshold reduce target oscillation.
- The new pursuit calculation does not inspect enemy private vision, detectors or research; hidden buildings cannot become alternative targets. Relaxed retains its original profile and recorded gameplay checkpoints. Prices, rates, unit statistics and civilization rosters are unchanged.
- An initially broad pursuit rule was rejected after it made other tiers hesitant. An isolated Apocalypse combat score of 20/24 belonged to that rejected candidate and is **not** a result for the final implementation.
- All 62 tactical suggestions are mapped in AI-TACTICS-COVERAGE.md, including partial behaviors and unimplemented systems. No illustrations or artwork changed.

# Tactical coordination and economic planning - 15 November 2026

- **The difficulty ladder is not calibrated to the requested 5-10% lower-neighbor win rate.** Completed full-match screens still contain tier reversals and island/labyrinth timeouts. Tactical fixtures are diagnostics, not substitutes for complete matches. See AI-LADDER-CALIBRATION.md and its source-fingerprinted reports.
- Relaxed remains the fixed original profile and complete recorded gameplay checkpoints. No gathering, production, construction, price, combat or fog bonuses were added. All twelve civilizations and the existing economy remain intact.
- Stronger controllers exploit vulnerable observed construction, coordinate reinforcements, draw attackers into tower support, protect artillery, raid exposed workers and use faster bait units for mined ambushes. Towers are ranked by known chokepoints, approach direction and resource protection. Master and above place approach mines along known routes around bends; ordinary walls preserve escape lanes. Purchases and worker construction use normal rules.
- Nightmare and Apocalypse assign ready weapons before reloading allies. Evasive spacing and splash escapes must fit the actual weapon cooldown and projectile travel window. A twelve-civilization diagnostic improved Nightmare/Master from 11 to 13 higher-tier wins out of 24 after ready-first coordination; this is still far below the competitive target. Rejected target-scoring and broad-spending experiments were removed.
- Counter production accounts for observed armor and marginal coverage from existing and queued units. Upper-tier housing can fund the next production wave using cash and real accessible supplies while preserving sufficient total capital for drilling. Decision-local composition caching avoids repeated scoring without changing prices or rates.
- Island recovery physically rescues workers and banks cargo; landing searches consider inland deposits, reachable beaches and connected waterways. Remote collection and renewable Ore take priority over speculative purchases. Protected income crews retain military escorts during raids. All twelve civilizations can bombard charted coastal targets with their existing weapons.
- Simulation (41), legacy gameplay (11), strategy (17), difficulty (9), advanced tactics (14), sustainability (15 plus guarded-supply check), battle planning (6), opening/delivery (7), operational recovery, shore recovery, coastal operations, bootstrap ferry and island logistics checks pass. The final Relaxed replay matches the original profile and three full checkpoint scenarios.
- Earlier in this pass, foreground cliff masking was extended to buildings/resources with translucent covered portions and correct zoom bounds. Full browser/offline gameplay, ten graphics checks and focused cliff visibility/selection/fog checks passed. No illustrations, sprites or artwork assets changed.

# Varied AI screening and recovery follow-up - 15 November 2026

- Difficulty testing now varies resource abundance, balanced/random/contested placement, starting deposits, factions and maps. Adjacent tiers use side-swapped duels; random nonadjacent stress games also vary two-to-four player counts. These changes are to the testing schedule, not the user's selected game setup.
- Spending forecasts now exclude currently observed or recently observed enemy-controlled deposits. Hidden enemy movement cannot alter these forecasts.
- Added paid multi-mine expansion/staffing, physical worker Ore ferrying before an island outpost is affordable, feasible upgrade savings, observed-air counter construction, safe construction away from a raided headquarters, and protected siege positioning.
- Fixed a real four-player formation movement crash at the map edge; invalid paths no longer crash or reveal a wrapped fog cell. Required simulation/legacy regressions, the fixed Relaxed replay, focused economic/tactical checks and browser/offline gameplay pass.
- The requested 5–10% lower-neighbor win rate is NOT established. Current varied tests still expose tier inversions and unresolved games. No bonuses or scripted outcomes were added, and Relaxed was not weakened. See AI-LADDER-CALIBRATION.md for reproduction and limits.
- No illustrations or artwork changed.

# Fixed Relaxed baseline and AI economic recovery - 15 November 2026

- Relaxed (second easiest) is the preserved baseline from 08ecc42. Gentle is a forgiving learning setting. Easy through Apocalypse receive progressively broader/faster planning and paid workforce/army goals; no resource, training, combat or fog bonuses were introduced.
- Shared emergency recovery also covers Gentle and Relaxed while keeping their tuning unchanged. Economic recovery now budgets a real trading fallback for missing drilling prerequisites, resumes interrupted merchants, retries stalled work and avoids sealing known corridors with new foundations. A population-blocked transport no longer prevents housing or drilling. Failed affordable actions yield to other useful actions instead of monopolizing the planner.
- A captured Machine island AI stuck on an unaffordable-by-population transport recovered using ordinary research and construction: it unlocked deep extraction and earned another 918 Ore over 400 simulated seconds. See ai-stalled-save-recovery.json.
- Three allied Apocalypse economies passed the 1,200-second Small Islands depletion test: all researched drilling and continued extracting Ore after their surface supplies were exhausted. This scenario continues after victory over a passive player to inspect economic survival; it does not certify competitive strength. See ai-economy-endurance.json.
- Validation: 41 simulation, 11 legacy, 17 strategy, 14 advanced-tactics, 15 sustainability and 9 difficulty regression groups pass. Focused recovery checks cover all twelve civilizations, real trade income, stalled orders, save restoration, population deadlocks and private corridor planning. Naval trade, worker transport, fair prices/fog and the original Relaxed gameplay checkpoints (excluding new recovery-monitor bookkeeping) also pass.
- Competitive calibration is not complete. The requested lower-neighbor win rate of 5–10% has not been established across the eight relevant pairs. Current mixed-map screening records actual wins and unresolved matches, including failures; it does not manufacture outcomes. Details: AI-LADDER-CALIBRATION.md.
- No illustrations, artwork, terrain, campaign or interface files changed in this pass. Refresh the game to load the AI fixes. Existing saves receive no free replacement resources.

# AI economic survival and terrain-matched ramps - 12 November 2026

- Full four-resource budgets protect the remaining drilling prerequisite chain and mine cost. Committed mines stay funded after new resource discoveries; optional naval, market and defense purchases cannot consume that reserve. Known supplies require charted routes. No AI gathering, cost, combat or fog bonuses were added.
- Island worker voyages preserve boarding orders, prioritize supply recovery, reserve collection facilities and retry outposts. Workers and deep-mining haulers use reachable drop-off buildings. Repeated resource path checks are cached.
- Veteran and above can build paid mines and short wall flanks beside towers. Master and above can bait visible patrols toward prepared defenses and counterattack. Wall orientation stays fixed to preserve the passage. These tactics are conditional, not a guarantee against a human opponent.
- Ramps now use the adjoining ground material and vegetation, retaining slope shading and cliff crowns. Six environments were visually checked. Campaign illustrations are unchanged.
- Validation: 41 simulation, 11 legacy, 17 strategy, 14 advanced-tactics and 15 sustainability/defense regression groups pass, plus fair-island rates/fog, physical worker expansion, naval trade and browser/offline gameplay. The three-Apocalypse small-islands scenario sustained paid ore extraction through 1,200 simulated seconds; it continues after victory over a passive player to measure late economy. This is not a competitive all-faction balance claim.
- Details and limitations: AI-ECONOMIC-SURVIVAL.md, ai-economy-endurance.json and ramp-material-review.png. Refresh the game; start a new match to evaluate budgeting from the opening. Previously exhausted saves receive no free resources.

# Cargo ships, bombers and nonblocking terrain - 12 November 2026

- Added code-authored cargo decks and loading equipment for all twelve merchant ships, replacing weapon mounts. Added twelve dedicated bomber silhouettes with visible payloads and release animations. Campaign illustrations are unchanged.
- Camera movement no longer waits for terrain texture jobs. Exact-position ground geometry appears immediately, then receives detailed textures. Visible terrain is protected from eviction and the cache expands for the zoomed-out viewport and its surrounding chunks. Off-screen entities are culled before sorting; cliff projection work is cached.
- Actual minimap-click jumps at maximum zoom-out are covered by tests/terrain-pan-browser.cjs. Timing and coverage results are in docs/terrain-pan-validation.json. Detailed textures can still arrive progressively after a distant jump; this is not a guarantee of 60 FPS on every computer.
- The 24 merchant/bomber models pass eight-direction bounds checks, uniqueness and bomb-release animation checks. See docs/merchant-bomber-review.png. Simulation, legacy, trading and bomber gameplay checks pass.

# Gameplay and terrain update - 12 November 2026

See GAMEPLAY-TERRAIN-LOGISTICS.md and gameplay-current-regressions.json for the current gameplay changes, checks and limitations. New map generation requires a new match. Illustrations were left untouched in this pass.

# Campaign release — 11 November 2026

This release supersedes the older campaign/media work-in-progress notes below. The user resumed illustrations and campaign work. Skirmish AI balance work remains separate; previous AI tournament hashes describe commit 0bf3528, not this campaign revision.

- All 25 missions have context briefings and staged orders. Deployment shows only current objectives; discoveries and reversals are revealed in play. Mission 1 has four stages, a damage-triggered Emperor tail-shedding escape, and a subsequent adult containment assignment. The first illustrated scene follows that battle. Its latest command-only completion took 552 simulated seconds.
- Campaigns include current air transports, markets, deep extraction and three working harbors with paid warships and hostile blockade vessels. Ashbridge evacuation and the shelter defense have adjusted attack windows.
- All 50 watercolor/colored-pencil story paintings are installed. Fourteen missing paintings were made with built-in image_gen; gameplay art remains code-authored. See CAMPAIGN-ILLUSTRATION-PROMPTS.md.
- Added 21 pauses to the three supplied recordings, remapped subtitles/picture cues and fixed HTTP audio seeking with byte-range responses. Originals are retained. Speech-window correlations exceed 0.999. Narration exists for 48/50 passages; Scene 4's last two passages remain illustrated text because the supplied recording ends early.
- All 25 Standard command-only playthroughs and route audits pass. These establish mechanical feasibility, not average-player balance certification. Campaign/browser, gameplay/offline, all 50 paintings/48 narration cues, 41 simulation and 11 legacy checks pass. Focused Emperor/save/harbor/media tests pass. Reports are in this directory.
- Replay/restart a mission to use revised objectives. Existing checkpoints preserve their saved objective set. The children remain story-only; Thread's final fate remains uncertain.

# Fair AI decisions and GitHub checkpoint � 10 November 2026

This checkpoint supersedes earlier AI balance reports below. Campaign illustrations remain paused.

- Standard's decision profile is preserved, and a complete five-minute simulation is byte-for-byte identical to the pre-change capture. All ten levels use normal player rates, prices, starting resources, combat statistics and private fog.
- Improved reinforcement and technology budgeting, counter selection, paid factory/worker planning, committed-shot accounting, artillery spacing, retreat decisions, air/naval target priorities, windup preservation, observed-fleet composition and feasible splash evasion. Easier opponents make fewer coordinated combat decisions. No campaign illustration was generated.
- All 29 regression files pass, including 14 focused advanced-AI decision groups. Browser gameplay, named difficulty choices, save/load, twelve faction renderers and offline launch pass.
- Release evidence: 31 normal-rule AI matches, with 25 higher-level wins, 5 lower-level wins and 1 time limit. The main adjacent ladder is 15/18 higher-level wins; the default-resource holdout is 2/4; wider gaps are 4/4; competitive maritime play is 3/4; one 200-tile Primate large-island game also passes. All reports have unchanged source hashes matching the release.
- Every adjacent level won at least once in the main ladder. Close tiers still trade wins, and broad competitive balance remains unfinished. No claim of human-unbeatable AI, guaranteed ordering on every map, or all-faction naval balance is made. See AI-STRATEGY.md and ai-difficulty-validation.json.

# World environments — 10 November 2026

- Added a world-specific Environment selector. Morvane offers Hell and Moon; Kareth/Elyndra offer Varied climates, Temperate, Desert and Arctic. The environment is independent of all nine layouts and seven sizes and is stored with saves.
- Authored original red stalagmite clusters, gray rock pillars, desert palms/acacias and detailed snow pines with the existing mesh renderer. Scenery remains the tree entity: same collision, no resource yield, and clearing only after valid paid construction. No campaign illustrations were generated.
- Terrain materials, shores, cliff faces, minimaps and campaign briefing maps now use environment colors. Varied climates blend across shared tile corners; Moon terrain/scenery are achromatic. Units and deposits retain their readable identity colors.
- Verification: 122 environment cases preserve map/navigation/resource/RNG data across every layout, plus paid clearing and save restoration. Browser checks cover ten environment/world combinations, exact main-thread/background terrain parity, every scenery variant without clipping, UI choice switching, Moon island play/save/load and offline Hell. Final palette optimization and all three campaign briefing worlds received a separate passing browser check.
- Simulation (41), legacy gameplay (11), building placement (10), regular browser gameplay, and 500-map loading/panning regressions passed. The bounded 500-map check loaded in 23.3 seconds and prepared a distant pan in 2.7 seconds; this is loading evidence, not a steady-frame-rate claim. Existing AI competitive balance and campaign work listed below remain unfinished.
- See ENVIRONMENTS.md, environment-validation.json, environments-review.png and moon-gameplay-review.png. The user's active browser match was not reset.

# Current counter audit, trade artwork and island logistics — 10 November 2026

This checkpoint supersedes older counter, trade-renderer and AI-test summaries below. Campaign illustrations remain paused.

- Reviewed counters across all twelve civilizations: 237 unit definitions, 120 functional weapon bonuses, and targeting restrictions for all 196 armed definitions. Rams are dedicated building breakers; artillery damages clustered infantry at range and has a real minimum firing distance; secondary splash uses each victim's own defenses. Naval roles have separate counters. Tooltips and art-review help derive from the actual combat rules. See UNIT-COUNTERS.md and unit-counter-audit.json.
- Replaced the shared market and merchant art with twelve original market designs and twelve original merchant models. Architecture, species, anatomy, cargo, transport form and materials differ, beyond player colors. All 576 merchant walking poses are unclipped and retain ownership markings; all twelve match background rendering and work offline. See TRADE-ART.md and trade-civilizations-review.png.
- Updated art-review.html to the full live asset set, with markets/merchants, naval, air, walls/gates, construction, ruins, ownership, animations and projectile filters. Detailed previews show the model at a useful scale; battlefield mode preserves world scale. The page leaves saves untouched.
- Standard's decision-profile values remain preserved. All difficulty production/economy rates remain equal to the player's. Naval routing no longer consults hidden actual terrain/obstacles. Paid prerequisite planning, shoreline scouting, inland reconnaissance landings, beach clearance and distance-based transport timeouts address inactive island armies.
- All twelve Standard factions completed the 100-tile small-island logistics matrix against passive opponents. Every faction completed actual paid naval landings before victory. A 200-tile Primate large-island check won after multiple physical naval landings. These are bounded logistics tests, not competitive balance certification.
- The final corrected-combat adjacent-level calibration completed 18 side-swapped Human games: 13 higher-level wins, 3 lower-level wins and 2 time limits. Apocalypse beat Nightmare twice in that seed; Expert and other inversions remain. The requested consistently ordered difficulty ladder and broad competitive maritime balance are still unfinished. Report: ai-counter-corrected-fair-ladder.json.
- Verification: all 27 simulation regression files passed, with eight dedicated counter groups. Browser checks cover actual counter tooltips, the full art-review page, new trade models, background/offline parity, gathering/building/training, controls and save/load. No active user match was reset.

# Current gameplay, audio, gates and ruins � 10 November 2026

This section and GAMEPLAY-PROMPT-CHECKLIST.md supersede the older checkpoints below. Campaign illustrations are paused. No illustration was generated during this pass.

- All twelve civilizations have material-matched building wreckage instead of triangle markers. Ruins are passable ground detail beneath units and new buildings; detailed rubble rasterization runs off-thread during HTTP play. Offline launch retains the same authored mesh. Review images: faction-ruins-review.png and gate-and-ruins-in-game.png.
- Walls can occupy the last dry shoreline tile and all four outermost map edges. Terminal artwork reaches the boundary. Drag extensions snap to owned walls and skip duplicate paid sections. Ordinary buildings no longer reserve an extra empty border tile.
- Select the center of three completed straight wall sections and click Convert to gate. Conversion needs no worker or extra payment, keeps all existing damage and changes exactly those three sections. Friendly/allied ground units pass; enemies remain blocked. Conversion invalidates stale paths. Straight/diagonal gates, ownership, save/load and blocked boundary bypasses are tested.
- Installed the approved neural voice bank for 237 unit types, with six category variants, group acknowledgment control, annoyed replies and five separate Symbiote layers. Music is clearer by default; attacks trigger priority spoken alerts. Live/offline playback and all 9,612 referenced files are verified. The old 78.6 MB WAV bank was removed. Details and sources: UNIT-VOICES.md.
- Primate aviary, condor carrier and condor spear rider now have distinct architecture/silhouettes. Reviewed in primate-flight-review.png with eight facings and release poses checked.
- Difficulty bonuses are removed. Every AI gathers, carries, builds, trains, researches and extracts at normal player rates, including restored saves. Broader strategic/economy/logistics changes are installed, but the requested difficulty strength ladder remains unfinished: the latest fair Apocalypse/Nightmare side-swapped calibration was one win each. No claim of unbeatable AI or completed all-matchup balance is made.
- Validation: all 24 simulation regression files passed, including required simulation and legacy suites. Browser gameplay checks cover gathering, construction, training, controls, saves and direct offline launch; additional browser checks cover gate conversion without workers, all twelve ruins, faction wall controls, background pixel parity and live/offline audio. Further AI tournaments and campaign completion remain separate open work.

Latest 700-map performance sample: 30 seconds of normal gathering and AI activity, median frame interval 16.7 ms, 95th percentile 48.9 ms, maximum 100.5 ms. A blocked-goal route took 3.53 ms and visited fewer than 100 cells. This remains a bounded local measurement, with visible frame-time spikes at this size; it does not support a claim of steady 60 FPS or elimination of every hitch. New rubble meshes are rendered in background workers and the resulting pixels match synchronous artwork. Report: performance-walls-ruins-final.json.

# Connected faction walls and recurring-pause fixes — 10 November 2026

- All twelve civilizations have dedicated code-authored wall architecture. Humans use reinforced concrete and armor panels; Reptilians use scaled imperial ramparts; Machines use dark alloy ribs and conduits; Insects use resin chambers; Primates use tied timber stakes; Wizards use rune stone and crystal terminals; Elders use carved roots and ivory stone; Mythological Peoples use marble pilasters; Dragons use basalt and horns; Night Kingdom uses gothic recesses and iron points; Infernal Empire uses fractured obsidian; Symbiotes use layered tissue, fibers and violet nodes. These reuse the game's pixel mesh renderer, without generated bitmap artwork.
- Wall spans join their actual neighboring positions, including diagonals, corners, ends and junctions. New dragged lines project their segments onto the drag direction rather than inserting extra square staircase blocks. Old saves retain their existing paid segment positions and gain the connected faction artwork. No enemy wall is joined to the player's wall. A reversible player-color band preserves friendly/enemy identification without a large flag on every segment. Rendering uses the visible/remembered object list so unseen wall changes do not leak through fog.
- Delete / demolish appears only under the collapsed **Manage selection** disclosure at the bottom of Orders. It is absent from Build, Train and Tech. Changing the selection closes the disclosure. The existing Delete shortcut remains available.
- Reproduced severe large-map route-search stalls when destinations were blocked. Routing now stops at the nearest navigable ring, reuses stamped search buffers and caches routes by the owning player's actual navigation knowledge. Repeated entity lookups and building/unit scans use indexes, and vision updates visit visible cells instead of sweeping the entire map. Scenery visibility is reused until fog or objects change. No AI reaction or game speed was reduced.
- Uncached unit poses use the same mesh code in background workers during HTTP play. Matching idle facings are prepared before play, and projectile release poses retain their exact muzzle coordinates. The full-canvas cache is limited to 160 entries, with a separate 64 MiB archive of tightly bounded original pixels; restoring an evicted frame no longer reconstructs its mesh. Ownership colors and launch metadata survive restoration. Direct file launch retains a synchronous compatibility fallback. All four tree and sixteen resource variants are prepared during loading to avoid first-sighting drawing stalls.
- Validation covers 41 simulation checks, 11 legacy gameplay checks, four connected-wall groups, 12 expansion-system groups, 13 combat groups, three building-passage groups, 16 AI strategy checks, seven AI difficulty groups, eight save-codec groups, seven map-layout groups, ten graphics groups, nine campaign-definition groups and 18 campaign-runtime groups. Browser checks cover actual gathering/building/training, save/load, offline launch, combat clicks, protected demolition placement, 108 faction wall/connection combinations and 1,344 working/walking poses. Background-worker pixels, ownership colors, muzzle metadata and archive restoration match the synchronous renderer across five anatomical families.
- Older combat tests measured raw attack damage against buildings; their sustained-fire assertions now count actual weapon releases and confirm damage, accounting for the already-added building armor. The browser attack check allows eight seconds for movement and sustained fire against the armored headquarters. Minefield foundations are explicitly tested as traversable, alongside solid buildings remaining blocked.
- Review images: `civilization-walls-review.png`, `connected-walls-review.png`, `safe-demolition-review.png`. The final 30-second 700-map timing sample had a 16.8 ms 95th-percentile frame interval, a 34.2 ms maximum, and no browser long tasks over 50 ms. Timing details are recorded in `PERFORMANCE-FOLLOWUP.md`. These are bounded local checks, not a claim that every map size and full-army battle has constant frame time. The existing user's match was not reset or reloaded.

# Current campaign implementation — 10 November 2026

This section supersedes the historical pre-implementation campaign audit below. The campaign now exists in the game; it is no longer only a mission outline. Final media installation, cue verification, and the final command-only completion run remain in progress at this documentation checkpoint.

- Implemented 25 authored operations across four acts, covering all twelve player civilizations. Mission maps have protected routes, faction-specific starting armies, finite physical resource clusters, objectives, finite enemy waves, scripted events, and defined victory/defeat rules. Skirmish keeps its separate setup, rules and saves.
- Campaign runtime supports paid construction and production, real resource deliveries, contested capture/activation, defense, protected structures, target destruction, sequential stages, civilian evacuation and military withdrawal. Convoys move physically and missed enemy convoys repeat; escaping vehicles do not falsely count as kills. Stage clocks and one-shot events survive saves.
- Campaign interface provides New/Continue, unlocked mission selection, actual-map briefings, objective markers and camera navigation, results, stage checkpoints, retry, next mission, separate local and portable saves, settings, and a cinematic gallery. The cinematic player provides five illustrated passages, transcript/subtitles, audio-clock synchronization for verified cues, pause, seek, replay, skip, and editable timing mappings. Missing media never blocks progression.
- Canon follows the latest user clarifications: Mission 1 comes before Scene 1; the Emperor sheds his tail to escape that battle; cleanup crews contain the foreign fungus as a biohazard. The campaign covers approximately eighteen months. Tarin, Kesh and Rook are story-only characters, and Thread's survival after the network falls silent remains uncertain.
- Completed data checks: eight campaign definition groups and 25 physical route audits passed. The latter uses actual water/cliff/foundation traversal to every objective interaction ring, convoy destination and resource district, checks worker connectivity, and verifies immediately visible accessible starting Ore. Reports: campaign-route-audit.json.
- Actual command-only playthroughs use normal movement, combat, gathering, paid queues and construction, with no teleports, injected damage, free resource grants or forced objective completion. The final all-mission run is still underway; campaign-command-playtest.json is the result record. Earlier runs exposed and corrected attack waves arriving after victory, mismatched structure types, civilian release timing, blocked scripted destinations, and invisible starting Ore. Do not treat preliminary successes or UI outcome fixtures as final balance certification.
- Media status: all ten approved scene transcripts and playback entries are integrated. Painting installation and real-recording cue alignment are being completed. The supplied first recording ends during Scene 4; the final two passages have text but no supplied matching narration. No synthesized voice or invented replacement dialogue has been inserted. Exact final image/audio coverage must be taken from campaign-story.js after the media pass.

The sections below retain prior development checkpoints. Their dates and narrower claims should not override this current campaign status.

# Build 0.1 — First Contact

## What exists and is playable

The new project lives entirely in D:\TheFracture. Frontier Command remains separate. A match can be played directly from index.html without a server or Internet connection.

- Twelve selectable civilizations; 152 roster definitions; 175 building definitions including resource extraction structures.
- Two-player skirmish, three/four-player free-for-all, two-versus-two teams and AI-versus-AI observation.
- Three world palettes, seeded terrain with elevation, water, mineral districts, base clearings and meandering land connections; four map sizes (96, 144, 192 and 500 tiles per side).
- Five starting workers, 20 starting population capacity, housing, maximum 200 per faction.
- Four finite resources. Physical gathering/delivery, Oil extraction prerequisite, paid construction, queues, recruitment, research and extensions.
- Three weapon and armor research levels, economy research, branch unlocks, production-building training/range/endurance research. No Ages.
- Physical, mutually exclusive building extensions only for Humans, Reptilians and Machines.
- Captives and Biomass for the two designated factions, with eligibility checks excluding machines, mechanical vehicles, friendly kills, buildings and reconstructed units. No salvage resources.
- A* pathfinding, local collision, gentle civilian traffic, contextual orders, repair, Hold, attack-move, patrol, right-drag facing, layered line/column/wedge/circle formations, control groups, queues, rally points and minimap.
- Private fog/exploration/navigation knowledge. Hidden changes do not instantly update a player's map. Lost enemies are pursued to their last seen location.
- Ranged wind-up and traveling projectiles, melee, splash, damage bonuses, armor, height-based range/damage advantages, air/ground target rules, concealment and detection.
- Aircraft return and refuel; the endurance research lengthens sorties. In this foundation, headquarters are also an emergency landing/refueling location.
- Role-level abilities: reconnaissance, repair, support healing, armored bracing and focused fire. Paid local Machine repair and local Symbiote regeneration.
- AI gathers and spends resources under the same rules. It recruits workers, builds production and housing, scouts, researches, fields counters, assembles groups, can flank, defends and retreats after unfavorable engagements. No free economic bonuses.
- Elimination of hostile headquarters and military production ends the match; after-action summary; local save/load and portable save export/import.

## Artwork: deliberately not presented as finished

Buildings now use the same original pixel-rendering pipeline as units in the battlefield, setup preview and command icons. The supplied Human atlas and civilization sheets are retained as references, not mixed into the live renderer.

The earlier Human unit atlas was inspected and rejected as a final directional animation source: many cells visibly repeat the same facing. Civilization reference posters also contain inconsistent directional labels and baked backgrounds. They are reference sheets, not automatically usable animation sets.

All buildings, units, terrain, trees, resources and effects currently use original code-generated artwork. Units have eight geometric views and action poses, with 4–6 discrete steps for applicable actions. Idle, movement and action frames use the same model/clothing. The renderer now uses sharp nearest-neighbor sampling. No Frontier Command artwork is imported.

This is **not yet final StarCraft/Red Alert-quality artwork**. Many unit classes still share structural templates. Some anatomy, equipment, death poses and all-direction action silhouettes need hand-reviewed replacement. Unique names and roster availability do not imply that every unit has finished bespoke art or mechanics.

## Important remaining work

1. Replace prototype unit/building art in coherent faction batches, beginning with the Human infantry and vehicle roster. Validate every front/back/side direction, foot anchor, scale and weapon release frame before integration. Expand environment materials and architecture to the reference quality.
2. Implement bespoke faction mechanics beyond the working foundation: detailed magical schools and spells, IFV passengers, domination abilities, caste evolution, dragon maturation, full connected biological/automation networks, richer healing/support and elite abilities. Currently many named units are role-stat prototypes.
3. Expand the AI to use every specialist building/extension combination, stronger terrain reasoning, deliberate scouting routes, reserves and adaptive build orders. Current difficulty presets and formation staging are a baseline, not a claim of expert military AI. It does not yet feint or build field traps.
4. Balance all matchups and longer games, verify sustainable expansion on many seeds, and tune resource rates/rarity. The opening-match matrix exercises all civilizations; it does not certify all 66 pairwise matchups or late-game balance.
5. Add meaningful sound effects, UI feedback audio, accessibility options, configurable hotkeys, starting-condition customization and improved lower-resolution layouts.
6. Improve steep-terrain line of sight, exact footprint geometry, formation preview ghosts, command queuing and spatial indexing for very large armies. Current elevation gives combat modifiers but vision occlusion is simplified.
7. Resolved in the November 2026 campaign implementation: the game now has a data-driven scenario/event interface, all 25 mission definitions, serialized campaign state, and separate campaign progression. See the current campaign section above for validation and remaining media work.

Historical scope note: this checkpoint excluded campaign work. The campaign, story scenes, supplied narration playback, and cinematic sequences have since been implemented. Online multiplayer remains outside the current build.

## Validation scope

- 41 simulation/data tests: all twelve roster prerequisites, paid economy and construction, Oil, population reservations, extension gating, projectiles, biological counters, detection, flight return, fog, saves and victory.
- 11 adapted gameplay tests: layered formations at arbitrary angles, protected circles, preserved Hold, hidden obstacle routing, private fog memory, last-seen pursuit, obstacle discovery/rerouting, ordinary worker traffic, cancellation refunds, saved groups and AI withdrawal.
- Real Chrome interaction test: right-click gather, mouse placement, construction, recruitment, control-group recall, right-drag facing, Hold, save/load, eight distinct render directions, all twelve faction renderers, and direct offline file launch.
- Eighteen four-minute AI opening matches, six civilization pairings at each of Easy/Normal/Hard. Detailed results are in ai-test-results.json. These verify functioning economies and military production, not balance or guaranteed match completion.

Recommended next milestone: finish one faction's full artwork and specialized combat behavior, then extend the validated pipeline to the remaining eleven.

A 200-combatant simulation benchmark measured about 8.6 ms mean and 21.5 ms 95th-percentile simulation steps on this computer (rendering excluded). Peak step was 75 ms. Large battles can therefore have frame spikes; 60 FPS at maximum population is not promised. See performance.json.

Final long-run check: a Normal Human-versus-Reptilian AI match (48×48, seed 42) completed after 508 simulated seconds with a Human victory. Both sides gathered and spent resources; the winning side completed six researches. This demonstrates a complete match, not faction balance. See full-match-results.json.

## Visual and interaction pass — 8 November 2026

- Replaced overlapping translucent fog tiles with a single composited mask. Uniform explored terrain has uniform fog opacity; unknown terrain remains opaque. Only fog edges are feathered. Cache invalidation follows visibility updates.
- Unified building/unit materials and lighting. Industrial structures have panel seams, vents, loading bays, communications equipment and landing pads. Insect structures now have purpose-specific silhouettes and shaded pixel chitin on irregular earth bases.
- All 175 building and 152 unit definitions produce different idle sprites within their faction. This is an exact-image regression check, not a claim that all silhouettes are equally readable at every zoom or that bespoke final artwork is complete. Role equipment, anatomy and branch details distinguish shared templates.
- Close gathering positions are chosen inside reachable edge cells. Twelve five-worker scenarios across three seeds and all four resources verify working distance and deliveries.
- Resource click areas follow oil pools versus taller deposits. Completed friendly oil wells accept right-click gathering orders. Missing extraction requirements appear immediately in feedback and in the resource tooltip.
- A crossed-weapons cursor identifies attack orders over visible enemies. Main command buttons keep their DOM identity across refreshes, preventing lost clicks while pressed.
- Every button has an explanation. Building help describes its purpose and actual training/research/unlocks; unit help describes its implemented role. Static menus, formations, orders, research, queue cancellation and disabled buttons also have help. Keyboard focus shows explanations as well as hover.
- `tests/visual-regression.cjs` checks mask opacity, distinct idle sprites, a held click across UI refreshes, oil feedback, enemy cursor/orders, building descriptions and unit help. Review images: `insect-art-review.png`, `fog-and-insects.png`, `button-help.png`.
- Final verification: 41 simulation tests, 11 legacy-gameplay tests, 12 gathering scenarios, browser gameplay/save-load/offline checks, and visual/input/help regressions passed.

## Faction artwork, terrain and weapon pass — 8 November 2026

- All 152 unit definitions now use original code-authored anatomy/equipment and a small software mesh renderer. Per-pixel depth, quantized surface lighting, material grain and 224-pixel sprite buffers replace the flatter overlapping shapes. Battlefield unit scale is unchanged. Eight facings and action poses retain the same appearance and equipment.
- Species profiles are independent from combat-role templates: wolves have muzzles, fur, digitigrade legs and claws; centaurs have four-legged bodies; dragons have tails, snouts, horns and wing membranes; machines use mechanical frames. Vehicles have track wheels, turrets, barrels and aircraft hardpoints. No image-generation tools or imported reference pictures were used as assets.
- Structures have purpose-specific layouts and faction architecture. Homes, training yards, workshops, roosts, towers and laboratories use different outlines. Surface-aligned masonry, wood grain, sheet-metal panels, gables, archways, vents, conduits and biological growth add material detail. These are still procedurally authored sprites; this pass does not claim the finished artistry or fidelity of the supplied commercial-game references.
- Projectile profiles cover bullets, shells, rockets, arrows, crossbow bolts, javelins, stones, potions, firepots, acid/venom, spores, biological spines, spells, energy pulses and flame. Profiles choose flight speed, arc, scale, launch point, colors and impact art. Damage and splash remain the unit's existing combat statistics; a vial does not imply an unimplemented debuff.
- Melee creatures that inherited ranged stat templates now close to melee range instead of firing generic bullets. These include Lycans, Minotaurs, armored drakes, war-beasts, shield infantry and related claw/blade troops. This corrects weapon behavior; full matchup balance remains unverified.
- Attack animation release follows the actual fired flag, including a held bow draw before release. Shell origins use barrel tips; facing offsets follow the displayed eight-way pose. Vehicle wheel animation is attached to wheel geometry.
- Walkable one-level height transitions share a sloped surface. Drops of two or more levels have exposed rock faces and block ground traversal, including diagonal corner cuts and local unit separation. Aircraft can cross. Private pathfinding only knows discovered heights. Twelve generated seeds were checked for connected land routes.
- The separate art-review.html page previews every civilization's buildings and animated units, eight facings, and projectile categories. It does not touch match saves. Review scripts are tests/roster-review.cjs and tests/sprite-review.cjs.
- Targeted graphics.test.cjs checks ten areas: complete weapon assignment, purpose-specific ammunition, actual melee range, origins, walkable slopes, cliff barriers, fog-private routing, movement through a cliff opening, delayed projectile release, and generated connectivity.
- Final verification passed: 41 simulation tests, 11 legacy gameplay tests, 12 close-gathering scenarios, ten weapon/terrain behavior checks, browser gameplay/save-load/offline checks, and the visual/input/help regression. All 152 unit and 175 building idle sprites remain distinct within their civilization. The directional sprite audit sampled 7,296 poses with no clipped edges.
- During final verification the system C: drive reached zero free space. The browser checks now keep their temporary profiles in D:\TheFracture\.test-tmp through tests/browser-runtime.cjs; no unrelated user files were deleted. The final browser check then passed.

## Deeper code-authored art pass — 8 November 2026

- Rebuilt the shared sprite renderer with a directional shadow map, cavity shading, tapered geometry, beveled edges, and separate metal, cloth, skin, fur, chitin, stone, slate, wood, glass and emissive surfaces. All artwork is authored in JavaScript; no image generation or reference images are used as runtime art.
- All twelve civilizations use the new building mesh module. Structures have recessed doors, structural supports, raised roof details, stairs, pipes, vents, and purpose-specific masses. Draconic settlements use caverns and nests; insects use overlapping chitin plates; the Night Kingdom, Mythological Peoples, Elder Races and other factions have different architectural forms. Building buffers are now 480×440, retaining the original logical size, map anchor and footprint. Menu/portrait source crops and preview pages account for the higher resolution.
- Unit work includes shaped torsos and limbs, dimensional armor and weapons, face/hair/headgear detail, continuous dragon and beast anatomy, attached centaur legs with hooves, fuller Lycans, segmented insect bodies, enclosed vehicle tracks and sloped turrets. Existing walking/working/attack poses and eight directions use the same models. Unit world size, hitboxes, gameplay statistics and projectile release rules were not changed.
- Trees now have forked trunks, flared roots and irregular layered crowns; ore and crystals have dimensional forms. Oil remains a low, shallow pool. Original resource/tree image dimensions and map anchors remain unchanged.
- The art-review.html preview offers detailed inspection and normal battlefield-size unit display. docs/art-before-after.png compares four examples using the previous code against this revision. Nature review: docs/nature-depth-review.png. These review images are documentation, not imported gameplay assets.
- Reviewed representative artwork visually and tested all 175 building bounds, all 152 unit/175 building image identities, nature variants, browser controls, saved games and offline launch. Exact-image distinctness is a regression check, not proof that every silhouette is equally readable. This remains procedurally authored art, not a claim of exact visual parity with the supplied commercial references.
- Performance limitation: final representative cold unit generation measured about 23–42 ms median (maximum sample 62 ms for a dragon). Sprites are cached, but first-use poses can still cause frame spikes; a stable frame rate for moving large mixed armies is not claimed. Final snapshot details are in .art-work/final-cold-unit-performance.json.
- Final verification: the 7,296-pose directional audit passed with no clipped edges. Visual regression passed for all unit/building identities and interaction checks; browser gameplay and offline launch passed. The separate preview and projectile drawing also completed without browser errors.

## Silhouette corrections and combat recovery — 8 November 2026

- Added dedicated code-authored renderers for seven specialist units, all twelve Machines units, all thirteen Symbiotes units and fourteen Symbiotes buildings, and all fifteen Primate structures. They are loaded in both the game and the separate art-review page. No generated or imported reference images are gameplay assets.
- Gunship now has a narrow tandem cockpit, tail boom, main/tail rotors, skids and short weapon outriggers. Siege Walker uses two heavy hydraulic legs and an armored casemate. Winged Hunter is a ducted-fan craft with a visible reptilian pilot and mounted venom weapon. Their existing projectile origins, statistics and movement classes are preserved.
- Winged Scout is a light four-wing scout; Flying Stinger is a heavier banded wasp with a curved stinger. Siege Termite has a broad low armored body and forward cannon; Bombardier Caste carries two tall reservoirs and mortar siphons. Machines use dark metal, red optics, tracks, hydraulic legs, thrusters and cable arms in role-specific chassis.
- Primate architecture now separates communal lodge, raised stores, open gathering yard, war circle, hunting range, forge, quarry, powder workshop, siege assembly yard, council terrace, lookout and four extractors. Symbiotes use fused host anatomy, crossing brown-violet strands and luminous nodes, with rooted vascular structures rather than insect templates.
- Fixed a reproduced combat stall: snapped approach positions and a 0.4 arrival tolerance could stop melee troops outside their actual attack range. Attack-specific destinations now lie inside weapon reach; narrow spaces use an inset within a walkable cell and tighter arrival tolerance. Building collision and fog knowledge remain enforced.
- Compatible repeated combat orders preserve a committed wind-up. Explicit Move, Stop or a different attack target can cancel it; Stop then permits automatic reacquisition. Patrol engages visible enemies and resumes its route. Fixed a flanking order whose kind was overwritten by the enemy entity's kind when selecting a worker/support target.
- Verification: 41 simulation checks, 11 legacy gameplay checks, 10 graphics/terrain/weapon checks, and 13 combat regression groups pass. Combat coverage includes 532 roster/building/direction cases, crowded melee, a mixed army, repeated orders, patrol, retargeting and AI flank behavior. Integrated browser gameplay, save/load, eight directions, twelve faction renderers and offline file launch pass. Visual/input regression passes for all roster identities and interactions.
- Dedicated art audits checked 1,432 poses across the changed unit models with no clipped edges or browser errors; 29 revised building definitions passed their bounds checks. Primate icons also passed the current UI crop check. Review images are docs/specialist-redesign-review.png, docs/symbiote-units-review.png, docs/symbiote-buildings-review.png and .art-work/primate-buildings-review.png. These are review artifacts, not runtime art.
- A 200-unit Node-only combat run measured about 9.1 ms mean simulation step and 20 ms p95; browser rendering and cold sprite generation are excluded. Existing first-use rendering spikes remain a known performance limitation.
- Final actual-input browser check also passes: right-clicking an enemy HQ issued attack orders to a twelve-unit mixed Symbiote army and dealt 474 building damage over four simulated seconds. Stop and Patrol buttons worked without browser errors. Screenshot: docs/combat-fix-review.png; repeatable check: tests/browser-combat.cjs.
- The local server stopped during final QA and was restarted hidden on 127.0.0.1:4088. Existing matches were not reloaded or reset; save, refresh, and load applies this revision to an already open match.


## Adaptive AI strategy - 8 November 2026

- Replaced the fixed AI opening/attack routine with dependency-free perception, economy and combat modules: src/ai.js, src/ai-economy.js and src/ai-combat.js. Both local-server and offline script lists load the same modules. Existing saves lazily initialize the new state.
- Private scouting explores frontiers, avoids visible threats and remembers only observed enemy positions for a limited time. Targets are ranked by strategic value, exposed economy, known defenders and known terrain access. Hidden enemy/resource changes do not influence orders.
- Economic planning assigns workers to current demand, respects safe routes, budgets for concrete prerequisites/research/extensions, expands delivery infrastructure and selects counters from each faction's actual roster. It avoids redundant oil wells and foundations that would trap friendly units. Stalled builders can be replaced; a lone scout does not freeze the whole economy.
- Combat uses proportional defense, layered staging, matchup-aware commitment/retreat, fast flanks on known paths, target priorities, incoming-damage accounting, ranged spacing, wounded withdrawal, healer support and grouped reinforcements with a reserve. Repeated orders preserve committed attacks.
- Easy, Normal and Hard differ in decision pace, force commitment, workforce/army goals and tactical options, without resource/combat bonuses or omniscient navigation. Difficulty help text now describes these differences.
- Verification: 16 targeted AI behavior checks, 41 simulation checks, 11 legacy gameplay checks, 13 combat regression groups and the browser gameplay/save/load/offline suite passed. The 18 opening-match checks cover all twelve factions on all three difficulties. The frozen previous AI is retained in tests/fixtures for reproducible comparisons.
- The final side-swapped benchmark on two maps (Humans and Symbiotes) produced four wins for the new AI in four completed matches, with source hashes unchanged during the run. This is a bounded comparative result, not proof of complete cross-faction balance. Details and limitations: docs/AI-STRATEGY.md and docs/ai-benchmark-results.json.
- No current user match was reset or reloaded. Save the match, refresh the game, and load the save to activate this revision in an already-open session.


## Maps, terrain, construction and controls - 8 November 2026

- Four map sizes: 96 x 96, 144 x 144, 192 x 192 and 500 x 500. Natural, Mountain Passes, Steppes and Labyrinth layouts are independent of the three world palettes. Layout generation protects connected routes from incidental resources and trees; labyrinth candidates are checked for winding routes between starts.
- Resource controls: Scarce/Standard/Rich/Abundant, random clusters/balanced territories/contested frontiers, and optional starting deposits. Settings and exact map state survive saves. Resources remain in homogeneous clusters.
- Code-authored grass, earth, rock, sand and shallow/deep water replace plain colors. Terrain/fog caches are bounded to 48 chunks each instead of full-world canvases; the 500-map browser test measured 99.8 MiB of combined chunk canvas pixels, excluding sprites, cached pixel tiles, GPU copies and other state. Texture tiles are cached as pixel arrays and each complete terrain region is rasterized into one pixel buffer, avoiding thousands of tiny canvases and repeated texture transfers. Terrain draws in an offline-compatible background worker.
- Starting terrain, build-menu meshes and initial unit poses are prepared before play; asset work yields to the UI. Nearby terrain is prefetched. Camera destinations switch only when their visible terrain is ready; flat-color placeholders have been removed. A distant uncached jump retains the previous view with a preparing-terrain notice. Large mixed armies may still encounter cold sprite-generation spikes; constant frame rate is not claimed.
- Construction names visible blockers, ignores exhausted/dead deposits, and clears decorative trees after payment/site validation. Building movement collision follows the drawn foundation with a small walking clearance. Tests exercise narrow passages at several placement offsets and solid interiors for all 175 structures.
- Paid building plans can be placed in explored fog using remembered terrain/objects. Plans grant no vision, block no movement, clear no trees and cannot be attacked. Workers check the actual site on arrival. Enemy occupation, new buildings, unsuitable terrain, vanished required deposits or an unreachable site cancel the plan with a single full refund. Unexplored footprint tiles stay prohibited. Manual cancellation of a plan also refunds fully; started foundations retain their 75% refund. Plans and reserved costs survive saves.
- Space centers the current selection. Ctrl/Shift-click adds units. Shift + number merges a saved group into the selection without saving; only Ctrl + number saves groups. Pause is on the Pause key and HUD button.
- Compact version-two saves load legacy version-one saves and retain exact terrain/knowledge. The 500-map browser save measured 880,671 characters. A four-player, 6,500-entity remembered-world stress case measured 1,583,456 characters (about 3.02 MiB UTF-16). This reduces large-map localStorage overflow; unusually large future states can still use file export.
- Design references were reviewed for varied materials, coastlines and readable height transitions: [StarCraft terrain/readability](https://news.blizzard.com/en-us/article/20726732/behind-the-scenes-of-starcraft-remastered), [Lost Temple geography](https://news.blizzard.com/en-gb/article/20930558/map-spotlight-the-lost-temple), and [Age of Empires II terrain presentation](https://www.ageofempires.com/news/visual-look-at-aoe2de/). No external artwork was imported.

- Final checks passed: 41 simulation, 11 legacy gameplay, 16 AI behavior, 13 combat regression groups (532 roster/approach cases), ten graphics/terrain/weapon, ten placement, three building-passage, eleven explored-fog construction, six resource-setting and eight save-codec checks. Map suites passed 25 integration checks and seven layout groups including 93 connectivity cases.
- Final browser checks passed: gameplay/recruitment/construction, selection shortcuts, actual explored-fog placement/refund, tree clearing, all four map sizes, minimap/keyboard/edge movement, zoom limits, cache eviction, uniform fog, 500-map local save/load and offline 500-map launch. A separate 1920-pixel-wide test verifies terrain is complete before play and asserts that unfinished terrain chunks are never painted. The timed sample loaded a cold 500 map in 6.7 seconds with an active loading screen; completed background regions commonly took about 60-250 ms. These are local sample measurements, not hardware-independent guarantees or full-game frame rates.
- Review artifacts: docs/setup-preview.png, docs/terrain-country-review.png, docs/terrain-loading-review.png, docs/terrain-pan-loading-review.png, docs/tree-build-preview.png and docs/explored-fog-building-review.png. Existing user matches were not reset or reloaded. Save, refresh and load applies these changes; new dimensions/layouts/resource settings require a new match.


## Graphics, extensions and motion detail pass - 8 November 2026

- The runtime remains original code-authored isometric art, offline and dependency-free. No generated/imported bitmap assets were added to the game. Review PNGs are captures of the code renderer.
- All 152 unit definitions now render into 336 x 336 source sprites (previously 224 x 224), with the same baseline infantry presentation scale. Selected vehicle scales, selection regions and projectile launch transforms are enlarged together as described below. This is 2.25 times the source pixels, not a numerical claim about artistic quality. Portraits and inspection crops use the new dimensions. A separate 450-frame LRU keeps unit pixel storage near 194 MiB at its maximum; building caches no longer inadvertently evict every unit frame. Actual browser/GPU memory includes other buffers and assets.
- Shared object-space materials now distinguish metal seams and access panels, wood grain, fabric folds, stone block relief, layered slate, fur strands, reptile scales and glass reflections. Human equipment gains fitted webbing, ammunition pouches, distinct heavy packs, optics, helmet rims, gloves and worker tools. Armored infantry gains waist and thigh plates; casters gain layered mantles and garment borders. Elves, furred creatures and dragon membranes have additional modeled detail. Existing faction-specific chassis, anatomy and weapon profiles are retained.
- All twelve architectural styles receive functional and cultural fittings: service cabinets, radiators, conduits and gantries; carved entrance piers; arcane fittings; timber storage and lashings; insect comb and breathing apertures; and symbiote tissue nodes. The shared material pass covers all 175 building definitions, including extractors.
- All 17 physical extensions now have dedicated meshes: medical tanks and cross markings, weapons racks, armor servicing jigs, siege hoists, aircraft work stands, helicopter pads, reptilian shock/control/breeding equipment, and six distinct machine modules. Battlefield connectors meet the extension location, unfinished extensions show progress and scaffolding, and TECH buttons have extension icons. Extensions remain limited to the three factions whose gameplay already supports them.
- Three cached scaffold stages use front/back layers around the actual building, with braced poles, work platforms, guard rails, ladders, joints, hoists and material stacks. Timber, metal and organic materials follow the civilization. Stages share caches by faction and footprint class and are warmed with starting assets. Completed buildings and extensions shed the scaffold.
- Terrain retains the background worker, bounded chunk caches and atomic camera transitions. Surface detail adds clustered grass blades, leaf litter, gravel and small soil fissures; water gains ripples, shallow caustic accents and shoreline foam; cliff walls use irregular fractures and strata. These cosmetic marks do not introduce invisible movement or placement obstacles.
- Walking uses planted stance and lifted return steps for articulated infantry, quadrupeds, insect legs and the reptilian siege walker, with distance-driven timing, coordinated arm swing and weighted upper bodies. Shared pose transforms add restrained body movement across unit renderers. Work cycles use four consistent phases, with a raised tool followed by a strike and recovery. Healing gestures are gentler; hovering idle units continue their animation after movement. Attack release has zero body displacement. Held ranged weapons expose their authored tip as the visual launch point; chassis weapons retain their existing profiles. Movement speed, combat cooldowns and damage are unchanged.
- Art review now includes extension cards, construction-stage selection, building/healing actions and half-speed playback, alongside all eight facings and battlefield-size inspection.
- Verified: 41 simulation checks, 11 legacy gameplay checks, 10 terrain/weapon behavior checks, planted-step/muzzle-anchor checks, the browser gameplay/save/load/offline suite, 7,296 directional pose samples, all 175 structure bounds, and 17 distinct nonblank extension sprites. Separate browser checks cover attached/queued extensions, extension button icons, all twelve scaffold families and stage bounds, and the review controls.
- The updated 500 x 500 loading check passed: initial terrain completes before play, unfinished chunks are never drawn, and distant jumps keep the previous complete view until ready. A local instrumented sample loaded in about 10.5 seconds while other art checks were active. Higher-detail cold meshes still have an up-front cost; this pass does not promise constant frame times for previously unseen mixed armies.
- Review files: docs/units-detail-before.png, docs/units-detail-after.png, docs/extension-bays-review.png, docs/extensions-in-game.png, docs/construction-detail-review.png and docs/terrain-country-review.png. The existing user's game was not reset or reloaded. F5 to save, refresh, then F9 to load applies the update.

### Proportions, uniforms and wizard flight follow-up

- Humanoid proportions use smaller heads/hands, a taller torso profile, fitted shoulder plates and shaped human helmets. Skin/fur identity and unit statistics stay separate from garment colors.
- Named presentation scales enlarge human IFVs by 50%, tanks by 65%, artillery by 60%, and aircraft by 35%. Selected reptilian, machine, primate, dwarven and Night Kingdom heavy chassis also gain size. Selection regions, shadows, health offsets, corpses and projectile origins use the same scale. Battlefield-size art review reflects these scales; detail cards remain normalized for close inspection.
- Held firearm/bow launch coordinates now come from the release sprite's actual weapon tip, covering changed body proportions. Verified against visible weapon pixels in all eight facings for riflemen, heavy gunners and elf archers; scaled infantry/vehicle/aircraft selection passed.
- Wizard hats now use closed crown and brim geometry instead of an edge-on triangle and diagonal line. Broom Rider uses a dedicated seated flying model, bent knees, gripping hand, trailing cape, solid hat and casting hand. No walking leg cycle is used. The additional wizard audit passed 1,664 idle/walk/attack pose samples across all eight facings.
- Curated unit-specific uniforms distinguish humans, vampires, wizards and similar Elder units. Vampire Operative: slate blue; Duelist: wine; Marksman: muted green; Blood Mage: crimson/gold; Ancient Vampire: violet/ivory. Clothing changes do not replace ownership indicators or recolor skin/fur.
- Additional review captures: docs/vehicle-scale-review.png, docs/vehicle-scale-in-game.png, docs/wizard-flight-review.png, docs/unit-uniform-review.png. The prior full 7,296-pose audit passed after proportions/shoulder changes; the subsequent wizard geometry received its separate 1,664-pose audit. Color changes do not change geometry.


## Recovery review and expanded size choices - 8 November 2026

- Reviewed the current on-disk build after interruption, preserving the newer terrain/loading, building-passages, artwork, motion, extensions and AI changes. Fresh checks passed: all source JavaScript parses, 41 simulation checks, 11 legacy checks, three building-passage groups, planted-motion checks, 16 AI checks, ten graphics/weapon checks, eight save-codec checks, and browser gameplay/save/load/offline launch.
- Completed ownership markings for Familiar and Hydra and applied owner coloring explicitly to selected-unit portraits and recruitment icons. Verified 1,216 idle facing/roster cases, 176 additional Familiar/Hydra moving/attacking/fallen poses, selected enemy portrait coloring and the art-review color selector. Terrain loading checks confirmed textured ground, no unfinished chunks drawn and completed distant camera transitions.
- Replaced map choices with Tiny (100 x 100), Small (200 x 200, default), Medium (300 x 300), Large (400 x 400), Huge (500 x 500), Massive (600 x 600) and Colossal (700 x 700). The dropdown shows names only, per the final request. Dimensions remain in the hover explanation. Existing saves keep their original dimensions.
- All 37 updated map integration checks passed, including generation, routes, all three specialized layouts across all seven sizes, physical traversal and save round trips. Browser checks passed all seven sizes, bounded terrain/fog caches, camera movement, zoom, 700-map local save/load and offline 700-map launch. The sampled 700-map save was 1,754,497 characters. These checks do not establish full-match army performance at 700 x 700.
- Final browser menu check confirmed the exact seven name-only labels and numeric values. Corrected the newly inserted size text to UTF-8. Browser gameplay also passed after the changes. The user's current match was not reset or reloaded.


## Ten AI difficulties and cache cleanup - 8 November 2026

- Added name-only difficulty choices: Gentle, Relaxed, Easy, Standard, Challenging, Veteran, Expert, Master, Nightmare, Apocalypse. Normal/Hard saved IDs remain compatible as Standard/Expert. Reaction cadence, economic targets, research priorities, army commitment, flanks, focus fire, splash targeting and reinforcement intervals are driven by the actual chosen profile.
- The final three challenge settings explicitly receive faster collection and production/research: Master 1.35x/1.15x, Nightmare 2x/1.4x, Apocalypse 3.5x/1.8x. These modifiers apply only to AI players; normal costs, finite resource depletion, delivery, prerequisites, population, fog and combat stats remain enforced. The setup tooltip and AI documentation disclose this. No claim of equal-economy superiority is made for the challenge benchmark.
- Added finishing attacks against visibly weakened, poorly guarded targets, protected short ranged reposition orders, and stronger workforce planning without starving the opening army. Apocalypse won four side-swapped benchmark matches against Expert across Humans and Symbiotes. All twelve civilizations passed its economy/army opening checks. This is a bounded AI comparison, not proof that a human cannot win or a complete balance audit.
- Removed only identified game-related caches: D:/TheFracture/.test-tmp, D:/TheFracture/.art-work/retired-test-profiles, and D:/FrontierCommand-deploy-tools/npm-cache, totaling 733,820,822 bytes (about 734 MB) on D:. Runtime assets, source, saves, test scripts, original artwork and review images were retained. Automatic approval review rejected the broader screenshot cleanup; the safer cache-only cleanup succeeded. No C: files were deleted. See cleanup-report.json.
- Final validation passed: seven difficulty regression groups (all ten levels, real gathering/depletion, full production costs, AI-only speed modifiers, scheduler cadence, saves, and small finishing forces), 41 simulation checks, 11 legacy gameplay checks, 16 strategic AI checks, 13 combat groups, all-source syntax checks, browser gameplay/offline launch and the named-difficulty menu/save-load browser check. New test profiles were cleaned again after verification.

## Historical campaign design audit - 8 November 2026 (superseded)

- Read the complete 25-mission campaign brief and reviewed every mission for narrative continuity and average-player fairness. Findings: docs/CAMPAIGN-REVIEW.md. At that review date the campaign was unimplemented. The implementation and validation state above supersedes that historical finding.
- Fresh validation passed: 41 simulation, 11 legacy gameplay, 16 AI strategy, 13 combat groups (532 roster/approach cases), three building-passage checks, and isolated browser gameplay/save-load/offline checks. These are Skirmish foundation checks, not campaign playtests. Runtime code and the original brief were unchanged.


- Symbiote disguise (render-only) for missions 1–24, mission 1 Lycan pack attack with eleven bodies, mission 3 Joss chase and escape: implemented and covered by the scene, runtime and browser tests. The wider audit of other scenes against the "big enough to believe" principle is not finished; only missions 1 and 3 were reworked in this pass. Fewer early Symbiote units in the battle waves was not attempted (the disguise only hides them).
- Soldiers no longer surrender mid-fight (no red→green walk-off); they fight and die. Scripted withdrawals and the end-of-mission walk-off remain.
- Campaign pressure raised: Easy = the old attack sizes (x1, 1.1x later), Standard x1.6 attackers and 20% earlier, Hard x1.9 and 28% earlier. Scripted story ambushes (wave flag fixed) are not scaled. A plain command-only bot still wins all 35 on Standard (some losses) and missions 9 and 15 on Hard; this shows winnable, not how hard a person finds it.

- AI attack selection now remembers where attacks were beaten (retreated or wiped out, last 15 min) and prefers another target; counts every tower within 18 tiles of a target when judging a defended position; and no longer applies the "population-capped, accept worse odds" discount against fortified or previously-beaten positions. In a scratch test (Hard Humans AI against 60 Ash Towers, 25 min) AI losses fell from 106 units to 29; over an hour 275 units were lost before the change (scouts and probes only after it, no army wipes). Known limit: against a very large tower wall the AI now masses and probes rather than breaking it, so a passive player can still stall; siege-led assault of fortresses is not implemented. 13 AI test files fail identically with and without this change (economy, ferry, ladder, etc.); they were failing before.

- Infernal AI "tower line" (modelled on a human player's winning plan): the Infernal AI summons Ash Towers (no builder, no unit at risk) from any of its buildings within 9 tiles; each tower becomes a new anchor so the line creeps toward enemies it has seen; the cap grows with banked Ore (up to 48) and rises further, and almost the whole bank may be spent, while known enemies are near home. It only fires when Ore is actually banked, so an ore-starved Infernal AI under early rush still builds nothing (verified in a scratch run). Tested in scratch runs only (no dedicated regression test yet). A Machines "collectors first" economy change was tried and reverted: over six seeds it did not raise ore income or population.

- Late-game performance: on a 5,000-entity save the AI's repeated long pathfinds and the vision refresh caused 40-250 ms hitches. AI route searches are now reused for 8 s (units still path on their own), the worker-assignment filter stops pathfinding once it has enough workers, and building sight discs are computed once and replayed. Simulation tick cost on that save fell about 25-30%. Drawing cost has not been measured; occasional 100-200 ms AI economy thinks remain.
