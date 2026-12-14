// An Ore-starved AI with surplus Oil, Aetherite and Rift Crystals must build a market and sell the
// surplus for Ore. It used to wait for 300 banked Ore before building one, which never happened.
const assert=require('node:assert/strict'),{Game}=require('../src/simulation.js');require('../src/ai.js');
const g=new Game({size:100,seed:7,difficulty:'standard',factions:['night','humans']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));
const p=g.players[0];p.ai=true;p.home={x:30,y:30};g.players[1].ai=false;p.stock=[60,2000,900,400];g.time=400;
for(const [x,y] of [[38,30],[38,33],[22,36]])g.add({kind:'resource',resource:0,x,y,hp:1,amount:3000,maxAmount:3000,size:.85});
g.spawnBuilding('night_b0',0,30,30,true);g.spawnBuilding('night_orewell',0,38,30,true);g.spawnBuilding('night_orewell',0,38,33,true);
g.spawnBuilding('night_b1',0,25,25,true);g.spawnBuilding('night_b3',0,24,34,true);
for(let k=0;k<8;k++)g.spawnUnit('night_u0',0,32+k%3,28+(k/3|0));
g.spawnUnit('humans_u0',1,90,90);g.spawnBuilding('humans_b0',1,88,88,true);
g.rebuildNav();g.updateVision();for(const q of g.players){q.explored.fill(1);q.knownNav.set(g.nav);q.knownTiles.fill(0);}g.pathCache?.clear();
let marketAt=null;for(let i=0;i<3000;i++){g.tick(.1);if(marketAt===null&&g.entities.some(e=>e.owner===0&&e.type==='night_market'&&e.progress>=1))marketAt=g.time-400;}
assert.ok(marketAt!==null&&marketAt<240,`market built within four minutes (got ${marketAt})`);
assert.ok(p.stock[1]<2000-200,`surplus Oil is sold for Ore (Oil now ${Math.round(p.stock[1])})`);
console.log('ai-ore-market: PASS (market after',Math.round(marketAt),'s; Oil',Math.round(p.stock[1]),')');
