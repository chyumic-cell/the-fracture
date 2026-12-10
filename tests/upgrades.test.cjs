'use strict';
// Building upgrade lines: every building has at least five technologies in themed lines; each line climbs in
// tiers, each tier requiring the one before; and the effects really apply.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
let checks=0;const test=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function arena(fid){const g=new Game({size:48,seed:3,factions:[fid,'humans']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});g.entities=g.entities.filter(e=>e.kind!=='unit');g.map.forEach(t=>{t.water=false;t.height=0;});g.rebuildNav();return g;}
const learn=(g,id)=>{g.players[0].tech.push(id);g.tick(.3);};
test('Every building of every civilization has at least five technologies',()=>{
 for(const f of Object.values(D.factions))for(const b of f.buildings){const n=f.research.filter(r=>r.building===b.id||r.mods?.[0]?.building===b.id).length;assert(n>=5,f.id+' '+b.name+' has '+n);}});
test('Walls and deep mines research their own upgrades; mine upgrades are studied at the guard tower',()=>{
 for(const [bid,rid] of [['humans_wall','humans_wall_up_ward_1'],['humans_deep_ore','humans_deep_ore_up_haul_1']]){const g=arena('humans');g.players[0].stock=[9999,9999,9999,9999];const b=g.spawnBuilding(bid,0,30,30,true);assert(g.queue(b.id,rid,'research').ok,rid);for(let i=0;i<300&&!g.players[0].tech.includes(rid);i++)g.tick(.25);assert(g.players[0].tech.includes(rid),rid+' completes');}
 assert.equal(D.buildings[D.research.humans_trap_up_arms_1.building].kind,'defense');});
test('Upgrade lines climb in tiers; each tier requires the one before at the same building',()=>{
 for(const r of Object.values(D.research).filter(r=>r.kind==='upgrade')){assert([1,2,3].includes(r.tier),r.id);
  if(r.tier>1)assert(r.requires.some(q=>D.research[q]?.building===r.building&&D.research[q].tier===r.tier-1),r.name+' must follow a tier '+(r.tier-1)+' technology');}
 for(const r of Object.values(D.research))assert(r.tier>=1,r.id+' has a tier');});
test('Production upgrades improve the units trained there: damage, health, training speed',()=>{
 const g=arena('infernal'),u=D.factions.infernal.units.find(x=>x.building==='infernal_b3'&&!x.worker);
 const a=g.spawnUnit(u.id,0,20,20),t=g.spawnUnit('humans_u2',1,21,20),hp0=t.hp;g.damage(t,50,a);const base=hp0-t.hp;
 learn(g,'infernal_b3_up_arms_1');const t2=g.spawnUnit('humans_u2',1,21,21),h2=t2.hp;g.damage(t2,50,a);assert(h2-t2.hp>base,'damage rises');
 const before=a.maxHp;learn(g,'infernal_b3_up_hide_1');assert(a.maxHp>before,'existing units gain health');assert(g.spawnUnit(u.id,0,22,22).maxHp>u.hp,'new units arrive stronger');
 assert.equal(g.upgradeMods(0).bld.infernal_b3?.train||0,0);learn(g,'infernal_b3_up_drill_1');assert(g.upgradeMods(0).bld.infernal_b3.train>0,'training speed');});
test('Collector, wall, house and laboratory upgrades apply',()=>{
 const g=arena('humans');const m=()=>g.upgradeMods(0);
 learn(g,'humans_orewell_up_haul_1');assert(m().res.ore>0,'ore gathering');
 const wall=g.spawnBuilding('humans_wall',0,30,30,true),w0=wall.maxHp;learn(g,'humans_wall_up_ward_1');assert(wall.maxHp>w0,'wall health');
 learn(g,'humans_wall_up_ward_2');learn(g,'humans_wall_up_craft_1');const hp=wall.hp;g.damage(wall,5,{owner:1,kind:'unit'});assert(hp-wall.hp<5,'wall armor');
 const house=D.factions.humans.buildings.find(b=>b.kind==='house');learn(g,house.id+'_up_care_1');assert(m().army.regen>0,'army regeneration');
 const lab=D.factions.humans.buildings.find(b=>b.kind==='lab');learn(g,lab.id+'_up_lore_1');assert(m().army.dmg>0,'army damage');});
console.log('TOTAL '+checks+' upgrade checks passed');
