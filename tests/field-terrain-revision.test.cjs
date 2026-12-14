'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),G=require('../src/field-geometry');
function arena(faction){const g=new Game({size:64,seed:42,factions:[faction,'humans']});g.entities=[];g.map.forEach(t=>{t.water=false;t.height=0;});g.players.forEach(p=>p.ai=false);g.rebuildNav();return g;}
const g=arena('insects'),b=g.spawnBuilding('insects_b2',0,20,20,true);
for(const [time,radius] of [[0,0],[300,3],[600,6],[900,9],[1200,12],[1600,12]]){g.time=time;assert.equal(g.slowFields().find(f=>f.id===b.id).r,radius);}
b.hp=0;g.time=1600.1;g.slowFields();g.time=2200.1;assert(Math.abs(g.slowFields()[0].r-6)<1e-6);
const restored=Game.restore(g.serialize());assert(Math.abs(restored.slowFields()[0].r-6)<1e-6);restored.time=2800.1;assert.equal(restored.slowFields().length,0);
const h=arena('insects'),a=h.spawnBuilding('insects_b2',0,20,20,true),c=h.spawnBuilding('insects_b6',0,22,20,true);h.time=300;h.slowFields();a.hp=0;h.time=300.1;h.slowFields();h.time=600.3;assert(!h.slowFields().some(f=>f.id===a.id));assert(h.slowFields().some(f=>f.id===c.id&&h.fieldReaches(f,{x:20,y:20,kind:'tile'})));
console.log('PASS linear 20-minute growth, equal-rate decay, overlap, and save restoration');
const m=arena('machines'),projector=m.spawnBuilding('machines_b9',0,30,30,true);projector.fieldBorn=-1200;const f=m.slowFields()[0];m.tile(36,30).height=2;assert(!m.fieldReaches(f,{x:36.2,y:30,kind:'tile'}));m.tile(36,30).height=0;m.tile(38,30).height=0;f.h=2;assert(m.fieldReaches(f,{x:38,y:30,kind:'tile'}));
const u=m.spawnUnit('humans_u2',1,30,30),v=m.spawnUnit('machines_u2',0,36,30);m.tile(30,30).height=2;const downhill=m.attackReach(u,v);m.tile(30,30).height=0;m.tile(36,30).height=2;assert(m.attackReach(u,v)<downhill);const melee=m.attackReach(v,u);m.tile(30,30).height=5;m.tile(36,30).height=0;assert.equal(m.attackReach(v,u),melee);
console.log('PASS fields and ranged weapons extend downhill and contract uphill; melee reach unchanged');
const fields=[{x:20,y:20,r:7},{x:28,y:20,r:7}],reach=(f,p)=>Math.hypot(f.x-p.x,f.y-p.y)<=f.r;
const merged=G.contours(fields,reach,64);assert.equal(merged.length,1);assert.equal(G.contours([...fields,{x:50,y:50,r:3}],reach,64).length,2);for(let i=-10;i<100;i++)assert(G.arc(merged[0],i,4).flat().every(Number.isFinite));
console.log('PASS overlapping fields yield one rounded contour, separate fields stay separate, and perimeter animation wraps');

const immediate=arena('insects'),source=immediate.spawnBuilding('insects_b2',0,20,20,true);immediate.time=300;immediate.slowFields();source.hp=0;const saved=Game.restore(immediate.serialize());saved.time=600;assert.equal(saved.slowFields().length,0);console.log('PASS a same-tick destruction and save starts pheromone decay immediately');
