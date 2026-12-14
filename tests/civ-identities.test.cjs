'use strict';
// Civilization identities: every ability, power, choice and core rule does something real.
const assert=require('node:assert/strict'),D=require('../src/data'),{Game}=require('../src/simulation');
let count=0;const test=(name,fn)=>{fn();count++;console.log('PASS '+name);};
const unit=(fid,name)=>D.factions[fid].units.find(u=>u.name===name),bld=(fid,name)=>D.factions[fid].buildings.find(b=>b.name===name);
function arena(fid,enemy='humans'){
 const g=new Game({size:48,seed:5,factions:[fid,fid===enemy?'reptilians':enemy],spectate:true});g.entities=[];g.players.forEach(p=>{p.ai=false;p.stock=[5000,5000,5000,5000];});
 g.map.forEach(t=>{t.water=false;t.height=0;});g.spawnBuilding(D.factions[fid].buildings[0].id,0,6,6,true);g.spawnBuilding(D.factions[g.players[1].faction].buildings[0].id,1,42,42,true);
 {const hs=D.factions[fid].buildings.find(b=>b.kind==='house');if(hs)g.spawnBuilding(hs.id,0,10,6,true);else g.players[0].renownEarned=40;}
 g.rebuildNav();for(const p of g.players){p.explored.fill(1);p.visible.fill(1);p.knownNav.set(g.nav);}return g;}
const snapshot=g=>JSON.stringify(g.entities.map(e=>[e.id,e.owner,Math.round(e.hp),e.fx,e.x.toFixed(1),e.y.toFixed(1),e.abilityCooldown||0]))+JSON.stringify(g.players.map(p=>[p.stock,p.special]));

test('Every civilization has a registered identity and its own technologies',()=>{const seen=new Set();
 for(const f of Object.values(D.factions)){assert(f.identity,f.id+' identity');
  for(const k of ['weapons1','weapons2','weapons3','armor1','armor2','armor3']){const r=D.research[f.id+'_'+k];assert.equal(r.kind,'trait',r.id);assert(!seen.has(r.name),'duplicate technology '+r.name);seen.add(r.name);}}});

test('Every unit ability does something when used beside enemies and allies',()=>{
 for(const f of Object.values(D.factions))for(const d of f.units.filter(u=>u.ability)){
  const g=arena(f.id),u=g.spawnUnit(d.id,0,20,20);for(let i=0;i<3;i++)g.spawnUnit(d.id,0,19+i*.6,19);
  const foe=D.factions[g.players[1].faction].units.find(x=>x.biological&&!x.worker&&!['elite','giant'].includes(x.role));
  const enemies=[0,1,2].map(i=>g.spawnUnit(foe.id,1,21.2+i*.5,20.4));const target=g.spawnBuilding(D.factions[g.players[1].faction].buildings.find(b=>b.kind==='house').id,1,21.6,22.2,true);
  for(const e of [u,...enemies])e.hp=Math.round(e.maxHp*.2);for(const e of g.entities.filter(e=>e.owner===0&&e.kind==='unit'))e.hp=Math.min(e.hp,Math.round(e.maxHp*.5));
  g.updateVision();g.players[0].visible.fill(1);const before=snapshot(g);
  g.ability([u.id],{x:enemies[0].x,y:enemies[0].y,id:enemies[0].id});if(d.ability==='burrow')g.ability([u.id]);
  for(let i=0;i<4;i++)g.tick(.1);
  assert.notEqual(snapshot(g),before,f.id+' '+d.name+' '+d.abilityName+' had no effect');}});

test('Every building power can be used and changes the game',()=>{
 for(const f of Object.values(D.factions))for(const b of f.buildings.filter(b=>b.powers))for(const pw of b.powers.filter(p=>!p.patron)){ // patron powers: tests/patrons.test.cjs
  const g=arena(f.id),host=g.spawnBuilding(b.id,0,20,20,true);g.players[0].special=150;for(const e of [0,1,2,3])g.spawnUnit(D.factions[g.players[1].faction].units.find(x=>x.biological&&!x.worker).id,1,25+e*.4,25);
  for(let i=0;i<6;i++){const own=g.spawnUnit(f.units.find(x=>!x.worker&&!x.air&&!x.naval&&x.building!==b.id&&['infernal_b3','infernal_b4'].includes(x.building)||(!x.worker&&!x.air&&!x.naval&&f.id!=='infernal')).id,0,21+i*.4,21.5);own.hp=Math.round(own.maxHp*.5);}
  if(f.id==='infernal'&&pw.key==='hellgate')g.spawnBuilding(bld('infernal','Ash Tower').id,0,32,20,true);
  g.rebuildNav();g.updateVision();g.players[0].visible.fill(1);
  const point=pw.key==='hellgate'?{x:33.5,y:21.5}:pw.key==='mend'||pw.key==='aegis'?{x:22,y:21.5}:{x:25.6,y:25};
  for(const id of D.research[f.id+'_advanced']?[f.id+'_advanced']:[])g.players[0].tech.push(id);for(const r of f.research)if(r.kind==='doctrine')g.players[0].tech.push(r.id);
  if(pw.requires&&!g.players[0].tech.includes(pw.requires))g.players[0].tech.push(pw.requires);
  const before=snapshot(g),r=g.usePower(host.id,pw.key,point,[]);assert(r.ok,f.id+' '+pw.name+': '+r.reason);g.tick(.1);assert.notEqual(snapshot(g),before,f.id+' '+pw.name+' had no effect');}});

test('A targeted ability on an out-of-range enemy walks into range and casts on that enemy, and a new order cancels it',()=>{
 const g=arena('wizards'),tf=unit('wizards','Transfigurer'),foe=D.factions.humans.units.find(x=>x.biological&&!x.worker);
 const u=g.spawnUnit(tf.id,0,10,10),near=g.spawnUnit(foe.id,1,14,10),far=g.spawnUnit(foe.id,1,26,22);
 g.ability([u.id],{id:far.id,x:far.x,y:far.y});assert(u.castQueue&&!(u.abilityCooldown>0),'queued, not spent');
 for(let i=0;i<300&&u.castQueue;i++)g.tick(.1);assert(far.fx?.polyUntil>g.time,'clicked enemy polymorphed');assert(!near.fx?.polyUntil,'not a different enemy');
 const v=g.spawnUnit(tf.id,0,10,12);g.ability([v.id],{id:far.id});g.tick(.1);g.order([v.id],{kind:'move',x:5,y:5});for(let i=0;i<60;i++)g.tick(.1);assert(!v.castQueue&&!(v.abilityCooldown>0),'cancelled');});

test('Decrees and Rites exclude their alternatives',()=>{
 const g=arena('elders');g.players[0].tech.push('elders_decree_elf');assert(g.missing(0,D.research.elders_decree_dwarf).some(m=>m.startsWith('excluded')));assert(g.requirementLabels(0,D.research.elders_decree_orc).some(m=>m.startsWith('Choice')));
 const m=arena('myth');m.players[0].tech.push('myth_rite_apollo');assert(m.missing(0,D.research.myth_rite_hephaestus).length);assert.equal(m.missing(0,D.research.myth_rite_ares).length,0);});

test('Core rules: shields, morphing, growth, raising, shared tissue, captive labor, spoils, tithe, soul harvest',()=>{
 // Machines: shields absorb damage before health.
 let g=arena('machines');let u=g.spawnUnit(unit('machines','Blade Drone').id,0,20,20);g.tick(.3);const hp=u.hp;g.damage(u,10,{owner:1});assert.equal(u.hp,hp,'machine shield absorbs');
 // Insects: a Worker Ant building a Soldier Warren is consumed when it completes.
 g=arena('insects');const ant=g.spawnUnit(unit('insects','Worker Ant').id,0,20,20),site=g.spawnBuilding(bld('insects','Soldier Warren').id,0,22,20,false);g.order([ant.id],{kind:'build',target:site.id});g.rebuildNav();Object.assign(ant,g.workSpot(ant,site));site.progress=.999;g.tickWorker(ant,1);assert(ant.hp<=0,'worker consumed by actual morph completion');
 // Dragons: continuous age growth preserves the unit identity rather than replacing it after kills.
 g=arena('dragons');g.players[0].tech.push('dragons_advanced');u=g.spawnUnit(unit('dragons','Dragon Whelp').id,0,20,20);const youngHp=u.maxHp,youngSize=u.visualGrowth;u.kills=3;g.time=1200;for(let i=0;i<20;i++)g.tick(.1);assert.equal(D.units[u.type].name,'Dragon Whelp');assert.equal(u.dragonMaturity,1);assert(u.maxHp>youngHp&&u.visualGrowth>youngSize);
 // Night: the Revenant Laboratory raises a corpse.
 g=arena('night');g.spawnBuilding(bld('night','Revenant Laboratory').id,0,20,20,true);const v=g.spawnUnit(D.factions.humans.units.find(x=>x.biological&&!x.worker).id,1,23,20);g.damage(v,99999,{owner:0});const n=g.entities.filter(e=>e.owner===0&&e.kind==='unit').length;for(let i=0;i<70;i++)g.tick(.1);assert.equal(g.entities.filter(e=>e.owner===0&&e.kind==='unit').length,n+1,'corpse raised');
 // Symbiotes: damage is shared with neighbours.
 g=arena('symbiotes');const a=g.spawnUnit(unit('symbiotes','Talon').id,0,20,20),b=g.spawnUnit(unit('symbiotes','Talon').id,0,20.8,20);g.damage(a,40,{owner:1,kind:'unit',type:D.factions.humans.units[1].id,x:22,y:20});assert(b.hp<b.maxHp,'neighbour shares damage');
 // Reptilians: Captives labor for Ore beside a Watch Spire.
 g=arena('reptilians');g.spawnBuilding(bld('reptilians','Watch Spire').id,0,20,20,true);g.players[0].special=6;const ore=g.players[0].stock[0];for(let i=0;i<70;i++)g.tick(.1);assert(g.players[0].stock[0]>ore,'captives produce Ore');
 // Primates: a kill pays spoils.
 g=arena('primates');const c=g.spawnUnit(unit('primates','Club Warrior').id,0,20,20),prey=g.spawnUnit(D.factions.humans.units.find(x=>x.biological&&!x.worker).id,1,20.8,20);prey.hp=1;const s=g.players[0].stock[0];g.damage(prey,50,c);assert.equal(g.players[0].stock[0],s+3);
 // Elders: guild halls pay a tithe while a Resource Hall stands.
 g=arena('elders');g.spawnBuilding(bld('elders','Resource Hall').id,0,20,20,true);g.spawnBuilding(bld('elders','Orc War Hall').id,0,26,20,true);const t=g.players[0].stock[0];for(let i=0;i<110;i++)g.tick(.1);assert(g.players[0].stock[0]>t,'guild tithe');
 // Infernal: deaths beside a Soul Furnace yield Ore and a Soul.
 g=arena('infernal');g.spawnBuilding(bld('infernal','Soul Furnace').id,0,20,20,true);const w=g.spawnUnit(D.factions.humans.units.find(x=>x.biological&&!x.worker).id,1,23,20),o=g.players[0].stock[0];const souls=g.players[0].special||0;g.damage(w,99999,{owner:0});assert.equal(g.players[0].stock[0],o+4);assert.equal(g.players[0].special,souls+1);});

console.log('TOTAL '+count+' civilization identity checks passed');
