'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation');
function arena(teams=[0,1]){const g=new Game({size:48,seed:42,factions:teams.map(()=> 'humans'),teams});g.entities=[];g.players.forEach(p=>p.ai=false);g.map.forEach(t=>{t.water=false;t.height=0;});g.spawnBuilding('humans_b0',0,8,8,true);g.rebuildNav();g.time=10;return g;}
function audit(g){g.time+=2;g.tick(.1);}
{
 // Walls, traps, resource collectors and deep mines do not keep a civilization alive; any other building does.
 for(const type of ['humans_wall','humans_trap','humans_orewell','humans_deep_ore']){const g=arena();g.spawnBuilding(type,1,30,30,true);audit(g);assert.equal(g.winner,0,type+' alone cannot prevent defeat');}
 const g=arena(),tower=g.spawnBuilding('humans_b7',1,30,30,true);g.spawnBuilding('humans_wall',1,34,30,true);audit(g);assert.equal(g.winner,null,'a last tower keeps a civilization alive');g.damage(tower,1e6,{owner:0});audit(g);assert.equal(g.winner,0,'walls left behind do not');
}
{
 const g=arena(),site=g.spawnBuilding('humans_b0',1,30,30,false);site.pendingSite=true;audit(g);assert.equal(g.winner,0,'unstarted blueprint alone cannot prevent defeat');
}
{
 const g=arena(),foundation=g.spawnBuilding('humans_b0',1,30,30,false);foundation.progress=.1;audit(g);assert.equal(g.winner,null,'actual construction counts as a surviving building');
}
{
 const g=arena([0,1,1]),worker=g.spawnUnit('humans_u0',2,30,30);audit(g);assert(g.players[1].defeatedAt!=null);assert(g.players[2].defeatedAt==null);assert.equal(g.winner,null,'surviving allied worker keeps its team in play');g.damage(worker,1e6,{owner:0});audit(g);assert.equal(g.winner,0);
}
{
 const g=arena();for(const e of g.entities)e.hp=0;audit(g);assert.equal(g.winner,-1,'no surviving sides is a draw');
}
console.log('PASS last wall, construction versus blueprint, allied survivor and simultaneous elimination');
// Minefields alone cannot keep an eliminated faction or team alive.
for(const faction of Object.keys(require('../src/data').factions)){
 const g=arena();g.players[1].faction=faction;const mine=g.spawnBuilding(faction+'_trap',1,30,30,true);
 assert.equal(g.visible(0,mine),false);const restored=Game.restore(g.serialize());audit(g);audit(restored);
 for(const match of [g,restored]){assert.equal(match.winner,0,faction+' mine must not prevent victory');assert(match.players[1].defeatedAt!=null);assert.equal(match.scoreRows()[0].status,'Winner');assert.equal(match.scoreRows()[1].status,'Defeated');}
}
{
 const g=arena([0,1,1]);g.spawnBuilding('humans_trap',1,25,25,true);g.spawnBuilding('humans_trap',2,35,35,true);audit(g);assert.equal(g.winner,0,'mine-only allied opponents are eliminated together');
}
{
 const g=arena();g.spawnBuilding('humans_trap',1,30,30,true);const scout=g.spawnUnit('humans_u1',1,32,32);audit(g);assert.equal(g.winner,null,'a real surviving scout still prevents victory');g.damage(scout,1e6,{owner:0});audit(g);assert.equal(g.winner,0);
}
console.log('PASS mines of all twelve factions do not block victory, including restored saves and teams; living units still count');
