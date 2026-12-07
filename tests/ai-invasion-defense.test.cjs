'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),A=require('../src/ai'),C=require('../src/ai-combat');
function arena(){const g=new Game({size:90,seed:42,difficulty:'challenging',factions:['humans','humans']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players.forEach(p=>p.ai=false);g.players[0].home={x:20,y:20};g.spawnBuilding('humans_b0',0,20,20,true);g.spawnBuilding('humans_b0',1,75,75,true);g.time=600;return g;}
function chart(g){g.rebuildNav();g.updateVision();for(const p of g.players){p.visible.fill(1);p.explored.fill(1);p.knownNav.set(g.nav);p.knownTiles.set(g.map.map(t=>(t.water?128:0)|t.height));p.navigationRevision++;}g.pathCache?.clear();}
{
 const g=arena(),p=g.players[0],defenders=[];
 for(let i=0;i<20;i++)defenders.push(g.spawnUnit('humans_u2',0,i<4?24:10+(i%4),i<4?20+i*.3:42+Math.floor(i/4)));
 for(let i=0;i<25;i++)g.spawnUnit('humans_u2',1,32+(i%5)*.5,18+Math.floor(i/5)*.5);
 chart(g);C.defend(g,p,A.context(g,p));p.aiRaid={ids:defenders.slice(0,3).map(u=>u.id),target:g.entities.find(e=>e.owner===1&&e.kind==='unit').id,started:g.time};C.raid(g,p,A.context(g,p));assert.equal(p.aiRaid,null,'recalled raiders cannot override defense orders');assert.equal(p.defenseIds.length,20);assert.match(p.plan,/Concentrating/);assert(defenders.every(u=>u.order?.kind==='move'));
 const rally={x:defenders[0].order.x,y:defenders[0].order.y};for(const [i,u]of defenders.entries()){u.x=rally.x+(i%4)*.3;u.y=rally.y+Math.floor(i/4)*.3;u.order=null;u.aiOrderAt=0;}g.time+=5;chart(g);C.defend(g,p,A.context(g,p));assert(!/Concentrating/.test(p.plan),'rally ends when the defense has assembled');assert(defenders.some(u=>u.order?.kind==='attackMove'));console.log('PASS 25-soldier invasion recalls the army, gathers scattered defenders and then engages');
}
{
 const g=arena(),p=g.players[0];for(let x=40;x<=45;x++)for(let y=0;y<g.n;y++)g.tile(x,y).water=true;
 const local=[];for(let i=0;i<5;i++)local.push(g.spawnUnit('humans_u2',0,24,20+i*.3));for(let i=0;i<30;i++)g.spawnUnit('humans_u2',0,60+(i%5),20+Math.floor(i/5));for(let i=0;i<25;i++)g.spawnUnit('humans_u2',1,32+(i%5)*.5,18+Math.floor(i/5)*.5);
 chart(g);C.defend(g,p,A.context(g,p));assert(p.defenseIds.length>0);assert(p.defenseIds.every(id=>local.some(u=>u.id===id)),'stranded soldiers cannot inflate the landing defense');console.log('PASS island invasion response counts only troops that can physically join the defense');
}
{
 const g=arena(),p=g.players[0],hq=g.entities.find(e=>e.owner===0&&g.def(e)?.kind==='hq');
 for(let i=0;i<20;i++)g.spawnUnit('humans_u2',0,23+(i%4)*.6,16+Math.floor(i/4)*.7);
 g.spawnBuilding('humans_b7',0,25,15,true);g.spawnBuilding('humans_b7',0,25,25,true);
 const attackers=[];for(let i=0;i<25;i++)attackers.push(g.spawnUnit('humans_u2',1,37+(i%5)*.6,17+Math.floor(i/5)*.7));chart(g);
 g.order(attackers.map(u=>u.id),{kind:'attackMove',x:hq.x,y:hq.y});
 for(let i=0;i<1200&&hq.hp>0&&attackers.some(u=>u.hp>0);i++){g.tick(.15);if(i%4===0)C.step(g,p,A.context(g,p));}
 const survivors=attackers.filter(u=>u.hp>0).length;assert(hq.hp>0,'supported defense preserves its headquarters');assert(survivors<13,'a 25-soldier attack pays substantial losses against a prepared comparable defense');console.log(JSON.stringify({scenario:'25 attackers against 20 defenders and two towers with normal stats',attackersRemaining:survivors,hqHp:hq.hp}));
}
