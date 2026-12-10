'use strict';
// Building sites: gentle slopes (one height step, the rise of a ramp) can be built on; only a cliff inside
// the site (two or more steps) refuses it.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
const g=new Game({size:48,seed:4,factions:['infernal','humans']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});
g.entities=g.entities.filter(e=>e.kind!=='unit'&&!(e.kind==='building'&&Math.hypot(e.x-24,e.y-24)<10)&&e.kind!=='tree'&&e.kind!=='resource');
g.map.forEach(t=>{t.water=false;t.height=1;});const id='infernal_b1';const ok=v=>v===true||v===null||v===undefined||v==='';
for(let x=24;x<48;x++)for(let y=0;y<48;y++)g.tile(x,y).height=2;g.rebuildNav();
assert(ok(g.placement(id,0,24,20,false)),'one step under the site is buildable: '+g.placement(id,0,24,20,false));
for(let x=24;x<48;x++)for(let y=0;y<48;y++)g.tile(x,y).height=3;g.rebuildNav();
assert.match(String(g.placement(id,0,24,20,false)),/cliff/i,'a cliff inside the site refuses it');
console.log('PASS slopes build, cliffs refuse');
