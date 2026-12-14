'use strict';
// Draconic Civilization: bloodlines and hoard. Whelps grow into dragons; the hoard powers their fire.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const dragon=(g,u)=>u.kind==='unit'&&/Drake|Dragon|Wyvern|Whelp/.test(g.def(u).name)&&g.def(u).name!=='Dragon Sage';
// Only the dragons grow up (Drakes, Wyverns, Whelps, Mature and Ancient Dragons); Kobolds and Draconians are trained at full size.
const grows=dragon;
const drake=(g,u)=>/Drake/.test(g.def(u).name),kobold=(g,u)=>/^Kobold/.test(g.def(u).name),draconian=(g,u)=>/^Draconian/.test(g.def(u).name);
// Monotone C1 interpolation through the approved five-minute milestones.
function maturation(age){const x=Math.max(0,Math.min(4,age/300)),i=Math.min(3,Math.floor(x)),t=x-i,y=[0,.5,.75,.9,1],m=[.625,1/3,.1875,.12,.075];return (2*t*t*t-3*t*t+1)*y[i]+(t*t*t-2*t*t+t)*m[i]+(-2*t*t*t+3*t*t)*y[i+1]+(t*t*t-t*t)*m[i+1];}
function grow(g,u){if(g.players[u.owner]?.faction!=='dragons'||g.def(u).indigenous||!grows(g,u))return;u.bornAt??=g.time-1200;const progress=maturation(g.time-u.bornAt),factor=.65+.35*progress,old=u.dragonHealthFactor||1;u.maxHp*=factor/old;u.hp=Math.min(u.maxHp,u.hp*factor/old);u.dragonHealthFactor=factor;u.dragonMaturity=progress;u.visualGrowth=.6+.4*progress;}
M.register('dragons',{
 maturation,
 identity:'Bloodlines and hoard: whelps grow into dragons in the field, dragons burn hotter the larger your Ore hoard, and kobold industry keeps the treasury full.',
 data(h){
  h.f.buildings=h.f.buildings.filter(b=>b.kind!=='house');// the hoard houses the population: no houses
  h.ability('Kobold Slinger','firepot','Firepot','Lobs a firepot at a point within 6 tiles: enemies within 1.5 tiles burn for 4 damage per second for 4 seconds. 16 s recharge.');
  // Cheap but no longer frail: one notch up after rounds 10-11, where Slingers lost 80 for 17 kills (full health restored).
  {const u=h.unit('Kobold Slinger');u.cost=u.cost.map(v=>Math.round(v*.85));}
  h.traits('Kobold Worker','Hoard power: dragons deal 1% more damage per 100 Ore in your treasury, up to +25%.','Dragons grow up continuously over 20 minutes: 50% grown at 5 minutes, 75% at 10, 90% at 15. They hatch at 60% of full size and 65% of full health and attack, and body, health and attack grow together without restoring lost health proportions.');
  h.purpose('Ember Well','Hoard anchor and basking fire: workers gathering within 10 tiles keep the full hoard extraction rate even when the treasury is low, and dragons within 8 tiles regenerate 2 health per second. Trains Kobold Scouts.');
  h.move('Kobold Scout','Ember Well');
  h.ability('Ancient Dragon','inferno','Inferno','Sets a point within 6 tiles ablaze: enemies within 2.5 tiles burn for 8 damage per second for 5 seconds. 30 s recharge.');
  h.ability('Dragon Sage','rekindle','Rekindle','Restores 80 health to dragons and drakes within 6 tiles. 25 s recharge.');
  h.traits('Kobold Slinger','Firepots ignite targets for 2 damage per second for 3 seconds.');
  h.trait('dragons_weapons1','Kobold Firecraft','Kobold weapons ignite targets for 3 damage per second for 3 seconds.');
  h.trait('dragons_armor1','Draconian Scale Harness','Draconians take 25% less ranged damage.');
  h.trait('dragons_weapons2','Drake Breath Conditioning','Drake attacks also scorch enemies within 1.5 tiles for 40% damage.');
  h.trait('dragons_armor2','Drake Obsidian Scales','Drakes cannot be slowed or stunned.');
  h.trait('dragons_weapons3','Dragon Flame Maturation','Dragons deal 40% more damage to buildings.');
  h.trait('dragons_armor3','Elder Wing Protection','Flying dragons regenerate 3 health per second after 6 seconds out of combat.');
 },
 install(P,H){const spawn=P.spawnUnit;P.spawnUnit=function(...args){const u=spawn.apply(this,args);u.bornAt=this.time;grow(this,u);return u;};const base=P.civilEconomy;if(!base)return;P.civilEconomy=function(u,t){const v=base.call(this,u,t);if(this.players[u.owner]?.faction==='dragons'&&this.players[u.owner].tech.includes('dragons_economy')&&H.ownBuildingNear(this,u.owner,t,10,['dragons_b2']))v.rate=Math.max(v.rate,1.5);return v;};},
 outgoing(g,u,t,info,H){if(!grows(g,u))return 1;const hoard=Math.min(.25,(g.players[u.owner].stock[0]||0)/10000);let m=(1+hoard)*(.65+.35*(u.dragonMaturity??1));if(hoard>=.05)H.float(g,u,'Hoard fire +'+Math.round(hoard*100)+'%','#ffb36b',{gap:8});if(t.kind==='building'&&H.has(g,u.owner,'dragons_weapons3'))m*=1.4;return m;},
 afterHit(g,u,t,v,info,H){const d=g.def(u);if(d.name==='Kobold Slinger'||dragon(g,u))H.favor(g,g.players[u.owner],v*(t.kind==='building'?.04:.02),u);
  if(d.name==='Kobold Slinger'){H.dot(g,t,'firepot',2,3,u.owner);H.float(g,t,'Burning','#ffb36b',{gap:3});}
  if(kobold(g,u)&&H.has(g,u.owner,'dragons_weapons1'))H.dot(g,t,'kobold',3,3,u.owner);
  if(drake(g,u)&&H.has(g,u.owner,'dragons_weapons2'))for(const e of H.enemies(g,t,1.5,e=>e!==t))H.hurt(g,e,v*.4,u.owner);},
 incoming(g,e,v,src,info,H){return e.kind==='unit'&&draconian(g,e)&&info.ranged&&H.has(g,e.owner,'dragons_armor1')?v*.75:v;},
 tick(g,p,dt,H){
  for(const u of g.entitiesByKind('unit')){if(u.owner!==p.id||u.hp<=0||u.embarkedBy)continue;const d=g.def(u);
   grow(g,u);
   if(drake(g,u)&&H.has(g,p.id,'dragons_armor2'))H.fx(u).immuneSlow=true;
   if(u.hp<u.maxHp&&dragon(g,u)){if(H.ownBuildingNear(g,p.id,u,8,['dragons_b2']))H.heal(g,u,2*dt);if(d.air&&H.has(g,p.id,'dragons_armor3')&&g.time-(u.hitAt??-99)>6)H.heal(g,u,3*dt);}}},
 abilities:{
  firepot:{target:'point',range:6,cooldown:16,use(g,u,t,H){if(H.dist(u,t)>6.5)return false;const hit=H.near(g,t,1.5,e=>e.owner!==undefined&&g.hostile(e.owner,u.owner));for(const e of hit)H.dot(g,e,'firepot2',4,4,u.owner);H.boom(g,{x:t.x,y:t.y,owner:u.owner},1.5);},ai(g,u,H){const t=H.enemies(g,u,6,e=>e.kind==='unit').sort((a,b)=>H.near(g,b,1.5,e=>g.hostile(e.owner,u.owner)).length-H.near(g,a,1.5,e=>g.hostile(e.owner,u.owner)).length)[0];return t?{x:t.x,y:t.y}:false;}},
  inferno:{target:'point',range:6,cooldown:30,use(g,u,t,H){if(H.dist(u,t)>6.5)return false;for(const e of H.near(g,t,2.5,e=>e.owner!==undefined&&g.hostile(e.owner,u.owner)))H.dot(g,e,'inferno',8,5,u.owner);H.boom(g,{x:t.x,y:t.y,owner:u.owner},2.5);},
   ai(g,u,H){const t=H.enemies(g,u,6).sort((a,b)=>H.near(g,b,2.5,e=>g.hostile(e.owner,u.owner)).length-H.near(g,a,2.5,e=>g.hostile(e.owner,u.owner)).length)[0];return t&&H.near(g,t,2.5,e=>g.hostile(e.owner,u.owner)).length>=2?{x:t.x,y:t.y}:false;}},
  rekindle:{target:'none',cooldown:25,use(g,u,t,H){const hurt=H.allies(g,u,6,v=>dragon(g,v)&&v.hp<v.maxHp);if(!hurt.length)return false;for(const v of hurt)H.heal(g,v,80);},ai(g,u,H){return H.allies(g,u,6,v=>dragon(g,v)&&v.hp<v.maxHp*.6).length>=1;}}
 }
});
})(globalThis);
