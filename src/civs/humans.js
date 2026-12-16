'use strict';
// Humans: combined arms. Add-ons, siege mode, field repair, stimulants and recon sweeps.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const D=()=>root.FD,at=(g,u,name)=>D().buildings[g.def(u).building]?.name===name;
const vehicle=(g,u)=>at(g,u,'Vehicle Factory'),infantry=(g,u)=>at(g,u,'Barracks'),mechanical=(g,u)=>{const d=g.def(u);return u.kind==='unit'&&!d.biological&&!d.worker;};
M.register('humans',{
 identity:'Combined arms: production add-ons, artillery siege mode, Engineers repairing machines in the field, Medic stimulants and Recon Sweeps.',
 data(h){
  h.ability('Rifleman','stimpack','Stim Pack','+35% attack speed and +20% movement for 6 seconds. 40 s recharge.');
  h.ability('Self-Propelled Artillery','siege','Siege Mode','Toggle. Deployed artillery fires at 1.6x range and cannot move; deploying or packing up takes 3 seconds. A move order packs it up.');
  h.ability('Commando','cloak','Cloak','Invisible to enemies without a nearby detector for 15 seconds; the first shot from cloak deals triple damage. 40 s recharge.');
  h.ability('Medic','stim','Stim Field','Infantry within 4 tiles gain +30% attack speed and +15% movement for 6 seconds. 50 s recharge.');
  h.traits('Medic','Treats infantry within 3 tiles continuously (2 health per second each).');
  h.traits('Engineer','Field repair: restores vehicles, aircraft and ships within 2 tiles by 4 health per second, as well as buildings.');
  h.power('Command Center','sweep','Recon Sweep','Reveals a 12-tile area anywhere on the map for 8 seconds. Costs 25 Aetherite; 60 s recharge.');
  h.purpose('Engineering Depot','Industrial loading and the vehicle repair yard: vehicles within 10 tiles regenerate 3 health per second. Researches Modular Extraction.');
  h.trait('humans_weapons1','Suppressive Fire','Barracks rifles and gunners slow the targets they hit by 30% for 2 seconds.');
  h.trait('humans_armor1','Trench Doctrine','Barracks infantry holding position or standing idle take 35% less damage.');
  h.trait('humans_weapons2','Reactive Armor','Each Vehicle Factory unit ignores one hit every 10 seconds.');
  h.trait('humans_armor2','Field Workshops','Vehicles regenerate 2 health per second after 8 seconds out of combat.');
  h.trait('humans_weapons3','Laser Designation','Aircraft hits mark targets: they take 15% more damage from every source for 5 seconds.');
  h.trait('humans_armor3','Ejection Seats','Destroyed aircraft refund 40% of their cost.');
 },
 afterHit(g,u,t,v,info,H){const d=g.def(u);
  if(H.has(g,u.owner,'humans_weapons1')&&infantry(g,u)&&['rifle','heavy'].includes(d.role)&&t.kind==='unit'){H.slow(g,t,.3,2);H.float(g,t,'Suppressed','#e3c48f',{gap:3});}
  if(H.has(g,u.owner,'humans_weapons3')&&d.air)H.mark(g,t,.15,5);},
 incoming(g,e,v,src,info,H){
  if(e.kind!=='unit')return v;
  if(H.has(g,e.owner,'humans_armor1')&&infantry(g,e)&&(!e.order||e.order.kind==='hold'))v*=.65;
  if(H.has(g,e.owner,'humans_weapons2')&&vehicle(g,e)){const f=H.fx(e);if(!(f.reactiveAt>g.time)){f.reactiveAt=g.time+10;H.float(g,e,'Reactive Armor','#ffd479',{force:true});g.effects.push({kind:'impact',x:e.x,y:e.y,owner:e.owner,time:.3,max:.3});return 0;}}
  return v;},
 onDeath(g,e,source,H){const d=g.def(e);if(e.kind==='unit'&&d.air&&H.has(g,e.owner,'humans_armor3')){const p=g.players[e.owner];d.cost.forEach((c,i)=>p.stock[i]+=Math.round(c*.4));H.float(g,e,'Ejected: 40% refunded','#ffd479',{force:true});}},
 tick(g,p,dt,H){
  for(const u of g.entitiesByKind('unit')){if(u.owner!==p.id||u.hp<=0||u.embarkedBy)continue;const d=g.def(u);
   if(d.worker){for(const t of H.allies(g,u,2,v=>mechanical(g,v)&&v.hp<v.maxHp)){H.heal(g,t,4*dt);H.float(g,t,'Field repair','#a6e3b0',{gap:3});}}
   else if(d.heal){for(const t of H.allies(g,u,3,v=>H.biological(v)&&v.hp<v.maxHp))H.heal(g,t,2*dt);}
   if(vehicle(g,u)&&u.hp<u.maxHp){if(H.ownBuildingNear(g,p.id,u,10,['humans_b3']))H.heal(g,u,3*dt);if(H.has(g,p.id,'humans_armor2')&&g.time-(u.hitAt??-99)>8)H.heal(g,u,2*dt);}
  }},
 abilities:{
  stimpack:{target:'none',cooldown:40,use(g,u,t,H){const f=H.fx(u);f.hasteUntil=g.time+6;f.haste=.35;f.moveHaste=.2;},ai(g,u,H){return H.enemies(g,u,(g.def(u).range||5)+1.5,e=>e.kind==='unit').length>0;}},
  siege:{target:'toggle',use(g,u,t,H){const f=H.fx(u);f.deployed=!f.deployed;f.deployRange=1.6;f.deployingUntil=g.time+3;},
   ai(g,u,H){const f=u.fx||{},r=g.def(u).range;if(f.deployingUntil>g.time)return false;const far=H.enemies(g,u,r*1.6).length,close=H.enemies(g,u,2.5).length;
    if(!f.deployed)return far>0&&!close&&(!u.order||['attack','hold','attackMove'].includes(u.order.kind));return !H.enemies(g,u,r*1.8).length||close>1;}},
  cloak:{target:'none',cooldown:40,use(g,u,t,H){const f=H.fx(u);f.cloakUntil=g.time+15;f.ambush=3;},ai(g,u,H){return H.enemies(g,u,10).length>0&&!(u.fx?.cloakUntil>g.time);}},
  stim:{target:'none',cooldown:50,use(g,u,t,H){const near=H.allies(g,u,4,v=>H.biological(v)&&!g.def(v).worker);if(!near.length)return false;for(const v of near){const f=H.fx(v);f.hasteUntil=g.time+6;f.haste=.3;f.moveHaste=.15;}},
   ai(g,u,H){return H.enemies(g,u,7).length>=2&&H.allies(g,u,4,v=>H.biological(v)&&v.hp>v.maxHp*.5).length>=3;}}
 },
 powers:{
  sweep:{target:'point',anywhere:true,cost:[0,0,25,0],cooldown:60,use(g,b,pt){g.civReveal(b.owner,pt,12,8);},
   ai(g,b,H){const p=g.players[b.owner];if(Object.values(p.knowledge||{}).some(e=>e.kind==='building'&&g.hostile(p.id,e.owner)&&e.hp>0))return null;const A=root.FractureAI||(typeof require!=='undefined'?require('../ai.js'):null);return A?.likelyEnemyAreas?.(g,p)[0]||null;}}
 }
});
})(globalThis);
