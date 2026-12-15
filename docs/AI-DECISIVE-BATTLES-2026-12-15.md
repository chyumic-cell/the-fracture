# Decisive battles, rounds 10-24 — 15 December 2026

Source: `node tests/decisive-battles.cjs docs/qualitative/round-1*` (57 game files, AI against AI only; a battle counts as decisive at a value of at least 1,200 and an exchange of at least 3), then `tests/battle-review.cjs` fact sheets for the cited battles. Player games were read as supporting evidence only. Rounds 10-18 logs lost their early events once the 30,000-event log filled, so battles before minute 25-30 of long games are under-represented; round 20 onward keeps routine events last.

Each battle was reviewed in order: (A) as an expert player, (B) against what worked in other games, including the player's own, (C) against classic generalship (Alexander, Hannibal, Napoleon, Sun Tzu, Clausewitz, Lee), and then (D) whether the loser lost to a tactic, which goes in the playbook, or to a bug, which gets fixed.

63 decisive battles. Tags (a battle can carry several): outranged 26, outnumbered 22, economy raid 22, other 13, towers 12, high ground 5, no response 3. Losses cluster on Insects (15), Symbiotes (12) and Elders (7).

## Tactics kept in the playbook

- Early rush on an exposed Ore field (round 21 game 2): Insects reached the Symbiote Ore field at 1:35 with five Acid Spitters, then Elders finished the base. A side whose income sits beside the enemy road must have soldiers before its second round of collectors.

| Pattern | Example | Lesson | AI status |
| --- | --- | --- | --- |
| Area damage against a packed army | Round 10 game 3, minute 29: 24 Wizards with 12 Fireballs and two Quagmires killed 59 Symbiotes (32 Spore Darts, 21 Talons) for the loss of 2. 47 of the 82 Symbiote losses had no unit as killer. | Do not advance shoulder to shoulder into known splash or blast powers (Napoleon's skirmish order; Hannibal kept his line loose against elephants). | **New.** The AI advances in open order (Scatter) when it has seen splash units or buildings with damaging powers. Players get a Scatter formation button. |
| Defended ground struck again the same way | Round 19: Insects lost 30-50 units three times at the same Dragon tower line. | Clausewitz's culminating point: an assault that failed should not be repeated without a stronger force or a different point of attack. | **New.** Targets within 16 tiles of an assault that failed in the last six minutes lose score for each failure, until the army is 1.6 times the force that failed. |
| Stealthed raiders on remote mining | Round 18 game 3, minutes 32-35: two Goblin Sappers killed 22 Wizards workers and 2 Healers, 106 tiles from the Wizards home, while 85 Wizards soldiers stood elsewhere. | Sun Tzu: attack where the enemy is unprepared. The defender must answer losses it cannot see. | Attack side kept. Defence **fixed**, see below. |
| Range and towers against melee | Round 12 game 3: Elders archers and spellweavers against Primates Club Warriors; round 18 game 5: Myth towers against Kobold Slingers (exchange 5.6 and 7.2). | Fight where the enemy cannot reply; meet range with cover, flanks or speed, not a frontal walk. | Existing combined-arms, tower-support and withdrawal logic. The unanswerable-fire escape added this round covers units that cannot target their attacker at all. |
| Concentrated waves against a home army | Round 12 game 1, minutes 15-18: 37 Machines Blade Drones, with Pulse Sentries in support, killed 60 Soldier Ants for the loss of 2 (exchange 32.8). | Mass at the decisive point. Also a matchup note: Blade Drones' anti-light bonus one-shots 30 HP ants, so ant swarms trade badly against them. | Recorded as a matchup observation, not a balance claim. |

## Losses caused by AI faults, and fixes

| Fault | Evidence | Fix |
| --- | --- | --- |
| No reaction to attackers it cannot see | Round 18 game 3 (above): 3 minutes of losses with no detector sent and workers left in place. | `hiddenAttackers` in `src/ai.js`: when its own units are hit with no visible enemy in range, the AI pulls workers within 12 tiles back home, sends the nearest detector with up to 8 armed escorts, and production treats stealth as seen for 5 minutes (detectors are valued). |
| Repeating a failed assault | Round 19 Insects (above). | Repulse memory in target selection (above). |
| Packed advance into Fireballs | Round 10 game 3 (above). | Open order against known area damage (above). |
| Ranged units that cannot answer a ship or flyer | Round 19 game 3: Myth Centaur Archers died to a Dreadnought without firing. | Unanswerable-fire escape in `src/ai-combat.js`. |
| Defenders chasing uphill in separate groups | Round 19 game 1 (full-log replay), minutes 18-20: Symbiotes with twice the army fought Dragons on ground 2.5-3 levels higher, 25-46 tiles from home, in six overlapping groups, trading 0.16-0.32. | Height now counts in the strength estimate (20% more above, 10% less below), so defenders hold back from high ground they cannot win on. Engaging piecemeal is still open. |
| Piecemeal landings | Round 19 game 3: Reptilians landed 20 of 53 units, exchange 0.71. | Under review; the island survey and full ferries change the island game first. |
| Melee on the beach under a ship's fire | Round 20 game 2, minutes 34-39: one Primates Outrigger Scout killed 58 Reptilian Ironhand Frontiersmen (60 sent in two waves) without loss. | Land units with under 2.5 reach no longer target ships and step out of their reach (`src/ai-combat.js`). |
| Last stand called at minute 2 | Round 20, all games: eleven of twelve sides sent every unit, workers included, to attack after spending their opening stock. | `hopeless()` keeps a side alive while it has a builder or anything in production (`src/simulation.js`). |
| Loading troops under enemy warships | Round 21 game 1, minute 24: two Human warships sank six loaded Legion Transports at the Reptilian dock (31 units, nothing killed). | A sortie under fire from ships its escorts cannot match unloads at the pickup point and waits (`src/ai-logistics.js`). |
| No soldier before the first rush | Round 21 game 2: Symbiotes held a 1,020 Ore reserve, trained no soldier and lost every Harvester at minute 3-4. | Up to three basic soldiers come before any savings goal (`src/ai-economy.js`). |
| A massed army against a town without one | Round 22 game 1, minutes 37-42: Insects at 200/200 (40 melee, 26-32 siege) destroyed the Wizard town: 10 residences, 6 academies, the hall and every mine. | Playbook: a maxed army that moves together ends a rival whose army is spent. Wizards' 25 Familiars bought no fighting power; scouts above the wanted number are no longer trained as an army (`src/ai-economy.js`). |
| Not finding the last rival | Round 22 game 3, minutes 34-50: Symbiotes (200/200, 2,000 Ore) never found the Primate base and the game ran out. | Search points follow each direction to the real map edge (`src/ai.js` likelyEnemyAreas). |
| Unable to rebuild after losing the town | Round 22 game 2: Reptilians kept their Capture Pens and 833 Ore for 25 minutes with no builder. | One builder may always be trained when none is left, beyond housing and any Ore reserve (`src/simulation.js`, `src/civ-mechanics.js`, `src/ai-economy.js`). |
| Raiding a side with no soldiers | Round 23 game 2, minutes 2-4: Human and Dragon raiders killed every Elder worker; the Elders had two Goblin Scouts and no fighter. | Playbook: early raids on an undefended economy decide four-player games on small maps. Fix: the first barracks trains fighters and the three-soldier rule ignores scouts (`src/ai-economy.js`, `src/ai-bases.js`). |
| A game that cannot end | Round 23 game 2, minutes 18-50: four Human Riflemen hid near their ruins while 200 Dragons knew no target. | Stale ground is revisited while a rival lives, its last-seen buildings first (`src/ai.js`). |
| Spending the last Ore on an unfinished plan | Round 24 game 1, minute 6: Myth paid 280 of 310 Ore for deep extraction, then could not pay the 180-Ore deep mine or a 65-Ore collector and stalled for 20 minutes. | Deep extraction is bought only with the deep mine's price left over (`src/civ-mechanics.js`). |
| A side that cannot earn but is not beaten | Round 24 games 2 and 3: an Infernal and a Symbiote builder with 25 and 28 Ore and no collector stood for 13 and 30 minutes. | A side with no way to bank resources and an unchanged stock for 90 s counts as beaten, so its soldiers make a last attack (`src/simulation.js`). |
| Waves into a tower line | Round 24 game 1, minute 19: Night attacked the Human towers in three waves and lost 35 units to 2. | Playbook: a standing tower line is not taken by repeated waves. Not changed in code. |
| Island fortress with air power (player) | Player game 16 December 2026, Wizards on small islands: no army until minute 15, towers along the shore from minute 4, deep extraction by minute 15, then 157 bombers across the water. Won at minute 151. | Playbook `airFortress` (`src/ai.js`): a shore ring of towers paid from banked Ore, and strike aircraft instead of ground troops on an isolated island. |
| Doomsday plan (player's idea) | A falling home with 1-4 builders left. | The builders flee to the known ground farthest from every enemy, on foot or by ship or air transport, and start again: a headquarters, else a collector (a spent deposit too, later deepened), else a market (`doomsday` in `src/ai-logistics.js`). |

## Not faults

- Round 20 game 1, minute 30: Elders took a Machines outpost (exchange 3). Machines had 4 units left, a consequence of the minute-2 last stand above.
- Round 20 game 3, minute 43: Symbiotes razed what remained of Wizards, who had fallen at minute 16.

- Round 18 game 4, minute 20: Primates killed 31 Night Ghoul Laborers with no defenders present. Night had been losing units every two minutes from minute 8 (17, 6, 14, 14, 20, 24, then 51). The raid was a finishing blow on an army already lost, not a missed response.
- Round 18 game 5, minute 35: Dragons killed 7 Myth Satyr Workers with no response; Myth had 2 armed units left.

These battle notes are qualitative. They do not establish balance across all matchups.
