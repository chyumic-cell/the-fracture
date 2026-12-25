'use strict';
// Civilization mechanics engine. Each civilization module (src/civs/*.js) registers data edits and rule
// hooks here; this file installs them on the Game once, after every other runtime extension.
(function(root){
const civs={},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function register(id,mod){civs[id]=mod;}

// ---------- data helpers used by civilization modules ----------
function helpers(D,fid){
 const f=D.factions[fid],byName=(list,name)=>{const x=list.find(e=>e.name===name);if(!x)throw Error(fid+': unknown '+name);return x;};
 const h={
  f,D,
  unit:name=>byName(f.units,name),
  building:name=>byName(f.buildings,name),
  research:id=>{const r=D.research[id]||f.research.find(r=>r.name===id);if(!r)throw Error(fid+': unknown research '+id);return r;},
  rename(building,name){const b=typeof building==='string'?h.building(building):building,old=b.name;b.name=name;for(const r of f.research)for(const k of ['name','description'])if(r[k])r[k]=r[k].replaceAll(old,name);return b;},
  // Replaces a generic stat technology with a named trait; trait research never adds flat stats.
  trait(id,name,description,extra={}){const r=D.research[id],tier=+(/_(?:weapons|armor)(\d)$/.exec(id)?.[1]||0);
   // Civilization technologies are knowledge: paid mostly in Oil and Aetherite so they do not compete with the army for Ore.
   const cost=tier?[[40,60,60,0],[60,80,90,0],[80,100,110,30]][tier-1]:r.cost;Object.assign(r,{name,description,kind:'trait',affectedBuildings:undefined,cost:[...cost]},extra);return r;},
  addResearch(r){const full={requires:[],time:40,cost:[150,40,40,0],...r};f.research.push(full);D.research[full.id]=full;return full;},
  // Brood: one order hatches n units, each with 1/n of the health, damage and population, for the same price.
  brood(unitName,n){const u=h.unit(unitName);u.brood=n;u.hp=Math.round(u.hp*1.2/n);u.damage=Math.round(u.damage/n*10)/10;u.pop=(u.pop||1)/n;u.traitText=[...(u.traitText||[]),'Brood: each order hatches '+n+', each with 1/'+n+' of the damage and population and 1/'+n+' of the health plus 20% (population is pooled across all broods and rounded up). Their blows pierce armor as one creature. A mass army: many bodies, each one fragile.'];return u;},
  ability(unitName,key,name,description,extra={}){const u=h.unit(unitName);u.ability=key;u.abilityName=name;u.abilityText=description;Object.assign(u,extra);return u;},
  traits(unitName,...lines){const u=h.unit(unitName);u.traitText=[...(u.traitText||[]),...lines];return u;},
  power(buildingName,key,name,description){const b=h.building(buildingName);(b.powers||=[]).push({key,name,description});return b;},
  purpose(buildingName,text){h.building(buildingName).civilizationPurpose=text;},
  move(unitName,buildingName){const u=h.unit(unitName),b=h.building(buildingName);u.building=b.id;u.requires=(u.requires||[]).filter(id=>D.research[id]?.building===b.id);return u;},
  exclusive(ids){for(const id of ids)D.research[id].excludes=ids.filter(x=>x!==id);}
 };
 return h;
}
// Patron table and data; see the runtime section for their effects.

// ---------- patrons (the Age of Mythology layer) ----------
// Early in the match each civilization pledges itself to one of three patrons at its headquarters (a
// permanent choice with a lasting bonus). Each patron has one power, researched after the choice; a
// civilization's three patrons cover one attack, one defense and one economic power, so the choice of patron
// decides what kind of power you get. Passive effects: dmg (by unit group), taken, speed, train, gather, regen.
// Power types: attack (strike, dot, stun, missile, barrage, haste), defense (heal, ward, shield, summon,
// restore, bloom, firewall), economy (tribute, harvest, forge).
const PATRONS={
 humans:[
  ["General Hale Vance","The armoured-warfare general who broke the Ashline siege. Vehicles deal 15% more damage.",{"dmg":{"vehicle":1.15}},
   "attack",["Artillery Barrage","Vance calls every gun: 220 damage to everything hostile within 3 tiles of a visible point.","strike",{"dmg":220,"r":3}]],
  ["Quartermaster Ida Brandt","The logistics chief who never let a front go hungry. Gathering and training are 10% faster.",{"gather":1.1,"train":1.1},
   "economy",["Supply Drop","Brandt lands a convoy: 300 Ore and 120 Lastrian Oil.","tribute",{"stock":[300,120,0,0]}]],
  ["Surgeon-General Amara Okafor","Founder of the frontline medical corps. Units out of combat regenerate 1.5 health per second.",{"regen":1.5},
   "defense",["Field Hospital","Okafor's teams restore 150 health to your units within 5 tiles.","heal",{"amount":150,"r":5}]]
 ],
 reptilians:[
  ["Sszarak the Coil-Mother","The primordial serpent the legions are bred from. Melee units deal 15% more damage.",{"dmg":{"melee":1.15}},
   "attack",["Venom Cloud","Sszarak exhales: enemies within 3 tiles are poisoned for 10 damage per second for 6 seconds.","dot",{"dps":10,"dur":6,"r":3}]],
  ["Overseer Vhal","Master of the capture pens. Gathering is 12% faster.",{"gather":1.12},
   "economy",["Tribute of the Pens","The pens pay their due: 300 Ore, 60 Oil and 40 Aetherite.","tribute",{"stock":[300,60,40,0]}]],
  ["The Scaled Warden","An ancient guardian whose hide turned the first invasion. Units take 10% less damage.",{"taken":0.9},
   "defense",["Cold Blood","The Warden stills the blood: your units within 4 tiles cannot be harmed for 5 seconds.","ward",{"dur":5,"r":4}]]
 ],
 machines:[
  ["Unit Zero","The first mind to wake in the network. Production is 15% faster.",{"train":1.15},
   "economy",["Overclocked Fabrication","Every assembler overclocks: production is 60% faster for 20 seconds.","forge",{"mul":1.6,"dur":20}]],
  ["The Siegebreaker","The war engine that levelled three cities and was never repaired twice. Vehicles and siege deal 15% more damage.",{"dmg":{"vehicle":1.15}},
   "attack",["Orbital Lance","The Siegebreaker fires from orbit: 250 damage to everything hostile within 2.5 tiles.","strike",{"dmg":250,"r":2.5}]],
  ["Mother Forge","The self-replicating foundry at the heart of the machine world. Units out of combat repair 1.5 health per second.",{"regen":1.5},
   "defense",["Nanite Swarm","Mother Forge releases nanites: your units within 5 tiles regain 150 health.","heal",{"amount":150,"r":5}]]
 ],
 insects:[
  ["Queen Vessa, the Broodmother","The oldest living queen, mother of a thousand colonies. Production is 20% faster.",{"train":1.2},
   "economy",["Royal Feast","The queen feeds the nurseries: production is 70% faster for 20 seconds.","forge",{"mul":1.7,"dur":20}]],
  ["Kzzt the Acid Queen","A rogue queen whose brood spits molten acid. Ranged units deal 12% more damage.",{"dmg":{"ranged":1.12}},
   "attack",["Acid Rain","Kzzt's flyers burst overhead: enemies within 3 tiles burn for 10 damage per second for 6 seconds.","dot",{"dps":10,"dur":6,"r":3}]],
  ["Grak'ul the Swarmlord","A titan of the deep hive that moves the swarm as one. Units move 10% faster.",{"speed":1.1},
   "defense",["Swarm Carapace","The swarm closes ranks: your units within 6 tiles gain a 100-point shield.","shield",{"amount":100,"r":6}]]
 ],
 primates:[
  ["Old Greyback, the Silverback King","The war-king whose charge broke every line it met. Melee units deal 15% more damage.",{"dmg":{"melee":1.15}},
   "attack",["Stampede","Greyback leads the herd: 150 damage within 3 tiles and survivors are stunned for 2 seconds.","strike",{"dmg":150,"r":3,"stun":2}]],
  ["Ashka the Huntress","The tracker who has never lost a trail. Ranged units deal 12% more damage.",{"dmg":{"ranged":1.12}},
   "economy",["Bountiful Hunt","The hunters bring it home: gathering is 30% faster for 30 seconds.","harvest",{"mul":1.3,"dur":30}]],
  ["Grandmother Moss","The eldest shaman, keeper of the healing songs. Units out of combat regenerate 1.5 health per second.",{"regen":1.5},
   "defense",["Ancestral Rally","Moss sings the old songs: your units within 5 tiles regain 150 health.","heal",{"amount":150,"r":5}]]
 ],
 wizards:[
  ["Ignatius Vale, the Pyromancer","The duellist who set the Glass Sea alight. All units deal 8% more damage.",{"dmg":{"all":1.08}},
   "attack",["Firestorm","Vale rains fire: 200 damage to everything hostile within 3 tiles.","strike",{"dmg":200,"r":3}]],
  ["Chronomancer Selwyn Hart","The only wizard to have stepped outside time and returned. Production is 15% faster.",{"train":1.15},
   "economy",["Accelerated Study","Time runs faster in the academies: production is 70% faster for 20 seconds.","forge",{"mul":1.7,"dur":20}]],
  ["Archwarden Morwen","Keeper of the great wards of the academies. Units take 10% less damage.",{"taken":0.9},
   "defense",["Sanctuary","Morwen raises a ward: your units within 4 tiles cannot be harmed for 6 seconds.","ward",{"dur":6,"r":4}]]
 ],
 elders:[
  ["Thane Borin Ironhand","The dwarf king who held the deep gate for forty days. Units take 10% less damage.",{"taken":0.9},
   "defense",["Shieldwall","Borin's shieldbearers lock shields: your units within 5 tiles gain a 160-point shield.","shield",{"amount":160,"r":5}]],
  ["Lady Aelith of the Silver Grove","The elf queen whose archers never miss twice. Ranged units deal 12% more damage.",{"dmg":{"ranged":1.12}},
   "economy",["Silver Harvest","The grove gives freely: gathering is 35% faster for 30 seconds.","harvest",{"mul":1.35,"dur":30}]],
  ["Grukk Skullsplitter","The orc warchief who united the clans by beating every chief. Melee units deal 15% more damage.",{"dmg":{"melee":1.15}},
   "attack",["War Horn","Grukk blows the horn: your units within 6 tiles attack 40% faster and move 30% faster for 8 seconds.","haste",{"atk":0.4,"move":0.3,"dur":8,"r":6}]]
 ],
 myth:[
  ["Achilleon the Unbroken","The hero no blade could wound. Units take 10% less damage.",{"taken":0.9},
   "defense",["Shield of the Hero","Achilleon stands over his comrades: your units within 4 tiles cannot be harmed for 5 seconds.","ward",{"dur":5,"r":4}]],
  ["The Hydra of the Marsh","The many-headed beast that grows back what it loses. Units out of combat regenerate 1.5 health per second.",{"regen":1.5},
   "attack",["Hydra's Bile","The Hydra spits: enemies within 3 tiles burn for 10 damage per second for 6 seconds.","dot",{"dps":10,"dur":6,"r":3}]],
  ["Daedalos the Builder","Architect of the Labyrinth. Production is 15% faster.",{"train":1.15},
   "economy",["Master Builder","Daedalos drives every workshop: production is 70% faster for 20 seconds.","forge",{"mul":1.7,"dur":20}]]
 ],
 dragons:[
  ["Pyrrhax the Crimson","The eldest red, who burned the first kingdom of kobolds into service. All units deal 8% more damage.",{"dmg":{"all":1.08}},
   "attack",["Dragonfire","Pyrrhax breathes: enemies within 3 tiles burn for 12 damage per second for 5 seconds.","dot",{"dps":12,"dur":5,"r":3}]],
  ["Aurelion the Gilded","The gold dragon who sleeps on the largest hoard in the world. Gathering is 12% faster.",{"gather":1.12},
   "economy",["Hoard Tribute","Aurelion shares from the pile: 400 Ore to the hoard.","tribute",{"stock":[400,0,0,0]}]],
  ["Nyxhorn the Black","The shadow wyrm whose roar empties battlefields. Units take 10% less damage.",{"taken":0.9},
   "defense",["Shroud of Night","Nyxhorn folds its wings over your army: your units within 5 tiles cannot be harmed for 4 seconds.","ward",{"dur":4,"r":5}]]
 ],
 night:[
  ["Countess Elisabet Varga","The oldest vampire of the court. All units deal 8% more damage.",{"dmg":{"all":1.08}},
   "defense",["Crimson Night","Varga shares the feast: your units within 6 tiles regain 120 health.","heal",{"amount":120,"r":6}]],
  ["Fenris Bloodmoon","Alpha of the great pack. Units move 10% faster.",{"speed":1.1},
   "attack",["Moonrise","Fenris howls the moon up: your units within 6 tiles attack 40% faster and move 30% faster for 8 seconds.","haste",{"atk":0.4,"move":0.3,"dur":8,"r":6}]],
  ["The Gravewright","The necromancer who stitched the first Revenants. Production is 15% faster.",{"train":1.15},
   "economy",["Corpse Labor","The dead do not rest: production is 60% faster for 20 seconds.","forge",{"mul":1.6,"dur":20}]]
 ],
 infernal:[
  ["Azkarel of the Burning Pit","The demon lord who first tore the Fracture open. All units deal 10% more damage.",{"dmg":{"all":1.1}},
   "attack",["Brimstone","Azkarel opens the pit: 220 damage to everything hostile within 3 tiles.","strike",{"dmg":220,"r":3}]],
  ["Malphas the Chainmaster","Keeper of the bound legions. Production is 15% faster.",{"train":1.15},
   "economy",["Bound Labor","The chained work without rest: gathering is 35% faster for 30 seconds.","harvest",{"mul":1.35,"dur":30}]],
  ["Vorgath the Pestilent","The bloated plague-demon of the lower circles. Units take 8% less damage.",{"taken":0.92},
   "defense",["Plague Ward","Vorgath spills a sickening pool: enemies within 4 tiles of a point sicken 8 per second for 15 seconds.","firewall",{"r":4,"burn":8,"dur":15}]]
 ],
 symbiotes:[
  ["The First Bloom","The primordial organism every Symbiote grew from. Units out of combat regenerate 2 health per second.",{"regen":2},
   "defense",["Overgrowth","The First Bloom spreads: your units within 5 tiles regain 150 health.","heal",{"amount":150,"r":5}]],
  ["The Maw Beneath","A colossal predator that sleeps under the vein network. Melee units deal 15% more damage.",{"dmg":{"melee":1.15}},
   "attack",["Devouring Swarm","The Maw rises: 160 damage to everything hostile within 3 tiles.","strike",{"dmg":160,"r":3}]],
  ["The Hivemind Prime","The thinking core that coordinates every organism. Production is 12% faster and units move 5% faster.",{"train":1.12,"speed":1.05},
   "economy",["Accelerated Growth","The Prime speeds every womb: production is 60% faster for 20 seconds.","forge",{"mul":1.6,"dur":20}]]
 ]
};
// Favor: every civilization has its own power currency, earned its own way (the Age of Mythology
// layer that makes cultures play differently). It pays for patron powers; Captives and Biomass also
// buy special units. Every civilization earns its own, never by mining. how: shown in tooltips.
const FAVOR={
 humans:{name:'Command',color:'#ffd479',how:'Each completed military building generates Command over time.'},
 reptilians:{name:'Captives',color:'#d9b46a',how:'Earned when your forces kill living enemies, and by Devour and Take Captive.'},
 machines:{name:'Charge',color:'#8fd3ff',how:'Each Charge Node in your power network generates Charge.'},
 insects:{name:'Royal Jelly',color:'#c9e07a',how:'The hive secretes Royal Jelly as it breeds: every warrior hatched adds 1.5, every worker 0.5.'},
 primates:{name:'Renown',color:'#e3c48f',how:'Earned in battle: every kill, and more for every rank a warrior gains.'},
 wizards:{name:'Mana',color:'#c8a8ff',how:'Select Apprentices and right-click a finished Academy (or use Study at Academy in Orders): each studying Apprentice generates Mana. Idle workers generate none.'},
 elders:{name:'Accord',color:'#9fc7e8',how:'The Accord between the elder races grows with the number of different races whose halls you hold: a full Alliance earns fastest.'},
 myth:{name:'Offerings',color:'#f0d58a',how:'Your people bring Offerings to temples and sacred sites (Oracle Temple, Stone Circle, sacred buildings).'},
 dragons:{name:'Dread',color:'#ffb36b',how:'Fire spreads Dread: every blow from a Kobold Slinger or dragon adds it, burning buildings adds twice as much, and every living dragon radiates it.'},
 night:{name:'Blood',color:'#ff6a8a',how:'Every blow a vampire lands draws Blood, and each of your own fallen gives its blood back to the Kingdom.'},
 infernal:{name:'Souls',color:'#ff7a4a',how:'Select Imp Workers and right-click a finished Sacrificial Altar, Summoning Circle or Abyssal Gate (or use Worship in Orders): each one generates Souls without being consumed. Nearby deaths also yield Souls.'},
 symbiotes:{name:'Biomass',color:'#b8e08f',how:'Earned from living enemies that die near your organisms.'}
};
// Slowing fields (tuned by the balance round-robin). base: slow from the first building in the field;
// the total approaches 2x base. attack: share of the slow also applied to attack speed.
const FIELDS={
 machines:{sources:['machines_b9'],r:7,base:.16,attack:.5,color:'#7fd0ff',name:'Force field',dome:true,grow:3},
 insects:{sources:['insects_b0','insects_b2','insects_b6'],r:12,base:.12,attack:0,color:'#c9e07a',name:'Pheromone ground',ground:true,grow:1200,texture:'honeycomb'},
 // Wards do not slow: they burn. burn: damage per second from the first building, approaching twice that.
 wizards:{sources:['wizards_b9'],r:7,base:0,burn:5,attack:0,color:'#b48cff',name:'Arcane ward',grow:3,dome:true}
};
const FAVOR_CAP=150,PATRON_FAVOR=30,PATRON_COOLDOWN=60,PATRON_ROLE=['attack','defense','economy'];
function applyPatrons(D){for(const [fid,list] of Object.entries(PATRONS)){const f=D.factions[fid];if(!f)continue;const fv=FAVOR[fid]||{};if(fv.name)f.counter=fv.name;f.favorFromKills=['reptilians','symbiotes'].includes(fid);f.favorHow=fv.how;const price=PATRON_FAVOR+' '+fv.name;const hq=f.buildings.find(b=>b.kind==='hq');if(!hq)continue;const ids=[];
  list.forEach(([name,passive,effects,role,[pname,pdesc,type,params]],i)=>{const id=fid+'_patron_'+(i+1);ids.push(id);
   const r={id,name:'Patron: '+name,building:hq.id,kind:'patron',role,cost:[60,0,0,0],time:10,requires:[],patron:effects,description:passive+' Offers the '+role+' power '+pname+', researched after the choice. Only one patron may be chosen.'};f.research.push(r);D.research[id]=r;
   // One power per patron, researched on its own after the choice.
   if(type==='summon'){const u=f.units.find(x=>x.name===params.unit);if(!u)throw Error(fid+': patron summon '+params.unit+' not found');params.unitId=u.id;}
   const rid=id+'_power',favor=type==='dot'||type==='forge'?20:PATRON_FAVOR,cd=type==='dot'?50:type==='forge'?75:role==='economy'?PATRON_COOLDOWN*1.5:PATRON_COOLDOWN;
   if(type==='dot'){params.dps=params.dps===12?22:18;pdesc=pdesc.replace(/(?:10|12) damage per second/,params.dps+' damage per second');}
   if(type==='forge'){params.dur=30;pdesc=pdesc.replace('20 seconds','30 seconds');}
   const pr={id:rid,name:pname,building:hq.id,kind:'power',role,cost:role==='economy'?[80,40,40,0]:[120,60,40,0],time:40,requires:[id],description:name+' ('+role+'): '+pdesc};f.research.push(pr);D.research[rid]=pr;
   (hq.powers||=[]).push({key:'patron_'+(i+1),name:pname,role,description:pdesc+' Costs '+favor+' '+fv.name+'; '+cd+' s recharge.',requires:rid,patron:{type,...params,cooldown:cd,favor}});});
  for(const id of ids)D.research[id].excludes=ids.filter(x=>x!==id);}}
// Balance: one price lever per civilization on army units (not workers, merchants or ships), set from the
// 12-civilization round-robin (tests/civ-balance.cjs, docs/CIV-BALANCE-2026-12-09.md). Below 1 makes the army
// cheaper. Change these only with a new round-robin behind them.
const ARMY_PRICE={humans:.84,reptilians:1.12,machines:1.07,insects:1,primates:.78,wizards:.93,elders:.94,myth:1.08,dragons:.75,night:.9,infernal:.85,symbiotes:.88};
function applyBalance(D){for(const [fid,k] of Object.entries(ARMY_PRICE)){const f=D.factions[fid];if(!f||k===1)continue;for(const u of f.units){if(u.worker||u.role==='merchant'||u.naval||u.transport)continue;u.cost=u.cost.map(v=>Math.max(0,Math.round(v*k)));}}}
// Army strength levers per civilization (health and damage of army units), set from the round-robin.
const ARMY_STATS={humans:{hp:1,dmg:.97,range:1.05},reptilians:{hp:.95,dmg:1},machines:{hp:.88,dmg:1},insects:{hp:1.12,dmg:1},primates:{hp:1.05,dmg:1},wizards:{hp:1,dmg:1,range:.95},elders:{hp:1,dmg:1.05},myth:{hp:1.05,dmg:1},dragons:{hp:1,dmg:.97},night:{hp:1,dmg:1},infernal:{hp:1.05,dmg:1,time:.85},symbiotes:{hp:1.12,dmg:1.05}};
// range: ranged army units only (range above 1.5 tiles); time: production time of army units. Every lever applies
// to a civilization's whole army alike, so its internal shape (few-and-strong or many-and-cheap) is kept.
function applyStats(D){for(const [fid,s] of Object.entries(ARMY_STATS)){const f=D.factions[fid];if(!f)continue;for(const u of f.units){if(u.worker||u.role==='merchant'||u.transport||!(u.damage>0))continue;if(s.hp!==1)u.hp=Math.max(1,Math.round(u.hp*s.hp));if(s.dmg!==1)u.damage=Math.round(u.damage*s.dmg*10)/10;if(s.range&&s.range!==1&&u.range>1.5)u.range=Math.round(u.range*s.range*100)/100;if(s.time&&s.time!==1&&u.time)u.time=Math.max(3,Math.round(u.time*s.time));}}}
// Signature powers: one per civilization, researched at a fitting building, with a long recharge and a
// resource cost. Delayed and spread effects (missiles, lightning) are visible before they land.
const SIGNATURE={
 humans:{at:'lab',name:'Ballistic Missile',desc:'Launches a ballistic missile at a visible point. A target marker warns everyone for 4 seconds, then it deals 300 damage within 3 tiles.',type:'missile',p:{dmg:300,r:3,delay:4},cooldown:180,cost:[150,100,0,0]},
 reptilians:{at:'hq',name:'Tremor of the Coil',desc:'The earth heaves: 90 damage within 4 tiles and survivors are stunned for 2.5 seconds.',type:'strike',p:{dmg:90,r:4,stun:2.5},cooldown:150,cost:[100,60,40,0]},
 machines:{at:'hq',name:'Overload Grid',desc:'For 15 seconds every armed machine structure fires twice as fast.',type:'grid',p:{dur:15},cooldown:150,cost:[100,60,60,0]},
 insects:{at:'hq',name:'Hatching Frenzy',desc:'For 20 seconds every hatchery produces three times as fast.',type:'rush',p:{dur:20,mul:3},cooldown:180,cost:[120,40,0,0]},
 primates:{at:'hq',name:'Drums of War',desc:'For 15 seconds all your warriors deal 25% more damage and move 15% faster.',type:'buff',p:{dur:15,dmg:1.25,move:.15},cooldown:150,cost:[120,30,30,0]},
 wizards:{at:'elite',name:'Call Lightning',desc:'Six lightning bolts strike within 3.5 tiles of a visible point over 3 seconds, 55 damage each within 1.3 tiles.',type:'lightning',p:{bolts:6,dmg:55,r:3.5,hit:1.3,over:3},cooldown:120,cost:[0,80,80,10]},
 elders:{at:'hq',name:'Bulwark of the Alliance',desc:'Your units within 6 tiles cannot be harmed for 4 seconds.',type:'ward',p:{r:6,dur:4},cooldown:150,cost:[100,60,60,0]},
 myth:{at:'hq',name:"Oracle's Sight",desc:'For 20 seconds you see the whole map, and enemies take 15% more damage from you.',type:'reveal',p:{dur:20,mark:.15},cooldown:180,cost:[80,40,80,0]},
 dragons:{at:'hq',name:'Rain of Fire',desc:'Fire falls within 4.5 tiles of a visible point: enemies burn for 14 damage per second for 6 seconds.',type:'dot',p:{r:4.5,dps:14,dur:6},cooldown:150,cost:[150,60,40,0]},
 night:{at:'hq',name:'Blood Moon',desc:'For 20 seconds all your units heal 25% of the damage they deal.',type:'buff',p:{dur:20,lifesteal:.25},cooldown:180,cost:[60,60,80,0]},
 infernal:{at:'hq',name:'Hellfire Pillar',desc:'A pillar of hellfire erupts at a visible point: 400 damage within 1.5 tiles. Made for breaking buildings.',type:'strike',p:{dmg:400,r:1.5},cooldown:150,cost:[120,60,60,0]},
 symbiotes:{at:'hq',name:'Spore Bloom',desc:'Spores bloom over 5 tiles at a visible point for 20 seconds: enemies inside move 30% slower. The bloom is visible to everyone.',type:'bloom',p:{r:5,slow:.3,dur:20},cooldown:150,cost:[80,40,40,0]}
};
function applySignatures(D){for(const [fid,s] of Object.entries(SIGNATURE)){const f=D.factions[fid];if(!f)continue;const b=f.buildings.find(x=>x.kind===s.at)||f.buildings.find(x=>x.kind==='hq');const id=fid+'_signature';
 const r={id,name:s.name,building:b.id,kind:'power',cost:[160,100,100,0],time:60,requires:[],description:'Unlocks the '+s.name+' power at the '+b.name+': '+s.desc};f.research.push(r);D.research[id]=r;
 (b.powers||=[]).push({key:'signature',name:s.name,description:s.desc+' '+s.cooldown+' s recharge.',requires:id,signature:{type:s.type,...s.p,cooldown:s.cooldown,cost:s.cost}});}}
// Every power must be researched before it can be used. A patron power is researched after its patron is chosen.
function applyPowerResearch(D){for(const f of Object.values(D.factions))for(const b of f.buildings)for(const p of (b.powers||[])){
 if(p.patron)continue;
 if(p.requires)continue;const id=b.id+'_'+p.key+'_power',r={id,name:p.name,building:b.id,kind:'power',cost:[100,50,50,0],time:35,requires:[],description:'Unlocks the '+p.name+' power: '+(p.description||'')};f.research.push(r);D.research[id]=r;p.requires=id;}}
// ---------- building upgrade lines ----------
// Every building has at least five technologies in themed lines. A line climbs in tiers (I, II, III); each
// tier requires the one before it. What a building researches matches what it does: production halls
// improve the units they train, collectors their own resource, towers their own guns, walls their stone.
// Line words are each civilization's own vocabulary. Kind 'upgrade'; mods: {scope, stat, amount}.
const UP_WORDS={
 humans:{arms:'Ballistics',hide:'Body Armor',drill:'Drill Regimen',haul:'Logistics',ward:'Reinforcement',care:'Field Medicine',road:'Paved Roads',lore:'Applied Science',craft:'Composite Materials'},
 reptilians:{arms:'Venom Blades',hide:'Scale Hardening',drill:'Brood Drill',haul:'Thrall Gangs',ward:'Mud-brick Bracing',care:'Basking Rites',road:'Causeways',lore:'Serpent Lore',craft:'Hide Tanning'},
 machines:{arms:'Targeting Arrays',hide:'Alloy Plating',drill:'Assembly Optimization',haul:'Conveyor Lines',ward:'Hardened Frames',care:'Repair Subroutines',road:'Mag-rails',lore:'Predictive Models',craft:'Nanoweave'},
 insects:{arms:'Mandible Edges',hide:'Chitin Layers',drill:'Brood Cycles',haul:'Forager Trails',ward:'Resin Coating',care:'Royal Jelly Feeding',road:'Scent Trails',lore:'Hive Memory',craft:'Molting Science'},
 primates:{arms:'Heavy Clubs',hide:'Thick Hides',drill:'War Games',haul:'Carrying Slings',ward:'Timber Bracing',care:'Herb Lore',road:'Jungle Paths',lore:'Elder Wisdom',craft:'Bone Craft'},
 wizards:{arms:'Battle Incantations',hide:'Warding Sigils',drill:'Accelerated Tutelage',haul:'Levitation Haulage',ward:'Stone Enchantment',care:'Restoration Charms',road:'Swiftness Charms',lore:'Arcane Theory',craft:'Transmuted Alloys'},
 elders:{arms:'Rune-forged Steel',hide:'Mithril Mail',drill:'Clan Muster',haul:'Dwarven Carts',ward:'Masonry Guild',care:'Elven Herbalism',road:'Old Roads',lore:'Lore of Ages',craft:'Guild Craft'},
 myth:{arms:'Bronze Edges',hide:'Aegis Plating',drill:'Agoge Training',haul:'Oxen Teams',ward:'Cyclopean Stone',care:'Asclepian Arts',road:'Sacred Ways',lore:'Oracle Lore',craft:'Hephaestian Craft'},
 dragons:{arms:'Fire Glands',hide:'Scale Growth',drill:'Bloodline Rearing',haul:'Kobold Porters',ward:'Obsidian Bracing',care:'Ember Basking',road:'Wing Routes',lore:'Wyrm Lore',craft:'Hoard Smithing'},
 night:{arms:'Bloodsteel',hide:'Grave Plate',drill:'Night Drills',haul:'Corpse Carts',ward:'Crypt Stone',care:'Blood Draught',road:'Shadow Paths',lore:'Necromantic Lore',craft:'Bone Weaving'},
 infernal:{arms:'Hellfire Edges',hide:'Basalt Hides',drill:'Pit Drills',haul:'Chain Gangs',ward:'Brimstone Mortar',care:'Infernal Vigor',road:'Ash Roads',lore:'Abyssal Lore',craft:'Soulforging'},
 symbiotes:{arms:'Barbed Tendrils',hide:'Carapace Growth',drill:'Spawning Cycles',haul:'Vein Flow',ward:'Calcified Walls',care:'Living Tissue',road:'Mycelial Paths',lore:'Neural Lattice',craft:'Graft Craft'}};
const ROMAN=['I','II','III'],RES_NAME={ore:'Ore',oil:'Oil',aether:'Aetherite',rift:'Rift Crystal'};
// [word, scope, stat, amount per tier, tiers, text]. Scopes: trained (units of this building), self (this
// building type), army, workers, buildings (all), resource (gathering of this collector's resource).
const UP_LINES={
 prod:[['arms','trained','dmg',.08,3,'+8% damage for units trained here'],['hide','trained','hp',.1,2,'+10% health for units trained here'],['drill','self','train',.15,1,'+15% training speed here',2]],
 hq:[['drill','self','train',.15,3,'+15% training speed here'],['ward','self','hp',.15,2,'+15% health for this building']],
 house:[['care','army','regen',.4,3,'+0.4 health per second for your army out of combat'],['ward','buildings','hp',.06,2,'+6% health for all your buildings']],
 depot:[['haul','workers','gather',.06,3,'+6% gathering for every worker'],['road','workers','speed',.08,2,'+8% speed for your workers']],
 extractor:[['haul','resource','gather',.08,3,'+8% gathering of this resource'],['ward','self','hp',.25,2,'+25% health for this collector']],
 deepMine:[['haul','resource','gather',.08,3,'+8% gathering of this resource'],['ward','self','hp',.25,2,'+25% health for this mine']],
 lab:[['lore','army','dmg',.03,3,'+3% damage for your whole army'],['craft','army','hp',.04,2,'+4% health for your whole army']],
 defense:[['arms','self','dmg',.12,3,'+12% damage for this defense'],['ward','self','hp',.15,2,'+15% health for this defense']],
 wall:[['ward','self','hp',.2,3,'+20% health for these walls'],['craft','self','armor',1,2,'+1 armor for these walls']],
 trap:[['arms','self','trap',.2,3,'+20% damage for these mines'],['craft','self','hp',.3,2,'+30% health for these mines']],
 dock:[['hide','trained','hp',.1,3,'+10% health for ships built here'],['arms','trained','dmg',.08,2,'+8% damage for ships built here']],
 market:[['road','trained','speed',.1,3,'+10% speed for merchants trained here'],['hide','trained','hp',.15,2,'+15% health for merchants trained here']]};
const UP_COST=[[90,30,20,0],[140,60,50,0],[200,90,90,20]];
function applyUpgrades(D){for(const f of Object.values(D.factions)){const W=UP_WORDS[f.id];if(!W)continue;
 for(const b of f.buildings){const trains=f.units.filter(u=>u.building===b.id&&!u.worker);
  let kind=['inf','armor','air','elite','counter','support'].includes(b.kind)?(trains.length?'prod':'lab'):b.kind;const lines=UP_LINES[kind];if(!lines)continue;
  // Mines are concealed and run no research of their own: their upgrades are studied at the guard tower.
  const host=b.kind==='trap'?(f.buildings.find(x=>x.kind==='defense')||f.buildings.find(x=>x.kind==='hq')):b;
  // A production building's upgrades are named for the units it trains; when another of this civilization's
  // production buildings would share that word (e.g. two Goblin halls), the building's own name is used instead.
  const unitWord=kind==='prod'?trains[0].name.split(' ')[0]:null,shared=unitWord&&f.buildings.some(x=>x!==b&&['inf','armor','air','elite','counter','support'].includes(x.kind)&&f.units.find(u=>u.building===x.id&&!u.worker)?.name.split(' ')[0]===unitWord);
  const prefix=kind==='trap'?b.name+' ':kind==='prod'?(shared?b.name:unitWord)+' ':b.resource!==undefined&&['extractor','deepMine'].includes(b.kind)?RES_NAME[b.resource]+' '+(b.kind==='deepMine'?'Deep ':''):'';const resName=b.resource!==undefined?RES_NAME[b.resource]:null;
  for(const [word,scope,stat,amount,tiers,text,startTier=1] of lines){let prev=null;
   for(let t=0;t<tiers;t++){const tier=startTier+t,id=b.id+'_up_'+word+'_'+(t+1);if(D.research[id])continue;
    const name=(prefix||b.name+' ')+W[word]+(tiers>1?' '+ROMAN[t]:'');
    const requires=prev?[prev]:startTier>1?[b.id+'_up_'+lines[0][0]+'_1']:kind==='trap'?[b.id]:[];
    const r={id,name,building:host.id,kind:'upgrade',tier,cost:[...UP_COST[Math.min(2,tier-1)]],time:30+tier*10,requires,mods:[{scope,stat,amount,resource:b.resource,building:b.id}],description:text+(resName&&scope==='resource'?' ('+resName+')':'')+'.'+(prev?' Requires '+D.research[prev].name+'.':'')};
    f.research.push(r);D.research[id]=r;prev=id;}}}}}
// Tier of every technology: 1 + the highest tier among the same building's technologies it requires.
function applyTiers(D){const seen=new Map();const tierOf=r=>{if(r.tier)return r.tier;if(seen.has(r.id))return seen.get(r.id);seen.set(r.id,1);let t=1;for(const q of r.requires||[]){const rq=D.research[q];if(rq&&rq.building===r.building)t=Math.max(t,tierOf(rq)+1);}seen.set(r.id,t);return t;};
 for(const r of Object.values(D.research))r.tier=tierOf(r);}
// Fire breath: dragons and the great demons breathe a cone of fire every so often, automatically, on top of
// their normal attack. Size 1 small, 2 large, 3 colossal: longer, hotter cones that come round faster.
const BREATH={myth:{'Chimera':1,'Temple Chimera':1},dragons:{'Drake':1,'Armored Drake':1,'Wyvern':1,'Dragon Whelp':1,'Mature Dragon':2,'Ancient Dragon':3},infernal:{'Hellhound':1,'Greater Demon':2,'Archdemon':3}};
const BREATH_SIZE=[null,{len:3,mul:1.2,burn:3,cd:90},{len:4,mul:1.55,burn:5,cd:90},{len:5.5,mul:2,burn:7,cd:90}];
function applyBreath(D){for(const [fid,list] of Object.entries(BREATH))for(const [name,size] of Object.entries(list)){const u=D.factions[fid]?.units.find(x=>x.name===name);if(!u)continue;const B=BREATH_SIZE[size];u.breath={...B,size};
 u.traitText=[...(u.traitText||[]),'Fire Breath: every '+B.cd+' seconds breathes a '+B.len+'-tile cone of fire at the nearest enemy, dealing '+Math.round(B.mul*100)+'% of its attack to everything in the cone and setting it alight ('+B.burn+' per second for 3 seconds).'];}}
// Automatic special attacks: every combat unit without an ability of its own gets one, chosen by what it is
// and named in its civilization's style. They fire on their own every so often, for players and the AI alike.
// Each unit's own special attack, chosen to fit that unit: [kind, name]. A tank fires a piercing round, a
// giant or a walker stomps, an archer looses a volley, a firepot thrower sets the ground alight.
const AUTO_UNITS={
 humans:{'Scout':['sprint','Double Time'],'Rocket Infantry':['shell','Anti-Tank Rocket'],'Heavy Gunner':['volley','Suppressing Fire'],'Infantry Fighting Vehicle':['volley','Autocannon Burst'],'Main Battle Tank':['pierce','Sabot Round'],'Fighter Aircraft':['dive','Strafing Run'],'Gunship':['volley','Rocket Pods'],'Bomber':['bombs','Carpet Bombing']},
 reptilians:{'Skink Scout':['sprint','Slither'],'Venom Rifleman':['poison','Venom Round'],'Shock Guard':['stunshot','Shock Baton'],'Mind-Jacked Thrall':['charge','Frenzied Rush'],'Thrall Enforcer':['cleave','Chain Sweep'],'Imperial Tank':['pierce','Plasma Lance'],'Siege Walker':['stomp','Walker Stomp'],'Winged Hunter':['dive','Talon Dive'],'Sky Barge Bomber':['bombs','Venom Drop']},
 machines:{'Recon Spider':['sprint','Overdrive'],'Interceptor Drone':['dive','Strafing Protocol'],'Heavy Walker':['stomp','Seismic Stomp'],'Siege Crawler':['shell','Railgun Slug'],'Sentinel':['volley','Burst Fire'],'Lift Drone Bomber':['bombs','Cluster Drop']},
 insects:{'Scout Ant':['sprint','Scuttle'],'Acid Spitter':['poison','Acid Glob'],'Shield Termite':['guard','Carapace Lock'],'Warrior Lancer':['charge','Lance Charge'],'Winged Scout':['dive','Sting Dive'],'Flying Stinger':['poison','Venom Sting'],'Siege Termite':['ram','Tunnel Breach'],'Royal Guard':['cleave','Mandible Sweep'],'Bombardier Caste':['shell','Acid Bombard'],'Brood Carrier Bomber':['bombs','Larva Drop']},
 primates:{'Runner':['sprint','Tree Swing'],'Spear Warrior':['snare','Hamstring'],'Slinger':['stunshot','Skull Stone'],'Javelin Hunter':['pierce','Javelin Throw'],'Powder Gunner':['volley','Powder Volley'],'Firepot Thrower':['burn','Firepot'],'Battering Ram':['ram','Ram Breach'],'Heavy Catapult':['shell','Boulder Lob'],'Great Stone Thrower':['shell','Great Boulder'],'Condor Basket Carrier Bomber':['bombs','Rock Drop'],'Condor Spear Rider':['dive','Spear Dive']},
 wizards:{'Familiar':['sprint','Haste Charm'],'Duelist':['charge','Blink Strike'],'Hexer':['snare','Hex of Slowness'],'Wardbreaker':['ram','Ward Breaker'],'Enchanted Golem':['stomp','Golem Slam'],'Broom Rider':['dive','Spell Dive'],'Magical Beast':['charge','Beast Charge'],'Spell Artillery':['shell','Arcane Bombard'],'Grand Wizard':['chain','Chain Lightning'],'Levitating Carriage Bomber':['bombs','Hex Rain']},
 elders:{'Goblin Scout':['sprint','Goblin Dash'],'Dwarf Shieldbearer':['guard','Shield Wall'],'Dwarf Crossbowman':['pierce','Piercing Bolt'],'Elf Spellweaver':['snare','Vine Snare'],'Orc Berserker':['cleave','Berserk Whirl'],'Troll Brute':['stomp','Troll Smash'],'Troll Siege Breaker':['ram','Siege Smash'],'Runic Siege Engine':['shell','Runic Shell'],'Advanced Dwarven Artillery':['bombs','Cannon Barrage'],'Runic Skyship Bomber':['bombs','Rune Bombs']},
 myth:{'Sacred Minotaur':['charge','Sacred Horns'],'Storm Harpy':['dive','Storm Dive'],'Centaur Scout':['sprint','Swift Hooves'],'Satyr Javelin Thrower':['pierce','Javelin Throw'],'Minotaur Guardian':['charge','Horn Charge'],'Cyclops Stone Thrower':['shell','Titan Boulder'],'Harpy Scout':['dive','Harpy Dive'],'Harpy Raider':['snare','Deafening Shriek'],'Hydra':['volley','Many Heads'],'Roc Carrier Bomber':['bombs','Talon Drop']},
 dragons:{'Kobold Scout':['sprint','Skitter'],'Draconian Spearman':['pierce','Spear Throw'],'Draconian Flameguard':['guard','Flame Shield'],'Hoardwing Carrier Bomber':['bombs','Firebomb Run']},
 night:{'Vampire Marksman':['dive','Silver Bullet'],'Lycan Assault Trooper':['charge','Feral Pounce'],'Lycan Heavy Fighter':['cleave','Rending Claws'],'Revenant Soldier':['volley','Grave Volley'],'Stitched Horror':['stomp','Flesh Slam'],'Ghost Scout':['snare','Chilling Touch'],'Undead Knight':['charge','Death Charge'],'Nightbreaker Combat Vehicle':['shell','Grave Shell'],'Night Airship Bomber':['bombs','Bone Rain']},
 infernal:{'Imp Scout':['sprint','Hell Sprint'],'Demon Footsoldier':['cleave','Brimstone Cleave'],'Flamecaster':['burn','Hellfire Burst'],'Infernal Guard':['guard','Infernal Ward'],'Siege Fiend':['shell','Pit Shell'],'Tormentor':['snare','Chains of Torment'],'Legion Sky Carrier Bomber':['bombs','Brimstone Rain']},
 symbiotes:{'Prowler':['sprint','Tendril Dash'],'Spore Dart':['poison','Toxic Dart'],'Listener':['stunshot','Psychic Spike'],'Husk':['charge','Lunge'],'Stalker':['cleave','Scything Limbs'],'Spitter':['poison','Bile Spray'],'Brute':['stomp','Tremor'],'Spore Flyer':['volley','Barb Volley'],'Buoyant Carrier Bomber':['bombs','Spore Drop']}};
const AUTO_RULE={
 volley:{cd:90,text:'fires at up to four enemies in range at once, 80% of its attack each'},
 charge:{cd:90,text:'rushes up to 3 tiles at an enemy within 5 tiles, strikes for 150% of its attack and stuns it for 1 second'},
 shell:{cd:90,text:'fires an explosive round: 160% of its attack to everything within 1.8 tiles of the target'},
 bombs:{cd:90,text:'drops four bombs around a target in range over 2 seconds, 90% of its attack each within 1.2 tiles'},
 stomp:{cd:90,text:'slams the ground: its attack to every enemy within 2.2 tiles, stunning them for 1.2 seconds'},
 dive:{cd:90,text:'strikes one enemy in range for 250% of its attack'},
 guard:{cd:90,text:'when the fighting starts, it and allies within 3 tiles take 35% less damage for 5 seconds'},
 sprint:{cd:90,text:'near enemies, bursts 60% faster for 4 seconds'},
 pierce:{cd:90,text:'fires straight through the enemy line: 140% of its attack to everything along a line to its target and beyond'},
 poison:{cd:90,text:'poisons its target: 60% of its attack every second for 5 seconds'},
 snare:{cd:90,text:'hits its target and slows it by 50% for 4 seconds'},
 cleave:{cd:90,text:'sweeps around itself: 110% of its attack to every enemy within 1.6 tiles'},
 stunshot:{cd:90,text:'strikes its target for 150% of its attack and stuns it for 1.5 seconds'},
 burn:{cd:90,text:'sets the ground alight around its target: its attack at once, then 50% of it every second for 4 seconds within 1.3 tiles'},
 ram:{cd:90,text:'smashes a building within reach for 400% of its attack'},
 chain:{cd:90,text:'lightning strikes its target for 140% of its attack and leaps to three more enemies nearby for 80%'}};
function applyAutoSpecials(D){for(const f of Object.values(D.factions))for(const u of f.units){if(u.worker||!(u.damage>0)||u.naval||u.ability||u.breath||u.role==='merchant'||u.transport)continue;
 const pick=AUTO_UNITS[f.id]?.[u.name];if(!pick)continue;const [kind,name]=pick,R=AUTO_RULE[kind]; u.auto={kind,name,cd:R.cd};u.traitText=[...(u.traitText||[]),name+': every '+R.cd+' seconds, '+R.text+'.'];}}
// Unit powers (button abilities, automatic special attacks, fire breath) recharge once every 90 seconds.
const UNIT_POWER_CD=90;
function applyUnitPowerPace(D){for(const u of Object.values(D.units))if(u.abilityText&&!/^Toggle/.test(u.abilityText))u.abilityText=u.abilityText.replace(/\d+ s recharge\.?/,UNIT_POWER_CD+' s recharge.');}
function apply(D){applyPatrons(D);
 for(const [id,m] of Object.entries(civs)){if(!D.factions[id])continue;D.factions[id].identity=m.identity||null;m.data?.(helpers(D,id));}
 for(const f of Object.values(D.factions)){const have=new Set(f.buildings.map(b=>b.id)),hq=f.buildings.find(b=>b.kind==='hq')?.id,fix=list=>list?.map(r=>D.buildings[r]&&r.startsWith(f.id+'_')&&!have.has(r)?hq:r).filter((r,i,arr)=>arr.indexOf(r)===i);
  for(const x of [...f.buildings,...f.units,...f.research,...f.extensions])if(x.requires)x.requires=fix(x.requires);}
 applySignatures(D);applyPowerResearch(D);applyUpgrades(D);applyBreath(D);applyAutoSpecials(D);applyUnitPowerPace(D);applyTiers(D);applyBalance(D);applyStats(D);
}

// ---------- runtime ----------
function install(Game,D){
 {const P0=Game.prototype,baseTick=P0.tickBuilding;P0.tickBuilding=function(b,dt){const q=b.queue?.[0],before=q?.kind==='unit'&&D.units[q.type]?.brood>1?this.entities.length:-1;const r=baseTick.call(this,b,dt);
  if(before>=0&&!b.queue.includes(q)){const first=this.entities.slice(before).find(e=>e.kind==='unit'&&e.type===q.type&&e.owner===b.owner);if(first){const n=D.units[q.type].brood;for(let i=1;i<n;i++){const a=i*2.1,x=first.x+Math.cos(a)*.45,y=first.y+Math.sin(a)*.45,spot=this.blocked(x,y)?first:{x,y};const u=this.spawnUnit(q.type,b.owner,spot.x,spot.y);if(first.order)this.order([u.id],{...first.order});}}}return r;};}
 const P=Game.prototype,base={damage:P.damage,range:P.range,go:P.go,tickUnit:P.tickUnit,tickBuilding:P.tickBuilding,tick:P.tick,canTarget:P.canTarget,missing:P.missing,ability:P.ability,requirementLabels:P.requirementLabels};
 const mod=(g,e)=>civs[g.players[e?.owner]?.faction],has=(g,owner,id)=>!!g.players[owner]?.tech.includes(id),def=e=>e.kind==='unit'?D.units[e.type]:D.buildings[e.type];
 const units=g=>g.entitiesByKind('unit'),buildings=g=>g.entitiesByKind('building');
 const H={
  dist,has,def,
  fx:e=>e.fx||(e.fx={}),
  live:e=>e&&e.hp>0&&!e.embarkedBy&&!e.insideMine,
  // Unit queries use a spatial grid rebuilt once per simulation moment, so area checks stay cheap in big battles.
  near(g,p,r,test=()=>true,kind='unit'){const out=[];
   if(kind==='unit'&&r<=12){let G=g._unitGrid;if(!G||G.t!==g.time||G.n!==g.entities.length){G={t:g.time,n:g.entities.length,cells:new Map()};for(const e of units(g)){const k=(e.x>>2)*4096+(e.y>>2);let c=G.cells.get(k);if(!c)G.cells.set(k,c=[]);c.push(e);}g._unitGrid=G;}
    const x0=(p.x-r)>>2,x1=(p.x+r)>>2,y0=(p.y-r)>>2,y1=(p.y+r)>>2;for(let cx=x0;cx<=x1;cx++)for(let cy=y0;cy<=y1;cy++){const c=G.cells.get(cx*4096+cy);if(c)for(const e of c)if(e.hp>0&&!e.embarkedBy&&!e.insideMine&&dist(e,p)<=r&&test(e))out.push(e);}return out;}
   for(const e of (kind==='unit'?units(g):kind==='building'?buildings(g):g.entities))if(e.hp>0&&!e.embarkedBy&&!e.insideMine&&dist(e,p)<=r&&test(e))out.push(e);return out;},
  allies:(g,e,r,test=()=>true)=>H.near(g,e,r,v=>v!==e&&!g.hostile(v.owner,e.owner)&&v.owner!==undefined&&test(v)),
  enemies:(g,e,r,test=()=>true)=>H.near(g,e,r,v=>v.owner!==undefined&&g.hostile(v.owner,e.owner)&&test(v)),
  ownBuildingNear:(g,owner,p,r,types)=>buildings(g).some(b=>b.owner===owner&&b.hp>0&&b.progress>=1&&(!types||types.includes(b.type))&&dist(b,p)<=r),
  biological:e=>{const d=def(e);return e.kind==='unit'&&!!d?.biological;},
  heal(g,e,n){if(e.hp<=0)return;n/=g.def(e)?.brood||1;const before=e.hp;e.hp=Math.min(e.maxHp,e.hp+n);if(e.hp-before>2&&Math.random()<.25)g.effects.push({kind:'heal',x:e.x,y:e.y,owner:e.owner,time:.6,max:.6});},
  hurt(g,e,n,owner){if(e.hp<=0||n<=0)return;g.fxInternal=(g.fxInternal||0)+1;try{base.damage.call(g,e,n,{owner});}finally{g.fxInternal--;}},
  dot(g,e,key,dps,dur,owner,maxStacks=1){const f=H.fx(e),d=(f.dots||={});const cur=d[key];d[key]={dps:cur&&cur.until>g.time?Math.min(dps*maxStacks,cur.dps+dps):dps,until:g.time+dur,owner};},
  slow(g,e,pct,dur){const f=H.fx(e);if(f.immuneSlow)return;if(!(f.slowUntil>g.time)||pct>=f.slow){f.slow=pct;}f.slowUntil=Math.max(f.slowUntil||0,g.time+dur);},
  stun(g,e,dur){const f=H.fx(e);if(f.immuneSlow)return;f.stunUntil=Math.max(f.stunUntil||0,g.time+dur);g.effects.push({kind:'impact',x:e.x,y:e.y,owner:e.owner,time:.4,max:.4});},
  shred(g,e,n,max,dur){const f=H.fx(e);f.shred=Math.min(max,(f.shredUntil>g.time?f.shred||0:0)+n);f.shredUntil=g.time+dur;},
  mark(g,e,pct,dur){const f=H.fx(e);f.mark=Math.max(f.markUntil>g.time?f.mark||0:0,pct);f.markUntil=g.time+dur;},
  boom(g,p,r){g.effects.push({kind:'explosion',x:p.x,y:p.y,owner:p.owner,time:.6,max:.6,radius:r});},
  armorOf(g,e){const d=def(e);return (d.armor||0)+(e.bracedUntil>g.time?5:0)+g.researchLevels(e.owner,'armor',d)*2+(g.branchUpgrade?.(e.owner,d,'protection')?2:0);},
  wouldKill(g,e,v){return e.hp-Math.max(1,v-H.armorOf(g,e))<=0;},
  config(g,p){return (root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null))?.configuration(g,p)||{};},
  // Visible feedback: a short floating label over a unit or spot, and an expanding ring for area effects.
  // Labels on the same entity are spaced out so constant passive effects do not flood the screen.
  float(g,e,text,color='#f1dfa6',opts={}){if(!e||!Number.isFinite(e.x))return;if(e.kind&&!opts.force){const f=H.fx(e);if((f.floatAt||-9)>g.time-(opts.gap??.9))return;f.floatAt=g.time;}const n=g.effects.filter(x=>x.kind==='text'&&Math.abs(x.x-e.x)<1&&Math.abs(x.y-e.y)<1&&x.time>1.2).length;g.effects.push({kind:'text',x:e.x+(n%2?.35:-.35)*Math.min(1,n),y:e.y+n*.35,owner:e.owner,text,color,big:!!opts.big,time:1.7,max:1.7});},
  // Adds favor to a player (capped), with an occasional floating tally at the place it was earned.
  // Exaggerated visual for any special attack or power, so it is unmistakable when it happens.
  cast(g,at,color='#ffd479',size=1,kind='castburst',r){g.effects.push({kind,x:at.x,y:at.y,owner:at.owner,color,size,r,time:1.2,max:1.2});},
  favor(g,p,n,at){const fv=FAVOR[p.faction];n*=g.deathWeight??1;if(!fv?.name||!(n>0))return;if(p.faction==='primates')p.renownEarned=(p.renownEarned||0)+n;p.special=Math.min(FAVOR_CAP,(p.special||0)+n);p.favorShown=(p.favorShown||0)+n;if(at&&p.favorShown>=3){H.float(g,at,'+'+Math.floor(p.favorShown)+' '+fv.name,fv.color,{gap:4});p.favorShown-=Math.floor(p.favorShown);}},
  ring(g,p,r,color,owner){g.effects.push({kind:'ring',x:p.x,y:p.y,r,color,owner:owner??p.owner,time:.9,max:.9});},
  spawn(g,type,owner,x,y){const u=g.spawnUnit(type,owner,x,y);if(u)g.effects.push({kind:'heal',x,y,owner,time:.8,max:.8});return u;},
  convert(g,e,owner){e.owner=owner;e.order=null;e.path=[];e.destination=null;e.aiLogistics=false;delete e.march;g.effects.push({kind:'heal',x:e.x,y:e.y,owner,time:1,max:1});}
 };
 P.civHelpers=H;
 // Patron effects for a player: the one patron research it holds, if any (cached per technology count).
 const patronCache=new WeakMap(),patronOf=(g,owner)=>{const p=g.players[owner];if(!p)return null;let c=patronCache.get(p);if(!c||c.n!==p.tech.length){const id=p.tech.find(t=>D.research[t]?.kind==='patron');c={n:p.tech.length,v:id?D.research[id].patron:null};patronCache.set(p,c);}return c.v;};
 const group=(g,u)=>{const d=def(u);if(!d||u.kind!=='unit')return [];const out=['all'];if(!d.worker){out.push((d.range||0)<2?'melee':'ranged');if(!d.biological&&!d.air)out.push('vehicle');if(d.air)out.push('air');}return out;};
 P.patronEffect=function(owner,key){return patronOf(this,owner)?.[key]??1;};
 H.patronOf=patronOf;
 for(const m of Object.values(civs))m.install?.(P,H,D);

 // Damage: outgoing modifiers, target statuses, incoming modifiers, then kill and death events.
 P.damage=function(e,value,source){
  if(this.fxInternal||!e||e.hp<=0||e.pendingSite)return base.damage.call(this,e,value,source);
  const src=source&&(source.kind==='unit'||source.kind==='building')?source:null,hostile=source?.owner!==undefined&&e.owner!==undefined&&this.hostile(source.owner,e.owner);
  const sd=src&&def(src),info={melee:src?.kind==='unit'&&(sd?.range||0)<2,building:e.kind==='building',source:src};info.ranged=!!src&&!info.melee;
  let v=value;const f=e.fx;
  if(f){if(f.invulnUntil>this.time||f.phaseUntil>this.time)return;if(f.markUntil>this.time)v*=1+f.mark;if(f.shredUntil>this.time)v+=Math.min(f.shred,H.armorOf(this,e));}
  if(hostile&&src){const um=upMods(this,src.owner);if(um){if(src.kind==='unit')v*=1+(um.unit[src.type]?.dmg||0)+(def(src)&&!def(src).worker?um.army.dmg:0);else if(src.kind==='building')v*=1+(um.bld[src.type]?.dmg||0)+(um.bld[src.type]?.trap||0);}
   const sp=this.players[src.owner];if(sp?.buffUntil>this.time&&src.kind==='unit')v*=sp.buff.dmg||1;if(sp?.revealUntil>this.time)v*=1+(sp.revealMark||0);
   const pa=patronOf(this,src.owner);if(pa?.dmg){let k=1;for(const gname of group(this,src))if(pa.dmg[gname])k=Math.max(k,pa.dmg[gname]);v*=k;}const m=mod(this,src);if(m?.outgoing)v*=m.outgoing(this,src,e,info,H)??1;if(src.fx?.ambush){v*=src.fx.ambush;src.fx.ambush=0;}}
  if(hostile&&e.kind==='unit'){const pa=patronOf(this,e.owner);if(pa?.taken)v*=pa.taken;}
  if(hostile&&e.kind==='building'){const ua=upMods(this,e.owner)?.bld[e.type]?.armor;if(ua)v=Math.max(1,v-ua);}
  if(hostile&&e.fx?.guardUntil>this.time)v*=.65;
  if(hostile){const m=mod(this,e);if(m?.incoming){v=m.incoming(this,e,v,src,info,H);if(!(v>0))return;}}
  if(e.fx?.shield>0){const a=Math.min(e.fx.shield,v);e.fx.shield-=a;v-=a;e.hitAt=this.time;const sn=e.fx.shieldName||'Shield';if(e.fx.shield<=0)H.float(this,e,sn+' down','#8fd3ff',{force:true});else H.float(this,e,sn,'#8fd3ff',{gap:1.5});if(v<=0)return;}
  const alive=e.hp>0;base.damage.call(this,e,v,source);
  if(hostile&&src&&src.kind==='unit'){const m=mod(this,src);m?.afterHit?.(this,src,e,v,info,H);const sp=this.players[src.owner];if(sp?.buffUntil>this.time&&sp.buff.lifesteal&&src.hp>0&&src.hp<src.maxHp)H.heal(this,src,v*sp.buff.lifesteal);}
  if(hostile&&src?.kind==='building'&&this.players[src.owner]?.faction==='night')src.revealedUntil=this.time+4;
  if(alive&&e.hp<=0&&hostile&&src?.owner!==undefined&&this.players[e.owner])this.players[e.owner].lastAttacker=src.owner;
  if(alive&&e.hp<=0&&e.kind==='building'&&this.players[e.owner]?.faction==='humans'){const g2=this.garrisonOf(e);if(g2.length){this.releaseGarrison(e);for(const u of g2)u.hp=Math.max(1,u.hp-u.maxHp*.25);}}
  if(alive&&e.hp<=0&&e.gateId){let more=false;for(const o of this.entities)if(o!==e&&o.gateId===e.gateId&&o.hp>0){o.hp=0;more=true;this.effects.push({kind:'explosion',x:o.x,y:o.y,owner:o.owner,time:.8,max:.8});}if(more)this.rebuildNav();}
  if(alive&&e.hp<=0){const w=1/(this.def(e)?.brood||1);this.deathWeight=w;try{
   for(const p of this.players)civs[p.faction]?.anyDeath?.(this,p,e,source,H);
   mod(this,e)?.onDeath?.(this,e,source,H);
   if(src?.kind==='unit'&&hostile){src.kills=(src.kills||0)+w;mod(this,src)?.onKill?.(this,src,e,H);}
  }finally{this.deathWeight=undefined;}}
 };
 P.range=function(u){let r=base.range.call(this,u);if(u.kind!=='unit')return r;const f=u.fx;if(f?.deployed)r*=f.deployRange||1.6;const m=mod(this,u);if(m?.rangeAdd)r+=m.rangeAdd(this,u,H)||0;return r;};
 // Slowing fields: Machine force-field domes and Insect pheromone ground. Hostile units inside move (and,
 // under a dome, attack) more slowly. Each of the owner's buildings standing in the field adds half as much
 // as the one before it (1, 1/2, 1/4, ...), so the slow approaches 2x the base and never stops a unit.
 {const ce=P.civilEconomy;if(ce)P.civilEconomy=function(u,t){const v=ce.call(this,u,t);const p=this.players[u.owner];if(v&&D.units[u.type]?.gatherRate)v.rate=(v.rate||1)*D.units[u.type].gatherRate;if(v&&p?.harvestUntil>this.time)v.rate=(v.rate||1)*(p.harvestMul||1);if(v){const wb=D.units[u.type]?.workBonus?.gather,key0=typeof t?.resource==='number'?D.resources[t.resource]:t?.resource;if(wb&&wb[key0])v.rate=(v.rate||1)*wb[key0];}if(v){const um=upMods(this,u.owner);if(um){const key=typeof t?.resource==='number'?D.resources[t.resource]:t?.resource;const k=1+um.workers.gather+(um.res[key]||0);if(k!==1)v.rate=(v.rate||1)*k;}}return v;};}
 // Building upgrade lines: the effects of 'upgrade' research, cached per player until its tech list changes.
 const upCache=new WeakMap();
 function upMods(g,owner){const p=g.players[owner];if(!p)return null;const c=upCache.get(p);if(c&&c.n===p.tech.length)return c;const m={n:p.tech.length,unit:{},bld:{},army:{dmg:0,hp:0,regen:0},workers:{gather:0,speed:0},res:{},allBld:0};
  for(const id of p.tech){const r=D.research[id];if(r?.kind!=='upgrade')continue;for(const x of r.mods){
   if(x.scope==='trained'){for(const u of D.factions[p.faction]?.units||[])if(u.building===x.building){const o=m.unit[u.id]??={};o[x.stat]=(o[x.stat]||0)+x.amount;}}
   else if(x.scope==='self'){const o=m.bld[x.building]??={};o[x.stat]=(o[x.stat]||0)+x.amount;}
   else if(x.scope==='buildings')m.allBld+=x.amount;else if(x.scope==='army')m.army[x.stat]+=x.amount;else if(x.scope==='workers')m.workers[x.stat]+=x.amount;
   else if(x.scope==='resource')m.res[x.resource]=(m.res[x.resource]||0)+x.amount;}}
  upCache.set(p,m);return m;}
 P.upgradeMods=function(owner){return upMods(this,owner);};
 const upHp=(g,e)=>{if(!e||e.hp<=0||!(e.maxHp>0))return;const m=upMods(g,e.owner);if(!m)return;const d=def(e);let mul=1;
  if(e.kind==='unit')mul+=(m.unit[e.type]?.hp||0)+(d&&!d.worker?m.army.hp:0);else if(e.kind==='building')mul+=(m.bld[e.type]?.hp||0)+m.allBld;
  const old=e.upHpMul||1;if(Math.abs(mul-old)<1e-9)return;const base=e.maxHp/old;e.maxHp=Math.round(base*mul);e.hp=Math.min(e.maxHp,e.hp*mul/old);e.upHpMul=mul;};
 P.applyUpgradeHealth=function(owner){for(const e of this.entities)if(e.owner===owner&&(e.kind==='unit'||e.kind==='building'))upHp(this,e);};
 {const su=P.spawnUnit,sb=P.spawnBuilding;P.spawnUnit=function(...a){const e=su.apply(this,a);upHp(this,e);return e;};P.spawnBuilding=function(...a){const e=sb.apply(this,a);if(e.progress>=1)e.fieldBorn=this.time;upHp(this,e);return e;};}
 // Exclusive choices (patrons, decrees): once one is queued, its rivals cannot be queued too.
 {const q0=P.queue;P.queue=function(bid,type,kind,...rest){const r=D.research[type];if(r?.excludes?.length){const b=this.entity(bid),owner=b?.owner;const rival=r.excludes.find(x=>this.entities.some(e=>e.owner===owner&&e.queue?.some(q=>q.type===x)));if(rival)return{ok:false,reason:'Already choosing '+D.research[rival].name.replace('Patron: ','')+'. Only one may be chosen.'};}return q0.call(this,bid,type,kind,...rest);};}
 // Infernal Empire: buildings are summoned, not built. Any site within reach of a demon or an Infernal building can
 // be chosen with no worker selected; a portal opens and the building forms over its build time. With every
 // building lost, a surviving demon can still summon a new one.
 // Population without houses. Dragons: each Treasure Vault stores 15 (added in round 14: across rounds 10-14 every
 // purchase shrank the cap and the Dragon AI sat at it for most of the match), and the hoard itself, each 18 points of stored treasure (30 until round 12, which left the Dragon AI over its cap for eight minutes) (Ore 1,
 // Oil 1, Aetherite 1.5, Rift 3) houses one more. Primates: each war hall adds 8, and every point of Renown the
 // tribe has ever earned adds one.
 {const c0=P.capacity;P.capacity=function(owner){const p=this.players[owner];const f=p?.faction;if(f!=='dragons'&&f!=='primates')return c0.call(this,owner);
  const own=this.entitiesByKind('building').filter(e=>e.owner===owner&&e.hp>0&&e.progress>=1);let cap=own.filter(e=>def(e)?.kind==='hq').length*20;
  if(f==='dragons')cap+=own.filter(e=>e.type==='dragons_b7').length*15+Math.floor((p.stock[0]+p.stock[1]+p.stock[2]*1.5+p.stock[3]*3)/18);
  else cap+=own.filter(e=>['inf','armor','air','elite','counter','support'].includes(def(e)?.kind)).length*8+Math.floor(p.renownEarned||0);
  return Math.min(200,cap);};}
 // Night Kingdom: its buildings stand in mist. An enemy sees (and can target) one only with a unit or building of
 // its own within 4.5 tiles of it, a scanning detector within 13, or while the building itself has just attacked.
 {const v0=P.visible;P.visible=function(owner,e){const r=v0.call(this,owner,e);if(!r||!e||e.kind!=='building'||e.owner===owner)return r;const p=this.players[e.owner];if(p?.faction!=='night'||!this.hostile(owner,e.owner))return r;
  if(e.revealedUntil>this.time)return true;const m=e._mist||(e._mist={}),c=m[owner];if(c&&c.t===this.time)return c.v;const reach=4.5+(def(e)?.size||1)*.5;
  const v=H.near(this,e,13,u=>u.owner===owner&&(dist(u,e)<=reach||(u.scanUntil>this.time||D.units[u.type]?.detector)&&dist(u,e)<=13)).length>0||buildings(this).some(b=>b.owner===owner&&b.hp>0&&dist(b,e)<=reach+1);
  m[owner]={t:this.time,v};return v;};}
 // Humans: infantry garrison buildings and fire out of them with their own weapons (+1 range from the height).
 // Headquarters hold 10, production halls 6, other buildings 4. A destroyed building throws its garrison out, hurt.
 const GARRISON_ROLES=['rifle','scout','heavy','aa','support','melee'];
 const garrisonCap=b=>{const k=def(b)?.kind;return k==='hq'?10:['inf','armor','air','elite','counter','support','lab'].includes(k)?6:['wall','trap','deepMine','extractor'].includes(k)?0:4;};
 const canGarrison=(g,u)=>{const d=def(u);return u.kind==='unit'&&g.players[u.owner]?.faction==='humans'&&d&&!d.worker&&!d.air&&!d.naval&&d.biological&&GARRISON_ROLES.includes(d.role)&&!u.embarkedBy;};
 P.garrisonCapacity=function(b){return this.players[b.owner]?.faction==='humans'&&b.kind==='building'&&b.progress>=1?garrisonCap(b):0;};
 P.garrisonOf=function(b){return units(this).filter(u=>u.hp>0&&u.embarkedBy===b.id&&u.garrisoned);};
 P.garrison=function(ids,bid,owner=0){const b=this.entity(bid);if(!b||b.owner!==owner||!this.garrisonCapacity(b))return{ok:false,reason:'Only Human buildings can hold a garrison.'};let n=0,room=this.garrisonCapacity(b)-this.garrisonOf(b).length-units(this).filter(u=>u.garrisonTarget===bid).length;
  for(const id of ids){const u=this.entity(id);if(!u||u.owner!==owner||!canGarrison(this,u)||room<=0)continue;room--;n++;u.garrisonTarget=bid;this.order([u.id],{kind:'move',x:b.x,y:b.y});}
  return n?{ok:true,count:n}:{ok:false,reason:room<=0?'The building is full.':'Only Human infantry can garrison.'};};
 P.releaseGarrison=function(bid){const b=typeof bid==='object'?bid:this.entity(bid);if(!b)return{ok:false,reason:'No such building.'};const out=this.garrisonOf(b);out.forEach((u,i)=>{const a=i/Math.max(1,out.length)*Math.PI*2,r=(def(b).size||1)+.9;u.x=b.x+Math.cos(a)*r;u.y=b.y+Math.sin(a)*r;delete u.embarkedBy;delete u.garrisoned;u.order=null;u.path=[];u.action='idle';});return{ok:true,count:out.length};};
 function tickGarrisons(g,step){for(const u of units(g)){if(u.garrisonTarget===undefined)continue;const b=g.entity(u.garrisonTarget);if(!b||b.hp<=0||u.hp<=0||!g.garrisonCapacity(b)){delete u.garrisonTarget;continue;}if(dist(u,b)<=(def(b).size||1)+1.6){if(g.garrisonOf(b).length>=g.garrisonCapacity(b)){delete u.garrisonTarget;continue;}u.embarkedBy=b.id;u.garrisoned=true;u.order=null;u.path=[];u.action='idle';delete u.garrisonTarget;}
   else if(!u.order)u.order={kind:'move',x:b.x,y:b.y};}
  const P2=root.FractureProjectiles||(typeof require!=='undefined'?require('./projectiles.js'):null);
  for(const u of units(g)){if(!u.garrisoned||u.hp<=0)continue;const b=g.entity(u.embarkedBy);if(!b||b.hp<=0)continue;u.garrisonCd=(u.garrisonCd||0)-step;if(u.garrisonCd>0)continue;const d=def(u),range=(d.range||1)+1+(def(b).size||1)*.5;
   const t=g.combatEntities().filter(e=>e.hp>0&&g.hostile(b.owner,e.owner)&&g.visible(b.owner,e)&&dist(b,e)<=range&&g.detectable(b.owner,e)).sort((a,c)=>dist(a,b)-dist(c,b))[0];if(!t)continue;u.garrisonCd=d.cooldown||1.25;
   const shot=P2.profile(d,D.factions[g.players[u.owner].faction]);g.projectiles.push({x:b.x,y:b.y,fromX:b.x,fromY:b.y,toX:t.x,toY:t.y,target:t.id,source:b.id,owner:b.owner,damage:d.damage,splash:0,weapon:shot.kind,shot,face:Math.atan2(t.y-b.y,t.x-b.x),flight:Math.max(.15,dist(b,t)/shot.speed),elapsed:0,building:true});}}
 // Symbiotes: the colony is alive and can move. A building uproots, crawls along a real path at 0.7 tiles per second,
 // and takes root again (6 s) where it stops; while crawling or rooting it cannot produce, research or fight.
 // Collectors stay behind. The headquarters, collectors, deep mines, walls and mines cannot uproot.
 const NO_CRAWL=['hq','extractor','deepMine','wall','trap'];
 P.canUproot=function(b){return b?.kind==='building'&&this.players[b.owner]?.faction==='symbiotes'&&b.progress>=1&&!NO_CRAWL.includes(def(b)?.kind);};
 P.uproot=function(bid){const b=this.entity(bid);if(!this.canUproot(b))return{ok:false,reason:'Only Symbiote production and support buildings can uproot.'};if(b.crawling)return{ok:false,reason:'Already crawling.'};b.crawling=true;b.crawlPath=[];this.rebuildNav();H.float(this,b,'Uprooting','#b8e08f',{force:true});return{ok:true};};
 P.crawlTo=function(bid,x,y){const b=this.entity(bid);if(!b)return{ok:false,reason:'No such building.'};if(!b.crawling){const r=this.uproot(bid);if(!r.ok)return r;}const probe={kind:'unit',type:D.factions.symbiotes.units.find(u=>u.worker).id,owner:b.owner,x:b.x,y:b.y,path:[]};b.crawlPath=this.path(probe,{x,y})||[];b.crawlGoal={x,y};return{ok:true};};
 P.takeRoot=function(bid){const b=this.entity(bid);if(!b?.crawling)return{ok:false,reason:'Not crawling.'};const err=this.placement(b.type,b.owner,b.x,b.y,true,b.id,true);if(err&&!/^Requires/.test(err))return{ok:false,reason:'Cannot take root here: '+err};b.crawling=false;b.crawlPath=[];b.rootingUntil=this.time+6;this.clearConstructionTrees?.(b.x,b.y,def(b).size);this.rebuildNav();this.updateVision();H.float(this,b,'Taking root','#b8e08f',{force:true});return{ok:true};};
 function tickCrawlers(g,step){for(const b of buildings(g)){if(!b.crawling||b.hp<=0)continue;let left=.7*step;while(left>0&&b.crawlPath?.length){const q=b.crawlPath[0],d=Math.hypot(q.x-b.x,q.y-b.y);if(d<=left){b.x=q.x;b.y=q.y;b.crawlPath.shift();left-=d;}else{b.x+=(q.x-b.x)/d*left;b.y+=(q.y-b.y)/d*left;left=0;}}
   if(b.crawlGoal&&!b.crawlPath?.length){const r=g.takeRoot(b.id);if(!r.ok){b.crawlGoal=null;H.float(g,b,'Find open ground to root','#ffb36b',{gap:3});}else b.crawlGoal=null;}}}
 // The AI's Ore reserve (set by the economy planner until its first Ore collector stands) is honoured by every AI
 // purchase, whichever module makes it: only the Ore collector, a dock or a transport may draw on it.
 const reserveExempt=(p,d)=>d&&(d.kind==='extractor'&&d.resource==='ore'||d.kind==='deepMine'||d.upgradeTo||d.kind==='deep'||p.aiOreCrossing&&(d.kind==='dock'||d.transport));
 const optionalSpend=(p,d)=>d&&!(p.aiSustainability?.ids||[]).includes(d.id)&&(['wall','trap','defense'].includes(d.kind)||['power','upgrade','trait'].includes(d.kind)||/_(weapons|armor)\d/.test(d.id||'')||/_power$/.test(d.id||''));
// Workers stay exempt only while the workforce is small: with the Ore spent, more workers have nothing to mine.
const deepPath=(p,d,g)=>(p.aiSustainability?.ids||[]).includes(d.id)||['extractor','deepMine','house','deep','economy'].includes(d.kind)||d.upgradeTo||d.worker&&g.entities.filter(u=>u.owner===p.id&&u.kind==='unit'&&u.hp>0&&D.units[u.type]?.worker).length<12;
// Last 400 Ore under the collectors: the deep mine's price is held from all other spending, soldiers included.
// A base under attack always pays for defenders: no Ore reserve outranks surviving the attack.
const underAttack=(g,owner)=>{const own=g.entities.filter(b=>b.owner===owner&&b.kind==='building'&&b.hp>0),power=u=>(u.hp||1)*((D.units[u.type]?.damage)||0);const foes=g.entities.filter(e=>e.kind==='unit'&&e.hp>0&&e.owner!==owner&&e.owner>=0&&g.players[e.owner]?.team!==g.players[owner].team&&(D.units[e.type]?.damage||0)>0&&own.some(b=>Math.abs(b.x-e.x)<15&&Math.abs(b.y-e.y)<15));if(!foes.length)return false;
 // Only an attack stronger than the defenders nearby outranks the reserve; a few raiders do not.
 const guards=g.entities.filter(u=>u.kind==='unit'&&u.owner===owner&&u.hp>0&&!D.units[u.type]?.worker&&(D.units[u.type]?.damage||0)>0&&foes.some(e=>Math.abs(u.x-e.x)<14&&Math.abs(u.y-e.y)<14));return guards.length<4||guards.reduce((n,u)=>n+power(u),0)<foes.reduce((n,e)=>n+power(e),0)*1.3;};
const defender=d=>D.units[d.id]&&d.damage>0&&!d.worker&&!d.transport;
const keepsDeepReserve=(g,owner,d)=>{const p=g.players[owner];if(!p?.ai||!(p.aiDeepReserve>0)||!d?.cost||deepPath(p,d,g)||!(p.aiDeepHard||optionalSpend(p,d)))return true;if((defender(d)||d.kind==='defense')&&underAttack(g,owner))return true;return p.stock[0]-(d.cost[0]||0)>=p.aiDeepReserve;};
/* round 22: Ore held for a collector is useless without anyone to build it; the replacement builder always goes first */
const noBuilder=(g,owner)=>!g.entities.some(e=>e.owner===owner&&e.kind==='unit'&&e.hp>0&&(D.units[e.type]?.worker||D.units[e.type]?.builder));
const keepsOreReserve=(g,owner,d)=>{const p=g.players[owner];if((d?.worker||d?.builder&&d.role!=='scout')&&noBuilder(g,owner))return true;/* round 24: Myth paid 280 of its last 310 Ore for deep extraction and then could afford neither the 180-Ore deep mine nor a 65-Ore collector, with no Ore income: stalled for 20 minutes. The research is bought only with the mine's price left over. */if(p?.ai&&d?.kind==='deep'&&d.cost){const m=D.factions[p.faction]?.buildings.find(b=>b.kind==='deepMine');if(m&&p.stock[0]-(d.cost[0]||0)<(m.cost[0]||0))return false;}if(!keepsDeepReserve(g,owner,d))return false;if(!p?.ai||!(p.aiOreReserve>0)||!d?.cost||reserveExempt(p,d)||defender(d)&&underAttack(g,owner))return true;if(!p.aiOreCrossing&&(d.kind==='dock'||d.transport)){if(p.aiSustainability?.relocation)return true;return p.stock[0]-(d.cost[0]||0)>=p.aiOreReserve+150;}/* round 19: a flat ban held relocating Primates on a spent island with 1,446 Ore */return p.stock[0]-(d.cost[0]||0)>=p.aiOreReserve;};
 {const b0=P.build;P.build=function(type,owner,...r){if(!keepsOreReserve(this,owner,D.buildings[type]))return{ok:false,reason:'Ore held for the first collector.'};return b0.call(this,type,owner,...r);};
  const q0=P.queue;P.queue=function(id,type,...r){const b=this.entity(id),d=D.units[type]||D.research[type];if(b&&!keepsOreReserve(this,b.owner,d))return{ok:false,reason:'Ore held for the first collector.'};return q0.call(this,id,type,...r);};}
 const SUMMON_R=9;
 {const b0=P.build;P.build=function(type,owner,x,y,ids=[]){if(this.players[owner]?.faction!=='infernal')return b0.call(this,type,owner,x,y,ids);const d=D.buildings[type];if(!d)return{ok:false,reason:'Unknown building.'};if(!keepsOreReserve(this,owner,d))return{ok:false,reason:'Ore held for the first collector.'};
  if(this.campaign)return b0.call(this,type,owner,x,y,ids);
  {const site=this.collectorSite?.(type,owner,x,y);if(site){x=site.x;y=site.y;}}
  if(!this.entities.some(e=>e.owner===owner&&e.hp>0&&(e.kind==='building'||e.kind==='unit')&&!e.embarkedBy&&Math.hypot(e.x-x,e.y-y)<=SUMMON_R)){
   // Out of reach: a named demon walks toward the site so the summoning can be made when it arrives.
   const walker=ids.map(id=>this.entity(id)).find(u=>u?.owner===owner&&u.kind==='unit'&&u.hp>0&&!u.embarkedBy);if(walker)this.order([walker.id],{kind:'move',x,y});
   return{ok:false,approaching:!!walker,reason:'Summon within '+SUMMON_R+' tiles of one of your demons or buildings.'};}
  const err=this.placement(type,owner,x,y,true);if(err)return{ok:false,reason:err};if(!this.pay(owner,d.cost))return{ok:false,reason:'Insufficient resources'};
  const b=this.spawnBuilding(type,owner,x,y);b.summoning=true;this.clearConstructionTrees(x,y,d.size);this.rebuildNav();this.updateVision();H.cast(this,b,'#ff6a3a',1.4,'portal',Math.max(1.2,d.size));this.say(d.name+' is being summoned.',owner);return{ok:true,building:b,pending:false};};}
 {const tw=P.tickWorker;P.tickWorker=function(u,dt){const before=u.order?.kind==='build'?this.entity(u.order.target):null,p0=before?.progress;const r=tw.call(this,u,dt);const b=D.units[u.type]?.workBonus?.build;
  if(b&&before&&before.progress<1&&p0!==undefined&&before.progress>p0){const inc=(before.progress-p0)*(b-1);before.progress=Math.min(1,before.progress+inc);before.hp=Math.min(before.maxHp,before.hp+before.maxHp*.85*inc);}return r;};}
 P.slowFields=function(){if(this._fieldsAt===this.time&&this._fields)return this._fields;const out=[],live=new Set();this.pheromoneSources??={};
  for(const b of this.entitiesByKind('building')){if(b.hp<=0||b.progress<1)continue;const F=FIELDS[this.players[b.owner]?.faction];if(!F||!F.sources.includes(b.type))continue;b.fieldBorn??=this.time;
   const age=Math.max(0,this.time-b.fieldBorn),r=F.r*Math.min(1,age/(F.grow||1)),f={x:b.x,y:b.y,r,full:F.r,owner:b.owner,color:F.color,base:F.base,burn:F.burn||0,attack:F.attack,name:F.name,id:b.id,dome:!!F.dome,ground:!!F.ground,texture:F.texture,h:this.tile(b.x,b.y)?.height||0};
   if(F.ground){live.add(String(b.id));this.pheromoneSources[b.id]={...f,born:b.fieldBorn};}out.push(f);}
  for(const [id,f] of Object.entries(this.pheromoneSources)){if(live.has(id))continue;if(f.deadAt===undefined){f.deadAt=this.time;f.ageAtDeath=Math.min(1200,Math.max(0,this.time-f.born));}const remaining=f.ageAtDeath-(this.time-f.deadAt);if(remaining<=0){delete this.pheromoneSources[id];continue;}out.push({...f,r:f.full*remaining/1200,decaying:true});}
  if(this.tempFields?.length){this.tempFields=this.tempFields.filter(f=>f.until>this.time);out.push(...this.tempFields);}
  this._fieldsAt=this.time;this._fields=out;this._fieldCount=new Map();return out;};
 const DOME_LEVEL=2.5;// tiles of dome height per terrain level
 const fieldReach=(g,f,e)=>{const d=Math.hypot(e.x-f.x,e.y-f.y);if(f.temp)return d<=f.r;const air=e.kind==='unit'&&D.units[e.type]?.air;if(f.ground&&air)return false;
  if(!f.dome)return d<=f.r;const height=(g.tile(e.x,e.y)?.height||0)+(air?2:0);return d<=g.elevationReach(f.r,f.h,height);};
 P.fieldReaches=function(f,e){return fieldReach(this,f,e);};
 P.fieldSlow=function(u){const fields=this.slowFields();if(!fields.length||u.kind!=='unit')return null;let best=null;
  for(const f of fields)if(f.temp&&(f.fixed||f.burnFixed)&&this.hostile(f.owner,u.owner)&&Math.hypot(u.x-f.x,u.y-f.y)<=f.r){best??={slow:0,attack:0,burn:0};if((f.fixed||0)>best.slow){best.slow=f.fixed;best.name=f.name;best.color=f.color;}if((f.burnFixed||0)>best.burn){best.burn=f.burnFixed;best.burnBy=f.owner;best.burnName=f.name;best.burnColor=f.color;}}
  for(const owner of new Set(fields.filter(f=>!f.temp).map(f=>f.owner))){if(!this.hostile(owner,u.owner))continue;const cover=fields.filter(f=>!f.temp&&f.owner===owner&&fieldReach(this,f,u));if(!cover.length)continue;
   const key=owner+':'+cover.map(f=>f.id).join(',');let n=this._fieldCount.get(key);if(n===undefined){n=this.entitiesByKind('building').filter(b=>b.owner===owner&&b.hp>0&&b.progress>=1&&cover.some(f=>fieldReach(this,f,b))).length;this._fieldCount.set(key,n);}
   const F=FIELDS[this.players[owner].faction],k=2-2*Math.pow(.5,Math.max(1,n)),s=F.base*k,burn=(F.burn||0)*k;
   best??={slow:0,attack:0,burn:0};if(s>best.slow){best.slow=s;best.attack=F.attack?s*F.attack:0;best.name=F.name;best.color=F.color;}if(burn>best.burn){best.burn=burn;best.burnBy=owner;best.burnName=F.name;best.burnColor=F.color;}}
  return best;};
 P.go=function(u,v,dt,...rest){const f=u.fx;{const bp=this.players[u.owner];if(bp?.buffUntil>this.time&&bp.buff.move)dt*=1+bp.buff.move;}const fs=this.fieldSlow(u);if(fs?.slow>0){dt*=1-fs.slow;H.float(this,u,fs.name+' -'+Math.round(fs.slow*100)+'%',fs.color,{gap:7});}if(f){if(f.deployed||f.deployingUntil>this.time||f.stunUntil>this.time||f.polyUntil>this.time||f.stoneUntil>this.time)return false;if(f.slowUntil>this.time)dt*=1-f.slow;if(f.hasteUntil>this.time)dt*=1+(f.moveHaste||0);}
  const m=mod(this,u);if(m?.speedMul)dt*=m.speedMul(this,u,H)||1;if(u.kind==='unit'){const um=upMods(this,u.owner);if(um)dt*=1+(um.unit[u.type]?.speed||0)+(def(u)?.worker?um.workers.speed:0);}const pa=patronOf(this,u.owner);if(pa?.speed&&u.kind==='unit')dt*=pa.speed;return base.go.call(this,u,v,dt,...rest);};
 P.tickCivilUnitStatus=function(u,dt){const f=u.fx;
  if(f&&(f.stunUntil>this.time||f.polyUntil>this.time||f.stoneUntil>this.time)){u.action='idle';u.cooldown=Math.max(u.cooldown||0,.1);return true;}
  if(f?.deployingUntil>this.time){u.action='idle';return true;}
  if(f?.burrowed&&(u.order&&u.order.kind!=='hold'))this.civBurrow(u,false);
  if(f?.deployed&&u.order?.kind==='move'){f.deployed=false;f.deployingUntil=this.time+3;}
  if(u.castQueue){const q=u.castQueue,t=q.id!==undefined?this.entity(q.id):q,a=abilityOf(this,u);
   if(!a||u.order&&u.order!==q.order||(q.id!==undefined&&!(t?.hp>0)))u.castQueue=null;
   else if(dist(u,t)>(a.range||8)&&(!u.order||Math.hypot((u.order.x??t.x)-t.x,(u.order.y??t.y)-t.y)>2)){this.order([u.id],{kind:'move',x:t.x,y:t.y});q.order=u.order;}
   else if(dist(u,t)<=(a.range||8)){u.castQueue=null;u.order=null;u.path=[];u.destination=null;this.ability([u.id],q.id!==undefined?{id:q.id,x:t.x,y:t.y}:{x:q.x,y:q.y});}}
  const m=mod(this,u);let as=m?.attackSpeed?.(this,u,H)||1;if(f?.hasteUntil>this.time)as*=1+(f.haste||0);{const fs=this.fieldSlow(u);if(fs?.attack)as*=1-fs.attack;
   // Wards burn intruders: damage builds up and lands in 5-point pulses, so armor applies as to any blow.
   if(fs?.burn>0){u.wardBurn=(u.wardBurn||0)+fs.burn*dt;if(u.wardBurn>=5){u.wardBurn-=5;H.hurt(this,u,5,fs.burnBy);H.float(this,u,fs.burnName,fs.burnColor,{gap:4});if(u.hp<=0)return true;}}}if(as!==1)u.cooldown=Math.max(0,(u.cooldown||0)-dt*(as-1));
  return false;};
 P.tickUnit=function(u,dt){if(this.tickCivilUnitStatus(u,dt))return;return base.tickUnit.call(this,u,dt);};
 P.tickBuilding=function(b,dt){if(b.progress>=1)b.fieldBorn??=this.time;if(b.crawling||b.rootingUntil>this.time)return;const m=mod(this,b);let mul=b.queue?.length&&m?.productionMul?m.productionMul(this,b,H):1;const bp=this.players[b.owner];if(b.queue?.length&&b.queue[0].kind==='unit'){const pa=patronOf(this,b.owner);if(pa?.train)mul*=pa.train;if(bp?.rushUntil>this.time)mul*=bp.rushMul||1;mul*=1+(upMods(this,b.owner)?.bld[b.type]?.train||0);}
  // Overload Grid: armed structures reload twice as fast.
  if(bp?.gridUntil>this.time&&b.progress>=1&&(D.buildings[b.type]?.armed||D.buildings[b.type]?.kind==='defense'))b.attackTimer=(b.attackTimer||0)-dt;return base.tickBuilding.call(this,b,dt*mul);};
 P.canTarget=function(u,t){const f=t.fx;if(f){if(f.phaseUntil>this.time)return false;if((f.burrowed||f.cloakUntil>this.time)&&!H.near(this,t,8,v=>this.hostile(v.owner,t.owner)&&D.units[v.type]?.detector).length)return false;}return base.canTarget.call(this,u,t);};
 P.civReveal=function(owner,p,r,dur){(this.civReveals||=[]).push({owner,x:p.x,y:p.y,r,until:this.time+dur});this.updateVision();};
 const updateVision=P.updateVision;P.updateVision=function(){const out=updateVision.apply(this,arguments);if(this.civReveals?.length){this.civReveals=this.civReveals.filter(v=>v.until>this.time);for(const v of this.civReveals){const team=this.players.filter(p=>!this.hostile(p.id,v.owner));for(let y=Math.max(0,Math.floor(v.y-v.r));y<Math.min(this.n,v.y+v.r);y++)for(let x=Math.max(0,Math.floor(v.x-v.r));x<Math.min(this.n,v.x+v.r);x++){if(Math.hypot(x+.5-v.x,y+.5-v.y)>v.r)continue;const i=y*this.n+x;for(const p of team){p.visible[i]=1;if(!p.explored[i]){p.explored[i]=1;this.noteExplored?.(p,i);}}}}}return out;};
 P.civBurrow=function(u,on){const f=H.fx(u);f.burrowed=on;if(!on)u.fx.unburrowedAt=this.time;};

 // Exclusive choices and summon-only units.
 const excludedBy=(g,owner,d)=>(d.excludes||[]).find(id=>has(g,owner,id));
 P.missing=function(owner,d,b){const out=base.missing.call(this,owner,d,b),x=excludedBy(this,owner,d);if(x)out.push('excluded by '+D.research[x].name);if(d.summonOnly)out.push('summoned at '+(D.buildings[d.summonAt]?.name||'its circle'));return out;};
 P.requirementLabels=function(owner,d,b){const out=base.requirementLabels.call(this,owner,d,b),x=excludedBy(this,owner,d);if(x)out.push('Choice: you already chose '+D.research[x].name+', which rules this out');if(d.summonOnly)out.push('Summoned, not trained: use the '+(D.buildings[d.summonAt]?.name||'circle')+' power');return out;};

 // Unit abilities. Units without a civilization ability keep the original field ability.
 const abilityOf=(g,u)=>{const d=D.units[u.type],m=mod(g,u);return d?.ability&&m?.abilities?.[d.ability];};
 P.abilityInfo=function(u){const a=abilityOf(this,u),d=D.units[u.type];return a?{key:d.ability,name:d.abilityName,text:d.abilityText,target:a.target||'none',cooldown:a.cooldown||0,ready:!(u.abilityCooldown>0),on:!!u.fx?.[a.flag||'deployed']}:null;};
 P.ability=function(ids,target){const rest=[];for(const id of ids){const u=this.entity(id);if(!u||u.kind!=='unit'||u.hp<=0)continue;const a=abilityOf(this,u);if(!a){rest.push(id);continue;}
   if(u.abilityCooldown>0&&a.target!=='toggle')continue;let t=target;
   if(a.target==='enemy'){const picked=t?.id!==undefined&&this.entity(t.id)?.owner!==u.owner?this.entity(t.id):t&&Number.isFinite(t.x)?H.near(this,t,1.6,v=>v.owner!==undefined&&this.hostile(v.owner,u.owner)&&(!a.valid||a.valid(this,u,v,H))).sort((x,y)=>dist(t,x)-dist(t,y))[0]:null,chosen=picked&&this.hostile(picked.owner,u.owner)&&picked.hp>0&&(!a.valid||a.valid(this,u,picked,H));
    if(chosen&&dist(u,picked)>(a.range||8)+1){this.order([u.id],{kind:'move',x:picked.x,y:picked.y});u.castQueue={id:picked.id,order:u.order};continue;}
    t=chosen?picked:H.enemies(this,u,a.range||8,v=>!a.valid||a.valid(this,u,v,H)).sort((x,y)=>dist(u,x)-dist(u,y))[0];if(!t)continue;}
   if(a.target==='point'&&!(t&&Number.isFinite(t.x)))t=u.order?.target?this.entity(u.order.target):H.enemies(this,u,a.range||8)[0];if(a.target==='point'&&!t)continue;
   if(a.target==='point'&&a.range&&dist(u,t)>a.range+.5){this.order([u.id],{kind:'move',x:t.x,y:t.y});u.castQueue={x:t.x,y:t.y,order:u.order};continue;}
   if(a.cost&&!this.affordable(u.owner,a.cost))continue;
   const ok=a.use(this,u,t,H);if(ok===false)continue;H.float(this,u,(D.units[u.type].abilityName||'Ability')+'!','#ffd479',{force:true,big:true});H.cast(this,u,a.fxColor||'#ffd479',a.target==='toggle'?.8:1.2);if(t&&Number.isFinite(t.x)&&(t.x!==u.x||t.y!==u.y))H.cast(this,{x:t.x,y:t.y,owner:u.owner},a.fxColor||'#ffd479',1);if(a.cost)this.pay(u.owner,a.cost);if(a.cooldown&&a.target!=='toggle')u.abilityCooldown=Math.max(UNIT_POWER_CD,a.cooldown);}
  if(rest.length)base.ability.call(this,rest);};

 // Building powers (spells, summoning, sacrifice, sweeps).
 const powerOf=(g,b,key)=>{const m=mod(g,b),d=D.buildings[b.type],pd=d?.powers?.find(p=>p.key===key);if(!pd)return null;if(pd.patron)return patronPower(pd);if(pd.signature)return signaturePower(pd);const a=m?.powers?.[key];
  // Civilization powers declared by a module are locked behind their research as well.
  if(a&&pd.requires){return{...a,needs:(g2,b2,H2)=>has(g2,b2.owner,pd.requires)?(a.needs?a.needs(g2,b2,H2):null):'Research '+pd.name+' first.'};}return a;};
 // Shared power engine: patron powers (paid in favor) and signature powers (paid in resources).
 const hostileNear=(g,pt,r,owner)=>H.near(g,pt,r,e=>e.owner!==undefined&&g.hostile(e.owner,owner),'all').filter(e=>e.kind==='unit'||e.kind==='building');
 const crowd=(g,b,test,min,r)=>{let best=null,score=0;for(const e of g.entitiesByKind('unit')){if(e.hp<=0||!test(e)||!g.visible(b.owner,e))continue;const n=H.near(g,e,r,test).length;if(n>score){score=n;best=e;}}return score>=min?{x:best.x,y:best.y}:null;};
 const GLOBAL_POWERS=['grid','rush','forge','harvest','tribute','restore','buff','reveal'];
 const tempField=(g,pt,r,owner,S,label,extra)=>{(g.tempFields||=[]).push({x:pt.x,y:pt.y,r,owner,until:g.time+S.dur,name:label,base:0,burn:0,attack:0,temp:true,id:-(g.time*1000|0)-((g.tempFields||[]).length+1),...extra});};
 const POWER_FX={strike:['shockwave','#ffb36b'],dot:['cloud','#9adf5a'],stun:['stars','#c8e0ff'],missile:null,lightning:null,barrage:null,haste:['speedlines','#ffd479'],heal:['pillar','#8ff0a0'],ward:['dome','#ffe08a'],shield:['dome','#8fd3ff'],summon:['portal','#c8a8ff'],restore:['pillar','#8ff0a0'],bloom:['cloud','#b8e08f'],firewall:['cloud','#ff7a3a'],tribute:['coins','#ffd479'],harvest:['coins','#ffd479'],forge:['coins','#ffd479'],rush:['coins','#c9e07a'],grid:['castburst','#7fd0ff'],buff:['speedlines','#ff6a8a'],reveal:['castburst','#f0d58a']};
 function runPower(g,b,pt,S,label){const p=g.players[b.owner],r=S.r||3;{const fx=POWER_FX[S.type];H.cast(g,b,fx?.[1]||'#ffd479',1.6);if(fx){const at=pt&&Number.isFinite(pt.x)?{x:pt.x,y:pt.y,owner:b.owner}:b;if(['tribute','harvest','forge','rush','grid','buff','reveal'].includes(S.type)){H.cast(g,b,fx[1],2,fx[0]);}else H.cast(g,at,fx[1],1.4,fx[0],r);}}switch(S.type){
  // Attack
  case'strike':{const hit=hostileNear(g,pt,r,b.owner);H.boom(g,{...pt,owner:b.owner},r);g.blastDamage({x:pt.x,y:pt.y,r,force:Math.min(3,1+S.dmg/200)},()=>{for(const e of hit){g.damage(e,S.dmg,{owner:b.owner});if(S.stun&&e.kind==='unit'&&e.hp>0)H.stun(g,e,S.stun);}});return;}
  case'dot':{for(const e of hostileNear(g,pt,r,b.owner))H.dot(g,e,'power',S.dps,S.dur,b.owner);H.boom(g,{...pt,owner:b.owner},r);tempField(g,pt,r,b.owner,S,label,{color:S.color||'#ff8a3a'});return;}
  case'stun':{const hit=H.near(g,pt,r,e=>e.owner!==undefined&&g.hostile(e.owner,b.owner));if(!hit.length)return false;for(const e of hit)H.stun(g,e,S.dur);return;}
  case'missile':{(g.civTimers||=[]).push({at:g.time+S.delay,kind:'missile',x:pt.x,y:pt.y,owner:b.owner,dmg:S.dmg,r});g.effects.push({kind:'target',x:pt.x,y:pt.y,owner:b.owner,r,time:S.delay,max:S.delay,color:'#ff5a4a'});g.say('Missile launch detected!',undefined);return;}
  case'lightning':case'barrage':{for(let i=0;i<S.bolts;i++){const a=i*2.4,d=Math.sqrt((i+.5)/S.bolts)*S.r;(g.civTimers||=[]).push({at:g.time+i*S.over/S.bolts,kind:'bolt',x:pt.x+Math.cos(a)*d,y:pt.y+Math.sin(a)*d,owner:b.owner,dmg:S.dmg,r:S.hit||1.3,color:S.color});}return;}
  case'haste':{const own=H.near(g,pt,r,e=>e.owner===b.owner&&!def(e)?.worker);if(!own.length)return false;for(const e of own){const f=H.fx(e);f.hasteUntil=g.time+S.dur;f.haste=S.atk;f.moveHaste=S.move;}return;}
  // Defense
  case'heal':{const own=H.near(g,pt,r,e=>e.owner===b.owner&&e.hp<e.maxHp);if(!own.length)return false;for(const e of own)H.heal(g,e,S.amount);return;}
  case'ward':{const own=H.near(g,pt,r,e=>e.owner===b.owner);if(!own.length)return false;for(const e of own)H.fx(e).invulnUntil=g.time+S.dur;return;}
  case'shield':{const own=H.near(g,pt,r,e=>e.owner===b.owner&&e.kind==='unit');if(!own.length)return false;for(const e of own){const f=H.fx(e);f.shield=Math.max(f.shield||0,S.amount/(def(e)?.brood||1));f.shieldName||=label;g.effects.push({kind:'heal',x:e.x,y:e.y,owner:b.owner,time:.7,max:.7});}H.ring(g,pt,r,'#8fd3ff',b.owner);return;}
  case'summon':{for(let i=0;i<S.n;i++){const a=i/S.n*Math.PI*2;H.spawn(g,S.unitId,b.owner,pt.x+Math.cos(a)*1.2,pt.y+Math.sin(a)*1.2);}return;}
  case'restore':{const own=buildings(g).filter(e=>e.owner===b.owner&&e.hp>0&&e.hp<e.maxHp);if(!own.length)return false;for(const e of own){e.hp=Math.min(e.maxHp,e.hp+e.maxHp*S.pct);g.effects.push({kind:'heal',x:e.x,y:e.y,owner:b.owner,time:1,max:1});}return;}
  case'bloom':tempField(g,pt,r,b.owner,S,label,{color:S.color||'#b8e08f',fixed:S.slow});return;
  case'firewall':tempField(g,pt,r,b.owner,S,label,{color:S.color||'#ff7a3a',burnFixed:S.burn});return;
  // Economy and army-wide effects
  case'tribute':S.stock.forEach((v,i)=>p.stock[i]+=v);return;
  case'harvest':p.harvestUntil=g.time+S.dur;p.harvestMul=S.mul;return;
  case'forge':case'rush':p.rushUntil=g.time+S.dur;p.rushMul=S.mul;return;
  case'grid':p.gridUntil=g.time+S.dur;return;
  case'buff':p.buffUntil=g.time+S.dur;p.buff={dmg:S.dmg||1,move:S.move||0,lifesteal:S.lifesteal||0};for(const u of units(g))if(u.owner===p.id&&u.hp>0&&!def(u)?.worker)g.effects.push({kind:'heal',x:u.x,y:u.y,owner:p.id,time:.8,max:.8});return;
  case'reveal':p.revealUntil=g.time+S.dur;p.revealMark=S.mark;return;}}
 // AI use. rich (0 or 1) lowers the bar when favor is piling up, so banked favor turns into a moment on the field.
 function aiPower(g,b,S,rich,min){const p=g.players[b.owner],r=S.r||3,foe=e=>g.hostile(e.owner,b.owner)&&e.kind==='unit',mine=e=>e.owner===b.owner&&!def(e)?.worker,own=units(g).filter(u=>u.owner===p.id&&u.hp>0),army=own.filter(u=>!def(u)?.worker);
  switch(S.type){
   case'strike':case'dot':case'stun':case'missile':case'lightning':case'barrage':case'bloom':case'firewall':{const t=crowd(g,b,foe,min-rich,r);if(t)return t;if(S.type==='strike'&&r<2){const tb=buildings(g).find(e=>e.hp>0&&g.hostile(e.owner,p.id)&&g.visible(p.id,e)&&army.some(u=>dist(u,e)<10));return tb?{x:tb.x,y:tb.y}:null;}return null;}
   case'heal':return crowd(g,b,e=>mine(e)&&e.hp<e.maxHp*.7,2-rich,r);
   case'haste':case'ward':case'shield':return crowd(g,b,e=>mine(e)&&g.time-(e.hitAt??-99)<4,(S.type==='ward'?3:2)-rich,r);
   case'summon':{const target=crowd(g,b,foe,3,6);if(!target)return null;const near=H.near(g,target,8,e=>e.owner===b.owner&&!def(e)?.worker);return near.length>=2?{x:near[0].x,y:near[0].y}:null;}
   case'tribute':return p.stock[0]<150||rich?true:null;
   case'harvest':return own.filter(u=>['gather','extract'].includes(u.order?.kind)).length>=8||null;
   case'forge':case'rush':return buildings(g).filter(x=>x.owner===p.id&&x.queue?.length&&x.queue[0].kind==='unit').length>=(S.type==='rush'?3:2)||null;
   case'restore':return buildings(g).some(x=>x.owner===p.id&&x.hp>0&&x.progress>=1&&x.hp<x.maxHp*.6)||null;
   case'grid':return buildings(g).some(x=>x.owner===p.id&&def(x)?.armed&&H.enemies(g,x,def(x).range||6).length>=3)||null;
   case'buff':case'reveal':return army.filter(u=>g.time-(u.hitAt??-99)<4).length>=6||null;}return null;}
 function patronPower(pd){const S=pd.patron,cost=S.favor??PATRON_FAVOR;
  const h={target:GLOBAL_POWERS.includes(S.type)?'none':'point',cooldown:S.cooldown||PATRON_COOLDOWN,radius:S.r||3,needs:(g,b)=>{if(!has(g,b.owner,pd.requires))return 'Research '+pd.name+' first.';const p=g.players[b.owner],fv=FAVOR[p.faction];if((p.special||0)<cost+(p.ai?(g.powerResourceReserve?.(p.id)??g.captiveReserve?.(p.id)??0):0))return 'Needs '+cost+' '+fv.name+' ('+Math.floor(p.special||0)+' now).';if(S.type==='summon'&&g.population(b.owner)+S.n*(D.units[S.unitId]?.pop||1)>g.capacity(b.owner))return 'Not enough population room.';return null;}};
  h.use=(g,b,pt)=>{const r=runPower(g,b,pt,S,pd.name);if(r!==false)g.players[b.owner].special-=cost;return r;};
  h.ai=(g,b)=>aiPower(g,b,S,(g.players[b.owner].special||0)>=100?1:0,3);h.themed=true;return h;}
 function signaturePower(pd){const S=pd.signature;
  const h={target:GLOBAL_POWERS.includes(S.type)?'none':'point',cooldown:S.cooldown,cost:S.cost,radius:S.r||3,needs:(g,b)=>has(g,b.owner,pd.requires)?null:'Research '+pd.name+' first.'};
  h.use=(g,b,pt)=>runPower(g,b,pt,S,pd.name);h.ai=(g,b)=>aiPower(g,b,S,0,4);h.themed=true;return h;}
 P.powerInfo=function(b){const d=D.buildings[b.type];return (d?.powers||[]).filter(p=>!p.requires||has(this,b.owner,p.requires)).map(p=>{const a=powerOf(this,b,p.key);return a?{...p,target:a.target||'none',cost:a.cost||[0,0,0,0],cooldown:a.cooldown||0,wait:Math.max(0,(b.powerReady?.[p.key]||0)-this.time),needs:a.needs?a.needs(this,b,H):null}:null;}).filter(Boolean);};
 // The story campaign lends a patron's power for one operation; it costs no favor and needs no headquarters.
 P.castPatronEffect=function(owner,pd,pt){return runPower(this,{id:-1,owner,type:null,x:pt.x,y:pt.y},pt,pd.patron,pd.name);};
 P.usePower=function(bid,key,point,ids=[]){const b=this.entity(bid);if(!b||b.kind!=='building'||b.hp<=0||b.progress<1)return{ok:false,reason:'Complete the building first.'};const a=powerOf(this,b,key);if(!a)return{ok:false,reason:'No such power.'};
  if((b.powerReady?.[key]||0)>this.time)return{ok:false,reason:'Recharging: '+Math.ceil(b.powerReady[key]-this.time)+' s.'};if(a.cost&&!this.affordable(b.owner,a.cost))return{ok:false,reason:'Insufficient resources.'};
  if(a.target==='point'){if(!point||!Number.isFinite(point.x))return{ok:false,reason:'Choose a target.'};if(!a.anywhere&&!this.visible(b.owner,point))return{ok:false,reason:'Target an area you can see.'};}
  const need=a.needs?.(this,b,H);if(need)return{ok:false,reason:need};
  const r=a.use(this,b,point,ids,H);if(r===false||r?.ok===false)return{ok:false,reason:r?.reason||'Nothing to affect there.'};{const name=D.buildings[b.type].powers.find(p=>p.key===key)?.name||'Power';H.float(this,b,name,'#ffd479',{force:true,big:true});if(point&&Number.isFinite(point.x)){H.float(this,{x:point.x,y:point.y,owner:b.owner},name,'#ffd479',{force:true,big:true});H.ring(this,point,a.radius||3,'#ffd479',b.owner);if(!a.themed)H.cast(this,{x:point.x,y:point.y,owner:b.owner},'#ffd479',1.3,'shockwave',a.radius||3);}if(!a.themed)H.cast(this,b,'#ffd479',1.6);}
  if(a.cost)this.pay(b.owner,a.cost);(b.powerReady||={})[key]=this.time+(a.cooldownFor?a.cooldownFor(this,b,point,H):a.cooldown||0);this.say(D.buildings[b.type].powers.find(p=>p.key===key).name+'.',b.owner);return{ok:true};};

 // Periodic rules: damage over time, status expiry, civilization auras, and AI use of abilities and powers.
 P.tick=function(dt){this.slowFields();const r=base.tick.call(this,dt);this.slowFields();if(this.paused||this.winner!==null)return r;
  // Oracle's Sight: the whole map is visible for its duration.
  for(const p of this.players)if(p.revealUntil>this.time){p.visible?.fill?.(1);p.explored?.fill?.(1);}
  this.civClock=(this.civClock||0)+dt;if(this.civClock<.25)return r;const step=this.civClock;this.civClock=0;
  // Delayed power effects: ballistic missiles and lightning bolts land when their time comes.
  if(this.civTimers?.length){const due=this.civTimers.filter(t=>t.at<=this.time);if(due.length){this.civTimers=this.civTimers.filter(t=>t.at>this.time);
   for(const t of due){const hit=hostileNear(this,t,t.r,t.owner);if(t.kind==='missile'){H.boom(this,{x:t.x,y:t.y,owner:t.owner},t.r);this.effects.push({kind:'explosion',x:t.x,y:t.y,owner:t.owner,time:1.2,max:1.2});H.float(this,{x:t.x,y:t.y,owner:t.owner},'Missile impact','#ff5a4a',{force:true,big:true});}
    else if(t.kind==='bomb'){this.effects.push({kind:'explosion',x:t.x,y:t.y,owner:t.owner,time:.8,max:.8});H.cast(this,{x:t.x,y:t.y,owner:t.owner},t.color||'#ff9a4a',1,'shockwave',t.r);}else this.effects.push({kind:'bolt',x:t.x,y:t.y,owner:t.owner,time:.45,max:.45,color:t.color});this.blastDamage({x:t.x,y:t.y,r:t.r,force:t.kind==='missile'?3:t.kind==='bomb'?2:1},()=>{for(const e of hit)if(e.hp>0)this.damage(e,t.dmg,{owner:t.owner});});}}}
  tickGarrisons(this,step);tickCrawlers(this,step);
  // Summoned buildings form on their own.
  for(const b of buildings(this)){if(!b.summoning||b.hp<=0)continue;const d=def(b);if(b.progress>=1){delete b.summoning;continue;}const inc=step/Math.max(1,d.time||30);b.progress=Math.min(1,b.progress+inc);b.hp=Math.min(b.maxHp,b.hp+b.maxHp*.85*inc);
   if(b.progress>=1){delete b.summoning;H.cast(this,b,'#ff6a3a',1.6,'shockwave',Math.max(1.2,d.size));this.say(d.name+' has arrived from the pit.',b.owner);}}
  // Automatic special attacks.
  for(const u of units(this)){const d=def(u),A=d?.auto;if(!A||u.hp<=0||u.embarkedBy||(u.autoReady||0)>this.time)continue;if(u.fx&&(u.fx.stunUntil>this.time||u.fx.polyUntil>this.time||u.fx.stoneUntil>this.time))continue;
   // Only units actually in a fight look for a target, which keeps big armies cheap.
   if(u.action!=='attack'&&this.time-(u.hitAt??-99)>3){u.autoCooldownUntil??=0;u.autoReady=this.time+.75;continue;}
   const range=Math.max(1.2,this.range?this.range(u):(d.range||1)),foes=r=>H.enemies(this,u,r).filter(e=>this.visible(u.owner,e)).sort((a,b)=>dist(u,a)-dist(u,b)),dmg=d.damage||8,col=this.players[u.owner]?.faction==='infernal'?'#ff6a3a':'#ffd479';let fired=false;
   switch(A.kind){
    case'volley':{const t=foes(range+.3).slice(0,4);if(t.length<2)break;for(const e of t){this.damage(e,dmg*.8,u);this.effects.push({kind:'tracer',x:u.x,y:u.y,dx:e.x-u.x,dy:e.y-u.y,owner:u.owner,color:col,time:.5,max:.5});}fired=true;break;}
    case'charge':{const t=foes(5)[0];if(!t)break;const dd=dist(u,t),step=Math.min(3,Math.max(0,dd-.9)),nx=u.x+(t.x-u.x)/dd*step,ny=u.y+(t.y-u.y)/dd*step;if(step>0&&!this.blocked(nx,ny,!!d.air)){this.effects.push({kind:'speedlines',x:u.x,y:u.y,owner:u.owner,color:col,size:1.2,time:.6,max:.6});u.x=nx;u.y=ny;}
     this.damage(t,dmg*1.5,u);if(t.hp>0&&t.kind==='unit')H.stun(this,t,1);H.cast(this,{x:t.x,y:t.y,owner:u.owner},col,1,'shockwave',1);fired=true;break;}
    case'shell':{const t=foes(range+.3)[0];if(!t)break;this.blastDamage({x:t.x,y:t.y,r:1.8,force:1.8},()=>{for(const e of H.enemies(this,t,1.8).concat(t.kind==='building'?[t]:[]))if(e.hp>0)this.damage(e,dmg*1.6,u);});this.effects.push({kind:'tracer',x:u.x,y:u.y,dx:t.x-u.x,dy:t.y-u.y,owner:u.owner,color:'#ffb36b',arc:1,time:.6,max:.6});H.cast(this,{x:t.x,y:t.y,owner:u.owner},'#ffb36b',1.2,'shockwave',1.8);fired=true;break;}
    case'bombs':{const t=foes(range+.5)[0];if(!t)break;for(let i=0;i<4;i++){const a=i*1.7,r=i?1.1:0;(this.civTimers||=[]).push({at:this.time+i*.5,kind:'bomb',x:t.x+Math.cos(a)*r,y:t.y+Math.sin(a)*r,owner:u.owner,dmg:dmg*.9,r:1.2,color:'#ff9a4a'});}fired=true;break;}
    case'stomp':{const t=foes(2.2);if(!t.length)break;this.blastDamage({x:u.x,y:u.y,r:2.2,force:1.2},()=>{for(const e of t){this.damage(e,dmg,u);if(e.hp>0&&e.kind==='unit')H.stun(this,e,1.2);}});H.cast(this,u,'#e3c48f',1.4,'shockwave',2.2);fired=true;break;}
    case'dive':{const t=foes(range+.3)[0];if(!t)break;this.damage(t,dmg*2.5,u);this.effects.push({kind:'tracer',x:u.x,y:u.y,dx:t.x-u.x,dy:t.y-u.y,owner:u.owner,color:col,time:.5,max:.5});H.cast(this,{x:t.x,y:t.y,owner:u.owner},col,1.1);fired=true;break;}
    case'guard':{if(this.time-(u.hitAt??-99)>2||!foes(5).length)break;const pals=[u,...H.allies(this,u,3,a=>a.owner===u.owner)];for(const a of pals)H.fx(a).guardUntil=this.time+5;H.cast(this,u,'#8fd3ff',1.2,'dome',3);fired=true;break;}
    case'pierce':{const t=foes(range+.3)[0];if(!t)break;const dx=t.x-u.x,dy=t.y-u.y,L=Math.hypot(dx,dy)||1,len=range+1.5;for(const e of H.enemies(this,u,len)){const px=e.x-u.x,py=e.y-u.y,along=(px*dx+py*dy)/L,off=Math.abs(px*dy-py*dx)/L;if(along>0&&along<=len&&off<=.6)this.damage(e,dmg*1.4,u);}
     this.effects.push({kind:'tracer',x:u.x,y:u.y,dx:dx/L*len,dy:dy/L*len,owner:u.owner,color:'#fff2b0',time:.5,max:.5});fired=true;break;}
    case'poison':{const t=foes(range+.3).find(e=>e.kind==='unit');if(!t)break;this.damage(t,dmg*.6,u);H.dot(this,t,'poison',dmg*.6,5,u.owner);this.effects.push({kind:'tracer',x:u.x,y:u.y,dx:t.x-u.x,dy:t.y-u.y,owner:u.owner,color:'#9adf5a',time:.5,max:.5});H.cast(this,{x:t.x,y:t.y,owner:u.owner},'#9adf5a',.8,'cloud',.8);fired=true;break;}
    case'snare':{const t=foes(range+.3).find(e=>e.kind==='unit');if(!t)break;this.damage(t,dmg,u);H.slow(this,t,.5,4);this.effects.push({kind:'tracer',x:u.x,y:u.y,dx:t.x-u.x,dy:t.y-u.y,owner:u.owner,color:'#b8e08f',time:.5,max:.5});H.cast(this,{x:t.x,y:t.y,owner:u.owner},'#b8e08f',.9,'stars',.6);fired=true;break;}
    case'cleave':{const t=foes(1.6);if(!t.length)break;for(const e of t)this.damage(e,dmg*1.1,u);H.cast(this,u,'#ffd0a0',1,'shockwave',1.6);fired=true;break;}
    case'stunshot':{const t=foes(range+.3).find(e=>e.kind==='unit');if(!t)break;this.damage(t,dmg*1.5,u);if(t.hp>0)H.stun(this,t,1.5);this.effects.push({kind:'tracer',x:u.x,y:u.y,dx:t.x-u.x,dy:t.y-u.y,owner:u.owner,color:'#c8e0ff',time:.5,max:.5});H.cast(this,{x:t.x,y:t.y,owner:u.owner},'#c8e0ff',.9,'stars',.6);fired=true;break;}
    case'burn':{const t=foes(range+.3)[0];if(!t)break;for(const e of H.enemies(this,t,1.3).concat(t.kind==='building'?[t]:[])){this.damage(e,dmg,u);if(e.hp>0&&e.kind==='unit')H.dot(this,e,'burn',dmg*.5,4,u.owner);}this.effects.push({kind:'tracer',x:u.x,y:u.y,dx:t.x-u.x,dy:t.y-u.y,owner:u.owner,color:'#ff8a3a',arc:1,time:.6,max:.6});H.cast(this,{x:t.x,y:t.y,owner:u.owner},'#ff7a3a',1,'cloud',1.3);fired=true;break;}
    case'ram':{const t=H.near(this,u,Math.max(1.6,range+.5),e=>e.owner!==undefined&&this.hostile(e.owner,u.owner),'building').sort((a,b)=>dist(u,a)-dist(u,b))[0];if(!t)break;this.damage(t,dmg*4,u);H.cast(this,{x:t.x,y:t.y,owner:u.owner},'#ffb36b',1.3,'shockwave',1.5);fired=true;break;}
    case'chain':{const t=foes(range+.3).find(e=>e.kind==='unit');if(!t)break;this.damage(t,dmg*1.4,u);this.effects.push({kind:'bolt',x:t.x,y:t.y,owner:u.owner,time:.45,max:.45,color:'#b48cff'});let from=t;const hitSet=new Set([t]);
     for(let i=0;i<3;i++){const n=H.enemies(this,from,3,e=>!hitSet.has(e)&&e.kind==='unit')[0];if(!n)break;hitSet.add(n);this.damage(n,dmg*.8,u);this.effects.push({kind:'tracer',x:from.x,y:from.y,dx:n.x-from.x,dy:n.y-from.y,owner:u.owner,color:'#b48cff',time:.45,max:.45});from=n;}fired=true;break;}
    case'sprint':{if(!foes(6).length)break;const fx=H.fx(u);fx.hasteUntil=this.time+4;fx.haste=0;fx.moveHaste=.6;H.cast(this,u,'#ffd479',1,'speedlines');fired=true;break;}}
   if(fired){u.autoReady=this.time+A.cd;u.autoCooldownUntil=u.autoReady;H.float(this,u,A.name+'!','#ffd479',{force:true,big:true});H.cast(this,u,col,.8);}else{u.autoCooldownUntil??=0;u.autoReady=this.time+1;}}
  // Fire breath.
  for(const u of units(this)){const d=def(u),B=d?.breath;if(!B||u.hp<=0||u.embarkedBy||(u.breathReady||0)>this.time)continue;if(u.fx&&(u.fx.stunUntil>this.time||u.fx.polyUntil>this.time))continue;
   if(u.action!=='attack'&&this.time-(u.hitAt??-99)>3){u.breathReady=this.time+.75;continue;}
   const near=H.enemies(this,u,B.len+.5).concat(H.near(this,u,B.len+3,e=>e.owner!==undefined&&this.hostile(e.owner,u.owner),'building'));
   let target=null,best=B.len;for(const e of near){if(e.hp<=0||!this.visible(u.owner,e))continue;const dd=dist(u,e)-(e.kind==='building'?(def(e)?.size||1)*.7:0);if(dd<=best){best=dd;target=e;}}
   if(!target)continue;const a=Math.atan2(target.y-u.y,target.x-u.x);u.face=a;u.breathReady=this.time+B.cd;
   for(const e of near){if(e.hp<=0)continue;const dx=e.x-u.x,dy=e.y-u.y,dd=Math.hypot(dx,dy);if(dd>B.len+(e.kind==='building'?(def(e)?.size||1)*.7:.3))continue;let da=Math.abs(Math.atan2(dy,dx)-a);if(da>Math.PI)da=Math.PI*2-da;if(dd>.8&&da>.62)continue;
    this.damage(e,(d.damage||10)*B.mul,u);if(e.hp>0&&e.kind==='unit')H.dot(this,e,'breath',B.burn,3,u.owner);}
   this.effects.push({kind:'breath',x:u.x,y:u.y,owner:u.owner,face:a,len:B.len,size:B.size,air:!!d.air,color:u.owner!==undefined&&this.players[u.owner]?.faction==='infernal'?'#ff5a2a':'#ffa23a',time:1.4,max:1.4});H.float(this,u,'Fire Breath!','#ff8a3a',{force:true,big:true});}
  for(const e of this.entities){const f=e.fx;if(!f||e.hp<=0)continue;
   if(f.dots){for(const [k,d] of Object.entries(f.dots)){if(d.until<=this.time){delete f.dots[k];continue;}H.hurt(this,e,d.dps*step,d.owner);if(e.hp<=0){for(const p of this.players)civs[p.faction]?.anyDeath?.(this,p,e,{owner:d.owner},H);break;}}}
   if(f.shieldMax){if(this.time-(e.hitAt??-99)>(f.shieldDelay||6))f.shield=Math.min(f.shieldMax,(f.shield||0)+f.shieldMax*(f.shieldRate||.12)*step);}
  }
  for(const p of this.players){const m=civs[p.faction];if(!m)continue;m.tick?.(this,p,step,H);
   // Announce each civilization technology when it completes, with what it does.
   if((p.civTechSeen||0)!==p.tech.length){this.applyUpgradeHealth(p.id);for(const id of p.tech.slice(p.civTechSeen||0)){const r=D.research[id];if(r?.kind==='trait'||r?.kind==='patron')this.say(r.name+': '+(r.description||''),p.id);}p.civTechSeen=p.tech.length;}
   earnFavor(this,p,step);
   {const um=upMods(this,p.id);if(um?.army.regen)for(const u of units(this))if(u.owner===p.id&&u.hp>0&&u.hp<u.maxHp&&!u.embarkedBy&&!def(u)?.worker&&this.time-(u.hitAt??-99)>5)H.heal(this,u,um.army.regen*step);}
   {const pa=patronOf(this,p.id);if(pa?.regen)for(const u of units(this))if(u.owner===p.id&&u.hp>0&&u.hp<u.maxHp&&!u.embarkedBy&&this.time-(u.hitAt??-99)>5)H.heal(this,u,pa.regen*step);}
   if(p.ai&&!p.defeatedAt){p.civAiClock=(p.civAiClock||0)+step;if(p.civAiClock>=1){p.civAiClock=0;aiAct(this,p,m);}}}
  return r;};
 // Steady favor sources, by civilization. Event sources (kills, blows, deaths, deliveries) live in the
// civilization modules and the kill rule of the simulation.
const MILITARY=['inf','armor','air','elite','counter','support'];
function earnFavor(g,p,step){const own=buildings(g).filter(b=>b.owner===p.id&&b.hp>0&&b.progress>=1),kind=b=>def(b)?.kind,hq=own.find(b=>kind(b)==='hq');
 switch(p.faction){
  case'humans':{const n=own.filter(b=>MILITARY.includes(kind(b))).length;if(n)H.favor(g,p,.06*n*step,hq);break;}
  case'machines':{const n=Math.min(10,own.filter(b=>kind(b)==='house').length);if(n)H.favor(g,p,.09*n*step,hq);break;}
  case'insects':{const t=p.matchStats?.trained||{};let total=0;for(const [id,n] of Object.entries(t))total+=n*(D.units[id]?.worker?.5:1.5);const last=p.jellyMark??0;p.jellyMark=total;if(total>last)H.favor(g,p,total-last,hq);break;}
  case'wizards':break; // Mana now requires an explicit academy assignment.
  case'elders':{const RACE={elders_b3:'goblin',elders_b4:'dwarf',elders_b5:'elf',elders_b6:'orc',elders_b7:'goblin',elders_b8:'troll',elders_b9:'dwarf'},races=new Set(own.map(b=>RACE[b.type]).filter(Boolean)).size;if(races)H.favor(g,p,.012*races*races*step,hq);break;}
  case'dragons':{let n=0;for(const u of units(g))if(u.owner===p.id&&u.hp>0&&/Drake|Dragon|Wyvern|Whelp/.test(def(u)?.name||'')&&def(u).name!=='Dragon Sage')n++;if(n)H.favor(g,p,.04*Math.min(8,n)*step,hq);break;}
  case'myth':{const n=own.filter(b=>['myth_b5','myth_b8','myth_b10','myth_b11'].includes(b.type)).length;if(n)H.favor(g,p,.08*n*step,own.find(b=>['myth_b5','myth_b8','myth_b10','myth_b11'].includes(b.type)));break;}
 }}
function aiAct(g,p,m){const cfg=H.config(g,p),skill=cfg.abilities?1:(cfg.grade??0)>=2?.75:.4;if(Math.random()>skill)return;
  if(m.abilities)for(const u of units(g)){if(u.owner!==p.id||u.hp<=0||u.embarkedBy)continue;const d=D.units[u.type],a=d?.ability&&m.abilities[d.ability];if(!a||!a.ai)continue;if(u.abilityCooldown>0&&a.target!=='toggle')continue;const t=a.ai(g,u,H);if(t)g.ability([u.id],t===true?undefined:t);}
  // Patron purchases wait for Ore income (or five minutes for the cheap pledge): on maps without starting deposits
  // round-14 AIs spent 60 Ore, then 80 Ore 40 Oil 40 Aetherite on patrons before any collector stood.
  const oreIncome=buildings(g).some(b=>b.owner===p.id&&b.hp>0&&b.progress>=1&&['extractor','deepMine'].includes(def(b)?.kind)&&def(b)?.resource==='ore');
  // Pledge to a patron early: varied by seed and seat, so the same civilization does not always choose alike.
  if(g.time>25&&(oreIncome||g.time>300)&&!p.tech.some(id=>D.research[id]?.kind==='patron')){const hq=buildings(g).find(b=>b.owner===p.id&&b.hp>0&&b.progress>=1&&def(b)?.kind==='hq');const ids=PATRONS[p.faction]?.map((_,i)=>p.faction+'_patron_'+(i+1))||[];const pick=ids[((g.options?.seed||0)*7+p.id*5+Math.floor(g.time/600))%Math.max(1,ids.length)];if(hq&&pick&&!hq.queue?.some(q=>q.type===pick)&&g.affordable(p.id,D.research[pick].cost))g.queue(hq.id,pick,'research');}
  // Research powers once the economy can spare it: the patron's power first, then the civilization's
  // signature power, then building powers. Keeps a reserve so the army is not starved.
  if(g.time>150&&oreIncome&&!(p.powerStudyAt>g.time)){const queued=new Set(buildings(g).flatMap(b=>b.owner===p.id?(b.queue||[]).map(q=>q.type):[]));
   const order=r=>r.role==='attack'?0:r.role==='economy'?1:r.id.endsWith('_signature')?2:r.role==='defense'?3:4;
   const want=D.factions[p.faction].research.filter(r=>r.kind==='power'&&!p.tech.includes(r.id)&&!queued.has(r.id)).sort((a,b)=>order(a)-order(b));
   for(const r of want){const host=buildings(g).find(b=>b.owner===p.id&&b.type===r.building&&b.hp>0&&b.progress>=1&&!(b.queue?.length));if(!host||g.missing(p.id,r,host).length)continue;if(!p.stock.every((v,i)=>v>=r.cost[i]*1.25+(i===0?80:0)))continue;if(g.queue(host.id,r.id,'research').ok){p.powerStudyAt=g.time+90;}break;}}
  // Garrisons (Humans): when enemies come within 8 tiles of a building, infantry nearby take cover inside it;
  // once nothing hostile is within 12 tiles, they come back out.
  if(p.faction==='humans'){for(const b of buildings(g)){if(b.owner!==p.id||b.hp<=0||!g.garrisonCapacity(b))continue;const threat=H.enemies(g,b,8).length;const inside=g.garrisonOf(b);
   if(threat>=2&&inside.length<g.garrisonCapacity(b)){const near=units(g).filter(u=>u.owner===p.id&&canGarrison(g,u)&&u.garrisonTarget===undefined&&dist(u,b)<6&&u.hp<u.maxHp*.8).slice(0,g.garrisonCapacity(b)-inside.length);if(near.length)g.garrison(near.map(u=>u.id),b.id,p.id);}
   else if(!threat&&inside.length&&!H.enemies(g,b,12).length)g.releaseGarrison(b.id);}}
  if(p.faction==='symbiotes'){const hq=buildings(g).find(b=>b.owner===p.id&&def(b)?.kind==='hq'&&b.hp>0);if(hq)for(const b of buildings(g)){if(b.owner!==p.id||b.crawling||!g.canUproot(b)||b.hp>b.maxHp*.35||!H.enemies(g,b,7).length||dist(b,hq)<8)continue;const a=Math.atan2(b.y-hq.y,b.x-hq.x);g.crawlTo(b.id,hq.x+Math.cos(a)*6,hq.y+Math.sin(a)*6);}}
  // Race workers (Elders): keep a few of each craft once the halls stand.
  if(g.time>200&&!(p.raceWorkerAt>g.time)){const rw=D.factions[p.faction]?.units.filter(u=>u.workBonus);if(rw?.length){p.raceWorkerAt=g.time+45;const have=t=>units(g).filter(x=>x.owner===p.id&&x.type===t&&x.hp>0).length;const u=rw.filter(x=>have(x.id)<4).sort((a,b)=>have(a.id)-have(b.id))[0];const host=u&&buildings(g).find(b=>b.owner===p.id&&b.type===u.building&&b.hp>0&&b.progress>=1&&!(b.queue?.length));if(host&&g.affordable(p.id,u.cost)&&g.population(p.id)+u.pop<=g.capacity(p.id))g.queue(host.id,u.id);}}
  // Offerings creatures (Myth): hatch one when Offerings comfortably exceed its price plus a reserve for powers.
  {const offer=D.factions[p.faction]?.units.filter(u=>u.special&&u.modelOf);if(offer?.length&&(p.special||0)>=40&&g.time>300){const u=offer.filter(x=>(p.special||0)>=x.special+30).sort((a,b)=>b.special-a.special)[0];const host=u&&buildings(g).find(b=>b.owner===p.id&&b.type===u.building&&b.hp>0&&b.progress>=1&&!(b.queue?.length));if(host&&g.affordable(p.id,u.cost))g.queue(host.id,u.id);}}
  // Building upgrades: one at a time, every minute or so, only from a comfortable surplus, lowest tier first.
  if(g.time>240&&!(p.upgradeStudyAt>g.time)){const queued=new Set(buildings(g).flatMap(b=>b.owner===p.id?(b.queue||[]).map(q=>q.type):[]));let best=null;
   for(const b of buildings(g)){if(b.owner!==p.id||b.hp<=0||b.progress<1||b.queue?.length)continue;for(const r of D.factions[p.faction].research){if(r.kind!=='upgrade'||r.building!==b.type||p.tech.includes(r.id)||queued.has(r.id)||g.missing(p.id,r,b).length)continue;
    if(!p.stock.every((v,i)=>v>=r.cost[i]*2+[250,60,60,0][i]))continue;const score=r.tier*10+(r.mods[0].scope==='trained'||r.mods[0].scope==='army'?0:3)+((b.id*7+r.id.length)%5);if(!best||score<best.score)best={b,r,score};}}
   if(best&&g.queue(best.b.id,best.r.id,'research').ok)p.upgradeStudyAt=g.time+60;}
  for(const b of buildings(g)){if(b.owner!==p.id||b.hp<=0||b.progress<1)continue;for(const info of g.powerInfo(b)){if(info.wait>0||info.needs)continue;const a=powerOf(g,b,info.key);if(!a)continue;if(!a.ai||(a.cost&&!g.affordable(p.id,a.cost)))continue;const plan=a.ai(g,b,H);if(plan)g.usePower(b.id,info.key,plan===true?undefined:plan.point||plan,plan.ids||[]);}}}
}
const api={register,apply,install,civs};root.FractureCivMechanics=api;
if(typeof module!=='undefined'){module.exports=api;for(const id of ['humans','reptilians','machines','insects','primates','wizards','elders','myth','dragons','night','infernal','symbiotes']){try{require('./civs/'+id+'.js');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}}}
})(globalThis);
