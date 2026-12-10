'use strict';
// Path work is budgeted per player: a large AI army using its whole budget must not stop another player's
// units from getting a route (regression: a 4-player colossal save where the player's units ignored orders).
const assert=require('node:assert/strict'),{Game}=require('../src/simulation.js');
const g=new Game({size:64,seed:6,factions:['machines','insects']});g.players[0].ai=false;g.players[1].ai=true;g.players.forEach(p=>{p.explored.fill(1);p.visible.fill(1);});
const u=g.entities.find(e=>e.owner===0&&e.kind==='unit');g.pathWorkAt=g.time;g.pathWorkBy={1:999999};g.pathWork=999999;
assert(!g.pathBudgetSpent(0),'the AI spending its budget leaves the player\'s budget untouched');assert(g.pathBudgetSpent(1),'the AI is capped');
const x0=u.x;g.order([u.id],{kind:'move',x:u.x+5,y:u.y});g.pathWorkBy={1:999999};g.pathWorkAt=g.time;g.go(u,{x:u.x+5,y:u.y},.1);assert(u.path.length>0||u.x!==x0,'the player\'s unit still gets a path');
console.log('PASS per-player path budget');
