'use strict';
// Infernal Empire: sacrifice and summoning. Lesser demons are consumed to summon greater ones or for
// resources; the Abyssal Gate opens hellgates to Ash Towers; the Soul Furnace harvests every death.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const LESSER=['infernal_b3','infernal_b4'],lesser=(g,u)=>u.kind==='unit'&&LESSER.includes(g.def(u).building)&&!g.def(u).worker;
const legion=(g,u)=>g.def(u).building==='infernal_b4',beast=(g,u)=>g.def(u).building==='infernal_b5';
const greater=n=>root.FD.factions.infernal.units.find(u=>u.name===n);
// Summoning consumes lesser demons near the circle worth at least half the demon's Ore cost; the rest is paid.
function summonPlan(g,b,name,H){const d=greater(name),need=d.cost[0]*.5,host=H.near(g,b,8,u=>u.owner===b.owner&&lesser(g,u)).sort((a,c)=>g.def(a).cost[0]-g.def(c).cost[0]);
 const souls=name==='Archdemon'?30:18;if((g.players[b.owner].special||0)<souls)return{reason:'Requires '+souls+' Souls from worship or battle.'};
 const miss=g.missing(b.owner,{...d,summonOnly:false});if(miss.length)return{reason:'Requires '+miss.join(', ')};
 let sum=0;const take=[];for(const u of host){if(sum>=need)break;take.push(u);sum+=g.def(u).cost[0];}
 if(sum<need)return{reason:'Bring lesser demons worth '+Math.ceil(need)+' Ore to within 8 tiles of the circle ('+Math.floor(sum)+' present).'};
 if(g.population(b.owner)-take.reduce((n,u)=>n+(g.def(u).pop||1),0)+(d.pop||1)>g.capacity(b.owner))return{reason:'Not enough population room.'};
 return{d,take,souls,pay:d.cost.map((v,i)=>Math.ceil(v*.5))};}
M.register('infernal',{
 identity:'Sacrifice and summoning: greater demons are summoned by consuming lesser ones, any demon can be sacrificed for resources, hellgates move armies to Ash Towers, and the Soul Furnace profits from every death.',
 data(h){
  for(const [name,capacity,rate] of [['Sacrificial Altar',4,.1],['Summoning Circle',6,.12],['Abyssal Gate',8,.14]]){h.building(name).workerActivity={kind:'worship',capacity,rate,label:'Worship',resource:'Souls'};}
  h.ability('Imp Skirmisher','bloodpact','Blood Pact','Swears a pact with the pit: deals 40% more damage for 6 seconds. 40 s recharge.');
  for(const n of ['Greater Demon','Archdemon']){const u=h.unit(n);u.summonOnly=true;u.summonAt='infernal_b9';}
  h.purpose('Soul Furnace','Fuel and soul harvest: workers within 10 tiles get the full fuelled extraction rate without burning Oil, and any unit that dies within 10 tiles, on either side, yields 8 Ore.');
  h.power('Summoning Circle','summon_greater','Summon Greater Demon','Costs 18 Souls. Consumes lesser demons within 8 tiles worth at least half its Ore cost and pays the other half.');
  h.power('Summoning Circle','summon_arch','Summon Archdemon','Costs 30 Souls. Consumes lesser demons within 8 tiles worth at least half its Ore cost and pays the other half.');
  h.power('Sacrificial Altar','sacrifice','Sacrifice','Sacrifices your lesser demons within 6 tiles of the altar, returning half of their cost.');
  h.power('Abyssal Gate','hellgate','Open Hellgate','Sends your units within 6 tiles of the gate to a point beside one of your Ash Towers. 60 s recharge.');
  h.ability('Archdemon','rain','Rain of Fire','Burns enemies within 3 tiles of a point within 7 tiles for 6 damage per second for 5 seconds. 35 s recharge.');
  h.ability('Gargoyle','stone','Stone Form','Turns to stone for 6 seconds: cannot move or attack, and cannot be harmed. 25 s recharge.');
  h.traits('Tormentor','Torment: enemies within 4 tiles are slowed by 25%.');
  h.trait('infernal_weapons1','Legion Hellfire Tempering','Legion Gate weapons burn for 2 damage per second for 3 seconds.');
  h.trait('infernal_armor1','Legion Basalt Harness','The first 25 damage a Legion Gate unit takes every 12 seconds is absorbed.');
  h.trait('infernal_weapons2','Hellbeast Fury Binding','Hell Kennels beasts heal 20% of the damage they deal.');
  h.trait('infernal_armor2','Bound Beast Carapace','Hell Kennels beasts reflect 20% of melee damage.');
  h.trait('infernal_weapons3','Siege Pact Amplification','Summoning Circle siege fiends also hit enemies within 1.5 tiles for 40% damage.');
  h.trait('infernal_armor3','Greater Demon Wards','No single hit can take more than 15% of a greater demon\'s health.');
 },
 install(P,H){const base=P.civilEconomy;if(!base)return;P.civilEconomy=function(u,t){const v=base.call(this,u,t);if(v.fuel!==undefined&&this.players[u.owner]?.faction==='infernal'&&this.players[u.owner].tech.includes('infernal_economy')&&D1(t)!==1&&H.ownBuildingNear(this,u.owner,t,10,['infernal_b2'])){v.fuel=false;v.rate=1.6;}return v;};
  const D1=t=>t.resource??root.FD.resources.indexOf(root.FD.buildings[t.type]?.resource);},
 outgoing(g,u,t,info,H){return u.fx?.pactUntil>g.time?1.6:1;},
 afterHit(g,u,t,v,info,H){
  if(legion(g,u)&&H.has(g,u.owner,'infernal_weapons1')){H.dot(g,t,'hellfire',2,3,u.owner);H.float(g,t,'Hellfire','#ff7a4a',{gap:3});}
  if(beast(g,u)&&H.has(g,u.owner,'infernal_weapons2'))H.heal(g,u,v*.2);
  if(g.def(u).building==='infernal_b9'&&H.has(g,u.owner,'infernal_weapons3'))for(const e of H.enemies(g,t,1.5,e=>e!==t))H.hurt(g,e,v*.4,u.owner);},
 incoming(g,e,v,src,info,H){if(e.kind!=='unit')return v;
  if(legion(g,e)&&H.has(g,e.owner,'infernal_armor1')){const f=H.fx(e);if(!(f.basaltAt>g.time)){f.basaltAt=g.time+12;v-=Math.min(25,v);}}
  if(beast(g,e)&&info.melee&&src&&H.has(g,e.owner,'infernal_armor2'))H.hurt(g,src,v*.2,e.owner);
  if(['Greater Demon','Archdemon'].includes(g.def(e).name)&&H.has(g,e.owner,'infernal_armor3'))v=Math.min(v,e.maxHp*.15+H.armorOf(g,e));
  return v;},
 anyDeath(g,p,e,source,H){if(e.kind!=='unit')return;if(H.ownBuildingNear(g,p.id,e,10,['infernal_b2'])){p.stock[0]+=Math.round(4*(g.deathWeight??1));H.favor(g,p,1,{x:e.x,y:e.y,owner:p.id});H.float(g,{x:e.x,y:e.y,owner:p.id},'Soul harvested','#ff7a4a',{gap:1});return;}
  // Any death, friend or foe, near an Infernal force feeds the host.
  if(H.near(g,e,8,v=>v.owner===p.id&&v!==e).length){H.favor(g,p,.5,{x:e.x,y:e.y,owner:p.id});H.float(g,{x:e.x,y:e.y,owner:p.id},'Soul','#ff7a4a',{gap:1});}},
 tick(g,p,dt,H){for(const u of g.entitiesByKind('unit'))if(u.owner===p.id&&u.hp>0&&g.def(u).name==='Tormentor')for(const e of H.enemies(g,u,4,e=>e.kind==='unit'))H.slow(g,e,.25,1);},
 abilities:{
  bloodpact:{target:'none',cooldown:40,use(g,u,t,H){H.fx(u).pactUntil=g.time+6;},ai(g,u,H){return H.enemies(g,u,(g.def(u).range||5)+1).length>0;}},
  rain:{target:'point',range:7,cooldown:35,use(g,u,t,H){if(H.dist(u,t)>7.5)return false;for(const e of H.near(g,t,3,e=>e.owner!==undefined&&g.hostile(e.owner,u.owner)))H.dot(g,e,'rain',6,5,u.owner);H.boom(g,{x:t.x,y:t.y,owner:u.owner},3);},
   ai(g,u,H){const t=H.enemies(g,u,7).sort((a,b)=>H.near(g,b,3,e=>g.hostile(e.owner,u.owner)).length-H.near(g,a,3,e=>g.hostile(e.owner,u.owner)).length)[0];return t&&H.near(g,t,3,e=>g.hostile(e.owner,u.owner)).length>=3?{x:t.x,y:t.y}:false;}},
  stone:{target:'none',cooldown:25,use(g,u,t,H){const f=H.fx(u);f.stoneUntil=g.time+6;f.invulnUntil=g.time+6;},ai(g,u,H){return u.hp<u.maxHp*.35&&g.time-(u.hitAt??-99)<1;}}
 },
 powers:{
  summon_greater:{target:'none',needs:(g,b,H)=>summonPlan(g,b,'Greater Demon',H).reason||null,use(g,b,pt,ids,H){const s=summonPlan(g,b,'Greater Demon',H);if(s.reason||!g.affordable(b.owner,s.pay))return{ok:false,reason:s.reason||'Insufficient resources.'};g.pay(b.owner,s.pay);g.players[b.owner].special-=s.souls;for(const u of s.take){u.hp=0;H.float(g,u,'Consumed','#ff7a4a',{force:true});}const d=H.spawn(g,s.d.id,b.owner,b.x+2,b.y+2);if(d)H.float(g,d,'Greater Demon summoned','#ff7a4a',{force:true,big:true});H.boom(g,{x:b.x,y:b.y,owner:b.owner},2);},ai:()=>true},
  summon_arch:{target:'none',needs:(g,b,H)=>summonPlan(g,b,'Archdemon',H).reason||null,use(g,b,pt,ids,H){const s=summonPlan(g,b,'Archdemon',H);if(s.reason||!g.affordable(b.owner,s.pay))return{ok:false,reason:s.reason||'Insufficient resources.'};g.pay(b.owner,s.pay);g.players[b.owner].special-=s.souls;for(const u of s.take){u.hp=0;H.float(g,u,'Consumed','#ff7a4a',{force:true});}const d=H.spawn(g,s.d.id,b.owner,b.x+2,b.y+2);if(d)H.float(g,d,'Archdemon summoned','#ff7a4a',{force:true,big:true});H.boom(g,{x:b.x,y:b.y,owner:b.owner},2.5);},ai:()=>true},
  sacrifice:{target:'none',use(g,b,pt,ids,H){const host=H.near(g,b,6,u=>u.owner===b.owner&&lesser(g,u));if(!host.length)return{ok:false,reason:'No lesser demons within 6 tiles of the altar.'};const p=g.players[b.owner];let total=0;for(const u of host){g.def(u).cost.forEach((v,i)=>{p.stock[i]+=Math.floor(v*.5);total+=Math.floor(v*.5);});u.hp=0;H.float(g,u,'Sacrificed','#ff7a4a',{force:true});}H.float(g,b,'Sacrifice +'+total+' resources','#ff7a4a',{force:true,big:true});H.favor(g,p,host.length*2,b);H.boom(g,{x:b.x,y:b.y,owner:b.owner},1.5);},
   ai(g,b,H){const p=g.players[b.owner];return p.stock[0]<60&&H.near(g,b,6,u=>u.owner===b.owner&&lesser(g,u)).length>=3;}},
  hellgate:{target:'point',cooldown:60,needs:(g,b)=>g.entitiesByKind('building').some(t=>t.owner===b.owner&&t.type==='infernal_b11'&&t.hp>0&&t.progress>=1)?null:'Build an Ash Tower first.',
   use(g,b,pt,ids,H){const tower=g.entitiesByKind('building').filter(t=>t.owner===b.owner&&t.type==='infernal_b11'&&t.hp>0&&t.progress>=1).sort((a,c)=>H.dist(a,pt)-H.dist(c,pt))[0];if(!tower||H.dist(tower,pt)>4)return{ok:false,reason:'Choose a point beside one of your Ash Towers.'};
    const group=H.near(g,b,6,u=>u.owner===b.owner&&!g.def(u).worker&&!g.def(u).naval);if(!group.length)return{ok:false,reason:'No units beside the gate.'};group.forEach((u,i)=>{const a=i*.7;u.x=pt.x+Math.cos(a)*(.8+i*.12);u.y=pt.y+Math.sin(a)*(.8+i*.12);u.order=null;u.path=[];u.destination=null;});H.boom(g,{x:pt.x,y:pt.y,owner:b.owner},2);}}
 }
});
})(globalThis);
