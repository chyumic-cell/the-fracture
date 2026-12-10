'use strict';
// Every combat unit of every civilization has a special attack: a button ability, fire breath, or an automatic
// special attack named in its civilization's style, explained on the unit, firing on its own every so often.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
for(const f of Object.values(D.factions))for(const u of f.units){if(u.worker||!(u.damage>0)||u.naval||u.summonOnly||u.role==='merchant'||u.transport)continue;
 assert(u.ability||u.breath||u.auto,f.id+' '+u.name+' has no special attack');if(u.auto)assert(u.traitText.some(t=>t.startsWith(u.auto.name+':')),u.name+' explains '+u.auto.name);}
const rifle=D.factions.humans.units.find(u=>u.name==='Rifleman').id;let fired=0;const kinds=new Set();
for(const f of Object.values(D.factions))for(const u of f.units.filter(u=>u.auto)){
 const g=new Game({size:40,seed:2,factions:[f.id,'humans']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});g.entities=g.entities.filter(e=>e.kind!=='unit');g.map.forEach(t=>{t.water=false;t.height=0;});g.rebuildNav();
 const me=g.spawnUnit(u.id,0,20,20);me.order={kind:'hold'};me.hitAt=g.time;const r=Math.min(Math.max(1,(u.range||1)*.7),4);for(let i=0;i<4;i++){const e=g.spawnUnit(rifle,1,20+r+i*.3,20+(i-1.5)*.5);e.order={kind:'hold'};}
 for(let i=0;i<8&&!(me.autoReady>g.time+2);i++)g.tick(.15);if(me.autoReady>g.time+2){fired++;kinds.add(u.auto.kind);}}
assert(kinds.size>=7,'special attacks of every kind fire in combat: '+[...kinds].join(','));assert(fired>60,'most units fired their special: '+fired);
console.log('PASS every combat unit has a special attack; '+fired+' fired in a skirmish test ('+[...kinds].join(', ')+')');
