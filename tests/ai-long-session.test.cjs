'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),D=require('../src/data'),E=require('../src/ai-economy');
// Individual recovery must work even while the rest of the town earns income.
for(const time of [100,7200,14400,86400]){
 const g=new Game({size:100,seed:42,factions:['humans','machines']});g.entities=[];g.time=time;
 const p=g.players[0],w=g.spawnUnit('humans_u0',0,20,20),b=g.spawnBuilding('humans_b1',0,25,25,false);
 w.order={kind:'build',target:b.id};const ctx={own:[w,b]};p.gathered=[0,0,0,0];
 for(let i=0;i<=10;i++){g.time=time+i*10;p.gathered[0]+=6;E.recover(g,p,ctx);}
 assert.notEqual(w.order?.kind,'build','stuck builder released despite other income at '+time);
 w.order={kind:'build',target:b.id};p.aiState.recovery.workers={};
 for(let i=0;i<=12;i++){g.time+=10;b.progress+=.01;E.recover(g,p,ctx);}
 assert.equal(w.order.kind,'build','productive stationary builder retained');
}
console.log('PASS local recovery at early, two-hour, four-hour and 24-hour clocks');
// Controlled endurance fixture: full simulation ticks with allied economies; victory
// disabled only because the fixture has no hostile players. No income/stat bonuses.
// This tests sustained decisions and renewable income, not combat or ladder balance.
const g=new Game({size:100,seed:42,factions:['humans','machines'],teams:[0,0],difficulty:'challenging'});
g.entities=[];g.map.forEach(t=>{t.water=false;t.height=0;});
for(const p of g.players){p.ai=true;p.aiDifficulty=p.id?'challenging':'relaxed';p.home={x:p.id?75:20,y:p.id?75:20};p.stock=[500,300,200,100];
 g.spawnBuilding(p.faction+'_b0',p.id,p.home.x,p.home.y,true);
 const mine=g.spawnBuilding(p.faction+'_deep_ore',p.id,p.home.x+7,p.home.y,true);
 p.tech.push(p.faction+'_economy',p.faction+'_advanced',p.faction+'_deep_extraction');
 const faction=D.factions[p.faction];if(faction.autonomousEconomy){for(const [i,type]of faction.startUnits.entries())g.spawnUnit(type,p.id,mine.x-2,mine.y-2+i*.4);}else for(let i=0;i<6;i++){const w=g.spawnUnit(faction.units.find(u=>u.worker).id,p.id,mine.x-2,mine.y-2+i*.4);g.order([w.id],{kind:'extract',target:mine.id});}
}
g.rebuildNav();g.updateVision();
const samples=[];let mark=600;
while(g.time<7800){g.winner=null;g.tick(.15);if(g.time>=mark){const sample={time:Math.round(g.time),players:g.players.map(p=>({difficulty:p.aiDifficulty,decisions:p.aiState?.metrics?.decisions||0,ore:p.gathered[0]}))};samples.push(sample);console.log(JSON.stringify(sample));mark+=600;}}
const before=samples.find(s=>s.time>=7200),after=samples.at(-1);
for(let i=0;i<g.players.length;i++){assert(after.players[i].decisions>before.players[i].decisions);assert(after.players[i].ore>before.players[i].ore+60);assert(g.players[i].stock.every(Number.isFinite));}
console.log('PASS 130 simulated minutes: both economies still decide and earn after two hours');
