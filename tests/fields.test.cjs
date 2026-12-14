'use strict';
// Slowing fields: Machine Force-Field Projectors (which replace Machine walls) and Insect pheromone ground.
// Hostile units inside move more slowly; each building in the field adds half as much as the one before.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
let checks=0;const test=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function arena(fid){const g=new Game({size:64,seed:5,factions:[fid,'humans']});g.players.forEach(p=>{p.ai=false;});g.entities=g.entities.filter(e=>e.kind!=='unit'&&e.kind!=='building');g.map.forEach(t=>{t.water=false;t.height=0;});g.rebuildNav();g.players.forEach(p=>{p.explored.fill(1);p.visible.fill(1);});return g;}
const rifle=()=>D.factions.humans.units.find(u=>u.name==='Rifleman').id;
test('Machines have no walls; the Defense Node is a Force-Field Projector and every structure is armed',()=>{
 const f=D.factions.machines;assert(!f.buildings.some(b=>b.kind==='wall'),'no machine walls');assert(f.buildings.some(b=>b.name==='Force-Field Projector'));
 for(const b of f.buildings)if(!['defense','hq','trap','deepMine'].includes(b.kind))assert(b.armed&&b.damage>0&&b.range>0,b.name+' is armed');
 for(const id of Object.keys(D.factions))if(!['machines','wizards','insects'].includes(id))assert(D.factions[id].buildings.some(b=>b.kind==='wall'),id+' keeps its walls');assert(!D.factions.insects.buildings.some(b=>b.kind==='wall'),'no insect walls');
 assert(!D.factions.wizards.buildings.some(b=>b.kind==='wall'),'no wizard walls');for(const b of D.factions.wizards.buildings)if(['inf','lab','elite'].includes(b.kind))assert(b.armed,b.name+' casts at intruders');});
test('A wizard ward burns intruders instead of slowing them, stacking with diminishing strength',()=>{
 const g=arena('wizards');g.spawnBuilding('wizards_b9',0,30,30,true).fieldBorn=-1e4;const r=g.spawnUnit(rifle(),1,32,30);const w=g.fieldSlow(r);assert.equal(w.slow,0);assert(Math.abs(w.burn-5)<1e-9,'5 per second: '+w.burn);
 g.spawnBuilding('wizards_b1',0,27,30,true);g.time+=.01;assert(Math.abs(g.fieldSlow(r).burn-7.5)<1e-9);
 const far=g.spawnUnit(rifle(),1,55,55);g.players[1].ai=false;const hp=r.hp,hp2=far.hp;r.fx={stunUntil:0};for(let i=0;i<20;i++){g.tickUnit(r,.25);g.tickUnit(far,.25);}assert(r.hp<hp,'the ward burned the intruder');assert.equal(far.hp,hp2);});
test('A force field slows enemies; each building inside adds half as much as the one before',()=>{
 const g=arena('machines'),proj=D.factions.machines.buildings.find(b=>b.name==='Force-Field Projector').id;g.spawnBuilding(proj,0,30,30,true).fieldBorn=-1e4;
 const r=g.spawnUnit(rifle(),1,31,31),out=g.spawnUnit(rifle(),1,50,50);const s1=g.fieldSlow(r).slow;assert(s1>.15&&s1<.3,'one building: '+s1);assert.equal(g.fieldSlow(out),null,'no slow outside the dome');
 assert(g.fieldSlow(r).attack>0,'force fields also slow attacks');
 g.spawnBuilding('machines_b1',0,27,30,true);g.time+=.01;const s2=g.fieldSlow(r).slow;assert(Math.abs(s2-s1*1.5)<1e-9,'second building adds half: '+s2);
 for(const [x,y] of [[33,30],[30,27],[30,33],[27,27],[33,33]])g.spawnBuilding('machines_b1',0,x,y,true);g.time+=.01;const many=g.fieldSlow(r).slow;assert(many>s2&&many<2*s1,'diminishing, below twice the base: '+many);
 // It really slows movement.
 const walk=(slowed)=>{const h=arena('machines');if(slowed)h.spawnBuilding(proj,0,30,30,true).fieldBorn=-1e4;const u=h.spawnUnit(rifle(),1,26,30);h.order([u.id],{kind:'move',x:34,y:30});for(let i=0;i<12;i++)h.tick(.25);return u.x-26;};
 assert(walk(true)<walk(false)*.9,'units cross the dome more slowly');});
test('Destroying the projector brings the dome down',()=>{const g=arena('machines'),b=g.spawnBuilding(D.factions.machines.buildings.find(b=>b.name==='Force-Field Projector').id,0,30,30,true),_=(b.fieldBorn=-1e4),r=g.spawnUnit(rifle(),1,31,31);assert(g.fieldSlow(r));b.hp=0;g.tick(.1);assert.equal(g.fieldSlow(r),null);});
test('Insect pheromone ground slows enemies and stacks the same way',()=>{
 const g=arena('insects');g.spawnBuilding('insects_b2',0,30,30,true).fieldBorn=-1e4;const r=g.spawnUnit(rifle(),1,36,30);const s1=g.fieldSlow(r).slow;assert(s1>0&&s1<.2,'pheromone: '+s1);assert.equal(g.fieldSlow(r).attack,0);
 g.spawnBuilding('insects_b1',0,33,33,true);g.time+=.01;assert(Math.abs(g.fieldSlow(r).slow-s1*1.5)<1e-9);});
test('Any machine structure fires at enemies in range',()=>{const g=arena('machines'),b=g.spawnBuilding('machines_b1',0,30,30,true),r=g.spawnUnit(rifle(),1,33,30);const hp=r.hp;for(let i=0;i<30;i++)g.tick(.2);assert(r.hp<hp,'the charge node fired');});
console.log('TOTAL '+checks+' field checks passed');
{const g=arena('machines'),b=g.spawnBuilding(D.factions.machines.buildings.find(b=>b.name==='Force-Field Projector').id,0,30,30,true);b.fieldBorn=-1e4;
 const near=g.spawnUnit(rifle(),1,36.2,30);assert(g.fieldSlow(near),'6.2 tiles away on the same level is inside the dome');for(let x=33;x<40;x++)for(let y=26;y<34;y++)g.tile(x,y).height=2;g.time+=.01;assert.equal(g.fieldSlow(near),null,'two levels up, the uphill field no longer reaches 5.5 tiles');
 const air=g.spawnUnit(D.factions.humans.units.find(u=>u.air&&u.damage>0).id,1,31.5,30);assert(g.fieldSlow(air),'a flier close in is inside the dome');
 const h=arena('insects');h.spawnBuilding('insects_b2',0,30,30,true).fieldBorn=-1e4;const flier=h.spawnUnit(D.factions.humans.units.find(u=>u.air&&u.damage>0).id,1,33,30);assert.equal(h.fieldSlow(flier),null,'pheromone ground does not touch fliers');
 const k=arena('insects'),src=k.spawnBuilding('insects_b2',0,30,30,true),walker=k.spawnUnit(rifle(),1,40,30);assert.equal(k.fieldSlow(walker),null,'a new pheromone patch starts small');src.fieldBorn=-1e4;k.time+=.01;assert(k.fieldSlow(walker),'and spreads to its full reach');
 console.log('PASS domes curve with height and flight; pheromone ground spreads slowly and stays on the ground');}
