'use strict';
// Civilization identities reuse stable building/unit IDs so existing saves and artwork remain usable.
(function(root){
const profiles={
 humans:{theme:'Modular industry and military services',graph:{2:[],3:[],4:[3],5:[4],6:[3,4],7:[2]},economy:3,deep:3,deepNeeds:[4],advanced:3,advancedNeeds:['economy'],market:1,groups:[[2],[4],[5,6]],homes:[2,4,5],weapons:['Infantry Ballistics','Stabilized Ordnance','Aerospace Targeting'],armor:['Infantry Protection','Vehicle Laminates','Airframe Survivability'],deepName:'Borehead Engineering',gather:'Industrial loading: 18-resource loads. Extraction is 45% faster within 10 tiles of an Engineering Depot or Vehicle Factory; otherwise 15% faster.'},
 reptilians:{theme:'Legions, imperial administration and beast husbandry',graph:{2:[],3:[2],4:[2],5:[4],6:[3],7:[5],8:[3,4],9:[2]},economy:0,deep:3,deepNeeds:['market'],advanced:4,advancedNeeds:['weapons1'],market:0,groups:[[2,8],[4,5],[6,7]],homes:[3,5,6],weapons:['Legion Venomcraft','Predatory Conditioning','Imperial Fire Control'],armor:['Legion Scale Shields','Beast Hide Grafting','Foundry Plating'],deepName:'Imperial Excavation Charter',gather:'Guarded labor: extraction is 50% faster within 10 tiles of a completed Watch Spire; otherwise 15% faster. Loads hold 14 resources.'},
 machines:{theme:'Chassis fabrication and distributed control',graph:{2:[],3:[1],4:[1],5:[3,4],6:[4,7],7:[1],8:[5,7],9:[1]},economy:4,deep:7,deepNeeds:[2],advanced:4,advancedNeeds:['economy'],market:7,groups:[[3],[5,8],[6,7]],homes:[4,5,7],weapons:['Drone Targeting Firmware','Heavy Chassis Fire Control','Distributed Interception'],armor:['Drone Shell Modules','Walker Reactive Modules','Aerial Shield Modules'],deepName:'Autonomous Subsurface Mapping',gather:'Relay extraction: 50% faster when the collector connects to the Central Kernel through Charge Nodes or Reclamation Stations, with links of at most 10 tiles. Isolated sites still extract 10% faster.'},
 insects:{theme:'Specialist castes and colony functions',graph:{2:[],3:[],4:[3],5:[3],6:[1],7:[4,5],8:[3,6],9:[4,6],10:[4]},economy:6,deep:5,deepNeeds:[2,6],advanced:5,advancedNeeds:['armor1'],market:6,groups:[[3,4],[7,9],[8]],homes:[4,7,8],weapons:['Soldier Mandible Adaptation','Bombardier Gland Development','Aerial Stinger Evolution'],armor:['Soldier Chitin Layers','Siege Caste Shells','Wing Caste Membranes'],deepName:'Subterranean Worker Caste',gather:'Cooperative digging: 16%, 32% or 48% faster with one, two or three workers actually working within 3 tiles of the same deposit. Small 9-resource loads favor short trips.'},
 primates:{theme:'Hunting traditions and practical crafts',graph:{2:[],3:[],4:[],5:[2],6:[5],7:[5,6],8:[6],9:[3,4,8],10:[4]},economy:2,deep:6,deepNeeds:[5],advanced:5,advancedNeeds:['economy'],market:2,groups:[[3],[4,7],[8,9]],homes:[3,4,8],weapons:['War Circle Striking Forms','Hunter Ammunition Craft','Siege Counterweights'],armor:['Warrior Harnesses','Hunter Field Protection','Heavy Crew Reinforcement'],deepName:'Timbered Deep Shafts',gather:'Communal hauling: workers carry 24 resources per trip and extract 20% faster. Larger loads reduce delivery interruptions but expose more cargo if a worker is lost.'},
 wizards:{theme:'Independent magical disciplines',graph:{2:[],3:[],4:[],5:[3,4],6:[4],7:[3],8:[2,3,5],9:[3]},economy:3,deep:5,deepNeeds:[4],advanced:3,advancedNeeds:['economy'],market:4,groups:[[2,3,8],[5],[6,7]],homes:[2,5,6],weapons:['Evocation Focusing','Transfigured Weapon Forms','Familiar Spell Bonds'],armor:['Protective Spell Weaving','Living Stone Reinforcement','Creature Protection Charms'],deepName:'Transfigurative Delving',gather:'Discipline-led extraction: 50% faster when your corresponding academy is complete: Transfiguration for Ore, Alchemy for Oil, Enchantment for Aetherite, Warding for Rift Crystals. Otherwise 10% faster.'},
 elders:{theme:'Distinct racial guilds and joint engineering',graph:{2:[],3:[],4:[2],5:[],6:[],7:[2],8:[6],9:[4,5],10:[4,5,7],11:[3]},economy:7,deep:4,deepNeeds:[2,7],advanced:4,advancedNeeds:['economy'],market:2,groups:[[3,10],[5,9],[6,7,8]],homes:[4,5,6],weapons:['Dwarven Forged Mechanisms','Elven Precision Enchantments','Orc Assault Craft'],armor:['Dwarven Mithril Plates','Elven Woven Wards','Trollhide War Harness'],deepName:'Dwarven-Goblin Deepworks',gather:'Guild logistics: 20-resource loads. Ore extracts 50% faster with a Dwarven Runeforge; other resources extract 35% faster with a Goblin Artifice Workshop. Otherwise 10% faster.'},
 myth:{theme:'Creature communities and sacred traditions',graph:{2:[],3:[],4:[3],5:[],6:[2],7:[5],8:[5],9:[4,8],10:[6,9],11:[3]},economy:2,deep:6,deepNeeds:[8],advanced:5,advancedNeeds:['armor1'],market:3,groups:[[3,4],[5,7],[6,9,10]],homes:[3,5,6],weapons:['Centaur and Minotaur War Rites','Oracular Missile Blessings','Cyclopean Crushing Arts'],armor:['Bronze Guardian Aegis','Sacred Feather Wards','Titanic Hide Rites'],deepName:'Chthonic Delving Rites',gather:'Consecrated labor: 18-resource loads. Extraction begins 10% faster, rising to 65% faster after four seconds of uninterrupted work at a deposit. Moving or delivering resets the rhythm.'},
 dragons:{theme:'Kobold industry and dragon bloodlines',graph:{2:[],3:[],4:[2],5:[1],6:[5],7:[2],8:[6,7],9:[4]},economy:7,deep:4,deepNeeds:[7],advanced:5,advancedNeeds:['armor1'],market:7,groups:[[3],[5],[6,8]],homes:[4,5,6],weapons:['Kobold Firecraft','Drake Breath Conditioning','Dragon Flame Maturation'],armor:['Draconian Scale Harness','Drake Obsidian Scales','Elder Wing Protection'],deepName:'Hoard-Vein Excavation',gather:'Hoard stewardship: 16-resource loads. Extraction is 50% faster while at least 300 Ore remains in the treasury; otherwise 15% faster. Spending the reserve removes the extra rate.'},
 night:{theme:'Vampire, lycan, revenant and spectral institutions',graph:{2:[],3:[],4:[],5:[3],6:[2],7:[5],8:[2],9:[3,5,7],10:[2]},economy:8,deep:6,deepNeeds:[8],advanced:5,advancedNeeds:['weapons1'],market:1,groups:[[3,5,9],[4],[6,7,8]],homes:[3,4,6],weapons:['Vampire Anatomical Marksmanship','Lycan Pack Strikes','Revenant Ordnance Binding'],armor:['Vampire Ballistic Weave','Lycan Dermal Regeneration','Revenant Reinforced Bodies'],deepName:'Revenant Excavation Crews',gather:'Tireless labor: 18-resource loads and 25% faster extraction. Ghouls recover 0.5 health per second while gathering, but only after ten seconds without being hit.'},
 infernal:{theme:'Legion hierarchy, hellforges and binding covenants',graph:{2:[],3:[],4:[3],5:[3],6:[2],7:[4],8:[2],9:[6,8],10:[9],11:[4]},economy:2,deep:6,deepNeeds:[8],advanced:8,advancedNeeds:['weapons1'],market:4,groups:[[3,4],[5,7],[9,10]],homes:[4,5,9],weapons:['Legion Hellfire Tempering','Hellbeast Fury Binding','Siege Pact Amplification'],armor:['Legion Basalt Harness','Bound Beast Carapace','Greater Demon Wards'],deepName:'Abyssal Furnace Boring',gather:'Fueled extraction: 60% faster while consuming 0.1 Oil per working second. Without fuel, workers still extract 10% faster. Oil extraction itself is not fuel-boosted.'},
 symbiotes:{theme:'Organs, grafts and a distributed living body',graph:{2:[],3:[1],4:[2],5:[3],6:[4,5],7:[1,4],8:[4,6],9:[1]},economy:2,deep:4,deepNeeds:[1],advanced:4,advancedNeeds:['economy'],market:2,groups:[[3],[5,6],[7,8]],homes:[3,6,8],weapons:['Predatory Tendril Growth','Corrosive Graft Evolution','Neural Spore Guidance'],armor:['Flexible Surface Tissue','Carapace Graft Layers','Cortex Membrane Wards'],deepName:'Deep Mycelial Penetration',gather:'Mycelial transport: 20% faster extraction. A collector linked to the Prime Heart through Vein Colonies or Digestive Pits, with links of at most 10 tiles, transfers each full load directly to the treasury. Isolated workers deliver normally.'}
};
function apply(D){
 // Name schools before deriving unlocks and branch descriptions from their institutions.
 for(const [i,name]of [[2,'Evocation Academy'],[3,'Enchantment Academy'],[4,'Alchemy Academy'],[5,'Transfiguration Academy'],[6,'Magical Creatures Conservatory'],[7,'Flight Enchantment School'],[9,'Warding Sanctum']]){
  const b=D.buildings['wizards_b'+i],old=b.name;b.name=name;
  for(const r of D.factions.wizards.research)for(const key of ['name','description'])if(r[key])r[key]=r[key].replaceAll(old,name);
 }

 // Move production and its local unlock together; keep old research IDs valid for existing saves.
 const moves={reptilians_u5:[8,1],elders_u2:[4,1],elders_u3:[4,0],elders_u12:[4,2],wizards_u6:[9,0],wizards_u11:[2,2],night_bomber:[8,2],night_air_transport:[8,1],dragons_u8:[5,2],symbiotes_u6:[6,1],symbiotes_u8:[6,2],symbiotes_u12:[6,2]};
 for(const [id,[index,tier]]of Object.entries(moves)){
  const u=D.units[id],f=D.factions[id.split('_')[0]],host=f.id+'_b'+index,old=u.building;u.building=host;
  u.requires=(u.requires||[]).filter(r=>D.research[r]?.kind!=='doctrine');
  if(tier){const rid=host+'_doctrine_'+tier;let r=D.research[rid];if(!r){r={id:rid,name:D.buildings[host].name+(tier===1?' Training':' Mastery'),building:host,cost:tier===1?[180,50,30,0]:[300,90,70,30],time:tier===1?42:65,kind:'doctrine',doctrine:tier,requires:[]};f.research.push(r);D.research[rid]=r;}u.requires.push(rid);}
  if(u.extension){const e=f.extensions.find(e=>e.name===u.extension&&e.building===old);if(e)e.building=host;}
  if(u.air)D.buildings[host].airService=true;
 }
 // Research follows the institutions that now train each racial or disciplinary branch.
 D.buildings.wizards_b8.advancedProduction=true;
 profiles.elders.groups[0]=[3,4,10];profiles.wizards.groups[0]=[2,3,8,9];

 for(const f of Object.values(D.factions)){
  const p=profiles[f.id],bid=x=>typeof x==='number'?f.id+'_b'+x:f.id+'_'+x;
  f.progression={...p};f.description+=' Development: '+p.theme+'.';
  for(const [i,req]of Object.entries(p.graph))D.buildings[bid(+i)].requires=req.map(bid);
  D.buildings[f.id+'_market'].requires=[bid(p.market)];
  // Economic survival has its own institutional route, never a military mastery or kill-counter gate.
  const econ=D.research[f.id+'_economy'];econ.building=bid(p.economy);econ.requires=[];econ.description=p.gather;
  const deep=D.research[f.id+'_deep_extraction'];deep.name=p.deepName;deep.building=bid(p.deep);deep.requires=[econ.id,...p.deepNeeds.map(bid)];deep.description='Unlocks upgrades from exhausted collectors to renewable deep extraction. Miners retain six-resource loads; researched extraction-rate effects apply underground too.';
  const advanced=D.research[f.id+'_advanced'];advanced.building=bid(p.advanced);advanced.requires=p.advancedNeeds.map(bid);
  for(const b of f.buildings.filter(b=>b.kind==='deepMine'))b.requires=[bid(p.deep)];
  for(let i=0;i<3;i++)for(const kind of ['weapons','armor']){
   const r=D.research[f.id+'_'+kind+(i+1)];r.name=p[kind][i];r.building=bid(p.homes[i]);r.requires=[];r.affectedBuildings=p.groups[i].map(bid);
   // Independent specialties replace the universal I -> II -> III ladder; existing IDs remain valid.
   r.cost=[120+i*40,35+i*10,25+i*15,i===2?15:0];r.time=32+i*10;
   r.description=(kind==='weapons'?'+12% damage':' +2 armor').trim()+' for units trained at '+r.affectedBuildings.map(id=>D.buildings[id].name).join(', ')+'. Other branches are unaffected.';
  }
  // Production doctrine remains local; remove inherited universal lab/stat-upgrade gates.
  for(const u of f.units)u.requires=u.requires.filter(id=>D.research[id]?.kind==='doctrine');
  // Modular systems and separate schools can specialize in parallel instead of buying an unrelated first tier.
  if(['machines','insects','wizards','elders','night','symbiotes'].includes(f.id))for(const r of f.research)if(r.kind==='doctrine'&&r.doctrine===2)r.requires=[];
  // Standalone support sites have an economic role instead of being unused generic depots.
  for(const b of f.buildings){
   const branch=f.units.filter(u=>u.building===b.id&&!u.worker);
   b.civilizationPurpose=p.theme+'.'+(branch.length?' This institution develops '+branch.map(u=>u.name).join(', ')+'.':'');
   if(b.id===econ.building||['extractor','deepMine'].includes(b.kind))b.civilizationPurpose+=' '+p.gather;
   if(b.id===deep.building)b.civilizationPurpose+=' Research '+deep.name+' here for renewable extraction.';
   if(b.kind==='depot')b.civilizationPurpose='Economic institution. '+p.theme+'.'+(f.id==='machines'||f.id==='symbiotes'?' Relays extraction connections over links up to 10 tiles.':' Supports this civilization\'s economic research and construction path.');
  }
  // Reuse empty research panels after moving technologies out of the old all-purpose laboratory.
  for(const b of f.buildings){if(['extractor','deepMine','wall','trap'].includes(b.kind)||f.research.some(r=>r.building===b.id))continue;
   const r={id:b.id+'_specialization',name:b.name+' Field Survey',kind:'vision',building:b.id,cost:[120,30,40,0],time:35,requires:[],description:'+2 sight for your units and buildings. Survey upgrades do not stack.'};
   f.research.push(r);D.research[r.id]=r;
  }
 }
 const w=D.factions.wizards;
 const specialized={wizards_b2:['Focused Spellcasting','range'],wizards_b4:['Restorative Distillation','medicine'],wizards_b5:['Golem Inscription','protection'],wizards_b6:['Familiar Bonding','mobility'],elders_b5:['Elven Trailcraft','mobility'],elders_b6:['Orc Mustering','training'],elders_b8:['Troll Endurance','protection'],night_b3:['Vampire Firing Discipline','range'],night_b4:['Pack Pursuit','mobility'],night_b6:['Revenant Reinforcement','protection'],night_b5:['Hemogenic Restoration','medicine'],machines_b6:['Interception Capacitors','endurance'],insects_b4:['Soldier Caste Hatching','training'],myth_b4:['Labyrinth Hide Conditioning','protection'],dragons_b5:['Clutch Rearing Practice','training'],infernal_b5:['Hellhound Pursuit','mobility'],symbiotes_b6:['Carapace Graft Thickening','protection']};
 const effects={range:'+15% range for units trained here.',medicine:'+25% passive healing by units trained here.',protection:'+2 armor for units trained here.',mobility:'+12% movement speed for units trained here.',training:'+20% unit training speed here.',endurance:'+15.75 seconds flight endurance after refueling.'};
 for(const r of w.research.filter(r=>r.kind==='armor'&&r.id.endsWith('1')))r.building='wizards_b9';
 for(const [b,[name,kind]]of Object.entries(specialized)){let r=D.research[b+'_specialization'];if(!r){r={id:b+'_specialization',building:b,cost:[120,35,40,0],time:35,requires:[]};D.factions[b.split('_')[0]].research.push(r);D.research[r.id]=r;}Object.assign(r,{name,kind,description:effects[kind]});}
}
function install(Game,D){
 const P=Game.prototype,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 P.researchLevels=function(owner,kind,d){return (this.players[owner]?.tech||[]).filter(id=>{const r=D.research[id];return r?.kind===kind&&(!r.affectedBuildings||r.affectedBuildings.includes(d?.building));}).length;};
 P.branchUpgrade=function(owner,d,kind){const id=d.building+'_specialization';return D.research[id]?.kind===kind&&this.players[owner]?.tech.includes(id);};
 // Per-game derived caches never enter saves. Connectivity is refreshed each simulation step.
 const caches=new WeakMap();
 P.civilEconomy=function(u,target){
  const p=this.players[u.owner],f=D.factions[p.faction],active=p.tech.includes(p.faction+'_economy');
  if(!active)return{rate:1,capacity:12,transfer:false,regen:0,fuel:false};
  let state=caches.get(this);if(!state||state.at!==this.time){state={at:this.time,owners:new Map(),sites:new Map(),networks:new Map()};caches.set(this,state);}
  let own=state.owners.get(u.owner);if(!own){own=this.ownedEntities().filter(e=>e.owner===u.owner&&e.hp>0);state.owners.set(u.owner,own);}
  const buildings=own.filter(e=>e.kind==='building'&&e.hp>0&&e.progress>=1&&!e.pendingSite),has=i=>buildings.some(e=>e.type===f.id+'_b'+i),near=fn=>buildings.some(e=>fn(e)&&dist(e,target)<=10);
  const v={rate:1.1,capacity:12,transfer:false,regen:0,fuel:false},r=target.resource==null?D.resources.indexOf(this.def(target).resource):target.resource;
  const linked=()=>{const key=u.owner+':'+target.id;if(state.sites.has(key))return state.sites.get(key);let queue=state.networks.get(u.owner);if(!queue){const nodes=buildings.filter(e=>['hq','house','depot'].includes(this.def(e).kind)),seen=new Set();queue=nodes.filter(e=>this.def(e).kind==='hq');for(const e of queue)seen.add(e.id);for(let i=0;i<queue.length;i++)for(const e of nodes)if(!seen.has(e.id)&&dist(queue[i],e)<=10){seen.add(e.id);queue.push(e);}state.networks.set(u.owner,queue);}const ok=queue.some(e=>e.hp>0&&dist(e,target)<=10);state.sites.set(key,ok);return ok;};
  switch(f.id){
   case'humans':v.rate=near(e=>[f.id+'_b3',f.id+'_b4'].includes(e.type))?1.45:1.15;v.capacity=18;break;
   case'reptilians':v.rate=near(e=>e.type==='reptilians_b9')?1.5:1.15;v.capacity=14;break;
   case'machines':v.rate=linked()?1.5:1.1;break;
   case'insects':v.rate=1+.16*Math.min(3,own.filter(e=>e.kind==='unit'&&e.order?.target===target.id&&['gather','extract'].includes(e.order?.kind)&&dist(e,target)<3&&!e.embarkedBy).length);v.capacity=9;break;
   case'primates':v.rate=1.2;v.capacity=24;break;
   case'wizards':v.rate=has([5,4,3,9][r])?1.5:1.1;break;
   case'elders':v.rate=(r===0?has(4):has(7))?(r===0?1.5:1.35):1.1;v.capacity=20;break;
   case'myth':v.rate=(u.civilWork||0)>=4?1.65:1.1;v.capacity=18;break;
   case'dragons':v.rate=p.stock[0]>=300?1.5:1.15;v.capacity=16;break;
   case'night':v.rate=1.25;v.capacity=18;v.regen=this.time-(u.hitAt??-Infinity)>10?.5:0;break;
   case'infernal':v.fuel=r!==1&&p.stock[1]>0;v.rate=v.fuel?1.6:1.1;break;
   case'symbiotes':v.rate=1.2;v.transfer=linked();break;
  }
  return v;
 };
 P.civilWorkRate=function(u,target,dt){const v=this.civilEconomy(u,target);u.civilWork=u.civilWorkTarget===target.id?(u.civilWork||0)+dt:dt;u.civilWorkTarget=target.id;
  if(v.regen)u.hp=Math.min(u.maxHp,u.hp+v.regen*dt);
  if(v.fuel){const p=this.players[u.owner],fuel=Math.min(p.stock[1],dt*.1);p.stock[1]-=fuel;v.rate=1.1+.5*fuel/(dt*.1||1);}
  return v.rate;
 };

 // Optional, paid infrastructure projects use only owned sites and charted build cells.
 P.civilEconomyProject=function(owner,ready,workers){
  const player=this.players[owner],fid=player.faction;if(!player.tech.includes(fid+'_economy'))return null;
  const sites=ready.filter(b=>['extractor','deepMine'].includes(this.def(b).kind)&&workers.filter(w=>{const t=this.entity(w.order?.target);return t&&['gather','extract'].includes(w.order?.kind)&&dist(t,b)<1.1;}).length>=2);
  for(const site of sites){let type=null,anchor=site,link=null;
   if(fid==='humans'){if(ready.some(b=>['humans_b3','humans_b4'].includes(b.type)&&dist(b,site)<=10))continue;type=fid+'_b3';}
   else if(fid==='reptilians'){if(ready.some(b=>b.type===fid+'_b9'&&dist(b,site)<=10))continue;type=fid+'_b9';}
   else if(fid==='wizards'||fid==='elders'){const r=D.resources.indexOf(this.def(site).resource),i=fid==='wizards'?[5,4,3,9][r]:r===0?4:7;type=fid+'_b'+i;if(ready.some(b=>b.type===type))continue;}
   else if(fid==='machines'||fid==='symbiotes'){
    const nodes=ready.filter(b=>['hq','house','depot'].includes(this.def(b).kind)),seen=new Set(),queue=nodes.filter(b=>this.def(b).kind==='hq');for(const b of queue)seen.add(b.id);
    for(let i=0;i<queue.length;i++)for(const b of nodes)if(!seen.has(b.id)&&dist(b,queue[i])<=10){seen.add(b.id);queue.push(b);}
    if(queue.some(b=>dist(b,site)<=10)||!queue.length)continue;
    link=queue.sort((a,b)=>dist(a,site)-dist(b,site))[0];const length=dist(link,site),step=Math.min(8,length);anchor={x:link.x+(site.x-link.x)*step/length,y:link.y+(site.y-link.y)*step/length};type=fid+'_b1';
   }else return null;
   const d=D.buildings[type];if(!d)continue;
   if(this.missing(owner,d).length)return{type,prerequisites:true};
   for(const radius of [0,2,4,6])for(let i=0;i<8;i++){const q={x:anchor.x+Math.cos(i*Math.PI/4)*radius,y:anchor.y+Math.sin(i*Math.PI/4)*radius};
    if(!this.known(owner,q)||dist(q,site)>10&&!link||link&&(dist(q,link)>9.5||dist(q,site)>=dist(link,site))||this.placement(type,owner,q.x,q.y,false))continue;
    return{type,near:q,exact:true,duplicate:true};
   }
  }
  return null;
 };
 const order=P.order;P.order=function(ids,o){for(const id of ids){const u=this.entity(id);if(u){u.civilWork=0;u.civilWorkTarget=null;}}return order.call(this,ids,o);};
 const worker=P.tickWorker;P.tickWorker=function(u,dt){const before=u.civilWork||0,result=worker.call(this,u,dt);if((u.civilWork||0)===before){u.civilWork=0;u.civilWorkTarget=null;}return result;};
}
root.FractureCivilizations={apply,install,profiles};if(typeof module!=='undefined')module.exports=root.FractureCivilizations;
})(globalThis);

