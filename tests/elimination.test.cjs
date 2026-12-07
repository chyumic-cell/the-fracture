'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation');
function arena(teams=[0,1]){const g=new Game({size:48,seed:42,factions:teams.map(()=> 'humans'),teams});g.entities=[];g.players.forEach(p=>p.ai=false);g.map.forEach(t=>{t.water=false;t.height=0;});g.spawnBuilding('humans_b0',0,8,8,true);g.rebuildNav();g.time=10;return g;}
function audit(g){g.time+=2;g.tick(.1);}
{
 const g=arena(),wall=g.spawnBuilding('humans_wall',1,30,30,true);audit(g);assert.equal(g.winner,null,'even a last wall keeps a civilization alive');g.damage(wall,1e6,{owner:0});audit(g);assert.equal(g.winner,0);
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
