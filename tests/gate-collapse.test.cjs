'use strict';
// A gate is one structure over three wall cells: destroying any of them brings down the whole gate.
const assert=require('node:assert/strict'),{Game}=require('../src/simulation.js');
const g=new Game({size:48,seed:4,factions:['humans','insects']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});g.map.forEach(t=>{t.water=false;t.height=0;});
const cells=[20,21,22].map(x=>g.spawnBuilding('humans_wall',0,x+.5,30.5,true));g.rebuildNav();const r=g.convertWallToGate(cells[1].id,0);assert(r.ok!==false,'gate built: '+(r.reason||''));
assert(cells.every(c=>c.gateId===cells[1].id),'three cells form the gate');g.damage(cells[0],99999,{owner:1});
assert(cells.every(c=>c.hp<=0),'the whole gate is destroyed');console.log('PASS destroying one gate cell brings down the whole gate');
