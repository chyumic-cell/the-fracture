'use strict';
// Mythological Peoples: rites and heroes. Two permanent rite choices, giant-slaying heroes, sacred ground.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const SACRED=['myth_b5','myth_b10','myth_b11'],HEROES=['Centaur Archer','Minotaur Champion'];
const from=(g,u,...ids)=>ids.includes(g.def(u).building);
M.register('myth',{
 identity:'Rites and heroes: choose permanent rites at the Oracle Temple and Stone Circle, field heroes that slay giants, and fight on sacred ground.',
 data(h){
  // Mythic creatures paid with Offerings (plus a little Ore), beside the ordinary resource-paid army. They reuse the
  // models of the creatures they are blessed versions of.
  for(const [name,of,at,mul,ore,offer,text] of [['Sacred Minotaur','Minotaur Guardian','Oracle Temple',1.15,30,20,'A minotaur blessed at the Oracle Temple: tougher and harder-hitting than one raised in the Labyrinth.'],['Storm Harpy','Harpy Raider','Stone Circle',1,40,30,'A harpy called down by the Stone Circle on the wind.'],['Temple Chimera','Chimera','Stone Circle',1.1,50,45,'A chimera summoned by the Stone Circle, stronger than the beasts of the sanctuary.']]){
   const base=h.unit(of),host=h.building(at),id='myth_offer_'+name.split(' ')[1].toLowerCase(),u={...base,id,name,modelOf:base.id,building:host.id,cost:[ore,0,0,0],special:offer,requires:[],research:null,hp:Math.round(base.hp*mul),damage:Math.round(base.damage*mul*10)/10,ability:undefined,abilityName:undefined,abilityText:undefined,traitText:[text,'Paid with '+offer+' Offerings and '+ore+' Ore.']};
   h.f.units.push(u);h.D.units[id]=u;}
  h.ability('Centaur Archer','fleet','Fleet Hooves','Gallops 40% faster for 4 seconds and its next shot strikes for 50% more. 15 s recharge.');
  {const u=h.unit('Centaur Archer');u.speed=(u.speed||1.5)*1.15;}
  h.traits('Satyr Worker','Sacred ground: units within 10 tiles of a Sentinel Statue, the Oracle Temple or the Great Pantheon take 4 less damage per hit.','Heroes: Centaur Archers and the Minotaur Champion deal triple damage to giants and elite creatures.');
  h.purpose('Sacred Resource Extractor','Consecration and a sacred spring: workers gathering within 10 tiles keep the full 65% consecrated rhythm from the first stroke, and units within 8 tiles regenerate 1.5 health per second.');
  for(const [id,name,b,text] of [['myth_rite_ares','Rite of Ares','myth_b5','All units deal 12% more damage.'],['myth_rite_hermes','Rite of Hermes','myth_b5','All units move 12% faster.'],['myth_rite_hephaestus','Rite of Hephaestus','myth_b8','Buildings take 25% less damage and siege deals 25% more to buildings.'],['myth_rite_apollo','Rite of Apollo','myth_b8','All units regenerate 1 health per second.']])
   h.addResearch({id,name,building:b,kind:'trait',cost:[200,40,60,10],time:50,description:text+' Each temple performs only one of its two rites.'});
  h.exclusive(['myth_rite_ares','myth_rite_hermes']);h.exclusive(['myth_rite_hephaestus','myth_rite_apollo']);
  h.ability('Gorgon Seer','petrify','Petrify','Turns an enemy unit within 6 tiles to stone for 3 seconds. 30 s recharge.');
  h.ability('Minotaur Champion','gore','Charge','Charges an enemy within 7 tiles, striking for double damage and stunning it for 1 second. 20 s recharge.');
  h.traits('Hydra','Grows a head with each kill: +10% damage per kill, up to +50%. Regenerates 2 health per second.');
  h.trait('myth_weapons1','War Charge','Training Courtyard and Labyrinth units deal double damage with the first hit on each new target.');
  h.trait('myth_armor1','Bronze Aegis','Minotaurs take 30% less melee damage.');
  h.trait('myth_weapons2','Oracle\'s Eye','Ranged units gain +1 range.');
  h.trait('myth_armor2','Feather Wards','Harpies and rocs dodge 25% of attacks.');
  h.trait('myth_weapons3','Cyclopean Crushing','Cyclops Quarry units deal 50% more damage to buildings.');
  h.trait('myth_armor3','Titanic Hide','Beast Sanctuary and Great Pantheon creatures regenerate 3 health per second.');
 },
 install(P,H){const base=P.civilEconomy;if(!base)return;P.civilEconomy=function(u,t){const v=base.call(this,u,t);if(this.players[u.owner]?.faction==='myth'&&this.players[u.owner].tech.includes('myth_economy')&&H.ownBuildingNear(this,u.owner,t,10,['myth_b2']))v.rate=Math.max(v.rate,1.65);return v;};},
 outgoing(g,u,t,info,H){const d=g.def(u);let m=H.has(g,u.owner,'myth_rite_ares')?1.12:1;
  if(HEROES.includes(d.name)&&t.kind==='unit'&&['giant','elite'].includes(g.def(t).role)){m*=3;H.float(g,u,'Hero vs giant: x3','#ffd479',{gap:3});}
  if(d.name==='Hydra')m*=1+Math.min(.5,(u.kills||0)*.1);
  if(H.has(g,u.owner,'myth_weapons1')&&from(g,u,'myth_b3','myth_b4')){const f=H.fx(u);if(f.lastTarget!==t.id){f.lastTarget=t.id;m*=2;H.float(g,u,'First strike x2','#f0d58a',{gap:2});}}
  if(t.kind==='building'){if(H.has(g,u.owner,'myth_weapons3')&&from(g,u,'myth_b6'))m*=1.5;if(H.has(g,u.owner,'myth_rite_hephaestus')&&d.role==='siege')m*=1.25;}
  return m;},
 incoming(g,e,v,src,info,H){
  if(e.kind==='building')return H.has(g,e.owner,'myth_rite_hephaestus')?v*.75:v;
  if(H.ownBuildingNear(g,e.owner,e,10,SACRED)){v=Math.max(1,v-4);H.float(g,e,'Sacred ground','#f0d58a',{gap:10});}
  if(H.has(g,e.owner,'myth_armor1')&&info.melee&&from(g,e,'myth_b4'))v*=.7;
  if(H.has(g,e.owner,'myth_armor2')&&from(g,e,'myth_b7')&&Math.random()<.25){H.float(g,e,'Deflected','#f0d58a',{gap:2});return 0;}
  return v;},
 rangeAdd(g,u,H){return H.has(g,u.owner,'myth_weapons2')&&(g.def(u).range||0)>=2?1:0;},
 speedMul(g,u,H){return H.has(g,u.owner,'myth_rite_hermes')?1.12:1;},
 tick(g,p,dt,H){const apollo=H.has(g,p.id,'myth_rite_apollo'),hide=H.has(g,p.id,'myth_armor3');
  for(const u of g.entitiesByKind('unit')){if(u.owner!==p.id||u.hp<=0||u.hp>=u.maxHp||u.embarkedBy)continue;
   if(apollo)H.heal(g,u,1*dt);if(H.ownBuildingNear(g,p.id,u,8,['myth_b2']))H.heal(g,u,1.5*dt);const d=g.def(u);
   if(d.name==='Hydra')H.heal(g,u,2*dt);if(hide&&from(g,u,'myth_b9','myth_b10'))H.heal(g,u,3*dt);}},
 abilities:{
  fleet:{target:'none',cooldown:15,use(g,u,t,H){const f=H.fx(u);f.hasteUntil=g.time+4;f.moveHaste=.4;f.haste=0;f.ambush=1.5;},ai(g,u,H){return H.enemies(g,u,3,e=>e.kind==='unit'&&(g.def(e).range||0)<2).length>0||H.enemies(g,u,g.range(u)+.5).length>0&&!(u.fx?.ambush>0);}},
  petrify:{target:'enemy',range:6,cooldown:30,valid:(g,u,t)=>t.kind==='unit',use(g,u,t,H){H.stun(g,t,3);},ai(g,u,H){return H.enemies(g,u,6,t=>t.kind==='unit'&&!(t.fx?.stunUntil>g.time)).sort((a,b)=>b.maxHp-a.maxHp)[0]||false;}},
  gore:{target:'enemy',range:7,cooldown:20,valid:(g,u,t)=>t.kind==='unit',use(g,u,t,H){const a=Math.atan2(u.y-t.y,u.x-t.x);u.x=t.x+Math.cos(a)*1.1;u.y=t.y+Math.sin(a)*1.1;g.damage(t,g.def(u).damage*2,u);H.stun(g,t,1);},
   ai(g,u,H){return H.enemies(g,u,7,t=>t.kind==='unit').sort((a,b)=>b.maxHp-a.maxHp)[0]||false;}}
 }
});
})(globalThis);
