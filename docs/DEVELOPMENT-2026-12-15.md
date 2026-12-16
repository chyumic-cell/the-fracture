# Rounds 19 and 20 review, decisive-battle fixes, AI situation awareness and command interface - 15 December 2026

## Round 19 (three four-player free-for-alls, 50-minute limit)

All three games went to the time limit.

- Game 1 (steppes 500: Symbiotes, Machines, Dragons, Insects; values 1,798 / 24,709 / 24,713 / 26,238). Symbiotes lost about 200 units and their HQ to Dragons between minutes 18 and 22 and never recovered. A full-log replay shows why. Symbiotes had about 200 armed units to Dragons' 100. Their defence groups chased Dragon raiders 25-46 tiles from home, uphill onto ground 2.5-3 levels higher, in five or six separate groups at once. They traded 0.16-0.32, mostly against Draconian Flameguards, armored heavies with a bonus against light units. Every Symbiote unit lost was light. Production bought 16 Listeners against the armor but no Carapace Beasts. Machines sat at 144/144 population from minute 20 to minute 32 with more than 3,000 Ore. Their builders were tied up in 7 Charge Nodes and 37 Mechanical Mines, and they found no rival until minute 32. A probe of the current code showed Ore of 74-160 while Oil and Aetherite reached 1,500-1,600, 13 idle builders at minute 10, and 134 build attempts refused because Ore was held for the first collector.
- Game 2 (fjords 500: Humans, Night, Infernal, Wizards). Wizards held 2-62 Ore from minute 6 to 22 after moving workers to Oil and Rift, and lost their HQ at minute 23. Infernal banked 2,400 Ore and 1,300 Oil. Humans lost 27 of 42 workers at minute 32 and laid 25 land mines instead of rebuilding.
- Game 3 (small islands 300: Elders, Reptilians, Primates, Myth). Home islands hold only 5,000-8,800 Ore against 64,800 elsewhere. Idle workers: Myth 83%, Primates 76%, Elders 60%. Elders, Primates and Myth knew no off-island deposit at minute 7. Reptilians were capped at 104 population with 21,000 Ore because only the home builder searched for house sites.
- The event log filled: games 1 and 2 lost everything before minute 31, including 535 and 359 losses.

## Fixes

Economy and logistics:
- Each anchor (outpost, island base) searches for building sites with its own nearby builder.
- While the top item is unaffordable, the AI spends on up to five other useful items that leave the reserve intact.
- Surplus Oil, Aetherite and Rift are sold for Ore while Ore is under 600 and one of them is above 900.
- Ships are no longer blocked by the first collector's Ore reserve, unless the AI is relocating or the reserve would be broken.
- Maritime maps:
  - Idle ships survey unexplored coasts while fewer than two overseas Ore deposits are known.
  - Relocation ferries fill the ship.
  - Up to four transports are built while many workers are idle.
- No land walls on islands that no enemy can reach on foot.
- Fortification work pauses when the workforce has been gutted.

Situation awareness:
- Every two minutes the AI reassesses income, idle workers, housing, stalled operations and rivals found. It clears stale build and route memories and sends idle workers to known deposits.
- Units hit with no enemy in sight count as hidden attackers. Workers nearby are pulled back, the nearest detector goes with up to 8 escorts, and production values detectors for five minutes.

Combat (from the decisive-battle review, see [AI-DECISIVE-BATTLES-2026-12-15.md](AI-DECISIVE-BATTLES-2026-12-15.md)):
- Open order (Scatter) against known splash units and damaging powers.
- No repeat of an assault repulsed in the last six minutes unless the army is 1.6 times larger.
- Ranged units retreat from attackers they cannot target.
- Height counts in the strength estimate: a unit a level or more above its opponents weighs 20% more, one below them 10% less. Defending, attacking and retreating all use this estimate.
- Wall gaps are used only when the detour is at most 12 tiles longer. Otherwise the army breaches locally.
- When a player can no longer rebuild, every remaining unit attacks.

Player-facing:
- Difficulty: Sandbox and Standard. Standard plays the Challenging profile, the one tuned through rounds 10-19, with the economy fixes. Saved games and settings with older menu names (Relaxed, Easy, Standard, Hard) play it too. The untuned upper profiles (Veteran to Apocalypse) add attack options such as multi-prong attacks and simultaneous raids, but lack those economy fixes; merging their attack options into Standard is still to do. Easier levels will be derived from Standard later.
- Scatter formation button: more than twice the usual spacing, against artillery, splash and area powers.
- Minimap attack marker: a flashing cross at the attack site for 8 seconds, red at the base and orange in the field.
- Spy defector: once every opponent can no longer rebuild and fewer than 4 enemy units remain, one random enemy unit, or a building if none is left, is revealed for 45 seconds every 90 seconds.

Test tools:
- The event log now drops routine events (commands, ability use, assessments) before losses, discoveries and decisions.
- Qualitative rounds alternate games that stop when the 30,000-event log fills (a complete opening and middle) with games played to the time limit.
- `tests/battle-review.cjs` writes per-battle fact sheets.
- `tests/decisive-battles.cjs` collects decisive battles across rounds.

## Not done

- Island maps: in a replay of game 3, Elders and Myth reached a second island by minute 21, but Elders still knew no off-island Ore until minute 19 and kept 24 of 31 workers idle.
- Machines' housing cap and Wizards' Ore allocation in games 1 and 2 are to be checked again in round 20.
- `maps.test.cjs` ("Worker failed to finish route" on a 700 map), `ai-ladder-behavior` and `ai-challenging-calibration` already failed on the previous commit and still fail.
- No all-matchup balance is claimed.

## Command interface (during round 20)

- The full-height black command panel is gone. A small translucent selection card, tab pills (Orders, Build, Train, Tech), a Details toggle and round icon buttons float over the battlefield in the lower right. The rules of the menus are unchanged.
- Icons (`src/icons.js`, drawn in code, no imported art):
  - Each icon is a black silhouette on a light glossy disc, with a rim in the civilization's colour.
  - Every unit and building has its own motif from its name: a howling wolf for the Lycan Training Compound, a bat for the Vampire Military Academy, a rifle for Barracks and Riflemen, an acid flask for Acid Spitters, a blade for Blade Drones.
  - A small corner badge appears only where it is needed to tell buttons apart: the unit's role, the civilization's emblem on shared civic buildings (headquarters, houses, walls, towers), or rank pips (1-3) on tiered research.
  - Orders (move, attack-move, hold, stop, patrol, formations, demolish and others) share one icon set across civilizations.
  - Research, powers and spells get an icon from what their name describes.
- No duplicate icons:
  - `tests/icons.test.cjs` checks that no two units or buildings of a civilization share an icon, and that the core orders all differ.
  - When a panel is drawn, a button whose icon matches one already shown gets a distinguishing badge.
- Hover tips:
  - Always show the name, the cost and anything blocking the button ("Requires: Black Armory").
  - With Details on (saved between sessions), they add one sentence (the civilization's shared flavour line is skipped), the "Trains:" line for buildings and the stats line for units.
- Shared across civilizations by design: resource collectors and their deep mines, merchants, transports, and warship hulls by naval role. These differ only by rim colour.
- Not yet done: individual glyphs can still be refined (some smaller creatures read simply at 50 pixels).

## Round 20 (three four-player free-for-alls, 50-minute limit)

- Game 1 (elyndra-lakes 150: Machines, Dragons, Elders, Night). Elders won at 32 minutes. Night fell at 16, Dragons at 28, Machines at 32. Machines never had more than 9 units.
- Game 2 (large islands 500: Insects, Infernal, Primates, Reptilians). Went to the time limit. Insects fell at 12. From about minute 34, Infernal, Primates and Reptilians each sat at 200/200 for 16 minutes with 51-70% of the army idle. Primates banked 7,400 Ore. No landing was ever made.
- Game 3 (narrows 200: Symbiotes, Wizards, Myth, Humans). Symbiotes won at 45 minutes. Myth fell at 12 and Wizards at 16 (Wizards' remains at 43). Humans kept one worker for the last 25 minutes and never rebuilt.

### Review

(A) As a player. Eleven of the twelve sides switched to "No way left to rebuild: every remaining unit attacks" at minute 2, and several stayed in it. That order sends every armed unit, workers included, at the enemy. It came from `hopeless()` in `src/simulation.js`. A side counted as beaten when it had builders but could not afford a building right now, which is normal straight after spending the opening stock. This bug alone explains the minute-2 losses of workers and the early collapses (Night 16, Insects 12, Myth 12, Wizards 16). Machines are hit hardest, because their builders are their armed Blade Drones.

(B) Evidence:
- Machines held 50-210 Ore beside 400-800 Oil for nine minutes, and surplus was only sold above 900.
- Humans in game 3 sat 25 minutes on 48 Ore with 90 Oil, 95 Aetherite and 99.99 Rift beside a standing Harbor. The new Ore collector cost 65. The "sell to restart Ore" rule only sold a resource holding at least 100, so it never fired.
- In game 2 at minute 34, one Primates Outrigger Scout (a boat, reach 4.5) killed 47 Ironhand Frontiersmen of the Reptilians, then 11 more at minute 39, without loss. The round 19 escape from unanswerable fire only counted attackers a unit cannot target. Melee units can target a ship; they just cannot reach it.
- Island stalemate (game 2), from a replay of the game: at minute 4 every side switched from ships to air transports because no dock stood yet, and never switched back. The Sky Barge flies 32 seconds (about 75 tiles) and every enemy was 150 or more tiles away. Each side built one, it never carried an army, and three sides sat at full population for 16 minutes.
- "Hunting unseen attackers with a detector" stayed on screen for 25 minutes on a player with one worker, no detector and no army.

(C) As the great generals. Clausewitz: a last stand is the final act of a defeated side. Calling it while a reserve can still be raised gives the enemy the victory. Yi Sun-sin and Sun Tzu: do not fight a fleet from the beach; leave the shore it commands. Napoleon: money in the treasury fights no battles. A side starved of Ore must convert the piles it cannot spend.

(D) Fixes:
- `hopeless()` no longer calls a side beaten while it has a worker or builder, or while anything is in production.
- When no Ore collector works and Ore is under 100, the AI sells Oil, Aetherite and Rift down to the last lot of 10 at its market or dock.
- Ore-starved sides (under 300 Ore) also sell a pile larger than 450 and three times their Ore.
- Land units with under 2.5 reach no longer target ships, and step out of a ship's reach instead of waiting on the beach.
- On maritime maps an air transport is chosen only if it can fly to the target (or the most likely enemy area), from home or from one of the side's own airfields. Otherwise the side keeps building, or goes back to, a dock and a ship.
- The hidden-attacker plan names what is actually done (detector hunt, sweep, or pulling workers back), and sets no plan when nothing can be done.

Checked by replaying the round 20 openings with the fixes:
- Game 1 to minute 10: no side entered the last stand.
- Machines reached 20 units by minute 11.5, up from 9.
- Game 2 to minute 20: every island side kept planning a ship, and Reptilians made ship-borne scouting landings at minutes 8, 11 and 16. In round 20, no landing happened in 50 minutes. Whether full army landings follow is for round 21 to show.

## Buttons, selection card and Mana (after round 20)

- No generic icons remain. Before this, many buttons fell back to one flask, book or house: mine workers, academy activities, 17 building wings, 48 deep-mine conversions, 30 abilities and 32 powers. Now:
  - Abilities and powers are matched by name, using new silhouettes: cloud, rain, beam, moon, war horn, drum, goblet, chain, parachute, tornado, syringe. For example, Stim Pack is a syringe, Supply Drop a parachute, Orbital Lance a beam, Take Captive a chain, Drums of War a drum and Crimson Night a moon.
  - Building wings show what they add (weapons, armour, siege, aircraft, medical and so on), with the building as the small corner icon.
  - Deep-mine conversions are a pick with the resource they mine.
  - Patrons are a crown with their own power as the corner icon.
  - Mine workers and activities show the worker and the building.
  - `tests/icons.test.cjs` now fails if any tech, power, ability, wing or conversion falls back to a generic icon.
- Worker counts (studying, worshipping, mining, garrisoned) show as a small tag above the button's icon, such as 2/4. A selected Academy or altar has a button showing its own count.
- The selection card is wider, wraps its text and scrolls instead of cutting lines off.
- Mana and Souls:
  - Wizards and Infernal workers' cards say how the civilization's counter is earned.
  - Right-clicking a finished Academy (or altar, circle or gate) with workers selected sets them studying or worshipping there, as the Orders buttons already did.

## Round 21 (three four-player free-for-alls, 50-minute limit)

- Game 1 (small islands 200: Dragons, Infernal, Humans, Reptilians). Reptilians won at 30 minutes. Infernal fell at 12 minutes, worn down by Dragon Kobold Slingers and Human Riflemen at once.
- Game 2 (coastal 200: Symbiotes, Night, Elders, Insects). Went to the time limit. Symbiotes were wiped out by minute 5 and never trained a soldier. Elders (peak army 76) beat Insects in the field at minute 34.
- Game 3 (elyndra-terraces 400, no starting deposits: Myth, Primates, Wizards, Machines). Went to the time limit. Myth fell at 25 minutes to Wizards. Primates, Wizards and Machines (peak army 96, 62 and 79) kept fighting to the end with little idle army. Machines are no longer stuck at single figures.

The round 20 fixes held: no false last stand, no island stalemate at full population, and no Ore deadlocks beside unsold stock.

### Review

(A) As a player:
- Symbiotes opened with Oil, Aetherite and Rift collectors and buildings, leaving 20 Ore as their Growth Pool finished. They then lost the Ore field at 1:35 to five Insect Acid Spitters. Insects' early rush is a sound tactic and goes in the playbook.
- In game 3, every side held five workers for three to four minutes beside 200-330 Ore.
- In game 1 at minute 24, two Human warships (a Coastal Gunboat and a Flak Frigate) killed 31 Reptilian units at the Reptilian dock without loss. Six loaded Legion Transports were sunk while still loading.

(B) Evidence:
- Symbiotes' AI held a 1,020 Ore reserve for its long-term mine plan at minute 3. The basic-soldier rule needed Ore above that reserve unless the base was already under attack.
- With no starting deposits, workers were capped at five until 500 Ore had been gathered. On a 400 map with Ore far away, that took every side about four minutes.
- Myth: the first ten workers also had to clear the long-term reserve, and its emergency test fails where deposits are sparse.

(C) As the great generals. Sun Tzu: first make yourself invincible, then wait for the enemy's weakness. Three soldiers at home come before any savings plan. Napoleon: the economy of a campaign starts with men in the field; a treasury that waits trains nothing. Yi Sun-sin: never embark under the guns of an enemy fleet. Clear the water, or keep the troops ashore.

(D) Fixes:
- Until a side has three soldiers, purchases other than Ore income leave the price of the cheapest basic soldier it can train. Up to three basic soldiers are trained from any spare Ore, whatever the reserve.
- The first ten workers need only their own price, not the long-term reserve.
- The five-worker cap without starting deposits ends as soon as an Ore collector works.
- A sortie whose transports are within reach of armed enemy ships that its warships cannot match unloads at the pickup point (or turns back if nearer home), and waits a minute.

Checked by replaying round 21 openings with the fixes:
- Game 2: Symbiotes field 3-8 soldiers by minute 5 (none before).
- Game 3: all four sides have 9 workers by minute 2 (5 before).

## Round 22 (three four-player free-for-alls, 50-minute limit)

- Game 1 (kareth-fjords 500: Insects, Elders, Wizards, Infernal). Went to the time limit. Insects reached 200/200 by minute 40 and levelled the Wizard town at minutes 37-42.
- Game 2 (coastal 400, half deposits: Myth, Dragons, Night, Reptilians). Went to the time limit. Myth reached 198/200 with 13 gunships. Night and Reptilians lost their towns by minute 28.
- Game 3 (morvane-spires 400: Humans, Primates, Symbiotes, Machines). Went to the time limit. Machines fell at 28 minutes and Humans at 40. Symbiotes held 200/200 from minute 26 and ended with 2,000 Ore banked, never finding the Primate base.

### Review

(A) As a player:
- Reptilians kept their Capture Pens and banked 833 Ore for 25 minutes after losing the headquarters and every Mindjack Slave. A player would train a slave at once.
- Symbiotes stood 120 units in the middle of the map for 16 minutes. Their scouts searched their own half; the Primates' 176 buildings in the south-west were never seen.
- Wizards trained 25 Familiars (42 Ore scouts, 5 damage) in seven minutes while fighting Insect infantry.
- Night Kingdom and Machines were destroyed outright (no headquarters, no builder): real defeats.

(B) Evidence:
- The economy step returned when no worker and no headquarters remained, before the "replace the last worker" rule. Reptilian workers come from the Capture Pens, not the headquarters. Behind it were two more walls: the Ore held for a first collector (which needs a builder to build it), and population capacity 0 with all housing lost.
- With rivals on several sides, search points formed a ring of fixed radii around home. From a home on the east edge, half the ring fell off the map and was clamped onto the edge beside home, and the outer ring (260 tiles) stopped short of the Primate base 275 tiles away. Exploration stayed at 26-32% of the map.
- The cost-efficiency bonus rated the cheap Familiar the best answer to Insect infantry, outweighing the cap on scouts.
- Machines banked 1,500 Oil beside 60 Ore with a working market. Each sale is 10 units and moves the price 7%, so Oil fetched little Ore. This is the market as players also face it, not a stuck AI. The Machines' low Ore income remains open.

(C) As the great generals. Caesar, cut off with a handful of men, rebuilt a camp before anything else: the first builder comes before every saving. Frederick: he who defends everything defends nothing; an army of 120 standing at the centre wins nothing. Search where the enemy can be, not where you already stand. Napoleon: an army needs scouts, not an army of scouts.

(D) Fixes:
- A side whose last builder is gone may always train one builder, beyond its housing (players too; the train button says so). Ore held for a collector never blocks that builder, and the economy no longer gives up while any building can train one.
- With the headquarters lost, a transport carrying builders lands them on safe known ground beside known Ore to found a new town.
- Search points are spaced along each direction's real distance to the map edge, 16 directions on the two outer rings, so a home on the edge searches the far side.
- Scouts above the wanted number are never chosen as army units, whatever their cost-efficiency.

Checked: the test suite (26 suites), the browser test, and two new regression tests (a side with only its Capture Pens trains a builder; the search ring from an edge home reaches the far side). A replay of game 3 on the new code went differently (Symbiotes came under attack and lost their workers), so it neither confirms nor refutes the search fix in that game.

## Round 23 (three four-player free-for-alls, 50-minute limit)

- Game 1 (rivers 400: Infernal, Symbiotes, Myth, Night). Went to the time limit with steady fighting (378 units lost after minute 30). Symbiotes fell by minute 50.
- Game 2 (kareth-canyons 150, no starting deposits: Dragons, Elders, Humans, Primates). Went to the time limit. Elders were wiped out by minute 12 and Primates by 40. From minute 18 the Humans were four Riflemen; Dragons, at 200/200 with 4,000 Ore, never found them.
- Game 3 (elyndra-wildwood 400, half deposits: Reptilians, Wizards, Machines, Insects). The analysis log filled at minute 34 and the game stopped there. Reptilians fell by 30; Wizards were at 200/200.

### Review

(A) As a player:
- Four Human Riflemen stood still for 32 minutes 12 tiles from their destroyed town. A player would have swept the ruins.
- Elders built a Mixed Barracks first. It trains only Goblin Scouts, so their first "soldiers" were two scouts, and raiders killed every worker by minute 4.
- Night Kingdom's home deposits ran out at minute 25. It kept training workers (41 to 52) while 18-33 stood idle, with three ferries and Ore known across the rivers.

(B) Evidence:
- Scouts only went to unexplored ground. The revisit of stale ground ran only while some target was known; with the Humans down to units, nothing was known.
- The three-soldier rule counted the cheapest armed unit, the Goblin Scout, and the first infantry building was simply the first in the list.
- The relocation expansion waited while the army held priority, and never became urgent again; a nine-minute coastal sortie also blocked it.

(C) As the great generals. Scipio at Carthage: a war ends when the last force is found, not when the city falls; sweep the ruins. Sun Tzu: a general who trains scouts as soldiers sends men to die. Napoleon: an idle man eats as much as a working one; a town with no Ore must move or stop growing.

(D) Fixes:
- With a rival alive and nothing left to chart, scouts revisit stale ground, the places its buildings were last seen first.
- The three-soldier rule counts and buys fighters only. The first infantry building is one that trains a fighter (Elders: the Elven Grove or Orc War Hall).
- No worker is trained while a quarter of the workers stand idle (after minute 4). A spent home may relocate while a sortie is out, and gets a one-minute expansion window every three minutes.

Checked:
- Elders' opening on the round 23 map: 10 workers and 4 fighters at minute 5 (3 workers and a scout before).
- Night replay: 27-28 workers with 3-12 idle (41-52 with 18-33 idle before). The ferry relocation still did not start, because a renewable Ore source keeps the relocation from counting as urgent: open.
- Game 2 replay on the new code ended with a winner at minute 47, though the hiding situation did not recur.

## Clicking (after round 23)

Clicks needed two or three tries. Two causes, both fixed in `src/app.js`:
- A click that drifted more than 5 pixels became a drag box. A box takes only your own units, so a slightly shaky click on a building, a deposit or an enemy selected nothing. Now a drag box needs 8 pixels, and a box that catches none of your units falls back to the click at the press point.
- A unit's clickable area shrank with zoom (about 8 pixels either side when zoomed out). Units and deposits now keep a hit area of at least 17 by 21 screen pixels.

Checked in the game: a click released 7 pixels away selects the headquarters, and one released 12 pixels away selects the Aetherite deposit.

## Choppy play and aircraft drawn through buildings (during round 24)

Measured in a headless browser at minute 12 of a four-player 400-tile game (about 170 units, 4,500 entities): frames took 50 ms (20 per second) with stalls of 180-330 ms. Drawing was cheap; the simulation was not:
- Every mine and trap scanned every unit on the map every tick. Now each checks ten times a second (a unit needs half a second to cross one).
- An armed building (tower, headquarters) with nothing in reach rescanned every unit and building every tick. It now looks again after a quarter second, and skips anything clearly out of reach before the exact range test.
- Workers asked, every tick, which collector stands on their deposit and how far its edge reaches; each question scanned every building. Both answers are cached per deposit for half a second or until buildings change, and the caches stay out of saved games.

After the changes: median frames 16.7 ms (60 per second) and the simulation reached minute 12 about 20% faster. Occasional stalls of 80-160 ms remain (AI planning steps). These numbers were taken while a qualitative round was running in the background on the same four cores, which makes the game stutter by itself.

Aircraft were depth-sorted by their ground position, so a bomber drawn high above its shadow passed behind buildings standing in front of it. Aircraft in flight are now drawn after everything on the ground; landed aircraft keep the normal order.

## Round 24 (three four-player free-for-alls, 50-minute limit)

- Game 1 (mountain-passes 150, single deposits: Myth, Humans, Night, Insects). Humans won at minute 28. Insects lost every worker by minute 11; Myth stalled from minute 6.
- Game 2 (morvane-craters 300, quadruple deposits, no settlements: Infernal, Reptilians, Machines, Elders). Elders won at minute 43 after reaching 200/200 by minute 30. From minute 30 the Infernal Empire was one Imp Worker with 25 Ore, walls and mines.
- Game 3 (mountain-passes 200, quadruple deposits: Symbiotes, Dragons, Wizards, Primates). Wizards won at minute 45. From minute 15 the Symbiotes were one Harvester and ten soldiers with 28 Ore and no collector.

### Review

(A) As a player:
- Myth's home Ore (two small deposits, 290 Ore together) ran out at minute 6. It then spent 280 of its last 310 Ore on Chthonic Delving Rites (deep extraction). The deep mine itself costs 180 Ore and an Ore collector 65, so it sat on 32 Ore beside 565 Oil and 595 Aetherite for 20 minutes with 15 workers, two thirds of them idle.
- The Symbiotes and the Infernal Empire each kept one builder and a little Ore (28 and 25), below the 65 Ore of any collector, with no collector standing. Nothing could ever change, yet the side was not counted as beaten, so its soldiers never made a last attack and the game ran on.
- Night attacked the Human tower line at minute 19 in three waves and lost 35 units to 2.

(B) Evidence:
- The Ore reserve exempts deep extraction from holding the price of the next collector, because that research is the way back to income. Nothing checked that the deep mine it unlocks could still be paid for.
- A side with a builder was never "hopeless", even with no collector and no money for one.
- Round 23's tower-line battles show the same pattern (towers tag 12 in rounds 10-23).

(C) As the great generals. Frederick: never spend the last reserve on a plan you cannot finish. Clausewitz: an army that can no longer act should make its last effort while it still has soldiers, not wait. Vauban: a fortified line is taken by siege, not by repeated assaults.

(D) Fixes:
- The AI buys deep extraction only with the deep mine's Ore price left over (`src/civ-mechanics.js`).
- A side with builders counts as beaten when nothing it owns can bank resources (no collector and no money for one) and its stock has not changed for 90 seconds. Settlement and civilization income change the stock, so they keep a side in the game. The beaten side's soldiers then make their last attack (`src/simulation.js`).
- Playbook: repeated waves into a standing tower line lose. Not changed in code this round.

Checked: both fixes have tests in `tests/ai-endgame-recovery.test.cjs`. 26/26 suites pass. Replays on new code diverge from the original games, so the fixes were not re-checked by replay.

Still open: Night's ferry relocation beside a renewable Ore source; Machines' low Ore income on some maps; AI waves into tower lines.

## Player game review (16 December 2026)

A player game: Wizards (player) against Challenging Infernal, Human and Reptilian AIs on a 400-tile small-islands map, single deposits, no settlements. The player won at minute 151.

- Infernal Empire fell by minute 45 to the Reptilians and the player.
- Reptilians reached 200/200 by minute 20 with 131 melee units, then waited ("building counters before challenging the defended position") until the player destroyed their base at minutes 92-103.
- Humans held 200/200 from minute 30 and waited the same way, attacking with gunships only late (minutes 130-140). They fell at minute 151.

### Review

(A) As a player:
- From minute 103 to 151 the Reptilians were one Legionnaire stranded on an island at 185,116. It could reach nothing, and nothing pointed the player at it.
- The Humans banked 10,000 Ore at minute 40 and 67,000 by minute 140, beside 14-200 Oil and under 400 Aetherite, with two Trading Posts.

(B) Evidence:
- The spy who reveals the last enemy units came only once every rival was beaten. The Humans were strong until minute 140, so the first reveal came at minute 149.
- The AI's market rules only ever sold Oil, Aetherite and Rift Crystal for Ore, never the other way.
- The AIs' waiting against a base with over 100 Warding Sanctums is a tactical choice; it is recorded, not changed.

(C) As the great generals. Napoleon: an army that can no longer fight should be counted out, so the general can turn to the next foe. Frederick: money in the treasury wins no battles; turn it into what the army lacks.

(D) Fixes:
- Any beaten rival with fewer than four units left is revealed to the player, even while another rival is strong (`src/simulation.js`).
- An AI holding over 3,000 Ore sells it at its market for whichever of Oil, Aetherite or Rift Crystal is below 400, at the same prices a player gets (`src/ai-economy.js`).

Checked: tests for both in `tests/ai-endgame-recovery.test.cjs`; 26/26 suites pass. The match was not replayed (the analysis log is not a deterministic replay).

### Follow-up: maxed-out AIs attack

The player asked for an AI at full population to attack a fortified base. The logs show two waits:
- Minutes 40-73: the Humans had only ground troops, and every target was on another island. Getting there needs transport landings, which this change does not touch.
- Minutes 98-129: the Humans had 23-26 gunships but made no attack. Where the walking route failed, the target was skipped, aircraft included; elsewhere the defenders near your buildings never gave the odds the AI waits for.

Changes (`src/ai-combat.js`):
- When the ground force's path to a target fails, aircraft go on their own if there are enough of them for an attack.
- After minute 20, an AI at the population cap (150 or more, within 6 of it) holding 2,000 Ore attacks at 60% of its usual required odds: its losses are replaced at once.

Checked: two tests in `tests/ai-endgame-recovery.test.cjs` that fail on the previous code (odds of 0.76 to 1: the AI waits below the cap and attacks at it). 26/26 suites pass. Not yet checked in a full island game.

Still open: ground armies on island maps that wait for a transport landing that never comes.

## The player's strategy in the AI playbook (16 December 2026)

How the player won as the Wizards on small islands (from the match log's snapshots):
- Economy first, no army: 16 workers by minute 3, four Ore collectors at once, 2,600 Ore banked at minute 7, and no soldier until minute 15.
- A tower ring from minute 4: 6 Warding Sanctums (110 Ore, range 8, hits aircraft) at minute 4, 22 at minute 20, 49 at minute 30, over 130 by the end, mostly along the shore.
- Deep extraction early: all four Ore collectors were Deep Delving Halls by minute 15, every resource by minute 20; research reached 17 by minute 20 and 43 by minute 30.
- Aircraft as the army: 157 Levitating Carriage Bombers trained (126 lost), striking across the water. From minute 30 they, with the towers, did almost all the killing; ground troops were a token garrison.

Added to the AI as the `airFortress` playbook entry (Standard and above, `src/ai.js`). It applies when the AI's home is cut off by water from every rival (it needs transports to reach them):
- Towers: the tower limit grows with banked Ore, from 8 up to 24, towers may stand 9 tiles apart instead of 14, and shore sites count (`src/ai-logistics.js`).
- Production: aircraft that strike ground targets score higher, and ground troops beyond a home garrison of eight score lower (`src/ai-economy.js`).
- Fast deep extraction was already part of the AI.

Checked: tests in `tests/ai-fortifications.test.cjs`. An isolated island with 6,000 Ore builds 15 towers, against 8 with little Ore and 6 on the mainland. With money for one fighter it trains a Broom Rider instead of a Duelist; the mainland choice is unchanged.

## Doomsday plan (the player's idea, 16 December 2026)

When the home is falling, the last builders escape to the place an enemy would least expect and start again from scratch (`doomsday` in `src/ai-logistics.js`).
- When: after minute 5, with 1-4 builders left, and either the headquarters below 40% health with more attackers than defenders near it, or no headquarters and enemies near the builders. A walking evacuation already under way goes first.
- Where: known open ground farthest from every enemy seen and from the falling home, sampled every 10 tiles. Ground near a known Ore deposit counts extra, and so does a spent deposit once deep extraction is known.
- How: on foot whenever the ground connects, on any map. Across water the builders walk to the nearest shore and a ship meets them there, or an air transport lands beside them. With no transport, one is trained at a dock or airfield out of the fight.
- Then: a new headquarters if it can be paid for; otherwise an Ore collector on a deposit there (a spent one too, once deep extraction is known), which the economy later deepens into a deep mine; otherwise a market. The new headquarters becomes home, and the normal AI rebuilds from there.

Old ground: the faded ghost of a spent deposit, its collector long destroyed, takes a brand-new collector once deep extraction is known, and the economy then upgrades it into a deep mine. Live deposits are preferred. Spent ones are found from what the side has seen; the usual deposit list leaves them out.

Checked: three tests in `tests/ai-endgame-recovery.test.cjs`. On old ground, with no money for a headquarters, the builders put a collector on a spent deposit in the far corner, and the economy queued its deep-mine upgrade. On land, three workers walk from a falling base to the far corner and found a Command Center there within a minute. Across water, they walk to the shore, board a transport ship, sail to the farthest island and found a Command Center there within 85 seconds.

## Rubble of destroyed buildings (16 December 2026)

Asked for by the player: a destroyed building leaves rubble that stays, for the look of a fought-over town, and building on the spot clears it, as with trees.
- Scenery only: units walk through rubble, it gives no cover, and it never blocks building, clicking or the AI (`addRuin` in `src/simulation.js`; drawn in `src/app.js`).
- It stays until something is built over it (`clearConstructionTrees` now clears rubble too). It is kept in saved games, shows wherever the ground has been explored, and fades in over two seconds. At most 600 ruins are kept, oldest dropped first. Hidden mines and sites under 30% built leave none.
- 64 ways to fall per building (`src/ruins-art.js`; the player said all the rubble looked the same). Each ruin combines its own choices: which way it fell (8 orientations), the shape of the heap (scattered, one tall mound, a fan spilled to one side, a few big blocks), one to three surviving remnants from about 18 (corner walls, a facade with a window, a crater, a fallen slab, beams, a pillar, a tower stump, a broken arch, a wall lying flat, toppled column drums, a slid-off roof, charred posts, bare foundations, a door frame, stairs, scorch, crates, glass), and its civilization's own pieces, each present by chance.
- Insect buildings fall as broken nests, not masonry: a slumped mound of earth and resin, a broken ring of papery wall, with a split dome, exposed comb, tunnel galleries, a burrow mouth, a spire stump or egg husks.
- Symbiote buildings leave torn living matter (flesh, roots, fronds, burst pods, a draped membrane, fungal caps over a frame of ribs and spine) that dries out: fresh until 2 minutes, drying, dried from about 5, and by 10 minutes only the pale skeleton of ribs, spine and dry roots is left, for good. The four stages are drawn per ruin (variant + 64 × stage) and crossfade in `src/app.js`.
- The ruin picture cache grew from 64 to 320 so a battlefield full of rubble (and drying Symbiote remains) is not redrawn while panning.

Checked: a test in `tests/simulation.test.cjs` covers rubble that stays a minute, does not block movement, survives save and load, and is cleared by building over it. Also seen in a browser match (facade ruin beside the headquarters, no errors).

## How units die (16 December 2026)

Asked for by the player: deaths that look like a body actually falling in battle, and remains that decompose very gradually over ten minutes. Nothing here changes the game: it is all drawing, plus how long a corpse effect lasts.
- **Falling (`collapse` in `src/sprite-mesh.js`).** Bodies are no longer rotated like planks or squashed. A humanoid collapses at its joints (knees, hips, torso, head, each lagging the last) and ends lying flat on its back or face. Arms flop to the ground. Weapons and shields slip from the hands and land flat beside the body as solid objects. Tails lie flat.
- **Direction.** It follows the killing blow (`corpseOf` in `src/simulation.js`): a unit facing its attacker falls backward, one hit from behind pitches forward, always away from the shot. A blast throws bodies away from its centre, through the air, never into water. How far depends on three things:
  - *the blast and who set it off* (`_blast` set by `blastDamage` while area damage is applied):
    - a stomp (Heavy Walker, Siege Walker, Enchanted Golem, Troll Brute, Stitched Horror, Brute): about a tile;
    - lightning bolts: about a tile;
    - a gunship's or firepot's splash: about a tile;
    - the Tremor of the Coil: about a tile and a half;
    - artillery shells and the siege "shell" ability: about two tiles;
    - giant creatures' and bombers' blasts: two to two and a half;
    - the ballistic missile and the Hellfire Pillar: up to three;
  - *where the body stood*: right at the centre it flies the full distance, at the edge about two thirds of it;
  - *how heavy it is*: light infantry flies full distance, heavier bodies less, and beasts over about 570 health only fall.
  - A tank or heavy gun without a blast knocks a light body about a tile. Machines, ships and aircraft are never thrown.
  - Saves and replays agree (no randomness).
- **Animals and bugs.** Four-legged animals drop their front legs first and roll onto their side. Dragons spread their wings flat. Bugs' legs splay.
- **Machinery** (tanks, vehicles, walkers, drones, artillery, catapults) breaks into solid pieces: tracks swing open, the turret or top comes off, the hull drops. Pieces are thrown around, more after a shell. It smokes for 40 seconds, then rusts. Enchanted golems crumble into grey stone, with no smoke and no rust.
- **Aircraft** plummet trailing smoke (hover drones and floating sentinels, which stand taller than they are wide, also tip over onto their side), burst into flame and smoke on impact, then lie broken (wings snapped off, tail broken away, nose crumpled) and rust.
- **At sea.** Ships, and anything shot down over water, list, tip further and slide under the water within about a minute, smoking as they go.
- **Decomposition (`decayPass`, `drawBones`, `drawBeastBones`).** Five decay stages, blended continuously over ten minutes, never a jump:
  - flesh bruises and colours brown;
  - flesh rots away while clothes tear, holes growing and rags sagging onto the bones;
  - a real skeleton is left in the body's own size and limp pose (rounded skull, ribs, limbs), and animals and dragons get a skeleton fitted inside their own outline;
  - bugs hollow into a cracked, greying exoskeleton that loses its legs;
  - every team colour browns to the same blackish-brown, so remains stop drawing the eye;
  - once only bones are left (about 4.3 minutes), the remains are slowly buried. They lower steadily into the ground while the ground line at their near edge stays put and covers them, and the stain under them fades with them. They are under the earth just before ten minutes, and only the last sliver fades. Wrecks are buried the same way.
- **Every kind of unit has its own rule** (`fallKind` in `src/sprite-mesh.js`, shared by the corpse drawing in `src/app.js`; `corpseOf` in `src/simulation.js` mirrors it):
  - *Living fliers* (harpies, gargoyles, the Broom Rider, spore fliers, the Winged Hunter) fall as bodies. Their wings fold flat on the ground and do not roll up with the body. They drop without smoke and raise dust, not flame.
  - *Great birds* (Roc and Condor carriers, Condor Spear Rider) fall like beasts, and their wing bones lie flat inside the body's outline.
  - *Ground insects* die like a dead spider: the legs buckle, the body rolls onto its back, and the legs curl in over the belly.
  - *Flying insects* fold their wings down flat; the wings tear away first as they decay.
  - *Spirits* (Ghost Scout, Wraith) fall, then thin to nothing within half a minute, leaving no skeleton.
  - *Carts* (the merchants of six civilizations): the trader falls as a body and becomes a skeleton beside the cart; the cart rolls onto its side as one solid object and weathers.
  - The human Merchant's truck and the Spell Artillery break apart as machines.
  - The Dragon Sage and the Prowler fall as people, not beasts.
  - Balloons, skyships and carriages built as craft still crash, burn and rust.
- **Lit as it lies.** A fallen body's surfaces are lit in their fallen position (each surface's normals turn with it), so a bug on its back has a lit belly and a shaded back, and a body on the ground is lit from above.
- **No waiting.** The fall starts the instant the unit dies and lands in about 0.8 seconds, even the first time a unit type dies facing a given way. A stage whose picture is not drawn yet is replaced by the nearest earlier drawn stage, or by tipping over the picture already on screen; the body is never shown standing again. (Before, the body waited for the pictures to be drawn and could stand for several seconds while the game went on.)
- **Smoothness.** A fall has ten stages drawn in advance, timed like gravity (slow, then fast) over 0.75 s. The fall never runs ahead of the stages the background workers have finished, so the first death of a unit type from a new direction can stretch slightly but never jumps. Until anything is ready, an already drawn picture of the unit tips over instead of a blank. Fresh bones start stained dark and bleach slowly, so the change from body to skeleton is gradual.
- **Limits.** At most 350 bodies at a time, oldest first.

Checked:
- A test in `tests/simulation.test.cjs` covers the ten-minute lifetime, the fall direction, shell throws landing on dry ground, and tanks never being thrown. A second test checks the throw distances (stomp about one tile, bomb about two and a half, missile up to three), the shorter throw at the blast's edge, and that heavy bodies fly less.
- In-game play-test sweep: every unit of all twelve civilizations killed from eight directions, by rifle fire and by tank shells. For each one, sixteen moments of the fall (0.05 s to 1.2 s) and one picture per minute of decay were inspected. Fixes from the sweep: units that blinked out while their first fall stage was drawn, hover drones that stayed upright, and the sudden bright skeleton at about three minutes.
- A second full sweep (12 civilizations, about 180 units) followed the fixes above and found no further problems. It also exposed an older bug in `src/identity-art.js`: some armoured figures read their hand positions before they were set. That threw an error that stopped all drawing; it is now fixed.
- Limits: the death look is drawn from each unit's own model by general rules, not hand-animated per unit. Bodies are not thrown or split per limb.


## A player's game review: AI economies that stalled (16 December 2026)

The player sent the analysis of a 35-minute free-for-all (Wizards, played by them, against Infernal, Symbiotes and Machines on Challenging). They won with 39,000 resources gathered against 4,000-8,000 per AI; no AI army ever passed 19. The Infernal AI stopped gathering at minute 10 and sat on 30 Ore for 25 minutes; the Symbiotes stopped at minute 12 with 15 Ore beside 1,250 of other resources. A replay of the same map with four AIs (`seed 2915239285`) reproduced it and showed why:
- **The fourth AI never thought** when the game advanced in steps of 0.1 s or more: AIs take turns within a 0.2 s round and the round reset before the fourth turn came. Every player whose turn was skipped now gets it before the next round (`tick` in `src/simulation.js`). In the replay the Machines had done nothing at all for 35 minutes.
- **Gathering from a known deposit under fog was refused** without a word (for the player too): the order needed the deposit in sight at that moment. A deposit once found can now be worked from under the fog.
- **Idle workers were sent to deposits without the side's own collector**, where nothing can be mined, so they stood there. They now only go to deposits with a collector.
- **The same impossible site was chosen forever**: an Infernal AI picked an Ore site three tiles from another side's collector every ten seconds for twenty minutes beside 92 Ore. A site that cannot be built is now set aside for a minute so the next deposit is tried.
- **The last collector's Ore was spent on soldiers and research.** Ore is only mined at a collector (65 Ore), so an AI that spent below that after its deposits ran dry could never mine again. An AI now keeps an Ore floor at the collector's price: only a new Ore collector (one at a time), a deep mine, a market, or a first worker may spend it (`oreFloorBlocks` in `src/simulation.js`). Human players have no floor.
- Not fixed, and not a bug: an AI whose collectors are destroyed by raids is denied its Ore, as any player would be. In the replay the Wizards AI lost every Ore collector to the Symbiotes at minutes 18-20 and could not recover; that is the economic war, not a stall.
- Checked: simulation tests (44), browser gameplay and the 26 legacy suites pass. One replay of one map is not a balance claim.

## Bodies that seemed to get up and die again (16 December 2026)

The player saw dead units get up and die again, and a dead unit move while down. A 15-minute four-AI battle showed no unit ever revived and no body ever moved in the simulation, so it is drawing only. A body whose next picture was not drawn yet fell back to any fall picture already drawn, often an early one with the unit still nearly upright; a body thrown by a blast flew as the standing picture when its fall pictures were not ready. Each body now keeps the last picture it was drawn with and never shows an earlier stage of its fall than it already has (`drawCorpse` in `src/app.js`); a thrown body with nothing drawn yet tumbles instead of sailing upright. Not reproduced live on this machine (30 bodies at once fell cleanly before and after), so the fix is to the only paths found that can show it.
- Found the real cause after the player described it more closely (seen several times in two games, mostly with Symbiotes): a living unit whose next picture was still being drawn in the background borrowed any drawn picture of its type and facing, including the fall and dead pictures left by fallen comrades. Live soldiers were drawn lying down while they walked, then stood up when their own picture arrived, and later fell for real (in a different facing, as bodies turn an eighth aside). Symbiotes showed it most because they breathe through six idle poses instead of one. A living unit now never borrows a death picture (`deferUnit` in `src/async-art.js`); checked directly: the old code showed a walking Symbiote and a walking Rifleman as a fallen body, the new code never does.

## Symbiote units read at play size (16 December 2026)

The player found Symbiote units hard to make out in play: at about 30 pixels tall they read as dark blobs. Looked at in the game at 1920 x 1080, default zoom, beside Humans and Insects: the cause was the porous lattice, hundreds of fine strands over near-black flesh, and since it is the part that takes the team colour, the team colour itself was a scribble; a dozen thin whip tendrils added a fuzz on top. Same design, drawn bolder (`src/symbiote-host-art.js`): limb lattice about a quarter of the strands at twice the thickness, torso lattice 3 rows of 6 broad bands instead of 7 of 12, shoulder caps 3 strands instead of 6, no flesh dots between strands or barbs on tendrils, a fifth to a half as many tendrils at half again the thickness, and the flesh a shade lighter so the outline holds against dark ground. Brutes and the Root Colossus now read as bodies in team-coloured straps; all 22 Symbiote units checked.

## End-of-match summary (2026-12-16)

- Battles are found from every hit between enemies (src/match-stats.js), not only deaths. A hit joins a battle when it lands within 7 tiles of a blow struck in that battle in the last 20 seconds, so a moving fight is followed but separate fronts stay apart. A battle ends after 60 seconds without a hit, so a siege on a slowly falling building is one battle. Only fights where something died are kept. Tested on a recorded 25-minute four-AI match (4,810 hits): 26 battles, 8 major. Joining by "a unit that fought there before" or by the whole path of the fight chained the entire match into one battle.
- The report (src/score-ui.js) shows:
  - units killed/lost and buildings destroyed/lost as separate columns;
  - value destroyed/lost, damage dealt and peak army;
  - favourite combat unit (workers, transports and merchants excluded);
  - score, army, worker and population graphs, sampled every 15 s, with numbered battle bands (hover for details);
  - a numbered battle list with each side's units and losses. No prose battle story.
- Saves keep battles in progress and history (checked with Game.restore). Old saves without the new fields still report; their graphs show score only.

## Symbiote bodies (2026-12-16)

- Small Symbiotes are now as tall and bulky as other factions' infantry (scale 1.1 to 1.35).
- Every signature is grown on the body; nothing is held:
  - Talon: bone blades from the forearms;
  - Husk: a carapace slab along the forearm and a bone-overgrown fist;
  - Spore Dart: a bone barrel grown from the forearm;
  - Listener: ear fans;
  - Spitter: a bile sac;
  - Stalker: thick extra limbs from the back;
  - Neural Binder: a glowing bulb on the wrist;
  - Harvester: a bone digging claw and a flesh pouch.
- Every Symbiote has tentacles rising from its back. They flex on their own rhythm in every action (idle, walking, fighting).
- Each kind is a different patchwork of animal parts:
  - Harvester: horse legs with hooves, monkey tail, bear arm;
  - Talon: bird legs and talons, wing, reptile tail;
  - Husk: bear legs, ram horns, reptile tail;
  - Spore Dart: goat legs, wing, monkey tail;
  - Listener: lion legs with paws, tusks, reptile tail;
  - Spitter: lizard legs, bear arm, tusks;
  - Stalker: wing, reptile tail;
  - Neural Binder: human legs, horns, monkey tail;
  - Brute: bear legs and arm, horns, reptile tail;
  - Root Colossus: horns, tusks.
- The Prowler is unchanged.
- Not yet reviewed in a full played match at every zoom level.

## Burst shots drawn behind the shooter (2026-12-16)

- Units that fire 3-round bursts (heavy role and Gunner/Gunship names, e.g. Thrall Enforcer, Heavy Gunner) queue the 2nd and 3rd rounds with a negative `elapsed` (0.08 s and 0.16 s delay). The renderer drew them during that wait. Their flight fraction was then negative, so they appeared half to a full flight length behind the shooter and lifted above its head. app.js now skips projectiles with `elapsed<0`.
- Checked by freezing a Thrall Enforcer mid-burst in three directions.
- Muzzle positions themselves were right: the Thrall Enforcer fires from its gun barrel (same point as the Human Rifleman), and the Subjugator casts from the top of its staff, above its head, by design.
