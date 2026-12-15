'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),A=require('../src/ai'),E=require('../src/ai-economy');
function arena(){const g=new Game({size:100,seed:42,difficulty:'challenging',factions:['humans','machines']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players.forEach(p=>{p.ai=false;p.knowledge={};});g.players[0].home={x:12,y:12};g.time=8200;return g;}
function chart(g){g.rebuildNav();g.updateVision();for(const p of g.players){p.explored.fill(1);p.knownNav.set(g.nav);p.knownTiles.fill(0);}g.pathCache?.clear();}
{
 const g=arena(),p=g.players[0],u=g.spawnUnit('humans_u2',0,30,30),foe=g.spawnUnit('humans_u0',1,37,30);chart(g);const ctx=A.context(g,p);assert(ctx.enemy.some(e=>e.id===foe.id));A.competences.huntSweep(g,p,ctx,ctx.config);assert.equal(u.order?.kind,'attackMove');assert.equal(u.order.x,foe.x,'a lone soldier pursues a seen surviving worker');
 foe.x=85;foe.y=85;u.order=null;p.aiState={};g.updateVision();const hidden=A.context(g,p);assert(!hidden.enemy.some(e=>e.id===foe.id));A.competences.huntSweep(g,p,hidden,hidden.config);assert(u.order?.x!==foe.x||u.order?.y!==foe.y,'unseen survivor is not tracked');
 console.log('PASS lone survivors are pursued only from visible intelligence');
}
{
 const g=arena(),p=g.players[0],u=g.spawnUnit('humans_u2',0,30,30);chart(g);u.order={kind:'attackMove',x:80,y:80};p.aiState={frontierPatrols:[{x:80,y:80,key:'old',ids:[u.id],last:{x:30,y:30},progressAt:8000}],scoutVisited:{}};
 const ctx=A.context(g,p);A.competences.huntSweep(g,p,ctx,ctx.config);assert(u.order?.kind==='attackMove');assert(u.order.x!==80||u.order.y!==80,'expired patrol receives a fresh search destination');assert(p.aiState.scoutVisited.old>g.time);console.log('PASS stalled patrol releases its old movement and resumes searching');
}
{
 const g=arena(),p=g.players[0];p.stock=[1000,1000,1000,1000];const w=g.spawnUnit('humans_u0',0,70,70);g.spawnBuilding('machines_b0',1,90,90,true);chart(g);const before=p.stock[0];
 for(let i=0;i<20&&!g.entities.some(e=>e.owner===0&&e.kind==='building');i++){E.step(g,p,A.context(g,p));g.time+=3;}
 const hq=g.entities.find(e=>e.owner===0&&g.def(e)?.kind==='hq');assert(hq,'escaped worker orders a replacement headquarters');assert(Math.hypot(hq.x-w.x,hq.y-w.y)<20);assert.equal(p.stock[0],before-g.def(hq).cost[0]);assert(Math.hypot(p.home.x-w.x,p.home.y-w.y)<1);console.log('PASS escaped worker rebuilds near its new position using ordinary funds');
}
{
 const g=arena(),p=g.players[0],hq=g.spawnBuilding('humans_b0',0,12,12,true);p.stock=[50,0,0,0];g.options.startingResources=false;chart(g);E.step(g,p,A.context(g,p));assert.equal(hq.queue[0]?.type,'humans_u0');assert.equal(p.stock[0],0);E.step(g,p,A.context(g,p));assert.equal(hq.queue.length,1);console.log('PASS last-worker replacement takes priority without free resources or duplicate queues');
}
{
 const g=arena(),p=g.players[0];p.stock=[1000,1000,1000,1000];g.spawnUnit('humans_u0',0,50,50);chart(g);const real=g.path;let probes=0;g.path=function(){probes++;return [];};
 E.step(g,p,A.context(g,p));const scans=JSON.stringify(p.aiState.economy.buildScans);assert(probes<=3,'construction path probes are bounded: '+probes);assert(probes>0);probes=0;g.time+=3;E.step(g,p,A.context(g,p));assert(probes<=3);assert.notEqual(JSON.stringify(p.aiState.economy.buildScans),scans,'site search resumes rather than restarting');g.path=real;console.log('PASS failed construction searches have bounded path work and resume on later updates');
}


{
 const g=arena(),p=g.players[0],u=g.spawnUnit('humans_u2',0,30,30),foe=g.spawnUnit('humans_u0',1,37,30);chart(g);p.stock=[0,0,0,0];
 for(let i=0;i<800&&g.winner===null;i++){if(i%8===0)A.step(g,p);g.tick(.15);}
 assert.equal(g.winner,0,'full AI finishes the last seen worker with its lone soldier');assert(foe.hp<=0);console.log('PASS full AI loop wins by destroying the last surviving enemy unit');
}

{const g=arena(),p=g.players[0];p.faction='machines';p.stock=[0,0,0,0];const drone=g.spawnUnit('machines_u2',0,30,30),foe=g.spawnUnit('humans_u0',1,34,30);chart(g);const ctx=A.context(g,p);assert(ctx.military.includes(drone),'stranded armed constructor remains available for combat');A.competences.huntSweep(g,p,ctx,ctx.config);assert.equal(drone.order?.kind,'attackMove');assert.equal(drone.order.x,foe.x);p.stock=[500,500,500,500];const rebuilding=A.context(g,p);assert(rebuilding.workers.includes(drone),'funded recovery reserves the constructor again');console.log('PASS workerless Machine survivor attacks while recovery is unfunded and returns to construction when affordable');}

// Round 22: Reptilians train Mindjack Slaves at the Capture Pens. With the headquarters, the housing and every slave
// gone, the pens must still train one builder (beyond the housing, past the Ore held for a collector).
{const g=new Game({size:120,seed:5,factions:['reptilians','humans'],spectate:true});g.players.forEach(q=>{q.ai=true;q.aiDifficulty='challenging';});const p=g.players[0],D=require('../src/data.js');
 const hq=g.entities.find(e=>e.owner===0&&g.def(e)?.kind==='hq'),pen=g.spawnBuilding('reptilians_b4',0,hq.x+6,hq.y+4,true);
 for(const e of g.entities.filter(e=>e.owner===0&&(e.kind==='unit'||e===hq)))e.hp=0;g.entities=g.entities.filter(e=>e.hp>0);p.stock=[300,10,45,8];p.special=2;p.aiOreReserve=400;
 assert.equal(g.capacity(0),0);assert(g.queue(pen.id,'reptilians_u0').ok,'one builder may be trained with no housing');assert(!g.queue(pen.id,'reptilians_u0').ok,'only the one');
 pen.queue=[];p.stock=[300,10,45,8];for(let i=0;i<400;i++)g.tick(.15);
 assert(g.entities.some(e=>e.owner===0&&e.hp>0&&D.units[e.type]?.worker),'the AI replaces its last builder at the pens');console.log('PASS a side with only its Capture Pens trains a new builder');}

// Round 22: search points from a home on the map edge stay on the map and reach its far side.
{const g=new Game({size:400,seed:1,factions:['humans','primates','symbiotes','machines'],spectate:true}),p=g.players[2];p.home={x:382,y:206};p.explored=new Uint8Array(400*400);
 const l=A.likelyEnemyAreas(g,p);assert(l.length>=16);assert(!l.some(q=>q.x>393.5),'no point clamped onto the home edge');assert(l.some(q=>q.x<40),'the far edge is searched');assert(l.some(q=>Math.hypot(q.x-110,q.y-288)<30),'the south-west quarter is searched');console.log('PASS edge-home search ring covers the far side of the map');}

// Round 24: deep extraction is bought only with the deep mine's Ore left over.
{const g=new Game({size:100,seed:42,difficulty:'challenging',factions:['myth','humans']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));const p=g.players[0];p.ai=true;p.tech.push('myth_economy','myth_b8');
 const b=g.spawnBuilding('myth_b6',0,30,30,true);g.spawnBuilding('myth_b8',0,40,30,true);g.rebuildNav();p.stock=[310,500,500,100];const low=g.queue(b.id,'myth_deep_extraction','research');assert(!low.ok,'310 Ore leaves less than the 180-Ore deep mine');
 p.stock=[470,500,500,100];b.queue=[];const ok=g.queue(b.id,'myth_deep_extraction','research');assert(ok.ok!==false,'470 Ore pays for both: '+(ok.reason||''));console.log('PASS deep extraction waits until the deep mine is affordable too');}

// Round 24: a lone builder with nothing to bank its work (no collector, no collector's price) and an unchanging stock is beaten.
{const g=new Game({size:100,seed:42,difficulty:'challenging',factions:['symbiotes','humans']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));const p=g.players[0];
 const w=Object.values(require('../src/data.js').units).find(u=>u.faction==='symbiotes'&&u.worker);g.spawnUnit(w.id,0,30,30);p.stock=[28,0,3,1];g.time=1000;
 assert.equal(g.hopeless(0),false,'not yet: the stock may still change');g.time=1100;assert.equal(g.hopeless(0),true,'90 s with no way to bank anything');
 p.stock=[90,0,3,1];assert.equal(g.hopeless(0),false,'the price of a collector is a way back');console.log('PASS a lone builder with no way to bank its work is beaten');}

// Player game 2026-12-16: a beaten rival's last units are revealed even while another rival is still strong.
{const g=new Game({size:100,seed:42,difficulty:'challenging',factions:['wizards','humans','reptilians']});const D=require('../src/data.js');
 g.entities=g.entities.filter(e=>!(e.owner===2));const straggler=g.spawnUnit('reptilians_u2',2,80,80);g.players[2].stock=[534,21,229,97];g.players.forEach((p,i)=>{if(i)p.ai=true;});
 assert.equal(g.hopeless(2),true);assert.equal(g.hopeless(1),false,'the Humans still have their base');
 g.time=100;g.defectorCheck();g.time=135;g.defectorCheckAt=0;g.defectorCheck();assert((g.reveals||[]).some(r=>r.id===straggler.id),'the stranded Legionnaire is shown to the player');console.log('PASS a beaten rival\'s last unit is revealed while another rival is strong');}

// Player game 2026-12-16: an AI with a huge Ore pile and no Oil sells Ore at its market for Oil.
{const g=new Game({size:100,seed:42,difficulty:'challenging',factions:['humans','machines']});const p=g.players[0];p.ai=true;
 const hq=g.entities.find(e=>e.owner===0&&e.kind==='building');g.spawnBuilding('humans_market',0,hq.x+6,hq.y+6,true);p.stock=[20000,20,600,600];g.time=900;
 E.step(g,p,{});assert(p.stock[1]>20,'Oil bought with Ore: '+p.stock.map(Math.round));assert(p.stock[0]<20000);console.log('PASS a large Ore pile buys the missing Oil at the market');}

// Player game 2026-12-16: aircraft attack on their own when the ground army's route to the target fails.
{const C=require('../src/ai-combat.js'),g=arena(),p=g.players[0];p.ai=true;
 g.spawnBuilding('humans_b0',0,12,12,true);const foe=g.spawnBuilding('machines_b0',1,80,80,true);
 for(let i=0;i<8;i++)g.spawnUnit('humans_u2',0,20+i%4,20+Math.floor(i/4));const air=[];for(let i=0;i<8;i++)air.push(g.spawnUnit('humans_u10',0,24+i%4,24+Math.floor(i/4)));
 chart(g);foe.seenAt=g.time;p.knowledge[foe.id]={...foe,seenAt:g.time};const ctx=A.context(g,p);ctx.targets=[foe];p.attackAt=0;
 // As on the island map: the known-route check passes but the walking path stops at the shore.
 g.knownRoute=()=>true;const path0=g.path.bind(g);g.path=(u,q,...r)=>g.def(u).air?path0(u,q,...r):[{x:40,y:40}];
 C.chooseAttack(g,p,ctx);const ids=p.operation?.ids||[];assert(ids.length&&ids.every(id=>air.some(u=>u.id===id)),'only the gunships go: '+JSON.stringify(ids)+' plan '+p.plan);console.log('PASS aircraft attack alone when the ground army cannot reach');}

// Player game 2026-12-16: at the population cap with money to rebuild, the AI accepts a harder fight.
{const C=require('../src/ai-combat.js');const run=maxed=>{const g=arena(),p=g.players[0];p.ai=true;g.time=2000;
 g.spawnBuilding('humans_b0',0,12,12,true);const foe=g.spawnBuilding('machines_b0',1,60,60,true);for(let i=0;i<10;i++)g.spawnUnit('humans_u2',0,20+i%4,20+Math.floor(i/4));
 const guards=[];for(let i=0;i<1;i++)guards.push(g.spawnUnit('machines_u2',1,57+i%3,55+Math.floor(i/3)));chart(g);
 foe.seenAt=g.time;p.knowledge[foe.id]={...foe,seenAt:g.time};for(const e of guards)p.knowledge[e.id]={...e,seenAt:g.time};
 const ctx=A.context(g,p);ctx.targets=[foe];ctx.knownEnemies=[...guards.map(e=>({...e,seenAt:g.time})),foe];p.attackAt=0;
 p.stock=[maxed?5000:500,500,500,500];g.capacity=()=>200;g.population=()=>maxed?198:120;
 C.chooseAttack(g,p,ctx);return{go:!!p.operation};};
 const a=run(false),b=run(true);assert(!a.go,'below the cap the AI waits for better odds (about 0.76 to 1)');assert(b.go,'at the cap it attacks at about 0.76 to 1');console.log('PASS at the population cap the AI accepts a harder fight');}

// Doomsday plan (the player's idea, 16 December 2026): the last builders of a falling home escape to the far corner
// of the map and start again; on foot where the ground connects, by ship across water.
{const L=require('../src/ai-logistics'),D=require('../src/data.js'),E2=require('../src/ai-economy');
 const scenario=water=>{const g=new Game({size:120,seed:42,difficulty:'challenging',factions:['humans','machines']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));
  if(water)for(let y=0;y<120;y++)for(let x=0;x<120;x++)if(Math.hypot(x-25,y-25)>20&&Math.hypot(x-100,y-100)>16)g.tile(x,y).water=true;
  g.players.forEach(p=>{p.ai=false;p.knowledge={};});const p=g.players[0];p.home={x:25,y:25};g.time=1200;
  const hq=g.spawnBuilding('humans_b0',0,25,25,true);hq.hp=hq.maxHp*.3;const crew=[0,1,2].map(i=>g.spawnUnit('humans_u0',0,30+i,34));
  if(water){g.spawnBuilding('humans_dock',0,25,6,true);g.spawnUnit('humans_transport_ship',0,25,3);}
  const foes=[0,1,2,3,4,5].map(i=>g.spawnUnit('machines_u2',1,22+i,21));g.spawnBuilding('machines_b0',1,water?40:60,water?6:60,true);
  g.rebuildNav();g.updateVision();for(const q of g.players){q.explored.fill(1);q.knownNav.set(g.nav);q.knownTiles.fill(0);for(let i=0;i<120*120;i++)if(g.map[i].water)q.knownTiles[i]=128;}g.pathCache?.clear();
  for(const e of g.entities)if(e.owner===1)p.knowledge[e.id]={...e,seenAt:g.time};p.stock=[400,100,100,20];const phases=new Set();
  for(let k=0;k<4000;k++){for(const e of foes)e.order=null;g.tick(.15);if(k%7===0){hq.hp=Math.min(hq.hp,hq.maxHp*.3);L.doomsday(g,p,A.context(g,p),D,E2);if(p.aiState?.doomsday)phases.add(p.aiState.doomsday.phase);}
   if(g.entities.some(e=>e.owner===0&&e.kind==='building'&&D.buildings[e.type].kind==='hq'&&e.progress>=1&&Math.hypot(e.x-25,e.y-25)>60))break;}
  const town=g.entities.find(e=>e.owner===0&&e.kind==='building'&&D.buildings[e.type].kind==='hq'&&Math.hypot(e.x-25,e.y-25)>60);return{town,phases:[...phases],home:p.home};};
 const land=scenario(false);assert(land.town&&land.town.progress>=1,'a new headquarters far away on land: '+JSON.stringify(land.phases));assert(land.phases.includes('walk'));assert(Math.hypot(land.town.x-60,land.town.y-60)>40,'far from the enemy');
 console.log('PASS doomsday plan: the last builders walk to the far corner and found a new headquarters');
 const sea=scenario(true);assert(sea.town&&sea.town.progress>=1,'a new headquarters across the water: '+JSON.stringify(sea.phases));assert(sea.phases.includes('sail'));assert.equal(Math.round(sea.home.x),Math.round(sea.town.x));
 console.log('PASS doomsday plan: the last builders sail to the farthest island and found a new headquarters');}

// Doomsday plan on old ground: with no money for a headquarters, the builders put a new collector on the faded ghost of a
// spent deposit far away, and the economy then deepens it into a deep mine.
{const L=require('../src/ai-logistics'),D=require('../src/data.js'),E2=require('../src/ai-economy');
 const g=new Game({size:120,seed:42,difficulty:'challenging',factions:['humans','machines']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));
 g.players.forEach(p=>{p.ai=false;p.knowledge={};});const p=g.players[0];p.home={x:25,y:25};g.time=1200;p.tech.push('humans_economy','humans_deep_extraction');
 const hq=g.spawnBuilding('humans_b0',0,25,25,true);hq.hp=hq.maxHp*.3;[0,1,2].forEach(i=>g.spawnUnit('humans_u0',0,30+i,34));
 const foes=[0,1,2,3,4,5].map(i=>g.spawnUnit('machines_u2',1,22+i,21));g.spawnBuilding('machines_b0',1,60,60,true);
 const ghost=g.add({kind:'resource',resource:0,x:104.5,y:12.5,hp:1,amount:0,maxAmount:1200,size:1});
 g.rebuildNav();g.updateVision();for(const q of g.players){q.explored.fill(1);q.knownNav.set(g.nav);q.knownTiles.fill(0);}g.pathCache?.clear();
 for(const e of g.entities)if(e.owner===1||e.kind==='resource')p.knowledge[e.id]={...e,seenAt:g.time};p.stock=[120,40,40,0];
 let site=null;for(let k=0;k<4000&&!site;k++){for(const e of foes)e.order=null;g.tick(.15);if(k%7===0){hq.hp=Math.min(hq.hp,hq.maxHp*.3);L.doomsday(g,p,A.context(g,p),D,E2);}site=g.entities.find(e=>e.owner===0&&e.kind==='building'&&D.buildings[e.type].kind==='extractor'&&e.progress>=1);}
 assert(site&&Math.max(Math.abs(site.x-ghost.x),Math.abs(site.y-ghost.y))<1.05,'a new collector on the spent deposit');
 for(const e of [hq,...foes])e.hp=0;g.entities=g.entities.filter(e=>e.hp>0);p.ai=true;p.stock=[600,200,200,50];for(let i=0;i<40&&!site.queue.length&&!site.extension;i++){g.tick(.15);E2.step(g,p,A.context(g,p));}
 assert(site.queue.some(q=>/deepen/.test(q.type))||site.extension,'the economy deepens it');console.log('PASS doomsday plan: a new collector on a spent deposit far away, then deepened');}
