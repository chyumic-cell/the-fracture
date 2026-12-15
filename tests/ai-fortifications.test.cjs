'use strict';
const assert=require('node:assert/strict'),D=require('../src/data'),A=require('../src/ai'),L=require('../src/ai-logistics'),C=require('../src/ai-combat'),{Game}=require('../src/simulation');
function arena(f='humans',difficulty='challenging'){const g=new Game({size:64,seed:42,factions:[f,'humans'],difficulty});g.entities=[];g.players.forEach(p=>{p.ai=false;p.knowledge={};});g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players[0].home={x:20.5,y:20.5};g.players[0].stock=[10000,10000,10000,10000];g.spawnBuilding(D.factions[f].buildings.find(b=>b.kind==='hq').id,0,20.5,20.5,true);for(let i=0;i<3;i++)g.spawnUnit(D.factions[f].units.find(u=>u.worker||u.builder).id,0,18+i,24);const unlock=id=>{const d=D.buildings[id]||D.research[id];for(const req of d.requires||[])unlock(req);if(D.research[id]){if(!g.players[0].tech.includes(id))g.players[0].tech.push(id);}else if(!g.hasBuilding(0,id))g.spawnBuilding(id,0,48+(g.nextId%3)*4,6+Math.floor(g.nextId/3)%3*4,true);};for(const req of D.factions[f].buildings.find(b=>b.kind==='defense').requires||[])unlock(req);g.time=240;chart(g);return g;}
function chart(g){g.rebuildNav();g.updateVision();for(const p of g.players){p.explored.fill(1);p.visible.fill(1);p.knownNav.set(g.nav);p.knownTiles.set(g.map.map(t=>(t.water?128:0)|t.height));p.navigationRevision++;}g.pathCache?.clear();}
function complete(g){for(const b of g.entities.filter(e=>e.kind==='building')){if(b.pendingSite)g.startConstructionSite(b);b.progress=1;}for(const u of g.entities.filter(e=>e.kind==='unit'))u.order=null;g.time+=13;chart(g);}
for(const f of Object.keys(D.factions)){const g=arena(f),p=g.players[0];const before=[...p.stock],had=new Set(g.entities.map(e=>e.id));for(let i=0;i<30;i++){L.fortify(g,p,A.context(g,p));complete(g);}const own=g.entities.filter(e=>e.owner===0&&e.kind==='building'),defenses=own.filter(e=>['wall','trap','defense'].includes(g.def(e).kind));assert(defenses.some(e=>g.def(e).kind==='defense'),f+' tower');assert(defenses.some(e=>g.def(e).kind==='trap'),f+' minefield');if(D.factions[f].buildings.some(b=>b.kind==='wall')){const gate=defenses.find(e=>e.gateId===e.id);assert(gate,f+' completed gate');assert(!g.blocked(gate.x,gate.y,false,0,true),f+' friendly gate');assert(g.blocked(gate.x,gate.y,false,1,true),f+' hostile gate');}else{assert(!defenses.some(e=>g.def(e).kind==='wall'),f+' builds no walls (fields or wards instead)');assert(defenses.filter(e=>g.def(e).kind==='defense').length>=2,f+' rings the town with towers instead');}const paid=own.filter(e=>!had.has(e.id));/* the field line of a choke (pheromone extractors) is paid with its towers */assert.deepEqual(p.stock,before.map((n,r)=>n-paid.reduce((cost,e)=>cost+g.def(e).cost[r],0)),f+' pays every defense cost');}
console.log('PASS all twelve civilizations build paid towers and mines; the nine wall civilizations add walls with friendly-only gates, while Machines, Insects and Wizards ring the town with field and ward towers');
for(const id of ['standard','challenging']){const g=arena('humans',id),p=g.players[0];g.entities=[];p.home={x:10.5,y:32.5};g.spawnBuilding('humans_b0',0,10.5,32.5,true);for(let i=0;i<3;i++)g.spawnUnit('humans_u0',0,15+i,32);for(let x=24;x<=42;x++)for(let y=0;y<g.n;y++)if(y<30||y>34)g.tile(x,y).water=true;const enemy=g.spawnBuilding('humans_b0',1,55,32,true);p.knowledge[enemy.id]={...enemy,seenAt:g.time};chart(g);for(let i=0;i<24;i++){L.fortify(g,p,A.context(g,p));complete(g);}const plan=p.aiLogistics.defensePlans.find(a=>a.kind==='choke');assert(plan,id+' identifies the compulsory passage');const gate=g.entities.find(e=>e.gateId===e.id&&Math.hypot(e.x-plan.x,e.y-plan.y)<1);assert(gate,id+' gates the choke');assert(plan.cells.every(q=>g.blocked(q.x,q.y,false,1,true)),id+' enemy cannot walk through defended line');const u=g.entities.find(e=>e.owner===0&&e.kind==='unit'),q={x:48.5,y:32.5};assert(Math.hypot((g.path(u,q).at(-1)||u).x-q.x,(g.path(u,q).at(-1)||u).y-q.y)<2,id+' friendly exit preserved');}
console.log('PASS Standard and Hard identify, gate and fortify a five-cell bottleneck without blocking their own exit');
{
 const g=arena(),p=g.players[0];p.aiSustainability={bootstrap:true,ids:[],cost:[0,0,0,0]};const n=g.entities.length,stock=[...p.stock];L.fortify(g,p,A.context(g,p));assert.equal(g.entities.length,n);assert.deepEqual(p.stock,stock);
}
console.log('PASS defense construction does not spend the first-income bootstrap budget');
{
 const g=arena(),p=g.players[0];g.entities=[];const u=g.spawnUnit('humans_u2',0,27.5,32.5);const walls=[];for(let y=0;y<64;y++)walls.push(g.spawnBuilding('humans_wall',1,30.5,y+.5,true));const target=g.spawnBuilding('humans_b2',1,40,32,true);chart(g);p.operation={phase:'advance',ids:[u.id],initial:1,target:{...walls[32]},changed:0};g.order([u.id],{kind:'attack',target:walls[32].id});const ctx=A.context(g,p);ctx.targets=[target,walls[32]];C.exploitBreach(g,p,ctx);assert(!u.aiBypassWallsUntil,'Closed wall still needs breaching');for(const i of [30,31,32])walls[i].hp=0;chart(g);g.time+=6;C.exploitBreach(g,p,ctx);assert(u.aiBypassWallsUntil>g.time);assert.equal(p.operation.target.id,target.id);assert.equal(u.order.kind,'attackMove');assert.notEqual(g.nearestEnemy(u,8)?.type,'humans_wall','Automatic acquisition must ignore bypassable walls');C.micro(g,p,{...ctx,enemy:walls.filter(e=>e.hp>0),own:[u],military:[u]});assert.notEqual(u.order.kind,'attack','Micro must not undo the breach order');
}
console.log('PASS closed walls remain targets; after a real breach the assault and automatic targeting bypass remaining walls');

for(const id of ['gentle','relaxed','easy','standard']){const g=arena('humans',id),p=g.players[0];for(let i=0;i<25;i++){L.fortify(g,p,A.context(g,p));complete(g);}const defenses=g.entities.filter(e=>e.kind==='building'&&['wall','trap','defense'].includes(g.def(e).kind));if(id==='gentle')assert.equal(defenses.length,0);else{assert(defenses.some(e=>e.gateId===e.id),id+' receives a working town gate');assert(defenses.some(e=>g.def(e).kind==='defense'),id+' builds towers');const h=Game.restore(g.serialize());assert.deepEqual(h.players[0].aiLogistics.defensePlans,p.aiLogistics.defensePlans);}}
console.log('PASS all non-Sandbox playbooks fortify towns and retain construction plans across save/load');
for(const liquid of [0,5000]){const g=arena(),p=g.players[0];p.stock=[500,500,500,500];p.aiSustainability={cost:[2000,0,0,0],ids:[],liquidRemaining:[liquid,0,0,0],resourceWise:true};const before=g.entities.length,stock=[...p.stock];L.fortify(g,p,A.context(g,p));if(liquid){assert(g.entities.length>before,'Served deposits can fund the research reserve while a tower is paid now');assert(p.stock[0]<stock[0]&&p.stock[0]>=100);assert(p.stock.every((v,r)=>v<=stock[r]));}else{assert.equal(g.entities.length,before,'Unfunded reserves prohibit discretionary defenses');assert.deepEqual(p.stock,stock);}}
console.log('PASS defenses use affordable known income while preserving unfunded recovery reserves');
// Known supply corridors must be fortified without omniscient enemy targets.
for(const terrain of ['water','cliff']){
 const g=arena(),p=g.players[0];g.entities=[];p.home={x:10.5,y:32.5};g.spawnBuilding('humans_b0',0,10.5,32.5,true);g.spawnBuilding('humans_b2',0,8.5,25.5,true);
 for(let i=0;i<3;i++)g.spawnUnit('humans_u0',0,15+i,32);
 for(let x=24;x<=42;x++)for(let y=0;y<g.n;y++)if(y<30||y>34){if(terrain==='water')g.tile(x,y).water=true;else g.tile(x,y).height=4;}
 chart(g);p.knowledge={supply:{id:'supply',kind:'resource',resource:0,hp:1,amount:5000,x:54.5,y:32.5}};
 // Resource memory rather than a hidden enemy is the objective.
 p.visible[Math.floor(32.5)*g.n+54]=0;
 for(let i=0;i<40;i++){L.fortify(g,p,A.context(g,p));complete(g);}
 const plan=p.aiLogistics.defensePlans.find(a=>a.kind==='choke');assert(plan,terrain+' supply corridor identified');
 assert(plan.cells.every(q=>g.blocked(q.x,q.y,false,1,true)),terrain+' coherent barrier');
 const invader=g.spawnUnit('humans_u2',1,48.5,32.5),destination={x:18.5,y:32.5};chart(g);const invasion=g.path(invader,destination);
 assert(Math.hypot((invasion.at(-1)||invader).x-destination.x,(invasion.at(-1)||invader).y-destination.y)>2,terrain+' enemy cannot walk around either end');
 const friend=g.entities.find(e=>e.owner===0&&g.def(e)?.worker),exit={x:48.5,y:32.5},passage=g.path(friend,exit);
 assert(Math.hypot((passage.at(-1)||friend).x-exit.x,(passage.at(-1)||friend).y-exit.y)<2,terrain+' friendly gate permits passage');
 assert(g.entities.some(e=>e.gateId===e.id&&Math.hypot(e.x-plan.x,e.y-plan.y)<2),terrain+' friendly gate');
 assert(g.entities.some(e=>g.def(e)?.kind==='defense'&&Math.hypot(e.x-plan.x,e.y-plan.y)<7),terrain+' tower');
 assert(g.entities.some(e=>g.def(e)?.kind==='trap'&&Math.hypot(e.x-plan.x,e.y-plan.y)<7),terrain+' mines');
}
console.log('PASS discovered supply routes through water and cliffs receive complete gated defenses before enemy discovery');
{
 const g=arena(),p=g.players[0];g.spawnBuilding('humans_b7',0,29.5,20.5,true);chart(g);
 for(let i=0;i<45;i++){L.fortify(g,p,A.context(g,p));complete(g);}
 const plan=p.aiLogistics.defensePlans.find(a=>a.kind==='town');
 assert(!plan.gates.some(q=>q.x===29.5&&q.y===20.5),'entrance avoids obstructed side');
 assert(plan.gates.every(q=>g.entities.some(e=>e.gateId===e.id&&e.x===q.x&&e.y===q.y)),'all planned town gates complete');
}
console.log('PASS town entrances slide around existing buildings instead of creating impossible gate fragments');
{
 const g=arena(),p=g.players[0];g.spawnBuilding('humans_b0',1,55,55,true);chart(g);
 for(let i=0;i<4000;i++){if(i%54===0)L.fortify(g,p,A.context(g,p));g.tick(.15);}
 const walls=g.entities.filter(e=>e.owner===0&&g.def(e)?.kind==='wall');
 assert(walls.some(e=>e.gateId===e.id),'ordinary workers finish and convert a gate');
 assert(walls.filter(e=>e.progress>=1).length>=12,'workers complete a connected perimeter over time');
}
console.log('PASS real worker movement and paid construction produce completed walls and gates');
{
 const g=arena(),p=g.players[0];
 for(let i=0;i<140;i++){L.fortify(g,p,A.context(g,p));complete(g);}
 const town=p.aiLogistics.defensePlans.find(a=>a.kind==='town');
 for(const outside of [{x:4.5,y:20.5},{x:38.5,y:20.5},{x:20.5,y:4.5},{x:20.5,y:38.5}]){
  const enemy=g.spawnUnit('humans_u2',1,outside.x,outside.y),inside={x:24.5,y:24.5};chart(g);
  assert(Math.hypot((g.path(enemy,inside).at(-1)||enemy).x-inside.x,(g.path(enemy,inside).at(-1)||enemy).y-inside.y)>2,'enemy cannot bypass town perimeter from '+JSON.stringify(outside));
  const worker=g.entities.find(e=>e.owner===0&&g.def(e)?.worker),route=g.path(worker,outside);
  assert(Math.hypot((route.at(-1)||worker).x-outside.x,(route.at(-1)||worker).y-outside.y)<2,'friendly worker can leave town');
 }
 console.log('PASS town perimeter blocks enemy access from every side while friendly workers can exit');
}
{
 const g=arena(),p=g.players[0];for(let y=0;y<g.n;y++)for(let x=0;x<15;x++)g.tile(x,y).water=true;chart(g);
 for(let i=0;i<130;i++){L.fortify(g,p,A.context(g,p));complete(g);}
 const invader=g.spawnUnit('humans_u2',1,40,20),inside={x:24,y:24};chart(g);const route=g.path(invader,inside);
 assert(Math.hypot((route.at(-1)||invader).x-inside.x,(route.at(-1)||invader).y-inside.y)>2,'shore and wall jointly prevent town entry');
 const walls=g.entities.filter(e=>e.owner===0&&g.def(e)?.kind==='wall');assert(walls.length<72,'impassable shore replaces wall sections');
 const worker=g.entities.find(e=>e.owner===0&&g.def(e)?.worker),exit={x:40,y:20},out=g.path(worker,exit);assert(Math.hypot((out.at(-1)||worker).x-exit.x,(out.at(-1)||worker).y-exit.y)<2,'coastal town retains a usable exit');
 console.log('PASS coastline replaces part of the wall while the town remains closed to enemies and open to allies');
}

// airFortress playbook (learned from a player's Wizards on small islands, 16 December 2026).
{const E=require('../src/ai-economy');
 function islandGame(island){const g=new Game({size:120,seed:42,difficulty:'challenging',factions:['wizards','humans']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));
  if(island)for(let y=0;y<120;y++)for(let x=0;x<120;x++)if(Math.hypot(x-30,y-30)>24&&Math.hypot(x-95,y-95)>18)g.tile(x,y).water=true;
  g.players.forEach(p=>{p.ai=false;p.knowledge={};});const p=g.players[0];p.ai=true;p.home={x:30,y:30};g.time=900;
  g.spawnBuilding('wizards_b0',0,30,30,true);g.spawnBuilding('wizards_b3',0,22,24,true);for(let i=0;i<10;i++)g.spawnUnit('wizards_u0',0,24+i%5,38+Math.floor(i/5));const foe=g.spawnBuilding('humans_b0',1,95,95,true);
  g.rebuildNav();g.updateVision();for(const q of g.players){q.explored.fill(1);q.knownNav.set(g.nav);q.knownTiles.fill(0);for(let i=0;i<120*120;i++)if(g.map[i].water)q.knownTiles[i]=128;}g.pathCache?.clear();p.knowledge[foe.id]={...foe,seenAt:g.time};return g;}
 const towers=(island,ore)=>{const g=islandGame(island),p=g.players[0];for(let i=0;i<40;i++){p.stock=[ore,500,500,200];g.time+=46;L.step(g,p,A.context(g,p));for(const b of g.entities.filter(e=>e.kind==='building')){if(b.pendingSite)g.startConstructionSite(b);b.progress=1;b.hp=b.maxHp;}for(const u of g.entities)if(u.kind==='unit')u.order=null;}return g.entities.filter(e=>e.owner===0&&g.def(e)?.kind==='defense').length;};
 const poor=towers(true,400),rich=towers(true,6000),land=towers(false,6000);
 assert(poor<=8&&land<=8,'the usual limit of eight without an isolated island and a bank: '+poor+', '+land);assert(rich>=12,'an isolated island with banked Ore rings its shore with towers: '+rich);
 console.log('PASS airFortress: an isolated island with banked Ore builds a shore ring of towers ('+rich+'; '+poor+' poor, '+land+' mainland)');
 // Production: with money for one fighter, an isolated island picks an aircraft over a ninth ground soldier.
 const pick=island=>{const g=new Game({size:100,seed:42,difficulty:'challenging',factions:['wizards','humans']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players.forEach(p=>{p.ai=false;p.knowledge={};});const p=g.players[0];p.ai=true;p.home={x:20,y:20};g.time=1500;
  for(const [i,b] of D.factions.wizards.buildings.entries())if(['hq','inf','house','air','lab'].includes(b.kind))g.spawnBuilding(b.id,0,10+(i%6)*7,10+Math.floor(i/6)*7,true);
  p.tech.push(...Object.keys(D.research).filter(k=>k.startsWith('wizards')));for(let i=0;i<20;i++)g.spawnUnit('wizards_u0',0,30+i%5,40+Math.floor(i/5));for(let i=0;i<10;i++)g.spawnUnit('wizards_u2',0,40+i%5,30+Math.floor(i/5));
  g.rebuildNav();g.updateVision();if(island)p.aiLogistics={needsTransport:true};p.stock=[400,120,80,20];E.step(g,p,A.context(g,p));return g.entities.filter(e=>e.owner===0&&e.kind==='building').flatMap(b=>b.queue.map(x=>D.units[x.type])).filter(Boolean);};
 assert(!pick(false).some(u=>u.air),'on the mainland the ground army is trained as before');assert(pick(true).some(u=>u.air&&u.damage>0),'an isolated island trains an aircraft');
 console.log('PASS airFortress: an isolated island trains strike aircraft instead of more ground troops');}
