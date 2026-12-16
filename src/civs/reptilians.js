'use strict';
// Reptilians: the Dominion. Captive labor, mind domination, venom, devouring beasts and shield walls.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const from=(g,u,...ids)=>ids.includes(g.def(u).building);
M.register('reptilians',{
 identity:'The Dominion: kills bring Captives, Captives labor for Ore, Subjugators take enemy soldiers as their own, and legion weapons carry venom; every Reptilian structure is armed.',
 data(h){
  h.f.resourceWorkers=4;h.f.mineWorkers=8;
  const slave=h.unit('Laborer');Object.assign(slave,{name:'Mindjack Slave',building:'reptilians_b4',requires:[],cost:slave.cost.map(v=>v*.5),hp:slave.hp*.5,pop:slave.pop/3,special:1,gatherRate:.85,constructionRate:.85,speed:+(slave.speed*.88).toFixed(2)});// dragging a ball and chain: 12% slower than a free Laborer
  slave.traitText=['Captive labor: trained only in Capture Pens for 1 Captive and 25 Ore. Works at 85% efficiency; one-third population.'];
  // Eight captive laborers (6.8 workers of output): still the largest start, but no longer double everyone else's.
  h.f.startUnits=Array(8).fill(slave.id);

  // The Dominion fortifies everything it holds: every structure carries venom spitters (towers keep their own weapons).
  for(const b of h.f.buildings)if(!['defense','hq','wall','trap','deepMine'].includes(b.kind)&&!b.armed){b.armed=true;b.damage=b.damage||7;b.range=b.range||6;b.cooldown=b.cooldown||1.7;}
  h.ability('Legionnaire','capture','Take Captive','Drags down a biological enemy unit below 35% health within 1.6 tiles: it is removed from battle and becomes a Captive. 18 s recharge.');
  {const u=h.unit('Legionnaire');u.hp=Math.round(u.hp*1.1);}
  h.purpose('Watch Spire','Guarded labor and slave pits: while you own a Watch Spire, every Captive you hold works, producing 1 Ore every 6 seconds (up to 10 Captives).');
  h.ability('Subjugator','dominate','Dominate','Takes permanent control of an enemy biological, non-elite unit within 6 tiles. 45 s recharge.');
  h.ability('War-Beast','devour','Devour','Kills a biological enemy below 25% health outright, heals 40% and yields a Captive. 20 s recharge.');
  h.ability('Imperial Guard','shieldwall','Shield Wall','Toggle. Takes 60% less ranged damage but moves 40% slower.',{});
  h.trait('reptilians_weapons1','Legion Venomcraft','Legion Barracks weapons poison: 2 damage per second for 4 seconds, stacking three times.');
  h.trait('reptilians_armor1','Legion Scale Shields','Legion Barracks units take 20% less ranged damage.');
  h.trait('reptilians_weapons2','Predatory Conditioning','Beasts and thralls heal 20% of the damage they deal.');
  h.trait('reptilians_armor2','Beast Hide Grafting','Beasts regenerate 2 health per second.');
  h.trait('reptilians_weapons3','Imperial Fire Control','War Foundry and Sky Aerie units deal 35% more damage to buildings.');
  h.trait('reptilians_armor3','Foundry Plating','No single hit can take more than 20% of a War Foundry unit\'s health.');
 },
 afterHit(g,u,t,v,info,H){
  if(H.has(g,u.owner,'reptilians_weapons1')&&from(g,u,'reptilians_b2')&&t.kind==='unit'){H.dot(g,t,'venom',2,4,u.owner,3);H.float(g,t,'Venom','#9fd46a',{gap:2.5});}
  if(H.has(g,u.owner,'reptilians_weapons2')&&from(g,u,'reptilians_b4','reptilians_b5'))H.heal(g,u,v*.2);},
 outgoing(g,u,t,info,H){return H.has(g,u.owner,'reptilians_weapons3')&&t.kind==='building'&&from(g,u,'reptilians_b6','reptilians_b7')?1.35:1;},
 incoming(g,e,v,src,info,H){if(e.kind!=='unit')return v;
  if(e.fx?.shieldWall&&info.ranged)v*=.4;
  if(H.has(g,e.owner,'reptilians_armor1')&&info.ranged&&from(g,e,'reptilians_b2'))v*=.8;
  if(H.has(g,e.owner,'reptilians_armor3')&&from(g,e,'reptilians_b6'))v=Math.min(v,e.maxHp*.2+H.armorOf(g,e));
  return v;},
 speedMul(g,u){return u.fx?.shieldWall?.6:1;},
 tick(g,p,dt,H){
  if(g.entitiesByKind('building').some(b=>b.owner===p.id&&b.type==='reptilians_b9'&&b.hp>0&&b.progress>=1)){p.captiveLabor=(p.captiveLabor||0)+dt*Math.min(10,p.special||0)/6;if(p.captiveLabor>=1){const n=Math.floor(p.captiveLabor);p.stock[0]+=n;p.captiveLabor-=n;p.laborShown=(p.laborShown||0)+n;const pens=g.entitiesByKind('building').find(b=>b.owner===p.id&&b.type==='reptilians_b9'&&b.hp>0);if(pens&&p.laborShown>=10){H.float(g,pens,'Captive labor +'+p.laborShown+' Ore','#d9b46a',{gap:4});p.laborShown=0;}}}
  if(H.has(g,p.id,'reptilians_armor2'))for(const u of g.entitiesByKind('unit'))if(u.owner===p.id&&u.hp>0&&u.hp<u.maxHp&&from(g,u,'reptilians_b5'))H.heal(g,u,2*dt);},
 abilities:{
  capture:{target:'enemy',range:1.6,cooldown:18,valid:(g,u,t,H)=>t.kind==='unit'&&H.biological(t)&&t.hp<t.maxHp*.35&&!['elite','giant'].includes(g.def(t).role),use(g,u,t,H){H.hurt(g,t,t.hp+50,u.owner);if(t.hp<=0)for(const p of g.players)root.FractureCivMechanics.civs[p.faction]?.anyDeath?.(g,p,t,u,H);const p=g.players[u.owner];p.special=(p.special||0)+1/(g.def(t).brood||1);H.float(g,u,'+1 Captive','#d9b46a',{force:true});},ai(g,u,H){return H.enemies(g,u,1.6,t=>t.kind==='unit'&&H.biological(t)&&t.hp<t.maxHp*.35&&!['elite','giant'].includes(g.def(t).role))[0]||false;}},
  dominate:{target:'enemy',range:6,cooldown:45,valid:(g,u,t,H)=>t.kind==='unit'&&H.biological(t)&&!['elite','giant'].includes(g.def(t).role)&&!g.def(t).worker,
   use(g,u,t,H){H.convert(g,t,u.owner);g.say('An enemy soldier now serves the Dominion.',u.owner);},
   ai(g,u,H){return H.enemies(g,u,6,t=>t.kind==='unit'&&H.biological(t)&&!['elite','giant'].includes(g.def(t).role)&&!g.def(t).worker).sort((a,b)=>b.maxHp-a.maxHp)[0]||false;}},
  devour:{target:'enemy',range:2,cooldown:20,valid:(g,u,t,H)=>t.kind==='unit'&&H.biological(t)&&t.hp<t.maxHp*.25,
   use(g,u,t,H){H.hurt(g,t,t.hp+50,u.owner);if(t.hp<=0)for(const p of g.players)root.FractureCivMechanics.civs[p.faction]?.anyDeath?.(g,p,t,u,H);H.heal(g,u,u.maxHp*.4);g.players[u.owner].special=(g.players[u.owner].special||0)+1/(g.def(t).brood||1);H.float(g,u,'+1 Captive','#d9b46a',{force:true});},
   ai(g,u,H){return H.enemies(g,u,2,t=>t.kind==='unit'&&H.biological(t)&&t.hp<t.maxHp*.25)[0]||false;}},
  shieldwall:{target:'toggle',flag:'shieldWall',use(g,u,t,H){const f=H.fx(u);f.shieldWall=!f.shieldWall;},
   ai(g,u,H){const ranged=H.enemies(g,u,8,e=>e.kind==='unit'&&(g.def(e).range||0)>=2).length;return u.fx?.shieldWall?ranged===0:ranged>=3;}}
 }
});
})(globalThis);
