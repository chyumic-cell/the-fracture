'use strict';
// Wizards: spellcraft. Every academy grants a civilization-wide spell; wizard units carry mana wards.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const GOLEM=['wizards_b5'],CREATURE=['wizards_b6'];
const cluster=(g,b,H,test,min,r=2.5)=>{let best=null,score=0;for(const e of g.entitiesByKind('unit')){if(e.hp<=0||!test(e)||!g.visible(b.owner,e))continue;const n=H.near(g,e,r,test).length;if(n>score){score=n;best=e;}}return score>=min?{x:best.x,y:best.y}:null;};
const grandNear=(g,b,pt,H)=>pt&&H.near(g,pt,8,v=>v.owner===b.owner&&g.def(v).name==='Grand Wizard').length>0;
M.register('wizards',{
 identity:'Spellcraft: each academy grants a spell cast anywhere you can see (Fireball, Mass Mend, Blink, Quagmire, Aegis, Meteor), and every wizard unit carries a recharging mana ward.',
 data(h){
  for(const b of h.f.buildings)if(/Academy/.test(b.name)){b.workerActivity={kind:'study',capacity:b.name==='Grand Academy'?6:4,rate:.12,label:'Study',resource:'Mana'};}
  // No walls: the Warding Sanctum raises an arcane ward that burns intruders, and the academies defend
  // themselves with arcane bolts.
  h.purpose('Warding Sanctum','Raises a visible arcane ward 7 tiles across. Enemies inside burn: 5 damage per second from the first wizard structure in the ward, and each further structure adds half as much as the one before (up to 10 per second). Destroy the sanctums to break the ward. The sanctum itself also fires.');
  h.f.buildings=h.f.buildings.filter(b=>b.kind!=='wall');
  for(const b of h.f.buildings)if(['inf','lab','support','armor','air','elite'].includes(b.kind)&&!b.armed){b.armed=true;b.damage=8;b.range=6;b.cooldown=1.8;}
  {const u=h.unit('Hexer');u.damage=Math.round(u.damage*.88*10)/10;}
  h.ability('Spellguard','arcanebolt','Arcane Bolt','Hurls a bolt at an enemy within 7 tiles for 28 damage. 14 s recharge.');
  {const u=h.unit('Spellguard');u.range=(u.range||5)+.5;}
  h.traits('Apprentice Worker','Mana wards: every wizard unit carries a ward worth 15% of its health that absorbs damage and recharges after 5 seconds.');
  h.power('Evocation Academy','fireball','Fireball','Deals 45 damage to enemies within 2.5 tiles of a visible point. 40 Aetherite; 45 s recharge.');
  h.power('Alchemy Academy','mend','Mass Mend','Restores 80 health to your units within 4 tiles. 30 Aetherite; 50 s recharge.');
  h.power('Enchantment Academy','blink','Blink','Teleports your units within 6 tiles of the Enchantment Academy to a visible point. 35 Aetherite; 70 s recharge.');
  h.power('Transfiguration Academy','quagmire','Quagmire','Turns the ground within 3 tiles to mire: enemies there are slowed by 60% for 8 seconds. 25 Aetherite; 40 s recharge.');
  h.power('Warding Sanctum','aegis','Aegis','Your units within 3.5 tiles cannot be harmed for 4 seconds. 50 Aetherite; 90 s recharge.');
  h.power('Grand Academy','meteor','Meteor','Deals 200 damage to everything hostile within 3 tiles. 120 Aetherite and 40 Rift Crystals; 180 s recharge.');
  h.ability('Transfigurer','polymorph','Polymorph','Turns an enemy unit within 6 tiles into a harmless familiar for 8 seconds. 30 s recharge.');
  h.traits('Grand Wizard','Spells aimed within 8 tiles of a Grand Wizard recharge twice as fast.');
  h.traits('Healer','Mends units within 3 tiles continuously (3 health per second each).');
  h.trait('wizards_weapons1','Chain Lightning','Spell projectiles leap to a second enemy within 3 tiles for half damage.');
  h.trait('wizards_armor1','Protective Weaving','Mana wards hold 30% of health instead of 15%.');
  h.trait('wizards_weapons2','Stone Skin','Golems reflect 20% of melee damage back at the attacker.');
  h.trait('wizards_armor2','Living Stone','Golems regenerate 3 health per second while not moving.');
  h.trait('wizards_weapons3','Familiar Bonds','Magical creatures dodge 25% of attacks.');
  h.trait('wizards_armor3','Creature Charms','Each magical creature survives one lethal hit, once, at 1 health.');
 },
 afterHit(g,u,t,v,info,H){if(H.has(g,u.owner,'wizards_weapons1')&&info.ranged){const o=H.enemies(g,t,3,e=>e!==t)[0];if(o){H.hurt(g,o,v*.5,u.owner);g.effects.push({kind:'impact',x:o.x,y:o.y,owner:u.owner,time:.3,max:.3});H.float(g,o,'Arcing bolt','#c8a8ff',{gap:2.5});}}},
 incoming(g,e,v,src,info,H){if(e.kind!=='unit')return v;const b=g.def(e).building;
  if(GOLEM.includes(b)&&H.has(g,e.owner,'wizards_weapons2')&&info.melee&&src)H.hurt(g,src,v*.2,e.owner);
  if(CREATURE.includes(b)){if(H.has(g,e.owner,'wizards_weapons3')&&Math.random()<.25){H.float(g,e,'Blinked aside','#c8a8ff',{gap:2});return 0;}
   if(H.has(g,e.owner,'wizards_armor3')&&!e.charmUsed&&H.wouldKill(g,e,v)){e.charmUsed=true;H.float(g,e,'Lucky charm: survives!','#c8a8ff',{force:true});return Math.max(0,e.hp-1+H.armorOf(g,e));}}
  return v;},
 tick(g,p,dt,H){// One notch down after rounds 10-11 (Wizards won field fights 3.6 to 1 in value on full cost): wards hold 15% of
 // health (30% with Protective Weaving), and the Arcane Bolt hits for 28. Round 12 (102 spells cast, Hexers trading
 // 5.6 to 1): Fireball 60 -> 45 and Hexer damage -12%.
 const cap=H.has(g,p.id,'wizards_armor1')?.3:.15;
  for(const u of g.entitiesByKind('unit')){if(u.owner!==p.id||u.hp<=0)continue;const f=H.fx(u),max=u.maxHp*cap;if(f.shieldMax!==max){if(f.shieldMax===undefined)f.shield=max;f.shieldMax=max;f.shieldDelay=5;f.shieldName='Mana ward';}
   const d=g.def(u);if(d.heal)for(const t of H.allies(g,u,3,v=>v.hp<v.maxHp))H.heal(g,t,3*dt);
   if(GOLEM.includes(d.building)&&H.has(g,p.id,'wizards_armor2')&&(!u.order||u.order.kind==='hold')&&u.hp<u.maxHp)H.heal(g,u,3*dt);}},
 abilities:{
  arcanebolt:{target:'enemy',range:7,cooldown:14,valid:(g,u,t)=>t.kind==='unit'||t.kind==='building',use(g,u,t,H){g.damage(t,28,u);g.effects.push({kind:'impact',x:t.x,y:t.y,owner:u.owner,time:.4,max:.4});},ai(g,u,H){return H.enemies(g,u,7,e=>e.kind==='unit').sort((a,b)=>a.hp-b.hp)[0]||false;}},
  polymorph:{target:'enemy',range:6,cooldown:30,valid:(g,u,t)=>t.kind==='unit',use(g,u,t,H){H.fx(t).polyUntil=g.time+8;g.effects.push({kind:'heal',x:t.x,y:t.y,owner:u.owner,time:1,max:1});},
   ai(g,u,H){return H.enemies(g,u,6,t=>t.kind==='unit'&&!(t.fx?.polyUntil>g.time)).sort((a,b)=>(g.def(b).cost?.[0]||0)-(g.def(a).cost?.[0]||0))[0]||false;}}
 },
 powers:{
  fireball:{target:'point',cost:[0,0,40,0],cooldown:45,cooldownFor:(g,b,pt,H)=>grandNear(g,b,pt,H)?22:45,use(g,b,pt,ids,H){const hit=H.near(g,pt,2.5,e=>e.owner!==undefined&&g.hostile(e.owner,b.owner),'all').filter(e=>e.kind==='unit'||e.kind==='building');H.boom(g,{...pt,owner:b.owner},2.5);for(const e of hit)g.damage(e,45,{owner:b.owner});},
   ai:(g,b,H)=>cluster(g,b,H,e=>g.hostile(e.owner,b.owner),3)},
  mend:{target:'point',cost:[0,0,30,0],cooldown:50,cooldownFor:(g,b,pt,H)=>grandNear(g,b,pt,H)?25:50,use(g,b,pt,ids,H){const own=H.near(g,pt,4,e=>e.owner===b.owner&&e.hp<e.maxHp);if(!own.length)return false;for(const e of own)H.heal(g,e,80);},
   ai:(g,b,H)=>cluster(g,b,H,e=>e.owner===b.owner&&e.hp<e.maxHp*.6,3,4)},
  blink:{target:'point',cost:[0,0,35,0],cooldown:70,use(g,b,pt,ids,H){const group=H.near(g,b,6,e=>e.owner===b.owner&&!g.def(e).worker&&!g.def(e).naval);if(!group.length)return false;group.forEach((e,i)=>{const a=i*.7;e.x=pt.x+Math.cos(a)*(.6+i*.15);e.y=pt.y+Math.sin(a)*(.6+i*.15);e.order=null;e.path=[];e.destination=null;});g.effects.push({kind:'heal',x:pt.x,y:pt.y,owner:b.owner,time:1,max:1});}},
  quagmire:{target:'point',cost:[0,0,25,0],cooldown:40,cooldownFor:(g,b,pt,H)=>grandNear(g,b,pt,H)?20:40,use(g,b,pt,ids,H){const hit=H.near(g,pt,3,e=>g.hostile(e.owner,b.owner));for(const e of hit)H.slow(g,e,.6,8);g.effects.push({kind:'impact',x:pt.x,y:pt.y,owner:b.owner,time:.8,max:.8});},
   ai:(g,b,H)=>cluster(g,b,H,e=>g.hostile(e.owner,b.owner),4,3)},
  aegis:{target:'point',cost:[0,0,50,0],cooldown:90,cooldownFor:(g,b,pt,H)=>grandNear(g,b,pt,H)?45:90,use(g,b,pt,ids,H){const own=H.near(g,pt,3.5,e=>e.owner===b.owner);if(!own.length)return false;for(const e of own){H.fx(e).invulnUntil=g.time+4;g.effects.push({kind:'heal',x:e.x,y:e.y,owner:b.owner,time:.8,max:.8});}},
   ai:(g,b,H)=>cluster(g,b,H,e=>e.owner===b.owner&&g.time-(e.hitAt??-99)<2&&e.hp<e.maxHp*.5,3,3.5)},
  meteor:{target:'point',cost:[0,0,120,40],cooldown:180,cooldownFor:(g,b,pt,H)=>grandNear(g,b,pt,H)?90:180,use(g,b,pt,ids,H){const hit=H.near(g,pt,3,e=>e.owner!==undefined&&g.hostile(e.owner,b.owner),'all').filter(e=>e.kind==='unit'||e.kind==='building');H.boom(g,{...pt,owner:b.owner},3);for(const e of hit)g.damage(e,200,{owner:b.owner});},
   ai:(g,b,H)=>cluster(g,b,H,e=>g.hostile(e.owner,b.owner),5,3)}
 }
});
})(globalThis);
