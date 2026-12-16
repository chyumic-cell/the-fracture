'use strict';
// Elder Races: the Alliance. Mixed races fight better together, each guild hall grants a perk, and the
// Council of the Five chooses one permanent decree.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const RACE={elders_b3:'goblin',elders_b4:'dwarf',elders_b5:'elf',elders_b6:'orc',elders_b7:'goblin',elders_b8:'troll',elders_b9:'dwarf'},GUILDS=['elders_b4','elders_b5','elders_b6','elders_b7','elders_b8'];
const race=(g,u)=>RACE[g.def(u).building],owns=(g,owner,type)=>g.entitiesByKind('building').some(b=>b.owner===owner&&b.type===type&&b.hp>0&&b.progress>=1);
M.register('elders',{
 identity:'The Alliance: mixed armies fight better, every guild hall grants a perk, and the Council of the Five chooses one permanent decree.',
 data(h){
  // Each race trains its own worker with its own craft, beside the Goblin Worker of the High Council.
  for(const [name,at,bonus,text] of [['Dwarf Miner','elders_b4',{gather:{ore:1.35,aether:1.35}},'Dwarven pick-work: mines Ore and Aetherite 35% faster.'],['Elf Forager','elders_b5',{gather:{oil:1.35,rift:1.35}},'Elven craft: gathers Lastrian Oil and Rift Crystals 35% faster.'],['Goblin Tinker','elders_b3',{build:1.6,gather:{ore:.9,oil:.9,aether:.9,rift:.9}},'Goblin ingenuity: builds and repairs 60% faster, but gathers 10% slower.']]){
   const base=h.unit('Goblin Worker'),id='elders_worker_'+name.split(' ')[0].toLowerCase(),u={...base,id,name,modelOf:base.id,building:at,workBonus:bonus,traitText:[text]};h.f.units.push(u);h.D.units[id]=u;}
  h.ability('Orc Warrior','battlefury','Battle Fury','+35% attack speed for 6 seconds, longer (9 seconds) when another Alliance race fights within 6 tiles. 22 s recharge.');
  {const u=h.unit('Orc Warrior');u.damage=Math.round(u.damage*1.1);u.hp=Math.round(u.hp*.95);}
  h.traits('Goblin Worker','Racial synergy: units deal 6% more damage for each different race fighting within 6 tiles (elf, dwarf, orc, troll, goblin), up to +30%.','Guild perks: Elven Grove, units move 8% faster; Dwarven Runeforge, buildings take 20% less damage; Orc War Hall, training 15% faster; Troll Hall, units regenerate 0.5 health per second; Goblin Artifice Workshop, siege +1 range.');
  h.purpose('Resource Hall','Weigh-house and guild treasury: workers gathering within 10 tiles carry 5 more resources per trip, and every completed guild hall pays 1 Ore every 10 seconds while a Resource Hall stands.');
  for(const [id,name,text] of [['elders_decree_dwarf','Decree of Dwarven Ascendancy','All units take 15% less damage; siege deals 25% more damage to buildings.'],['elders_decree_elf','Decree of Elven Ascendancy','Ranged units gain +1 range and all units move 10% faster.'],['elders_decree_orc','Decree of Orcish Ascendancy','Melee units deal 20% more damage and attack 15% faster.']])
   h.addResearch({id,name,building:'elders_b10',kind:'trait',cost:[250,60,60,20],time:60,description:text+' The Council may pass only one decree.'});
  h.exclusive(['elders_decree_dwarf','elders_decree_elf','elders_decree_orc']);
  h.ability('Elf Archer','volley','Volley','Arrows rain on a point within 9 tiles: 25 damage to enemies within 2 tiles. 25 s recharge.');
  h.ability('Goblin Sapper','charge','Demolition Charge','Plants a charge on an adjacent enemy building for 120 damage. 40 s recharge.');
  h.traits('Orc Berserker','Bloodlust: each kill heals 30 health and grants 30% attack speed for 4 seconds.');
  h.traits('Troll Brute','Regenerates 3 health per second.');
  h.trait('elders_weapons1','Runic Bolts','Dwarven ranged weapons ignore armor.');
  h.trait('elders_armor1','Mithril Plates','Dwarves take 25% less ranged damage.');
  h.trait('elders_weapons2','Elven Precision','Elves gain +1 range, and their first hit on each new target deals 50% more.');
  h.trait('elders_armor2','Woven Wards','Elves dodge 20% of attacks.');
  h.trait('elders_weapons3','Orc Assault Craft','Orcs heal 25 health on every kill.');
  h.trait('elders_armor3','Trollhide War Harness','Trolls regenerate 5 health per second instead of 3.');
 },
 install(P,H,D){const base=P.civilEconomy;if(!base)return;P.civilEconomy=function(u,t){const v=base.call(this,u,t);if(this.players[u.owner]?.faction==='elders'&&H.ownBuildingNear(this,u.owner,t,10,['elders_b2']))v.capacity+=5;return v;};},
 outgoing(g,u,t,info,H){if(u.kind!=='unit')return 1;const d=g.def(u),races=new Set([race(g,u),...H.allies(g,u,6,v=>v.owner===u.owner).map(v=>race(g,v))].filter(Boolean));let m=1+Math.min(5,races.size>1?races.size:0)*.06;if(races.size>1)H.float(g,u,'Alliance: '+races.size+' races +'+Math.min(5,races.size)*6+'%','#9fc7e8',{gap:7});
  if(H.has(g,u.owner,'elders_decree_orc')&&info.melee)m*=1.2;
  if(H.has(g,u.owner,'elders_decree_dwarf')&&d.role==='siege'&&t.kind==='building')m*=1.25;
  if(H.has(g,u.owner,'elders_weapons2')&&race(g,u)==='elf'){const f=H.fx(u);if(f.lastTarget!==t.id){f.lastTarget=t.id;m*=1.5;}}
  return m;},
 afterHit(g,u,t,v,info,H){if(H.has(g,u.owner,'elders_weapons1')&&race(g,u)==='dwarf'&&info.ranged)H.hurt(g,t,Math.min(10,H.armorOf(g,t)),u.owner);},
 incoming(g,e,v,src,info,H){
  if(e.kind==='building')return owns(g,e.owner,'elders_b4')?v*.8:v;
  if(H.has(g,e.owner,'elders_decree_dwarf'))v*=.85;
  if(race(g,e)==='dwarf'&&info.ranged&&H.has(g,e.owner,'elders_armor1'))v*=.75;
  if(race(g,e)==='elf'&&H.has(g,e.owner,'elders_armor2')&&Math.random()<.2){H.float(g,e,'Evaded','#9fc7e8',{gap:2});return 0;}
  return v;},
 rangeAdd(g,u,H){const d=g.def(u);let r=0;if((d.range||0)>=2&&H.has(g,u.owner,'elders_decree_elf'))r+=1;if(race(g,u)==='elf'&&H.has(g,u.owner,'elders_weapons2'))r+=1;if(d.role==='siege'&&owns(g,u.owner,'elders_b7'))r+=1;return r;},
 speedMul(g,u,H){return (owns(g,u.owner,'elders_b5')?1.08:1)*(H.has(g,u.owner,'elders_decree_elf')?1.1:1);},
 attackSpeed(g,u,H){let m=(u.fx?.bloodUntil>g.time)?1.3:1;if(H.has(g,u.owner,'elders_decree_orc')&&(g.def(u).range||0)<2)m*=1.15;return m;},
 productionMul(g,b){return owns(g,b.owner,'elders_b6')?1.15:1;},
 onKill(g,u,victim,H){const d=g.def(u);if(d.name==='Orc Berserker'){H.heal(g,u,30);H.fx(u).bloodUntil=g.time+4;H.float(g,u,'Bloodlust','#ff8a6a',{force:true});}if(race(g,u)==='orc'&&H.has(g,u.owner,'elders_weapons3'))H.heal(g,u,25);},
 tick(g,p,dt,H){const trolls=owns(g,p.id,'elders_b8');
  for(const u of g.entitiesByKind('unit')){if(u.owner!==p.id||u.hp<=0||u.hp>=u.maxHp)continue;if(trolls)H.heal(g,u,.5*dt);if(race(g,u)==='troll')H.heal(g,u,(H.has(g,p.id,'elders_armor3')?5:3)*dt);}
  if(owns(g,p.id,'elders_b2')){const guilds=GUILDS.filter(t=>owns(g,p.id,t)).length;p.guildTithe=(p.guildTithe||0)+dt*guilds/10;if(p.guildTithe>=1){const n=Math.floor(p.guildTithe);p.stock[0]+=n;p.guildTithe-=n;p.titheShown=(p.titheShown||0)+n;const hall=g.entitiesByKind('building').find(b=>b.owner===p.id&&b.type==='elders_b2'&&b.hp>0);if(hall&&p.titheShown>=10){H.float(g,hall,'Guild tithe +'+p.titheShown+' Ore','#9fc7e8',{gap:4});p.titheShown=0;}}}},
 abilities:{
  battlefury:{target:'none',cooldown:22,use(g,u,t,H){const mixed=H.allies(g,u,6,v=>v.owner===u.owner&&race(g,v)&&race(g,v)!==race(g,u)).length>0,f=H.fx(u);f.hasteUntil=g.time+(mixed?9:6);f.haste=.35;},ai(g,u,H){return H.enemies(g,u,2.5,e=>e.kind==='unit').length>0;}},
  volley:{target:'point',range:9,cooldown:25,use(g,u,t,H){if(H.dist(u,t)>9.5)return false;const hit=H.near(g,t,2,e=>e.owner!==undefined&&g.hostile(e.owner,u.owner));for(const e of hit)g.damage(e,25,u);g.effects.push({kind:'impact',x:t.x,y:t.y,owner:u.owner,time:.6,max:.6});},
   ai(g,u,H){const t=H.enemies(g,u,9).sort((a,b)=>H.near(g,b,2,e=>g.hostile(e.owner,u.owner)).length-H.near(g,a,2,e=>g.hostile(e.owner,u.owner)).length)[0];return t&&H.near(g,t,2,e=>g.hostile(e.owner,u.owner)).length>=3?{x:t.x,y:t.y}:false;}},
  charge:{target:'none',cooldown:40,use(g,u,t,H){const b=H.near(g,u,6,e=>e.owner!==undefined&&g.hostile(e.owner,u.owner)&&H.dist(u,e)<=1.8+(g.def(e).size||1)*.75,'building')[0];if(!b)return false;H.hurt(g,b,120,u.owner);H.boom(g,{x:b.x,y:b.y,owner:u.owner},1.5);},
   ai(g,u,H){return H.near(g,u,6,e=>e.owner!==undefined&&g.hostile(e.owner,u.owner)&&H.dist(u,e)<=1.8+(g.def(e).size||1)*.75,'building').length>0;}}
 }
});
})(globalThis);
