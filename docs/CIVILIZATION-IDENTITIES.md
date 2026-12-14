# Twelve civilizations, twelve ways to play

Implemented 8 December 2026 in src/civ-mechanics.js (shared engine) and src/civs/<id>.js (one module per civilization); the in-game tooltips are generated from those modules and are the exact numbers. Civilization technologies cost mostly Oil and Aetherite (tier 1: 40/60/60, tier 2: 60/80/90, tier 3: 80/100/110 plus 30 Rift Crystals) so they do not compete with the army for Ore. The Technologies lines below are generated from the game data; the rest is a summary and the modules win where they differ. Goal: civilizations as different as StarCraft's races or Age of Mythology's peoples. Each one changes *how you play*, not just its numbers.

Only three things must be true of every civilization:

1. A way to trade: a market and merchants.
2. Air, ground and sea units.
3. Deep-mining upgrades, so resources never truly run out.

Everything else may differ. Project rules still apply: the four resources (Ore, Oil, Aetherite, Rift Crystals) plus the existing special counters (Reptilian Captives, Symbiote Biomass); exactly twelve civilizations; no historical Ages; no campaign changes; existing building and unit models are reused. Buildings and units may be renamed and repurposed; nothing below needs a new model.

What disappears: the six "+12% damage / +2 armor" technologies every civilization shares, the templated "Training / Mastery / Field Survey" names, and the identical utility technologies. Each civilization gets its own.

Each civilization below has:
- **Core mechanics**: the rules only it plays by (the StarCraft layer).
- **Economic building**: what it is actually for.
- **Signature units**: abilities nobody else has (one active ability button per unit, usable by the AI).
- **Technologies**: replacements for the generic ones.
- **Weakness**: what it is bad at, so the differences matter.

---

## Humans: combined arms
*StarCraft's Terran.*

**Core mechanics**
- **Add-ons**: production buildings take physical extensions that unlock units (they already have ten; no one else gets this many).
- **Siege mode**: Self-Propelled Artillery deploys: range ×1.6, splash, cannot move. Undeploying takes 3 s.
- **Field repair**: Engineers repair vehicles, aircraft and ships in the field, not only buildings. Medics heal infantry.
- **Recon sweep**: the Command Center reveals any area for 8 s (60 s cooldown).

**Economic building**: Engineering Depot. Industrial loading (18-resource loads, faster extraction nearby) and the vehicle repair yard: vehicles within 10 tiles regenerate.

**Signature units**
- Self-Propelled Artillery: *Siege Mode* (toggle).
- Commando: *Cloak*: invisible for 15 s; the first shot from cloak deals triple damage.
- Medic: *Stim Field*: nearby infantry +40% attack speed for 6 s, costing them 10% of their health.

**Technologies** (replacing the generic weapons and armor lines): Suppressive Fire (barracks rifles and gunners slow the targets they hit by 30% for 2 seconds); Trench Doctrine (barracks infantry holding position or standing idle take 35% less damage); Reactive Armor (each Vehicle Factory unit ignores one hit every 10 seconds); Field Workshops (vehicles regenerate 2 health per second after 8 seconds out of combat); Laser Designation (aircraft hits mark targets: they take 15% more damage from every source for 5 seconds); Ejection Seats (destroyed aircraft refund 40% of their cost).

**Weakness**: no regeneration without Engineers or Medics; strong only when the branches work together.

---

## Reptilians: the Dominion
*Age of Mythology-style conversion, StarCraft-style mind control.*

**Core mechanics**
- **Captives economy** (already theirs): biological kills yield Captives; thralls are trained from Captives.
- **Domination**: the Subjugator takes permanent control of an enemy biological, non-elite unit.
- **Venom**: legion weapons poison (damage over time, stacking up to three times).

**Economic building**: Watch Spire. Guarded labor (extraction faster nearby) and **slave pits**: Captives stored near a Watch Spire produce 1 Ore every 6 s each, up to 10.

**Signature units**
- Subjugator: *Dominate* (45 s cooldown).
- War-Beast: *Devour*: kills a biological enemy below 25% health outright, heals 40%, and yields a Captive.
- Imperial Guard: *Shield Wall* (toggle): −60% ranged damage, −40% speed.

**Technologies** (replacing the generic weapons and armor lines): Legion Venomcraft (legion Barracks weapons poison: 2 damage per second for 4 seconds, stacking three times); Legion Scale Shields (legion Barracks units take 20% less ranged damage); Predatory Conditioning (beasts and thralls heal 20% of the damage they deal); Beast Hide Grafting (beasts regenerate 2 health per second); Imperial Fire Control (war Foundry and Sky Aerie units deal 35% more damage to buildings); Foundry Plating (no single hit can take more than 20% of a War Foundry unit's health).

**Weakness**: weak economy without kills; Captives dry up against machines and constructs.

---

## Machines: the network
*StarCraft's Protoss.*

**Core mechanics**
- **Energy shields**: every machine unit has a shield worth 30% of its health that recharges after 6 s without damage.
- **Power network**: production buildings work at full speed only within 10 tiles of the Central Kernel, a Reclamation Station or a Charge Node; unpowered production runs at half speed.
- **Repair network** (already theirs): repairs consume Ore.

**Economic building**: Reclamation Station. A network node, plus **salvage**: any unit destroyed within 10 tiles, yours or the enemy's, returns 20% of its Ore cost. Repair Drones are built here.

**Signature units**
- Command Relay: *Recall*: teleports up to 10 units around it back to the Central Kernel.
- Hunter-Killer: *Overclock*: +60% attack speed for 6 s, then shuts down for 3 s.
- Juggernaut: *Fortress Mode* (toggle): cannot move, +50% range, shields recharge twice as fast.

**Technologies** (replacing the generic weapons and armor lines): Target Sharing (machines deal 20% more damage to a target another machine hit in the last 2 seconds); Shield Capacitors (energy shields hold 50% of health instead of 30%); Distributed Interception (anti-air hits on aircraft also strike a second aircraft within 3 tiles for half damage); Ablative Plating (the first 30 damage a machine takes every 15 seconds is absorbed); Network Overcharge (powered production runs 25% faster); Salvage Protocols (salvage returns 35% of Ore cost instead of 20%).

**Weakness**: no organic healing; cut the network and production halves.

---

## Colony Insects: the hive
*StarCraft's Zerg.*

**Core mechanics**
- **Morphing**: a Worker Ant *becomes* the building it constructs (it is consumed), and buildings cost 20% less.
- **Pheromone ground** (creep): within 12 tiles of the Queen Chamber, Nutrient Extractors and Pheromone Relays, insects move 25% faster and regenerate.
- **Swarm**: +5% damage for each nearby insect, up to +25%.

**Economic building**: Nutrient Extractor. Spreads pheromone ground, feeds royal jelly (+2 health per second within 8 tiles) and hatches Scout Ants (foragers).

**Signature units**
- Bombardier Caste: acid shells leave a corrosive pool for 4 s.
- Sapper Termite: *Burrow*: hidden while still; unburrowing next to a building detonates for heavy damage.
- Royal Guard: *Brood Guard* aura: nearby insects take 20% less damage.

**Technologies** (replacing the generic weapons and armor lines): Armor-Cracking Mandibles (melee hits strip 1 armor for 6 seconds, stacking to 4); Molting (insects regenerate 3 health per second after 6 seconds out of combat); Acid Glands (ranged insect hits burn for 3 damage per second for 3 seconds); Resin Bulwark (siege castes take 30% less melee damage); Paralytic Sting (flying insects slow ground targets by 40% for 2 seconds); Swarm Flight (flying insects move 20% faster).

**Weakness**: individually fragile; away from pheromone ground the swarm is slow and does not heal.

---

## Primates: warbands
*Age of Mythology's Norse: strength from fighting.*

**Core mechanics**
- **Veterancy**: units gain ranks from kills (3 ranks, each +10% damage and +10% health).
- **Spoils of the hunt**: each kill by a primate unit gives +3 Ore (+10 for buildings). The army pays for itself.
- **Muster**: War Circle and Hunting Grounds train 30% faster while an enemy is within 20 tiles.

**Economic building**: Gathering Yard. A war camp: units within 8 tiles regenerate; workers killed within 12 tiles have their cargo saved; Runners are trained here.

**Signature units**
- Silverback Champion: *War Roar*: nearby primates +25% damage for 8 s.
- Shieldback: *Taunt*: forces nearby enemies to attack it for 4 s.
- Great Stone Thrower: boulders stun for 1 s.

**Technologies** (replacing the generic weapons and armor lines): Bone-Breaker Blows (melee hits have a 12% chance to stun for 1 second); Battle Rage (melee warriors attack 30% faster below half health); Barbed Javelins (ranged hits bleed for 2 damage per second for 4 seconds and slow by 15%); Hunter's Evasion (hunting Grounds units dodge 20% of ranged attacks); Boulder Shatter (siege impacts also hit enemies within 1.5 tiles for 40% damage); Crew Repair (siege engines regenerate 1.5 health per second).

**Weakness**: no air force beyond the Aviary; a passive Primate economy falls behind.

---

## Wizards: spellcraft
*Age of Mythology's god powers.*

**Core mechanics**
- **Spellbook**: each academy grants one civilization-wide spell, cast anywhere you can see, paid in Aetherite, with a long cooldown:
  - Evocation: *Fireball* (area damage).
  - Alchemy: *Mass Mend* (area heal).
  - Enchantment: *Blink* (your units within 6 tiles of the Enchantment Academy teleport to a visible point).
  - Transfiguration: *Quagmire* (enemies within 3 tiles of a point are slowed by 60% for 8 s).
  - Warding: *Aegis* (allies in an area are invulnerable for 4 s).
  - Grand Academy: *Meteor* (huge damage, very long cooldown).
- **Mana wards**: every wizard unit has a small ward that absorbs damage and recharges.

**Economic building**: academies (no depot). Discipline-led extraction (already theirs).

**Signature units**
- Transfigurer: *Polymorph*: turns an enemy unit into a harmless familiar for 8 s.
- Grand Wizard: casts spells at half cooldown when standing near the target.
- Healer: heals continuously instead of in bursts.

**Technologies** (replacing the generic weapons and armor lines): Chain Lightning (spell projectiles leap to a second enemy within 3 tiles for half damage); Protective Weaving (mana wards hold 40% of health instead of 20%); Stone Skin (golems reflect 20% of melee damage back at the attacker); Living Stone (golems regenerate 3 health per second while not moving); Familiar Bonds (magical creatures dodge 25% of attacks); Creature Charms (each magical creature survives one lethal hit, once, at 1 health).

**Weakness**: expensive, fragile units; spells on cooldown leave them exposed.

---

## Elder Races: the Alliance
*Age of Mythology's god choices.*

**Core mechanics**
- **Racial synergy**: +6% damage for each different race fighting nearby (elf, dwarf, orc, troll, goblin), up to +30%.
- **Guild perks**: each completed guild hall gives a civilization-wide perk: Elven Grove units move 8% faster; Dwarven Runeforge buildings +20% health; Orc War Hall training +15%; Troll Hall units regenerate; Goblin Artifice Workshop siege +1 range.
- **Council Decree**: the Council of the Five chooses one of three permanent decrees, and choosing one locks out the others:
  - Dwarven Ascendancy: armor and siege.
  - Elven Ascendancy: range and speed.
  - Orcish Ascendancy: melee damage and cheaper troops.

**Economic building**: Resource Hall. A weigh-house (+5 load nearby) and **guild tithe**: +1 Ore every 10 s for each completed guild hall.

**Signature units**
- Elf Archer: *Volley*: arrows rain on an area.
- Orc Berserker: *Bloodlust*: every kill heals and speeds it up.
- Goblin Sapper: *Demolition Charge* against buildings.
- Troll Brute: regenerates fast.

**Technologies** (replacing the generic weapons and armor lines): Runic Bolts (dwarven ranged weapons ignore armor); Mithril Plates (dwarves take 25% less ranged damage); Elven Precision (elves gain +1 range, and their first hit on each new target deals 50% more); Woven Wards (elves dodge 20% of attacks); Orc Assault Craft (orcs heal 25 health on every kill); Trollhide War Harness (trolls regenerate 5 health per second instead of 3).

**Weakness**: lone races are weak; the Alliance needs mixed armies.

---

## Mythological Peoples: rites and heroes
*Age of Mythology's Greeks.*

**Core mechanics**
- **Rites** (minor-god choice): at the Oracle Temple, then the Stone Circle, choose one of two Rites at each step, permanently:
  - Rite of Ares (damage) or Rite of Hermes (speed and gathering).
  - Rite of Hephaestus (buildings and siege) or Rite of Apollo (healing and sight).
- **Heroes**: Centaur Archers and the Minotaur Champion deal triple damage to giants and legendary beasts.
- **Sacred ground**: units near Sentinel Statues and temples get +2 armor.

**Economic building**: Sacred Resource Extractor. Consecration (workers within 10 tiles start at full rhythm) and a **sacred spring**: units within 8 tiles regenerate.

**Signature units**
- Gorgon Seer: *Petrify*: stuns a target for 3 s.
- Hydra: grows a head with each kill (+10% damage, up to +50%) and regenerates.
- Minotaur Champion: *Charge*: rushes a target and knocks it back.

**Technologies** (replacing the generic weapons and armor lines): War Charge (training Courtyard and Labyrinth units deal double damage with the first hit on each new target); Bronze Aegis (minotaurs take 30% less melee damage); Oracle's Eye (ranged units gain +1 range); Feather Wards (harpies and rocs dodge 25% of attacks); Cyclopean Crushing (cyclops Quarry units deal 50% more damage to buildings); Titanic Hide (beast Sanctuary and Great Pantheon creatures regenerate 3 health per second).

**Weakness**: few, expensive heroes; Rites lock out alternatives.

---

## Draconic Civilization: bloodlines and hoard
*Zerg-style evolution with a dragon's hoard.*

**Core mechanics**
- **Growth**: Dragon Whelps mature into Mature Dragons after 3 kills or 3 minutes alive (with Elder Bloodline researched). Units evolve rather than being trained at full size.
- **Hoard power**: dragons deal +1% damage per 100 Ore in the treasury, up to +25%. Saving is a weapon.
- **Kobold labor** (already theirs): hoard stewardship.

**Economic building**: Ember Well. Workers within 10 tiles keep the hoard extraction rate even when the treasury is low; dragons within 8 tiles bask and regenerate; Kobold Scouts are trained here.

**Signature units**
- Ancient Dragon: *Inferno*: a sweeping breath that sets an area burning.
- Dragon Sage: *Rekindle*: heals dragons and drakes nearby.
- Kobold Slinger: firepots ignite targets.

**Technologies** (replacing the generic weapons and armor lines): Kobold Firecraft (kobold weapons ignite targets for 3 damage per second for 3 seconds); Draconian Scale Harness (draconians take 25% less ranged damage); Drake Breath Conditioning (drake attacks also scorch enemies within 1.5 tiles for 40% damage); Drake Obsidian Scales (drakes cannot be slowed or stunned); Dragon Flame Maturation (dragons deal 40% more damage to buildings); Elder Wing Protection (flying dragons regenerate 3 health per second after 6 seconds out of combat).

**Weakness**: slow, costly start; spending the hoard weakens the dragons.

---

## Night Kingdom: undeath and blood
*Necromancy and shape-shifting.*

**Core mechanics**
- **Raise the fallen**: while you have a Revenant Laboratory, biological corpses of either side within 10 tiles of it or 6 tiles of a Blood Mage rise as Revenant Soldiers, one every 6 s, for 20 Ore each.
- **Blood**: vampires heal 20% of the damage they deal (a green pulse shows the feeding).
- **Feral**: lycans deal +40% damage below half health.

**Economic building**: Night Citadel (no depot). Tireless ghoul labor (already theirs).

**Signature units**
- Ancient Vampire: *Blood Drain*: damages every enemy nearby and heals itself by the total.
- Wraith: *Phase*: cannot be targeted for 3 s.
- Blood Mage: *Blood Rite*: spends its own health to heal allies.
- Stitched Horror: bursts on death, poisoning the area.
- Vampire Operative: *Mesmerize*: stuns an enemy unit within 5 tiles for 2.5 s.
- Lycan Tracker: *Howl*: lycans within 6 tiles attack 30% faster and move 20% faster for 6 s.

**Technologies** (replacing the generic weapons and armor lines): Vampire Anatomical Marksmanship (vampire Marksmen land 15% of shots as triple-damage headshots); Vampire Ballistic Weave (vampires heal 35% of the damage they deal instead of 20%); Lycan Pack Strikes (lycans deal 6% more damage for each lycan within 5 tiles, up to +24%); Lycan Dermal Regeneration (lycans regenerate 2 health per second); Revenant Ordnance Binding (revenants explode on death for 30 damage within 2 tiles); Revenant Reinforced Bodies (each revenant rises once at 30% health when first destroyed).

**Weakness**: needs corpses and contact; fragile at range against massed fire.

---

## Infernal Empire: sacrifice and summoning
*StarCraft's warp-in, Age of Mythology's sacrifice.*

**Core mechanics**
- **Sacrifice**: lesser demons can be sacrificed at the Sacrificial Altar for resources (half of each resource in their cost back).
- **Summoning**: Greater Demons and Archdemons are summoned at the Summoning Circle by consuming lesser demons within 8 tiles worth half the demon's Ore cost and paying the other half; they cannot be trained over time.
- **Hellgates**: the Abyssal Gate's *Open Hellgate* power sends your units within 6 tiles of the gate to a point beside one of your Ash Towers (60 s recharge).
- **Hellfire**: legion attacks burn.

**Economic building**: Soul Furnace. Fuelled labor (workers within 10 tiles get the fuel boost without spending Oil) and a **soul harvest**: any unit dying within 10 tiles, on any side, gives 8 Ore.

**Signature units**
- Archdemon: *Rain of Fire* (area burn).
- Tormentor: *Torment* aura: nearby enemies are slowed.
- Gargoyle: *Stone Form*: lands and becomes invulnerable but immobile for 6 s.

**Technologies** (replacing the generic weapons and armor lines): Legion Hellfire Tempering (legion Gate weapons burn for 2 damage per second for 3 seconds); Legion Basalt Harness (the first 25 damage a Legion Gate unit takes every 12 seconds is absorbed); Hellbeast Fury Binding (hell Kennels beasts heal 20% of the damage they deal); Bound Beast Carapace (hell Kennels beasts reflect 20% of melee damage); Siege Pact Amplification (summoning Circle siege fiends also hit enemies within 1.5 tiles for 40% damage); Greater Demon Wards (no single hit can take more than 15% of a greater demon's health).

**Weakness**: power arrives in bursts; losing the lesser host slows everything.

---

## Symbiotes: one body
*Zerg biology, taken further.*

**Core mechanics**
- **Shared tissue**: 30% of the damage a symbiote takes is spread across nearby symbiotes. Focused fire is blunted; area damage is devastating.
- **Infestation**: biological enemies dying near a Reclamation Vat rise as Husks under your control, paid in Biomass.
- **Living tissue**: every organism regenerates slowly at all times.
- **Vein network** (already theirs): linked collectors transfer loads directly.

**Economic building**: Digestive Pit. A vein node, plus **digestion**: biological enemies dying within 12 tiles give +1 Biomass; your organisms nearby regenerate faster.

**Signature units**
- Root Colossus: *Take Root* (toggle): immobile, +60% range, heals nearby organisms.
- Carapace Beast: *Absorb*: takes the damage aimed at allies around it for 5 s.
- Neural Binder: *Neural Spike*: stuns an enemy unit for 3 s; it takes 30% more damage for 5 s.

**Technologies** (replacing the generic weapons and armor lines): Predatory Tendril Growth (melee hits slow targets by 30% for 2 seconds); Flexible Surface Tissue (organisms regenerate 1 health per second instead of 0.5); Corrosive Graft Evolution (hits strip 1 armor for 6 seconds, stacking to 4); Carapace Graft Layers (organisms take 20% less ranged damage); Neural Spore Guidance (ranged organisms gain +1.5 range); Cortex Membrane Wards (shared tissue spreads 50% of damage instead of 30%).

**Weakness**: area damage spreads through the shared tissue; Biomass depends on biological enemies.

---

## The Age of Mythology layer (9 December 2026)

Each civilization now differs at its core loop, not only in combat rules: its own power currency, earned
its own way, spent on a patron of its own.

**Favor** is the title; every civilization has its own currency under it (the top bar shows only its own name, e.g. "ROYAL JELLY"; capped at 150). None depends on anything pre-existing on the map: each civilization makes, breeds, kills or causes its own. A test (tests/patrons.test.cjs) requires twelve distinct names, none a resource and none earned by gathering.

| Civilization | Currency | How it is earned |
|---|---|---|
| Humans | Command | Each completed military building generates it over time |
| Reptilians | Captives | Killing living enemies; Devour and Take Captive |
| Machines | Charge | Each Charge Node in the power network |
| Insects | Royal Jelly | The hive breeds it: 1.5 per warrior hatched, 0.5 per worker |
| Primates | Renown | Kills, and more for every rank a warrior gains |
| Wizards | Mana | Academies hum with it; idle Apprentices standing beside an academy study and earn far more |
| Elder Races | Accord | Grows with the square of the number of different races whose halls you hold |
| Mythological Peoples | Offerings | Brought to temples and sacred sites |
| Draconic Civilization | Dread | Fire spreads it: blows from Kobold Slingers and dragons, double against buildings; every living dragon radiates it |
| Night Kingdom | Blood | Every blow a vampire lands, and each of your own fallen (not workers or summons) gives its blood back |
| Infernal Empire | Souls | Every death, friend or foe, near Infernal forces; more beside the Soul Furnace and from sacrifices |
| Symbiotes | Biomass | Living enemies dying near your organisms |

**Patrons.** Early in the match each civilization pledges to one of three figures of its own at the
headquarters (exclusive, 60 Ore, 10 s): generals, legendary monsters, founding heroes, famous dragons and
vampire nobility, never generic gods. Each gives a lasting bonus and a patron power (30 of the civilization's own favor;
60 s recharge). Examples: General Hale Vance (vehicles +15%, Artillery Barrage), Sszarak
the Coil-Mother (melee +15%, Venom Cloud), Queen Vessa the Broodmother (production +20%, Brood Burst
summons six Soldier Ants), Daedalos the Builder (production +15%, Release the Minotaurs), Countess Elisabet
Varga (+8% damage, Crimson Night), The Maw Beneath (melee +15%, Devouring Swarm). The full list is in
`src/civ-mechanics.js` (PATRONS) and in-game tooltips.

**Structural rules.** Primate Club and Spear Warriors can construct and repair buildings (they cannot
gather). Wizard Apprentices study beside academies for Mana. Insect workers become their buildings.

**Signature soldiers.** Each civilization's basic, always-trained soldier carries an ability that
expresses its identity: Rifleman Stim Pack, Legionnaire Take Captive, Blade Drone and Pulse Sentry Shield
Overcharge, Soldier Ant Frenzy, Club Warrior War Cry, Spellguard Arcane Bolt, Orc Warrior Battle Fury,
Centaur Archer Fleet Hooves, Kobold Slinger Firepot, Vampire Duelist Blood Frenzy, Imp Skirmisher Blood
Pact, Talon Mend Tissue. Basic soldiers also carry identity in their stats (cheaper, frailer Soldier Ants
and Kobold Slingers; tougher, pricier Club Warriors and Legionnaires; armoured Pulse Sentries; longer-ranged
Spellguards; harder-hitting Orc Warriors; faster Centaur Archers).

**Visible feedback.** Every rule shows itself: floating labels and rings for ability and power names,
ranks, spoils, captives, salvage, shields and wards, morphs, raised dead, infestations, sacrifices, souls,
hoard fire, alliance bonuses, favor earned, and an announcement when a civilization technology or patron
completes.

**Fixed along the way.** The Elder, Mythological, Draconic and Infernal economic buildings hooked a
gathering function under the wrong name and had never taken effect; they now do.

## Broods: the two horde civilizations (9 December 2026)

Colony Insects (Soldier Ant, Acid Spitter) and Symbiotes (Talon, Spore Dart) hatch their basic soldiers
three at a time. One order costs what one soldier costs elsewhere and takes one population; each body has a
third of the health, damage and population and is drawn smaller. A horde army has three times as many
bodies: it can split, raid several places, surround and absorb focus fire, but area damage (barrages,
splash, burns) hits every body at full strength, so it is the natural counter.

Brood health (round 16): each body has its share of the health plus 20%. Every body that dies takes its damage with
it, so an evenly split brood lost each fair fight; across rounds 10-16 Soldier Ants, Talons and Spore Darts traded at
0.1-0.76 of their full cost. Damage and population are still split evenly.

Rules that keep a brood worth one soldier, not three:
- Armor is pierced as one creature: a brood body subtracts a third of the target's armor.
- Flat heals and regeneration on a brood body are a third as large; Mend Tissue from one Talon heals a third.
- Anything paid per death or kill counts a brood body as a third: Captives, Biomass, Renown, Souls, spoils,
  veterancy kills, Husk infestation. Night raising is unchanged (it is already limited to one corpse every
  6 seconds).
- The Insect swarm bonus and Frenzy count brood bodies as a third of an insect.
- The AI counts a brood as one unit for its army size, attack thresholds and strength estimates.

Brood sizes vary: Soldier Ant 5, Acid Spitter 3, Warrior Lancer 2 (Insects); Talon 2, Spore Dart 3,
Listener 2 (Symbiotes). Population is pooled across every unit and rounded up, so after enough bodies of
any brood types die to free a whole population, another order of any type can be placed.

Tested in tests/brood.test.cjs.

## Structural rules: each civilization breaks the shared template (9 December 2026)

| Civilization | Rule |
|---|---|
| Infernal Empire | Buildings are summoned, not built: choose one from the Build menu with no worker selected and place it within 9 tiles of any demon or Infernal building; a portal opens and it forms over its build time. With every building lost, a surviving demon can still summon. (tests/infernal-summon.test.cjs) |
| Draconic Civilization | No houses: the hoard is the population. Each Hoard Throne houses 20 and each Treasure Vault 15; beyond that, each 18 points of stored treasure (Ore and Oil 1, Aetherite 1.5, Rift 3) houses one more, so spending the hoard shrinks the army cap. |
| Primates | No houses: each war hall adds 8 population and every point of Renown the tribe has ever earned adds one. |
| Night Kingdom | Buildings stand in mist: an enemy sees or targets one only with a unit or building of its own within 4.5 tiles, a scanning detector within 13, or for 4 s after the building attacks. (tests/night-mist.test.cjs) |
| Reptilians | Every structure is armed with venom spitters. |
| Humans | Infantry garrison buildings (headquarters 10, production halls 6, others 4) and fire out with their own weapons, +1 range; a destroyed building throws its garrison out, hurt. Right-click a building with infantry; Release garrison on the Orders tab. The AI garrisons when attacked. (tests/garrison.test.cjs) |
| Mythological Peoples | Sacred Minotaur (20 Offerings), Storm Harpy (30) and Temple Chimera (45, breathes fire) are paid with Offerings plus a little Ore, beside the ordinary army. |
| Elder Races | Each race trains its own worker: Dwarf Miner (Ore and Aetherite +35%), Elf Forager (Oil and Rift +35%), Goblin Tinker (builds 60% faster, gathers 10% slower). |
| Symbiotes | The colony moves: a building uproots, crawls to a right-clicked point at 0.7 tiles/s and takes root there (6 s); it cannot produce or fight while moving. Collectors stay behind. The AI pulls badly wounded buildings back toward its headquarters. (tests/symbiote-crawl.test.cjs) |
| Machines, Wizards, Insects | No walls (force field, ward, pheromone ground), as described above. |

New units and workers reuse existing models (a unit may borrow another's model), so no new artwork was imported.
Tested together in tests/structural.test.cjs.

## Special attacks for every unit (9 December 2026)

Every combat unit of every civilization now has a special attack: a button ability (key Q), fire breath, or
an automatic special attack that fires on its own every so often, for players and the AI alike. Each is
explained on the unit's panel when it is selected and in its tooltip.

- **Fire breath** (automatic): Drakes, Armored Drakes, Wyverns, Dragon Whelps, Mature and Ancient Dragons;
  Hellhounds, Greater Demons and Archdemons. A cone of fire at the nearest enemy hits everything in it and sets
  it alight; larger creatures breathe longer, hotter cones more often (3, 4 or 5.5 tiles; 14, 12 or 10 s).
- **Automatic special attacks**, chosen by what the unit is and named in the civilization's style
  (for example Suppressing Fire, Berserk Charge, Phalanx, Harpy Dive, Ground Pound, Railgun Slug, Carpet
  Bombing, Mist Step):

| Unit type | Special attack | Recharge |
|---|---|---|
| Riflemen, archers, anti-air | Volley: up to four targets at once, 80% of its attack each | 14 s |
| Melee | Charge: rushes up to 3 tiles, 150% attack and a 1 s stun | 16 s |
| Heavy infantry | Guard: it and allies within 3 tiles take 35% less damage for 5 s | 20 s |
| Tanks and giants | Stomp: its attack to everything within 2.2 tiles, 1.2 s stun | 16 s |
| Artillery and ranged elites | Shell: 160% attack within 1.8 tiles of the target | 18 s |
| Fighters | Dive: 250% attack on one target | 14 s |
| Bombers and gunships | Bombing run: four bombs over 2 s, 90% attack each | 18 s |
| Scouts | Sprint: 60% faster for 4 s | 20 s |

**Exaggerated effects.** Every special attack and power is drawn large and bright so it cannot be missed: a
starburst at the caster, and a themed effect where it lands (shockwave and dust for strikes such as the
Primates' Stampede, a toxic cloud for poisons, spinning stars for stuns, a rising pillar for heals, a golden
dome for invulnerability, a blue bubble for shields, a portal for summons, falling coins for economic powers,
tracers for volleys and dives, an arcing shell for artillery, and a flickering cone of fire for breath). See
docs/special-attack-effects.png. Tested in tests/breath.test.cjs and tests/auto-specials.test.cjs.

## Building technologies in tiers (9 December 2026)

Every building has at least five technologies, in themed lines that climb in tiers (I, II, III); each tier
requires the one before it, and the Tech tab shows them in rows by tier. What a building researches matches
what it does, named in the civilization's own vocabulary (for example the Infernal Imp Warrens research Imp
Hellfire Edges I-III, Imp Basalt Hides I-II and Imp Pit Drills):

| Building | Lines |
|---|---|
| Production halls | Weapons (+8% damage per tier, units trained here), Protection (+10% health), Drill (+15% training speed) |
| Headquarters | Training speed here (+15% per tier), building health |
| Housing | Army regeneration out of combat (+0.4/s per tier), health for all buildings |
| Depots | Gathering for every worker (+6% per tier), worker speed |
| Collectors and deep mines | Gathering of that resource (+8% per tier), collector health |
| Laboratories | Army damage (+3% per tier), army health |
| Guard towers | Their damage (+12% per tier), their health |
| Walls | Wall health (+20% per tier), wall armor |
| Mines (researched at the guard tower) | Mine damage, mine health |
| Docks | Ship health and damage |
| Markets | Merchant speed and health |

The AI researches upgrades from a comfortable surplus, one at a time, lowest tier first. Tested in
tests/upgrades.test.cjs.

## Building on slopes (9 December 2026)

A building site may span a gentle slope (one height step, the rise of a ramp); only a cliff inside the site
(two or more steps) refuses it, with the message "A cliff runs through this site". Tested in
tests/placement-slope.test.cjs.

## Patron powers: one attack, one defense, one economy (9 December 2026)

Each civilization has three patrons, and each patron has one power: one patron's power is an attack, one a
defense and one economic, so choosing a patron decides which kind of power you get. The power is researched
at the headquarters after the patron is chosen (attack and defense 120 Ore, 60 Oil, 40 Aetherite; economy
80/40/40; 40 s). Each use costs 30 of the civilization's own favor; attack and defense powers recharge in
60 s, economic powers in 90 s.

| Civilization | Attack | Defense | Economy |
|---|---|---|---|
| Humans | General Hale Vance: Artillery Barrage | Surgeon-General Amara Okafor: Field Hospital | Quartermaster Ida Brandt: Supply Drop |
| Reptilians | Sszarak the Coil-Mother: Venom Cloud | The Scaled Warden: Cold Blood | Overseer Vhal: Tribute of the Pens |
| Machines | The Siegebreaker: Orbital Lance | Mother Forge: Nanite Swarm | Unit Zero: Overclocked Fabrication |
| Colony Insects | Kzzt the Acid Queen: Acid Rain | Grak'ul the Swarmlord: Swarm Carapace | Queen Vessa, the Broodmother: Royal Feast |
| Primates | Old Greyback, the Silverback King: Stampede | Grandmother Moss: Ancestral Rally | Ashka the Huntress: Bountiful Hunt |
| Wizards | Ignatius Vale, the Pyromancer: Firestorm | Archwarden Morwen: Sanctuary | Chronomancer Selwyn Hart: Accelerated Study |
| Elder Races | Grukk Skullsplitter: War Horn | Thane Borin Ironhand: Shieldwall | Lady Aelith of the Silver Grove: Silver Harvest |
| Mythological Peoples | The Hydra of the Marsh: Hydra's Bile | Achilleon the Unbroken: Shield of the Hero | Daedalos the Builder: Master Builder |
| Draconic Civilization | Pyrrhax the Crimson: Dragonfire | Nyxhorn the Black: Shroud of Night | Aurelion the Gilded: Hoard Tribute |
| Night Kingdom | Fenris Bloodmoon: Moonrise | Countess Elisabet Varga: Crimson Night | The Gravewright: Corpse Labor |
| Infernal Empire | Azkarel of the Burning Pit: Brimstone | Vorgath the Pestilent: Plague Ward | Malphas the Chainmaster: Bound Labor |
| Symbiotes | The Maw Beneath: Devouring Swarm | The First Bloom: Overgrowth | The Hivemind Prime: Accelerated Growth |

Alongside it each civilization has one signature power (below) and, for some, building powers. Every zone and
marker is drawn for all players. Tested in tests/patrons.test.cjs.

## Powers are researched (9 December 2026)

No power can be used at the start of a match. Every power has its own research (kind "power"):
- **Patron powers**: choose the patron at the headquarters, then research its power there (120 Ore,
  60 Oil, 40 Aetherite, 40 s). Patron powers cost 30 of the civilization's own favor.
- **Building powers** (Recon Sweep, the Wizard spellbook, Infernal sacrifice, summoning and hellgates):
  researched at the building that casts them (100/50/50, 35 s).
- **Signature powers**: one per civilization, researched at a fitting building (160 Ore, 100 Oil, 100 Aetherite, 60 s), with
  a long recharge and a resource cost per use:

| Civilization | Signature power | Effect | Recharge |
|---|---|---|---|
| Humans | Ballistic Missile (research lab) | Target marker warns everyone for 4 s, then 300 damage within 3 tiles | 180 s |
| Reptilians | Tremor of the Coil | 90 damage within 4 tiles, survivors stunned 2.5 s | 150 s |
| Machines | Overload Grid | Every armed machine structure fires twice as fast for 15 s | 150 s |
| Insects | Hatching Frenzy | Every hatchery produces three times as fast for 20 s | 180 s |
| Primates | Drums of War | Warriors deal 25% more damage and move 15% faster for 15 s | 150 s |
| Wizards | Call Lightning (Grand Academy) | Six visible lightning bolts over 3 s, 55 damage each | 120 s |
| Elder Races | Bulwark of the Alliance | Units within 6 tiles cannot be harmed for 4 s | 150 s |
| Mythological Peoples | Oracle's Sight | Whole map visible for 20 s; enemies take 15% more damage from you | 180 s |
| Draconic Civilization | Rain of Fire | Enemies within 4.5 tiles burn 14 per second for 6 s; the fire zone is drawn | 150 s |
| Night Kingdom | Blood Moon | All your units heal 25% of the damage they deal for 20 s | 180 s |
| Infernal Empire | Hellfire Pillar | 400 damage within 1.5 tiles, for breaking buildings | 150 s |
| Symbiotes | Spore Bloom | A visible 5-tile bloom slows enemies by 30% for 20 s | 150 s |

The AI researches powers once its economy can spare them (patron power first, then the signature power, then
building powers) and uses them on crowds of enemies, in big fights or when its production is busy. Numbers
are starting points for the round-robin. Tested in tests/powers.test.cjs.

## Fields instead of walls (9 December 2026)

Each building that stands inside a field adds to it: the first counts fully, each further one half as much
as the one before (1, 1/2, 1/4, ...), so a field approaches twice its base strength and never stops a unit.
Fields are drawn for every player: a tinted ground disc with a bright edge.

| Civilization | Source | Radius | Effect on enemies inside |
|---|---|---|---|
| Machines | Force-Field Projector (was the Defense Node) | 7 | Move up to 44% slower and attack up to 22% slower; drawn as a translucent dome over the base |
| Wizards | Warding Sanctum | 7 | Burn for 5 to 10 damage per second (in 5-point pulses, so armor applies) |
| Insects | Queen Chamber, Nutrient Extractor, Pheromone Relay (pheromone ground) | 12 | Move up to 24% slower |

Machines, Wizards and Insects have no walls. Every Machine structure carries a point-defense turret (9 damage, range
6); Wizard academies cast arcane bolts (8 damage, range 6). Destroying the projectors or sanctums brings the
field down. The values are starting points for the balance round-robin. Tested in tests/fields.test.cjs. In 20-minute AI games an Insect army peaked at 159 units (112 brood bodies)
with simulation steps averaging about 10 ms.

---

## How this will be built

1. A shared engine: unit ability buttons with cooldowns and targets, passive effects (on hit, on being hit, regeneration, auras, on death, on kill), mutually exclusive choices (Decrees and Rites), civilization-wide spells with map targeting, and the special rules (morphing, shields, power, growth, raising, sacrifice).
2. One file per civilization describing its rules, units, technologies and economic building, so each can be tuned on its own.
3. The AI learns each ability with a simple rule (when to cast, on whom) and each choice (which Decree or Rite suits its army).
4. Tooltips explain every rule, and the reachability test keeps every requirement obtainable.
5. AI-vs-AI matches for every civilization check that nothing stalls or breaks. Balance will need playtesting; matches only screen for broken extremes.

Visual feedback reuses existing effects (sparks, slashes, healing, burning). Abilities that change a unit's look (siege mode, burrow, stone form) use colour, scale or effect overlays on the existing models, not new artwork.
