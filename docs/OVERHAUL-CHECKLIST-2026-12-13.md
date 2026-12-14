# Overhaul implementation and verification checklist

Updated 2026-12-13. This is a working completion checklist, not a list of deferred features. All implementation and targeted verification must finish before round-robin trials begin, per the user's latest instruction. No round-robin is currently authorized to start ahead of that gate. Earlier opening diagnostics are not balance evidence. Reconciled by Claude on 13 December 2026: items are ticked only where a named passing test covers them; the rest remain open or partly verified, as noted.

Status: [ ] unfinished or not fully verified; [x] verified with evidence. Existing code alone does not close an item. Preserve Claude/user work, the twelve civilizations, four resources, asymmetry, existing successful Insect/Symbiote offensive persistence, and offline operation. No AI economic/stat cheats.

## Stability and shared mechanics
- [ ] Reproduce and resolve Machine freeze; bounded field geometry/rendering; regression and extended gameplay verification. Partial: the scan-index freeze is fixed and covered by machine-field-render and machine-field-browser; no other freeze cause has been reproduced.
- [ ] Remove Insect lighting streak while preserving organic animation.
- [x] Connected rounded Machine/Wizard field visuals: single fill, shared moving perimeter, no jitter; retain gameplay overlap strengths. Evidence: connected-fields-browser, field-terrain-revision.
- [x] Ground-conforming fields and ranged combat: longer downhill, shorter uphill, consistent target acquisition, melee unchanged. Evidence: field-terrain-revision.
- [ ] Save compatibility, fractional population, queue accounting and readable UI.
- [ ] Browser inspection and screenshots; performance bounds for searches, pathfinding, effects and caches.

## Civilization mechanics and associated AI
- [ ] Humans: preserve existing systems; verify combined arms, technology, economy, air/naval and fortifications.
- [x] Reptilians: only Mindjack Slaves; 12 start (latest revision); half cost/HP, .85 gather/build, one-third population; all essential jobs. Evidence: civilization-maturation-labor.
- [ ] Reptilians: captive-only Capture Pens production, no ordinary worker bypass in UI/start/AI; reserve captives for replenishment while using Thralls/Enforcers.
- [ ] Reptilians: human captive worker model with linked wrist/ankle chains and mind-jacking helmet; workforce protection, viable opening and aggressive captive acquisition.
- [x] Machines: no active conventional worker; exactly two Blade Drones and one Sentry; legacy-save migration. Evidence: overhaul-economies.
- [ ] Machines: Blade/Sentry/Recon construction and mechanical repairs with working UI; no heavy/air builders.
- [ ] Machines: autonomous necessary resources, extensions/tech preserved; reserve builders, expand, repair, recover without workers.
- [x] Insects: actual terrain material transformation; exact linear 1200-second growth and equal-speed decay; overlap and save restoration; preserve radius/bonuses/swarm/production. Evidence: field-terrain-revision, connected-fields-browser.
- [ ] Primates: preserve identity and verify complete economic, military and transport roster usage.
- [ ] Wizards: roster-consistent collaborative spells; automatic/manual contextual discovery, all participant cooldowns consumed, no overlapping reuse.
- [ ] Wizards: AI composition/positioning for collective and individual spells.
- [ ] Wizards: explicit capacity-limited academy study, visible/inside workers, reassignment, no idle Mana; AI economy/study balance and academy expansion.
- [ ] Elder Races: preserve racial production structure and verify cooperation/economy/tech/military capabilities.
- [ ] Symbiotes: living building breathing/tissue/tendrils independent of physical movement; preserve reconstruction and offensive persistence.
- [ ] Symbiotes: individually inspect every unit's size by role, selection/shadows/health bars/effect origins; preserve combat stats/ranges/collision semantics.
- [ ] Mythological Peoples: preserve and verify creature recruitment, economy, technology and special abilities.
- [x] Draconians: continuous smooth maturity at 0/50/75/90/100 percent at 0/5/10/15/20 minutes; viable newborn size/HP/damage, proportional health, saves, AI preservation. Evidence: civilization-maturation-labor.
- [ ] Night Kingdom: preserve vampire/undead/Lycan behavior and below-20-percent feral transformation; no day/night redesign.
- [ ] Infernal: explicit temple worship, capacities/rates, visible ritual, no worker consumption, reassignment, existing Souls support summoning; AI worship/economy balance.

- [ ] Mindjack Slave worksite limits: four per resource node and eight per deep mine, including assignment enforcement, AI planning, UI and save/load; conventional workers retain three/six.

## Additional building animation and construction requirements — before round robin
- [ ] Symbiote buildings visibly breathe and pulse as living organisms, independently of movement; inspect finished structures in-game.
- [x] Insect morph cocoon forms around an arrived worker, never appears as a pre-existing cocoon before arrival. Evidence: building-activity.
- [x] Exactly one designated Insect worker becomes the cocoon and is consumed on completion, including multi-worker builds; helpers remain outside and survive. Cover interruption, worker death, cancellation and save/load. Evidence: building-activity (host, helpers, death, cancellation, save).
- [ ] Machine resource collectors AND deep mines show working gears/mechanisms during extraction, slower without power, stopped when extraction stops or a finite deposit is exhausted. Inspect animations and verify state/save behavior.

## Aircraft and Patron powers
- [ ] Individually classify every flying unit across all twelve civilizations; continuous flight versus hovering fits physical design.
- [ ] Continuous flight: forward motion, smooth turns, orbiting idle/destination, movement/attack/attack-move/target-loss/refuel behavior.
- [x] Every bomber: approach, overflight bomb release, egress, turn and repeat; correct cooldown, projectiles, visual origins and AI use. Evidence: bomber-weapons, bomber-weapons-browser.
- [ ] Review all Patron effects/costs/cooldowns, damage/healing/buffs/economy/summons; controlled comparative tests and necessary adjustments preserving identity.
- [ ] Verify AI timing/targets for every Patron and civilization special mechanic.

## Strategic AI, survival and terrain
- [ ] Identify actual causes of passivity: thresholds, knowledge, readiness, resources, production, routes, defensive commitments and abandoned plans. In progress: rounds 4-6 traced stalls to exhausted deposits, late deep mining, unaffordable collectors and vetoed plans (fixed, see DEVELOPMENT-2026-12-13.md); about 30% army idle time remains.
- [ ] Productive recurring objectives: scout, expand, tech, raid economy, forward positions, settlement competition, air/naval operations; rational defensive pauses.
- [ ] Preserve emergent Insect air-only survival; equivalent remaining-capability plans across civilizations, reconstruction versus continued offense.
- [ ] Opportunity recognition using known information: exposed economy, defeated army, third-party war, open route, weak air defense, naval dependency and unguarded resources.
- [ ] Complete coherent fortifications, allocate builders, gates, repair/replacement; cancel obsolete plans; no gaps/trapped friendly economy.
- [ ] Evaluate defensive access blocking rather than wall counts; use topographic barriers and friendly gates.
- [ ] Scout-limited strategic terrain analysis: passes/valleys/bridges/ramps/coasts/plateaus, resources, settlements and approach routes; value alternative routes and construction feasibility.
- [ ] Elevation-aware ranged/siege/tower placement, engagement/retreat and alternate approaches; avoid constant marginal repositioning.
- [ ] Confirm all twelve economies and unique recruitment/tech systems work under scarcity, distance and major losses without hidden bonuses.

## Indigenous allegiance, trade and recruitment
- [x] Neutral settlements; proximity-gated automatic-price Trade Credit bids; only allegiance holder receives economic/recruitment benefits. Evidence: settlement-allegiance.
- [x] Higher bids transfer allegiance, no refunds, prior recruits retain purchaser ownership, former trade benefits stop immediately. Evidence: settlement-allegiance.
- [ ] Stable increasing price: previous bid + minimum increment, compounding growth, top-two economically active wealth and minimum opening price; exclude defeated/effectively eliminated; single-active fallback.
- [ ] UI shows fixed required bid, allegiance, specialization and benefits; no arbitrary amount entry, extra influence resource, credit cap/decay or diplomacy system.
- [ ] Settlement recurring specialization uses conventional resources excluding Rift Crystals.
- [ ] Existing traveling merchants trade with allied settlements; select Credits OR specialized resource, switch without duplication/reset exploits; meaningful balanced recurring income.
- [ ] Combined ten-merchant cap across all types and all production queues; human/AI parity and clear count/rejection UI.
- [ ] Remove permanent two-recruit cap; timed, affordable recruitment with ordinary population limits and allegiance/cost checks.
- [ ] Auxiliary baseline about .60 cost/.80 HP/.80 damage, ordinary population and comparable ranges/speeds; document actual reference units and values.
- [ ] Kareth original units: cybernetic human melee, cybernetic reptilian rifle unit, technologically augmented gorilla artillery.
- [ ] Elyndra original units: hatless dragon-winged caster, indigenous fire-breathing dragon, explosive-spell elf without bow.
- [ ] Morvane original units: distinct indigenous melee demon, rifle Lycan, scavenged pickup artillery.
- [ ] All nine: names, distinct silhouettes/models, animations, projectiles/impacts, sizes/collision/selection, icons/tooltips/recruitment UI; no extra playable civilizations.
- [ ] All AI discover/evaluate/bid/reclaim with return-on-investment and reserves; no irrational bidding loops.
- [ ] AI land/naval merchant allocation, income preference, trade routes, shared cap and auxiliary recruitment including recovery; retain conventional roster identity.

## Match recording and analysis
- [x] Automatic recording from match creation: version, full settings, seed/RNG, world/layout/terrain/resources/start deposits/teams/difficulty/settlements. Evidence: match-analysis.
- [ ] Timestamp human/AI commands, construction/completion, production/research, income/spending, composition/strength, battles/losses, expansion/discoveries.
- [ ] Record objectives/targets/attacks/retreats, fortification lifecycle, terrain choices, civilization mechanics, special/Patron use, merchants/routes/bids/allegiance/income/recruitment.
- [ ] Instrument actual AI candidate scores, thresholds, known inputs, selected/rejected objectives and outcomes; do not fabricate retrospective explanations.
- [x] Export Match for AI Analysis in pause and after-action UI; readable structured file available during/after matches. Evidence: worker-activity-analysis-browser (actual file download).
- [ ] Save/load retains earlier history, legacy compatibility, bounded storage and periodic snapshots, low overhead and responsive export.
- [ ] Verify feasible replay consistency using version/config/commands/RNG; document exact replay architectural requirements if analytical telemetry is the supported scope, as attachment permits.

## Verification gate BEFORE round robin
- [ ] Targeted loss scenarios: HQ gone, workers gone, sole producer, surplus without offense, army lost, air attacks, Insect air-only survival and comparable other-civ cases.
- [ ] Targeted forts/pass blocking, uphill attack, high-ground firing, cross-water invasion, scouting distant resources, severe scarcity, third-party opportunity.
- [ ] Targeted every new economy, ability, maturation, terrain/field, aircraft order, save/load and population/queue case.
- [ ] Targeted settlement ownership/bidding wealth edge cases, trade switching/lost allegiance, merchant cap across queues, unlimited lifetime recruitment and AI recovery choices.
- [x] Targeted gameplay and long-runtime freeze/stall regressions; simulation and legacy suites; browser-gameplay after UI/render work. Evidence: simulation, legacy-gameplay, 55 overhaul suites, browser-gameplay; ai-long-session (2 h) passes.
- [ ] Inspect actual nine auxiliary models, Slave, Symbiotes, insect ground and worship/study; capture evidence.
- [ ] Review entire diff against Claude/user changes; docs/STATUS and detailed development report reflect evidence accurately.

## Round-robin phase — only after implementation and targeted verification above
- [x] Harness uses actual configuration; systematic plus reproducible randomized coverage and complete recorded settings. Evidence: tests/civ-balance.cjs records every setting per game.
- [ ] All twelve matchups, multiple seeds/sides and useful mirrors; 2/3/4-player FFA and teams; appropriate difficulty coverage. In progress: 66 two-player pairings per round, sides alternating, at Challenging; FFA, teams and lower tiers not yet run as rounds.
- [ ] Every abundance (scarce/standard/rich/abundant) with starting deposits BOTH on/off, meaningful difficult-condition coverage.
- [ ] Worlds/environments/sizes/layouts/resource placement: open, mountain, river, coast, island, restricted access and elevation; settlements on/off.
- [ ] Record win rates/sample sizes/durations, economy/spending, army composition, production/offense/inactivity, expansion/scouting, forts/terrain, abilities, recovery and settlement/merchant metrics.
- [ ] Multiple iterations: diagnose mechanics/AI before numerical changes, preserve asymmetry, evaluate Patron and auxiliary balance without stat cheats. In progress: rounds 4-7, AI fixes before numbers; first numerical changes after round 6.
- [ ] Final report with all statuses, modified files, decisions, bugs, targeted results, round-robin breakdowns, balance values, performance and screenshots.

## Additions of 14 December 2026
- [x] AI fortifies on probed routes before contact; whole chokes, outposts, field/ward lines for wall-less civilizations. Evidence: ai-fortifications.
- [x] Forward air bases on large maps. Evidence: 50-minute big-map checks (two per side).
- [ ] Backup forts and forward attack bases seen working in a full game (implemented, not yet observed).
- [x] AI re-scouting and endless player auto-explore. Evidence: auto-explore.
- [x] Settlements usable by the player and the AI (credits, goods fallback, allegiance-only recruiting). Evidence: settlement-access, 6-game A/B.
- [x] Infernal Build tab only with nothing selected. Evidence: infernal-summon-browser.
- [x] Team colour on model parts, toned down after user review. Evidence: player-color-browser, docs/player-colors-in-game.png.
- [x] Unit audio resumes after browser suspension. Evidence: manual browser check (DEVELOPMENT-2026-12-14).
- [ ] Voice lines for the 39 units without any (ships, bombers, auxiliaries, Elder workers, Myth offerings); audio browser tests updated for the current menu.
- [ ] Balance round 9 on current code; Trade Credit price tuning.
