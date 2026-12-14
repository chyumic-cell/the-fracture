'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation.js'),D=require('../src/data.js');
function arena(){const g=new Game({size:100,seed:1});g.entities=[];g.map.forEach(t=>{t.height=0;t.water=false;});g.players.forEach(p=>p.ai=false);g.rebuildNav();const type=D.factions.humans.buildings.find(b=>b.kind==='air').id;return {g,type};}
function step(g,u,n){for(let i=0;i<n;i++){g.time+=.1;g.tickUnit(u,.1);}}
let {g,type}=arena(),a=g.spawnBuilding(type,0,10,20,true),u=g.spawnUnit('humans_air_transport',0,30,20);u.refuelOrigin={x:10,y:20,id:a.id};assert.equal(u.flight,31.5);assert(g.refuelingCorridor(u,{x:36,y:30}));assert(!g.refuelingCorridor(u,{x:37,y:20}));assert(!g.refuelingCorridor(u,{x:20,y:32}));assert(g.refuelingCorridor(u,a));u.x=20;assert(!g.refuelingCorridor(u,{x:36,y:20}));u.x=30;
let b=g.spawnBuilding(type,0,31,20,true);b.hitAt=0;g.time=100;assert.equal(g.eligibleAirfields(u)[0].id,a.id);a.hitAt=99;assert.equal(g.eligibleAirfields(u)[0].id,b.id);assert(g.selectRefuelField(u,a.id).ok);a.hp=0;u.flight=0;step(g,u,1);assert.equal(u.refuelTarget,b.id);step(g,u,70);assert.equal(u.refuelOrigin.id,b.id);assert(u.flight>30);assert(!u.returning);
({g,type}=arena());a=g.spawnBuilding(type,0,10,20,true);u=g.spawnUnit('humans_air_transport',0,80,20);u.refuelOrigin={x:10,y:20,id:a.id};u.flight=.1;step(g,u,100);assert(u.hp>0&&u.returning,'zero fuel return survives');step(g,u,300);assert(!u.returning&&u.flight>0,'automatic refueling completes');
({g,type}=arena());g.spawnBuilding('humans_b0',0,10,20,true);u=g.spawnUnit('humans_air_transport',0,12,20);const passenger=g.spawnUnit(D.factions.humans.units[0].id,0,12,20);passenger.embarkedBy=u.id;u.refuelOrigin={x:10,y:20,id:999};u.flight=0;step(g,u,1);assert(u.hp<=0&&passenger.hp<=0,'no aviation field crashes all passengers despite headquarters');console.log('PASS geographic bounds, contraction, safety fallback, manual choice, destruction diversion, free return, refuel origin, no HQ, passenger crash');

// Every civilization and aircraft role uses the same reduced endurance.
for(const f of Object.values(D.factions)){
 const {g}=arena();g.players[0].faction=f.id;
 for(const d of f.units.filter(d=>d.air)){
  g.players[0].tech=[];const u=g.spawnUnit(d.id,0,20,20);assert.equal(u.flight,31.5,d.id);
  g.players[0].tech=[d.building+'_specialization'];const expected=D.research[d.building+'_specialization']?.kind==='endurance'?47.25:31.5;assert.equal(g.flightEndurance(u),expected);
  const upgraded=g.spawnUnit(d.id,0,20,20);assert.equal(upgraded.flight,expected);
 }
}
({g,type}=arena());a=g.spawnBuilding(type,0,10,20,true);u=g.spawnUnit('humans_air_transport',0,15,20);u.refuelOrigin={x:a.x,y:a.y,id:a.id};u.flight=40;u.enduranceVersion=1;step(g,u,1);assert(Math.abs(u.flight-19.9)<1e-8);step(g,u,1);assert(Math.abs(u.flight-19.8)<1e-8,'migration runs only once');
u.flight=.05;step(g,u,1);assert(u.returning,'expiration automatically returns');
console.log('PASS half endurance for all faction aircraft, specialization, old-save migration and automatic expiration');
