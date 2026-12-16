'use strict';
// Primates: warbands. Veterancy, spoils from every kill, muster under threat, war roars and taunts.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const rank=u=>u.kills>=9?3:u.kills>=5?2:u.kills>=2?1:0;
M.register('primates',{
 identity:'Warbands: units gain ranks from kills, every kill pays Ore, war camps muster faster when enemies come near.',
 data(h){
  h.f.buildings=h.f.buildings.filter(b=>b.kind!=='house');// tribe size grows with war halls and Renown: no houses
  for(const n of ['Club Warrior','Spear Warrior']){const u=h.unit(n);u.builder=true;u.traitText=[...(u.traitText||[]),'Warband builders: can construct and repair buildings like a worker, though they cannot gather.'];}
  h.ability('Club Warrior','warcry','War Cry','The Club Warrior and primates within 4 tiles deal 25% more damage for 6 seconds. 25 s recharge.');
  {const u=h.unit('Club Warrior');u.hp=Math.round(u.hp*1.15);u.cost=u.cost.map(v=>Math.round(v*1.1));}
  h.traits('Gatherer','Veterancy: warriors gain a rank at 2, 5 and 9 kills; each rank adds 10% damage and 10% health.','Spoils of the hunt: every kill by a primate pays 3 Ore, or 10 Ore for a building.');
  h.purpose('Gathering Yard','War camp: units within 8 tiles regenerate 1.5 health per second, and a worker killed within 12 tiles has its cargo saved to your stores. Trains Runners.');
  h.move('Runner','Gathering Yard');
  h.purpose('War Circle','Muster: trains 30% faster while an enemy unit is within 20 tiles.');
  h.purpose('Hunting Grounds','Muster: trains 30% faster while an enemy unit is within 20 tiles.');
  h.ability('Silverback Champion','roar','War Roar','Primates within 6 tiles deal 25% more damage for 8 seconds. 35 s recharge.');
  h.ability('Shieldback','taunt','Taunt','Enemies within 5 tiles are forced to attack the Shieldback for 4 seconds. 20 s recharge.');
  h.traits('Great Stone Thrower','Boulders stun what they hit for 1 second.');
  h.trait('primates_weapons1','Bone-Breaker Blows','Melee hits have a 12% chance to stun for 1 second.');
  h.trait('primates_armor1','Battle Rage','Melee warriors attack 30% faster below half health.');
  h.trait('primates_weapons2','Barbed Javelins','Ranged hits bleed for 2 damage per second for 4 seconds and slow by 15%.');
  h.trait('primates_armor2','Hunter\'s Evasion','Hunting Grounds units dodge 20% of ranged attacks.');
  h.trait('primates_weapons3','Boulder Shatter','Siege impacts also hit enemies within 1.5 tiles for 40% damage.');
  h.trait('primates_armor3','Crew Repair','Siege engines regenerate 1.5 health per second.');
 },
 outgoing(g,u,t,info,H){return (1+.1*rank(u))*(u.fx?.roarUntil>g.time?1.25:1);},
 afterHit(g,u,t,v,info,H){const d=g.def(u);
  if(t.kind==='unit'&&H.has(g,u.owner,'primates_weapons1')&&info.melee&&Math.random()<.12){H.stun(g,t,1);H.float(g,t,'Stunned','#ffd479',{gap:1.5});}
  if(t.kind==='unit'&&H.has(g,u.owner,'primates_weapons2')&&info.ranged&&d.role!=='siege'&&d.role!=='giant'){H.dot(g,t,'bleed',2,4,u.owner);H.slow(g,t,.15,4);}
  if(d.name==='Great Stone Thrower'&&t.kind==='unit'){H.stun(g,t,1);H.float(g,t,'Stunned','#ffd479',{gap:1.5});}
  if(H.has(g,u.owner,'primates_weapons3')&&['siege','giant'].includes(d.role))for(const e of H.enemies(g,t,1.5,e=>e!==t))H.hurt(g,e,v*.4,u.owner);},
 incoming(g,e,v,src,info,H){if(H.has(g,e.owner,'primates_armor2')&&info.ranged&&g.def(e).building==='primates_b4'&&Math.random()<.2)return 0;return v;},
 attackSpeed(g,u,H){return H.has(g,u.owner,'primates_armor1')&&(g.def(u).range||0)<2&&u.hp<u.maxHp*.5?1.3:1;},
 onKill(g,u,victim,H){const p=g.players[u.owner],spoils=victim.kind==='building'?10:Math.max(1,Math.round(3/(g.def(victim).brood||1)));p.stock[0]+=spoils;const before=u.rankHeld||0,now=rank(u);H.float(g,u,'Spoils +'+spoils+' Ore','#e3c48f',{gap:1.5});H.favor(g,p,1,u);if(now>before){H.float(g,u,'Rank '+['','I','II','III'][now]+': +'+now*10+'% damage and health','#ffd479',{force:true,big:true});u.rankHeld=now;H.favor(g,p,3,u);u.maxHp=Math.round(u.maxHp*1.1);u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.1);g.effects.push({kind:'heal',x:u.x,y:u.y,owner:u.owner,time:1,max:1});}},
 productionMul(g,b,H){const muster=['primates_b3','primates_b4'].includes(b.type)&&H.enemies(g,b,20,e=>e.kind==='unit').length>0;if(muster)H.float(g,b,'Muster: training +30%','#e3c48f',{gap:8});return muster?1.3:1;},
 onDeath(g,e,source,H){if(e.kind==='unit'&&g.def(e).worker&&e.carry>0&&H.ownBuildingNear(g,e.owner,e,12,['primates_b2'])){g.players[e.owner].stock[e.carryType||0]+=e.carry;H.float(g,e,'Cargo saved','#e3c48f',{force:true});}},
 tick(g,p,dt,H){for(const u of g.entitiesByKind('unit')){if(u.owner!==p.id||u.hp<=0||u.hp>=u.maxHp||u.embarkedBy)continue;
  if(H.ownBuildingNear(g,p.id,u,8,['primates_b2']))H.heal(g,u,1.5*dt);if(H.has(g,p.id,'primates_armor3')&&['siege','giant'].includes(g.def(u).role))H.heal(g,u,1.5*dt);}},
 abilities:{
  warcry:{target:'none',cooldown:25,use(g,u,t,H){for(const v of [u,...H.allies(g,u,4,v=>v.owner===u.owner)]){H.fx(v).roarUntil=Math.max(H.fx(v).roarUntil||0,g.time+6);}H.ring(g,u,4,'#e3c48f',u.owner);},ai(g,u,H){return H.enemies(g,u,4,e=>e.kind==='unit').length>=1&&H.allies(g,u,4,v=>v.owner===u.owner).length>=2;}},
  roar:{target:'none',cooldown:35,use(g,u,t,H){for(const v of [u,...H.allies(g,u,6,v=>v.owner===u.owner)])H.fx(v).roarUntil=g.time+8;g.effects.push({kind:'explosion',x:u.x,y:u.y,owner:u.owner,time:.5,max:.5});},ai(g,u,H){return H.enemies(g,u,7).length>=2&&H.allies(g,u,6).length>=3;}},
  taunt:{target:'none',cooldown:20,use(g,u,t,H){const near=H.enemies(g,u,5,e=>e.kind==='unit'&&!g.def(e).worker);if(!near.length)return false;for(const e of near){e.order={kind:'attack',target:u.id};H.fx(e).tauntUntil=g.time+4;}},ai(g,u,H){return u.hp>u.maxHp*.5&&H.enemies(g,u,5,e=>e.kind==='unit').length>=2;}}
 }
});
})(globalThis);
