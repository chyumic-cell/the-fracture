'use strict';
// Humans: infantry garrison buildings, fire out of them, are released on command, and are thrown out (hurt) when the
// building falls. Other civilizations cannot garrison.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
const g=new Game({size:64,seed:7,factions:['humans','insects']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});g.map.forEach(t=>{t.water=false;t.height=0;});g.rebuildNav();
const bar=g.spawnBuilding('humans_b2',0,30,30,true),R=D.factions.humans.units.find(u=>u.name==='Rifleman').id;const men=[0,1,2].map(i=>g.spawnUnit(R,0,26+i*.5,26));
assert.equal(g.garrisonCapacity(bar),6);assert(g.garrison(men.map(u=>u.id),bar.id,0).ok);for(let i=0;i<120&&g.garrisonOf(bar).length<3;i++)g.tick(.15);assert.equal(g.garrisonOf(bar).length,3,'three riflemen inside');
const foe=g.spawnUnit(D.factions.insects.units.find(u=>!u.worker&&u.damage>0&&!u.air&&!u.brood).id,1,34,30);foe.order={kind:'hold'};const hp=foe.hp;for(let i=0;i<40;i++)g.tick(.15);assert(foe.hp<hp,'the garrison fires out of the building');
assert(g.releaseGarrison(bar.id).ok);assert.equal(g.garrisonOf(bar).length,0);assert(men.every(u=>!u.embarkedBy),'released');
g.garrison(men.map(u=>u.id),bar.id,0);for(let i=0;i<120&&g.garrisonOf(bar).length<3;i++)g.tick(.15);const inside=g.garrisonOf(bar).length;g.damage(bar,999999,{owner:1});assert(men.every(u=>!u.embarkedBy&&u.hp>0&&u.hp<u.maxHp),'thrown out hurt when the building falls: '+JSON.stringify({inside,men:men.map(u=>[!!u.embarkedBy,Math.round(u.hp),u.maxHp]),bar:bar.hp}));
const h=new Game({size:64,seed:7,factions:['insects','humans']});const hb=h.spawnBuilding('insects_b3',0,30,30,true);assert.equal(h.garrisonCapacity(hb),0,'other civilizations cannot garrison');
console.log('PASS Human infantry garrison buildings and fire out of them');
