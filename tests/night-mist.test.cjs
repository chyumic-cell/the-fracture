'use strict';
// Night Kingdom buildings stand in mist: enemies see them only up close, with a scanning detector, or right after
// the building attacks. Their own player always sees them; other civilizations' buildings are unaffected.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
const g=new Game({size:64,seed:5,factions:['night','humans']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});
const hq=g.entities.find(e=>e.owner===0&&g.def(e).kind==='hq');g.entities=g.entities.filter(e=>!(e.owner===1&&Math.hypot(e.x-hq.x,e.y-hq.y)<20));
assert(g.visible(0,hq),'the Night player sees its own buildings');assert(!g.visible(1,hq),'hidden in mist from afar');
const scout=g.spawnUnit(D.factions.humans.units.find(u=>u.name==='Rifleman').id,1,hq.x+4,hq.y);g.time+=.01;assert(g.visible(1,hq),'seen up close');
scout.x=hq.x+20;g.time+=.01;assert(!g.visible(1,hq),'hidden again when the enemy leaves');hq.revealedUntil=g.time+3;assert(g.visible(1,hq),'revealed right after attacking');
const h=new Game({size:64,seed:5,factions:['humans','night']});h.players.forEach(p=>{p.explored.fill(1);p.visible.fill(1);});const hh=h.entities.find(e=>e.owner===0&&h.def(e).kind==='hq');assert(h.visible(1,hh),'other civilizations are not hidden');
console.log('PASS Night Kingdom buildings stand in mist');
