# Round 19 review, decisive-battle fixes and AI situation awareness - 15 December 2026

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
