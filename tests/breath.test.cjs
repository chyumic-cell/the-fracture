'use strict';
// Fire breath: dragons and great demons breathe a cone of fire every so often, automatically.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
const rifle=D.factions.humans.units.find(u=>u.name==='Rifleman').id;
for(const [fid,name] of [['dragons','Mature Dragon'],['infernal','Hellhound'],['infernal','Archdemon']]){
 const g=new Game({size:48,seed:5,factions:[fid,'humans']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});g.entities=g.entities.filter(e=>e.kind!=='unit');g.map.forEach(t=>{t.water=false;t.height=0;});g.rebuildNav();
 const u=D.factions[fid].units.find(x=>x.name===name);assert(u.breath,name+' breathes fire');const me=g.spawnUnit(u.id,0,20,20);me.order={kind:'hold'};me.hitAt=g.time;
 const front=[g.spawnUnit(rifle,1,22,20),g.spawnUnit(rifle,1,22.6,20.6)],behind=g.spawnUnit(rifle,1,17.5,20);
 const hp=[...front,behind].map(e=>e.hp);for(let i=0;i<3;i++)g.tick(.15);
 assert(g.effects.some(e=>e.kind==='breath'),name+' breath effect');assert(front.every((e,i)=>e.hp<hp[i]),name+' scorches the cone');assert.equal(behind.hp,hp[2],name+' does not hit behind it');
 assert(front.some(e=>e.hp<=0||e.fx?.dots?.breath),'sets targets alight');assert(me.breathReady>g.time,'recharges');}
assert(!D.factions.dragons.units.find(x=>x.name==='Kobold Slinger').breath,'kobolds do not breathe fire');
console.log('PASS fire breath: cone, burn, recharge (dragons and great demons)');
