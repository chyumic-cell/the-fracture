# Civilization development and economies

Implemented 8 December 2026. All twelve factions retain their existing building and unit IDs and artwork. No new resource currencies or AI-only advantages. Basic gathering is available before economic research; the distinct mechanics below are unlocked by that paid research. Deep mines remain staffed, renewable and limited to six workers. These changes are functional and regression-tested, not a claim of tournament balance.

## Humans

Modular industry and military services.

- Economic research: **Modular Extraction** at **Engineering Depot**.
- Gathering: Industrial loading: 18-resource loads. Extraction is 45% faster within 10 tiles of an Engineering Depot or Vehicle Factory; otherwise 15% faster.
- Renewable extraction: **Borehead Engineering** at **Engineering Depot**, requiring Modular Extraction, Vehicle Factory.
- Military research:
  - Infantry Ballistics at Barracks: +12% damage for units trained at Barracks. Other branches are unaffected.
  - Infantry Protection at Barracks: +2 armor for units trained at Barracks. Other branches are unaffected.
  - Stabilized Ordnance at Vehicle Factory: +12% damage for units trained at Vehicle Factory. Other branches are unaffected.
  - Vehicle Laminates at Vehicle Factory: +2 armor for units trained at Vehicle Factory. Other branches are unaffected.
  - Aerospace Targeting at Airfield: +12% damage for units trained at Airfield, Advanced Research Center. Other branches are unaffected.
  - Airframe Survivability at Airfield: +2 armor for units trained at Airfield, Advanced Research Center. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Command Center | Engineer |
| Barracks | Scout, Rifleman, Rocket Infantry, Medic, Heavy Gunner |
| Vehicle Factory | Infantry Fighting Vehicle, Main Battle Tank, Self-Propelled Artillery |
| Airfield | Fighter Aircraft, Gunship, Bomber, Cargo Helicopter |
| Advanced Research Center | Commando |
| Harbor | Harbor Merchant Ship, Cargo Ship, Coastal Gunboat, Patrol Launch, Flak Frigate, Siege Monitor |
| Trading Post | Merchant |

## Reptilians

Legions, imperial administration and beast husbandry.

- Economic research: **Imperial Logistics** at **Imperial Seat**.
- Gathering: Guarded labor: extraction is 50% faster within 10 tiles of a completed Watch Spire; otherwise 15% faster. Loads hold 14 resources.
- Renewable extraction: **Imperial Excavation Charter** at **Dominion Armory**, requiring Imperial Logistics, Imperial Exchange.
- Military research:
  - Legion Venomcraft at Dominion Armory: +12% damage for units trained at Legion Barracks, Imperial Sanctum. Other branches are unaffected.
  - Legion Scale Shields at Dominion Armory: +2 armor for units trained at Legion Barracks, Imperial Sanctum. Other branches are unaffected.
  - Predatory Conditioning at Beast Kennels: +12% damage for units trained at Capture Pens, Beast Kennels. Other branches are unaffected.
  - Beast Hide Grafting at Beast Kennels: +2 armor for units trained at Capture Pens, Beast Kennels. Other branches are unaffected.
  - Imperial Fire Control at War Foundry: +12% damage for units trained at War Foundry, Sky Aerie. Other branches are unaffected.
  - Foundry Plating at War Foundry: +2 armor for units trained at War Foundry, Sky Aerie. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Imperial Seat | Laborer |
| Legion Barracks | Skink Scout, Legionnaire, Venom Rifleman, Shock Guard |
| Capture Pens | Mind-Jacked Thrall, Thrall Enforcer |
| Beast Kennels | War-Beast |
| War Foundry | Imperial Tank, Siege Walker |
| Sky Aerie | Winged Hunter, Sky Barge Bomber, Sky Barge |
| Imperial Sanctum | Subjugator, Imperial Guard |
| Imperial Dock | Imperial Dock Merchant Ship, Legion Transport, Imperial Patrol Boat, Dart Cutter, Skyguard Frigate, Imperial Dreadnought |
| Imperial Exchange | Caravan Trader |

## Machines

Chassis fabrication and distributed control.

- Economic research: **Parallel Extraction** at **Logic Array**.
- Gathering: Relay extraction: 50% faster when the collector connects to the Central Kernel through Charge Nodes or Reclamation Stations, with links of at most 10 tiles. Isolated sites still extract 10% faster.
- Renewable extraction: **Autonomous Subsurface Mapping** at **Signal Spire**, requiring Parallel Extraction, Reclamation Station.
- Military research:
  - Drone Targeting Firmware at Logic Array: +12% damage for units trained at Fabricator. Other branches are unaffected.
  - Drone Shell Modules at Logic Array: +2 armor for units trained at Fabricator. Other branches are unaffected.
  - Heavy Chassis Fire Control at Assembly Foundry: +12% damage for units trained at Assembly Foundry, Replication Core. Other branches are unaffected.
  - Walker Reactive Modules at Assembly Foundry: +2 armor for units trained at Assembly Foundry, Replication Core. Other branches are unaffected.
  - Distributed Interception at Signal Spire: +12% damage for units trained at Drone Hive, Signal Spire. Other branches are unaffected.
  - Aerial Shield Modules at Signal Spire: +2 armor for units trained at Drone Hive, Signal Spire. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Central Kernel | Construction Drone |
| Fabricator | Recon Spider, Blade Drone, Pulse Sentry, Repair Drone, Hunter-Killer |
| Assembly Foundry | Heavy Walker, Siege Crawler |
| Drone Hive | Interceptor Drone, Sentinel, Lift Drone Bomber, Lift Drone |
| Signal Spire | Command Relay |
| Replication Core | Juggernaut |
| Naval Assembly Pier | Naval Assembly Pier Merchant Ship, Cargo Platform, Pulse Cutter, Hydrofoil Probe, Interdiction Platform, Railgun Barge |
| Exchange Terminal | Freight Automaton |

## Colony Insects

Specialist castes and colony functions.

- Economic research: **Caste Coordination** at **Pheromone Relay**.
- Gathering: Cooperative digging: 16%, 32% or 48% faster with one, two or three workers actually working within 3 tiles of the same deposit. Small 9-resource loads favor short trips.
- Renewable extraction: **Subterranean Worker Caste** at **Caste Research Chamber**, requiring Caste Coordination, Nutrient Extractor, Pheromone Relay.
- Military research:
  - Soldier Mandible Adaptation at Soldier Warren: +12% damage for units trained at Caste Nursery, Soldier Warren. Other branches are unaffected.
  - Soldier Chitin Layers at Soldier Warren: +2 armor for units trained at Caste Nursery, Soldier Warren. Other branches are unaffected.
  - Bombardier Gland Development at Resin Foundry: +12% damage for units trained at Resin Foundry, Royal Brood Chamber. Other branches are unaffected.
  - Siege Caste Shells at Resin Foundry: +2 armor for units trained at Resin Foundry, Royal Brood Chamber. Other branches are unaffected.
  - Aerial Stinger Evolution at Wing Hatchery: +12% damage for units trained at Wing Hatchery. Other branches are unaffected.
  - Wing Caste Membranes at Wing Hatchery: +2 armor for units trained at Wing Hatchery. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Queen Chamber | Worker Ant |
| Caste Nursery | Scout Ant, Acid Spitter |
| Soldier Warren | Soldier Ant, Shield Termite, Warrior Lancer |
| Resin Foundry | Sapper Termite, Bombardier Caste |
| Wing Hatchery | Winged Scout, Flying Stinger, Brood Carrier Bomber, Brood Carrier |
| Royal Brood Chamber | Siege Termite, Royal Guard |
| Tidal Nursery | Tidal Nursery Merchant Ship, Brood Ferry, Acid Skimmer, Pond Skater, Skyspine Skimmer, Bombardment Floater |
| Colony Exchange | Cargo Caste |

## Primates

Hunting traditions and practical crafts.

- Economic research: **Cooperative Hauling** at **Gathering Yard**.
- Gathering: Communal hauling: workers carry 24 resources per trip and extract 20% faster. Larger loads reduce delivery interruptions but expose more cargo if a worker is lost.
- Renewable extraction: **Timbered Deep Shafts** at **Stoneworks**, requiring Cooperative Hauling, Toolsmith.
- Military research:
  - War Circle Striking Forms at War Circle: +12% damage for units trained at War Circle. Other branches are unaffected.
  - Warrior Harnesses at War Circle: +2 armor for units trained at War Circle. Other branches are unaffected.
  - Hunter Ammunition Craft at Hunting Grounds: +12% damage for units trained at Hunting Grounds, Powder Workshop. Other branches are unaffected.
  - Hunter Field Protection at Hunting Grounds: +2 armor for units trained at Hunting Grounds, Powder Workshop. Other branches are unaffected.
  - Siege Counterweights at Siege Yard: +12% damage for units trained at Siege Yard, Great War Council. Other branches are unaffected.
  - Heavy Crew Reinforcement at Siege Yard: +2 armor for units trained at Siege Yard, Great War Council. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Great Lodge | Gatherer |
| War Circle | Club Warrior, Spear Warrior, Shieldback |
| Hunting Grounds | Runner, Slinger, Javelin Hunter |
| Powder Workshop | Powder Gunner, Firepot Thrower |
| Siege Yard | Battering Ram, Heavy Catapult |
| Great War Council | Silverback Champion, Great Stone Thrower |
| River Landing | River Landing Merchant Ship, Reed Transport, War Canoe, Outrigger Scout, Netcaster Canoe, Stone Thrower Raft |
| High Aviary | Condor Basket Carrier Bomber, Condor Basket Carrier, Condor Spear Rider |
| Barter Lodge | Pack Trader |

## Wizards

Independent magical disciplines.

- Economic research: **Object Levitation** at **Enchantment Academy**.
- Gathering: Discipline-led extraction: 50% faster when your corresponding academy is complete: Transfiguration for Ore, Alchemy for Oil, Enchantment for Aetherite, Warding for Rift Crystals. Otherwise 10% faster.
- Renewable extraction: **Transfigurative Delving** at **Transfiguration Academy**, requiring Object Levitation, Alchemy Academy.
- Military research:
  - Evocation Focusing at Evocation Academy: +12% damage for units trained at Evocation Academy, Enchantment Academy, Grand Academy, Warding Sanctum. Other branches are unaffected.
  - Protective Spell Weaving at Warding Sanctum: +2 armor for units trained at Evocation Academy, Enchantment Academy, Grand Academy, Warding Sanctum. Other branches are unaffected.
  - Transfigured Weapon Forms at Transfiguration Academy: +12% damage for units trained at Transfiguration Academy. Other branches are unaffected.
  - Living Stone Reinforcement at Transfiguration Academy: +2 armor for units trained at Transfiguration Academy. Other branches are unaffected.
  - Familiar Spell Bonds at Magical Creatures Conservatory: +12% damage for units trained at Magical Creatures Conservatory, Flight Enchantment School. Other branches are unaffected.
  - Creature Protection Charms at Magical Creatures Conservatory: +2 armor for units trained at Magical Creatures Conservatory, Flight Enchantment School. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Wizarding Hall | Apprentice Worker |
| Evocation Academy | Spellguard, Duelist, Spell Artillery |
| Enchantment Academy | Hexer |
| Alchemy Academy | Healer |
| Transfiguration Academy | Transfigurer, Enchanted Golem |
| Magical Creatures Conservatory | Familiar, Magical Beast |
| Flight Enchantment School | Broom Rider, Levitating Carriage Bomber, Levitating Carriage |
| Grand Academy | Grand Wizard |
| Warding Sanctum | Wardbreaker |
| Enchanted Quay | Enchanted Quay Merchant Ship, Wayfarer Ferry, Spellship, Windrunner Skiff, Stormward Vessel, Arcane Bombard |
| Arcane Exchange | Caravan Mage |

## Elder Races

Distinct racial guilds and joint engineering.

- Economic research: **Guild Conveyors** at **Goblin Artifice Workshop**.
- Gathering: Guild logistics: 20-resource loads. Ore extracts 50% faster with a Dwarven Runeforge; other resources extract 35% faster with a Goblin Artifice Workshop. Otherwise 10% faster.
- Renewable extraction: **Dwarven-Goblin Deepworks** at **Dwarven Runeforge**, requiring Guild Conveyors, Resource Hall, Goblin Artifice Workshop.
- Military research:
  - Dwarven Forged Mechanisms at Dwarven Runeforge: +12% damage for units trained at Mixed Barracks, Dwarven Runeforge, Council of the Five. Other branches are unaffected.
  - Dwarven Mithril Plates at Dwarven Runeforge: +2 armor for units trained at Mixed Barracks, Dwarven Runeforge, Council of the Five. Other branches are unaffected.
  - Elven Precision Enchantments at Elven Grove: +12% damage for units trained at Elven Grove, Runic Transit Hub. Other branches are unaffected.
  - Elven Woven Wards at Elven Grove: +2 armor for units trained at Elven Grove, Runic Transit Hub. Other branches are unaffected.
  - Orc Assault Craft at Orc War Hall: +12% damage for units trained at Orc War Hall, Goblin Artifice Workshop, Troll Hall. Other branches are unaffected.
  - Trollhide War Harness at Orc War Hall: +2 armor for units trained at Orc War Hall, Goblin Artifice Workshop, Troll Hall. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| High Council | Goblin Worker |
| Mixed Barracks | Goblin Scout |
| Dwarven Runeforge | Dwarf Shieldbearer, Dwarf Crossbowman, Advanced Dwarven Artillery |
| Elven Grove | Elf Archer, Elf Spellweaver |
| Orc War Hall | Orc Warrior, Orc Berserker |
| Goblin Artifice Workshop | Goblin Sapper, Runic Siege Engine |
| Troll Hall | Troll Brute, Troll Siege Breaker |
| Runic Transit Hub | Runic Skyship Bomber, Runic Skyship |
| Guild Harbor | Guild Harbor Merchant Ship, Guild Transport, Runic Warship, Tide Scout, Runeward Cutter, Runeforge Monitor |
| Guild Market | Guild Merchant |

## Mythological Peoples

Creature communities and sacred traditions.

- Economic research: **Sacred Stewardship** at **Sacred Resource Extractor**.
- Gathering: Consecrated labor: 18-resource loads. Extraction begins 10% faster, rising to 65% faster after four seconds of uninterrupted work at a deposit. Moving or delivering resets the rhythm.
- Renewable extraction: **Chthonic Delving Rites** at **Cyclops Quarry**, requiring Sacred Stewardship, Stone Circle.
- Military research:
  - Centaur and Minotaur War Rites at Training Courtyard: +12% damage for units trained at Training Courtyard, Labyrinth. Other branches are unaffected.
  - Bronze Guardian Aegis at Training Courtyard: +2 armor for units trained at Training Courtyard, Labyrinth. Other branches are unaffected.
  - Oracular Missile Blessings at Oracle Temple: +12% damage for units trained at Oracle Temple, Harpy Aerie. Other branches are unaffected.
  - Sacred Feather Wards at Oracle Temple: +2 armor for units trained at Oracle Temple, Harpy Aerie. Other branches are unaffected.
  - Cyclopean Crushing Arts at Cyclops Quarry: +12% damage for units trained at Cyclops Quarry, Beast Sanctuary, Great Pantheon. Other branches are unaffected.
  - Titanic Hide Rites at Cyclops Quarry: +2 armor for units trained at Cyclops Quarry, Beast Sanctuary, Great Pantheon. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Great Agora | Satyr Worker |
| Training Courtyard | Centaur Scout, Satyr Javelin Thrower, Centaur Archer |
| Labyrinth | Minotaur Guardian, Minotaur Champion |
| Oracle Temple | Gorgon Seer |
| Cyclops Quarry | Cyclops Stone Thrower |
| Harpy Aerie | Harpy Scout, Harpy Raider, Roc Carrier Bomber, Roc Carrier |
| Beast Sanctuary | Chimera |
| Great Pantheon | Hydra |
| Sacred Harbor | Sacred Harbor Merchant Ship, Pilgrim Barge, War Galley, Scout Penteconter, Skybow Trireme, Cyclopean Siege Galley |
| Trade Agora | Satyr Merchant |

## Draconic Civilization

Kobold industry and dragon bloodlines.

- Economic research: **Hoard Logistics** at **Treasure Vault**.
- Gathering: Hoard stewardship: 16-resource loads. Extraction is 50% faster while at least 300 Ore remains in the treasury; otherwise 15% faster. Spending the reserve removes the extra rate.
- Renewable extraction: **Hoard-Vein Excavation** at **Furnace Forge**, requiring Hoard Logistics, Treasure Vault.
- Military research:
  - Kobold Firecraft at Furnace Forge: +12% damage for units trained at Scale Barracks. Other branches are unaffected.
  - Draconian Scale Harness at Furnace Forge: +2 armor for units trained at Scale Barracks. Other branches are unaffected.
  - Drake Breath Conditioning at Hatchery: +12% damage for units trained at Hatchery. Other branches are unaffected.
  - Drake Obsidian Scales at Hatchery: +2 armor for units trained at Hatchery. Other branches are unaffected.
  - Dragon Flame Maturation at Sky Roost: +12% damage for units trained at Sky Roost, Elder Lair. Other branches are unaffected.
  - Elder Wing Protection at Sky Roost: +2 armor for units trained at Sky Roost, Elder Lair. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Hoard Throne | Kobold Worker |
| Scale Barracks | Kobold Scout, Kobold Slinger, Draconian Spearman, Draconian Flameguard |
| Hatchery | Drake, Armored Drake, Dragon Whelp |
| Sky Roost | Wyvern, Mature Dragon, Hoardwing Carrier Bomber, Hoardwing Carrier |
| Elder Lair | Dragon Sage, Ancient Dragon |
| Ember Anchorage | Ember Anchorage Merchant Ship, Hoard Ferry, Flame Galley, Ember Skiff, Skyfire Escort, Furnace Barge |
| Hoard Exchange | Kobold Trader |

## Night Kingdom

Vampire, lycan, revenant and spectral institutions.

- Economic research: **Nocturnal Industry** at **Night Foundry**.
- Gathering: Tireless labor: 18-resource loads and 25% faster extraction. Ghouls recover 0.5 health per second while gathering, but only after ten seconds without being hit.
- Renewable extraction: **Revenant Excavation Crews** at **Revenant Laboratory**, requiring Nocturnal Industry, Night Foundry.
- Military research:
  - Vampire Anatomical Marksmanship at Vampire Military Academy: +12% damage for units trained at Vampire Military Academy, Blood Research Institute, Elder Court. Other branches are unaffected.
  - Vampire Ballistic Weave at Vampire Military Academy: +2 armor for units trained at Vampire Military Academy, Blood Research Institute, Elder Court. Other branches are unaffected.
  - Lycan Pack Strikes at Lycan Training Compound: +12% damage for units trained at Lycan Training Compound. Other branches are unaffected.
  - Lycan Dermal Regeneration at Lycan Training Compound: +2 armor for units trained at Lycan Training Compound. Other branches are unaffected.
  - Revenant Ordnance Binding at Revenant Laboratory: +12% damage for units trained at Revenant Laboratory, Spectral Research Center, Night Foundry. Other branches are unaffected.
  - Revenant Reinforced Bodies at Revenant Laboratory: +2 armor for units trained at Revenant Laboratory, Spectral Research Center, Night Foundry. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Night Citadel | Ghoul Laborer |
| Vampire Military Academy | Vampire Operative, Vampire Duelist, Vampire Marksman |
| Lycan Training Compound | Lycan Tracker, Lycan Assault Trooper, Lycan Heavy Fighter |
| Blood Research Institute | Blood Mage |
| Revenant Laboratory | Revenant Soldier, Stitched Horror, Undead Knight |
| Spectral Research Center | Ghost Scout, Wraith |
| Night Foundry | Nightbreaker Combat Vehicle, Night Airship Bomber, Night Airship |
| Elder Court | Ancient Vampire |
| Night Harbor | Night Harbor Merchant Ship, Night Ferry, Armored Cutter, Shadow Launch, Silver Flak Cutter, Nightfall Monitor |
| Night Exchange | Night Merchant |

## Infernal Empire

Legion hierarchy, hellforges and binding covenants.

- Economic research: **Furnace Bellows** at **Soul Furnace**.
- Gathering: Fueled extraction: 60% faster while consuming 0.1 Oil per working second. Without fuel, workers still extract 10% faster. Oil extraction itself is not fuel-boosted.
- Renewable extraction: **Abyssal Furnace Boring** at **Hellforge**, requiring Furnace Bellows, Sacrificial Altar.
- Military research:
  - Legion Hellfire Tempering at Legion Gate: +12% damage for units trained at Imp Warrens, Legion Gate. Other branches are unaffected.
  - Legion Basalt Harness at Legion Gate: +2 armor for units trained at Imp Warrens, Legion Gate. Other branches are unaffected.
  - Hellbeast Fury Binding at Hell Kennels: +12% damage for units trained at Hell Kennels, Gargoyle Roost. Other branches are unaffected.
  - Bound Beast Carapace at Hell Kennels: +2 armor for units trained at Hell Kennels, Gargoyle Roost. Other branches are unaffected.
  - Siege Pact Amplification at Summoning Circle: +12% damage for units trained at Summoning Circle, Abyssal Gate. Other branches are unaffected.
  - Greater Demon Wards at Summoning Circle: +2 armor for units trained at Summoning Circle, Abyssal Gate. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Infernal Throne | Imp Worker |
| Imp Warrens | Imp Scout, Imp Skirmisher |
| Legion Gate | Demon Footsoldier, Flamecaster, Infernal Guard |
| Hell Kennels | Hellhound |
| Gargoyle Roost | Gargoyle, Legion Sky Carrier Bomber, Legion Sky Carrier |
| Summoning Circle | Siege Fiend, Tormentor |
| Abyssal Gate | Greater Demon, Archdemon |
| Cinder Docks | Cinder Docks Merchant Ship, Legion Ferry, Hellfire Galley, Cinder Skiff, Soulfire Escort, Hellfire Siege Barge |
| Legion Exchange | Imp Trader |

## Symbiotes

Organs, grafts and a distributed living body.

- Economic research: **Mycelial Transport** at **Digestive Pit**.
- Gathering: Mycelial transport: 20% faster extraction. A collector linked to the Prime Heart through Vein Colonies or Digestive Pits, with links of at most 10 tiles, transfers each full load directly to the treasury. Isolated workers deliver normally.
- Renewable extraction: **Deep Mycelial Penetration** at **Neural Lobe**, requiring Mycelial Transport, Vein Colony.
- Military research:
  - Predatory Tendril Growth at Growth Pool: +12% damage for units trained at Growth Pool. Other branches are unaffected.
  - Flexible Surface Tissue at Growth Pool: +2 armor for units trained at Growth Pool. Other branches are unaffected.
  - Corrosive Graft Evolution at Graft Chamber: +12% damage for units trained at Reclamation Vat, Graft Chamber. Other branches are unaffected.
  - Carapace Graft Layers at Graft Chamber: +2 armor for units trained at Reclamation Vat, Graft Chamber. Other branches are unaffected.
  - Neural Spore Guidance at Cortex Spire: +12% damage for units trained at Spore Canopy, Cortex Spire. Other branches are unaffected.
  - Cortex Membrane Wards at Cortex Spire: +2 armor for units trained at Spore Canopy, Cortex Spire. Other branches are unaffected.

### Production roster

| Institution | Units |
| --- | --- |
| Prime Heart | Harvester |
| Growth Pool | Prowler, Talon, Spore Dart |
| Neural Lobe | Listener |
| Reclamation Vat | Husk, Spitter |
| Graft Chamber | Stalker, Brute, Carapace Beast, Root Colossus |
| Spore Canopy | Spore Flyer, Buoyant Carrier Bomber, Buoyant Carrier |
| Cortex Spire | Neural Binder |
| Tidal Colony | Tidal Colony Merchant Ship, Living Ferry, Spine Skimmer, Tendril Skimmer, Spineward Colony, Spore Mortar Vessel |
| Exchange Colony | Trade Organism |

## Compatibility and scope

Existing saves retain entities, researched IDs and queued work. Once loaded, completed research uses the new effects; older saves therefore are not balance-identical to their original version. Back up important saves before migrating. Unit-unlock research remains local to production; Machines, Insects, Wizards, Elder Races, Night Kingdom and Symbiotes can research second specialties independently. Existing sequential local mastery remains where applicable; newly separated production paths have their own local unlocks. Elder and Night species buildings and units are preserved. Wizard schools reuse their original building art and IDs. Dwarven troops and artillery train at the Runeforge; wardbreakers at Warding, spell artillery at Evocation; Night airships at the Foundry; whelps at the Hatchery; grafted specialists at the Graft Chamber. Their local research and extensions follow them. The Grand Academy now exclusively trains the researched Grand Wizard. Aircraft producers added by this change can service aircraft. Old in-progress queues still complete, but new queues use the revised institutions.

Machine relay links and Symbiote transport links use distance (10 tiles), through completed headquarters, houses and depot institutions. They are logical connections, not new visible wires or root geometry. Losing a connection restores ordinary hauling or the fallback extraction rate. Basic workers remain the existing roster: separate new digger/hauler unit castes, new active spells, and dragon growth animations are not introduced in this change.

AI pays for every upgrade and support project, counts the actual renewable chain, values upgrades for affected troops, and can extend charted relay routes or support established collectors. The existing placement and threat checks still apply. This does not certify two-hour endurance or cross-faction win rates after the rebalance.
