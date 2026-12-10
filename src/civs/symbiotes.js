'use strict';
// Symbiotes: one body. Shared tissue spreads damage, the dead are infested, every organism regenerates.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const organism=(g,u)=>u.kind==='unit'&&g.players[u.owner]?.faction==='symbiotes';
M.register('symbiotes',{
 identity:'One body: damage is shared across nearby organisms, enemy dead are infested as Husks, every organism regenerates, and the vein network carries loads home.',
 data(h){
  h.brood('Talon',2);h.brood('Spore Dart',3);h.brood('Listener',2);
  h.ability('Talon','mend','Mend Tissue','Pulses living tissue: the Talon and organisms within 3 tiles heal 25 health. 20 s recharge.');
  h.traits('Harvester','Shared tissue: 30% of the damage an organism takes is spread across organisms within 4 tiles.','Living tissue: every organism regenerates 0.5 health per second.');
  h.purpose('Digestive Pit','Vein node and digestion: biological enemies dying within 12 tiles yield 1 Biomass, and organisms within 8 tiles regenerate 1.5 health per second.');
  h.purpose('Reclamation Vat','Infestation: a biological enemy dying within 10 tiles rises as one of your Husks, consuming 1 Biomass. Also reconstructs Husks and Spitters from Biomass.');
  h.ability('Root Colossus','root','Take Root','Toggle. Rooted: cannot move, +60% range, and heals organisms within 5 tiles by 3 health per second. Switching takes 3 seconds.');
  h.ability('Carapace Beast','absorb','Absorb','For 5 seconds, takes half of the damage aimed at organisms within 4 tiles. 25 s recharge.');
  h.ability('Neural Binder','spike','Neural Spike','Stuns an enemy unit within 6 tiles for 3 seconds; it takes 30% more damage for 5 seconds. 25 s recharge.');
  h.trait('symbiotes_weapons1','Predatory Tendril Growth','Melee hits slow targets by 30% for 2 seconds.');
  h.trait('symbiotes_armor1','Flexible Surface Tissue','Organisms regenerate 1 health per second instead of 0.5.');
  h.trait('symbiotes_weapons2','Corrosive Graft Evolution','Hits strip 1 armor for 6 seconds, stacking to 4.');
  h.trait('symbiotes_armor2','Carapace Graft Layers','Organisms take 20% less ranged damage.');
  h.trait('symbiotes_weapons3','Neural Spore Guidance','Ranged organisms gain +1.5 range.');
  h.trait('symbiotes_armor3','Cortex Membrane Wards','Shared tissue spreads 50% of damage instead of 30%.');
 },
 afterHit(g,u,t,v,info,H){if(t.kind!=='unit')return;if(H.has(g,u.owner,'symbiotes_weapons1')&&info.melee)H.slow(g,t,.3,2);if(H.has(g,u.owner,'symbiotes_weapons2'))H.shred(g,t,1,4,6);},
 incoming(g,e,v,src,info,H){if(!organism(g,e))return v;
  if(H.has(g,e.owner,'symbiotes_armor2')&&info.ranged)v*=.8;
  const shield=H.allies(g,e,4,a=>a.fx?.absorbUntil>g.time&&a.owner===e.owner)[0];if(shield){H.hurt(g,shield,v*.5,src?.owner);v*=.5;H.float(g,shield,'Absorbing','#b8e08f',{gap:2});}
  const near=H.allies(g,e,4,a=>organism(g,a)&&a.owner===e.owner);if(near.length){const share=v*(H.has(g,e.owner,'symbiotes_armor3')?.5:.3);H.float(g,e,'Shared tissue -'+Math.round(share/v*100)+'%','#b8e08f',{gap:4});for(const a of near)H.hurt(g,a,share/near.length,src?.owner);v-=share;}
  return v;},
 rangeAdd(g,u,H){return H.has(g,u.owner,'symbiotes_weapons3')&&(g.def(u).range||0)>=2?1.5:0;},
 anyDeath(g,p,e,source,H){if(e.kind!=='unit'||!H.biological(e)||!g.hostile(p.id,e.owner))return;
  if(H.ownBuildingNear(g,p.id,e,12,['symbiotes_b2'])){const w=1/(g.def(e).brood||1);p.special=(p.special||0)+w;H.float(g,{x:e.x,y:e.y,owner:p.id},w<1?'+Biomass':'+1 Biomass','#b8e08f',{force:true});}
  const husk=root.FD.factions.symbiotes.units.find(u=>u.name==='Husk');
  p.infestDebt=(p.infestDebt||0)+1/(g.def(e).brood||1);if(husk&&p.infestDebt>=.999&&(p.special||0)>=1&&H.ownBuildingNear(g,p.id,e,10,['symbiotes_b5'])&&g.population(p.id)+(husk.pop||1)<=g.capacity(p.id)){p.special-=1;p.infestDebt=0;const h=H.spawn(g,husk.id,p.id,e.x,e.y);if(h){H.float(g,h,'Infested: Husk rises','#b8e08f',{force:true,big:true});H.ring(g,h,1.5,'#b8e08f',p.id);}}},
 tick(g,p,dt,H){const base=H.has(g,p.id,'symbiotes_armor1')?1:.5;
  for(const u of g.entitiesByKind('unit')){if(u.owner!==p.id||u.hp<=0||u.embarkedBy)continue;
   if(u.fx?.deployed&&g.def(u).name==='Root Colossus')for(const a of H.allies(g,u,5,a=>a.owner===p.id&&a.hp<a.maxHp))H.heal(g,a,3*dt);
   if(u.hp<u.maxHp){H.heal(g,u,base*dt);if(H.ownBuildingNear(g,p.id,u,8,['symbiotes_b2']))H.heal(g,u,1.5*dt);}}},
 abilities:{
  mend:{target:'none',cooldown:20,use(g,u,t,H){const near=[u,...H.allies(g,u,3,a=>organism(g,a)&&a.owner===u.owner)].filter(v=>v.hp<v.maxHp);if(!near.length)return false;for(const v of near)H.heal(g,v,25/(g.def(u).brood||1));H.ring(g,u,3,'#b8e08f',u.owner);},ai(g,u,H){return [u,...H.allies(g,u,3,a=>organism(g,a)&&a.owner===u.owner)].filter(v=>v.hp<v.maxHp*.6).length>=2;}},
  root:{target:'toggle',use(g,u,t,H){const f=H.fx(u);f.deployed=!f.deployed;f.deployRange=1.6;f.deployingUntil=g.time+3;},
   ai(g,u,H){const f=u.fx||{},r=g.def(u).range;if(f.deployingUntil>g.time)return false;return f.deployed?!H.enemies(g,u,r*1.8).length:H.enemies(g,u,r*1.6).length>=2;}},
  absorb:{target:'none',cooldown:25,use(g,u,t,H){H.fx(u).absorbUntil=g.time+5;},ai(g,u,H){return u.hp>u.maxHp*.6&&H.allies(g,u,4,a=>g.time-(a.hitAt??-99)<1).length>=2;}},
  spike:{target:'enemy',range:6,cooldown:25,valid:(g,u,t)=>t.kind==='unit',use(g,u,t,H){H.stun(g,t,3);H.mark(g,t,.3,5);},ai(g,u,H){return H.enemies(g,u,6,t=>t.kind==='unit').sort((a,b)=>b.maxHp-a.maxHp)[0]||false;}}
 }
});
})(globalThis);
