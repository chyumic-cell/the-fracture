'use strict';
// Night Kingdom: undeath and blood. Corpses rise as revenants, vampires feed, lycans turn feral.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const vampire=(g,u)=>/Vampire/.test(g.def(u).name),lycan=(g,u)=>/^Lycan/.test(g.def(u).name),revenant=(g,u)=>g.def(u).building==='night_b6';
M.register('night',{
 identity:'Undeath and blood: the Revenant Laboratory raises the fallen of either side, vampires heal by feeding, and wounded lycans turn feral.',
 data(h){
  h.ability('Vampire Duelist','bloodfrenzy','Blood Frenzy','Feeds on the fight: heals 30 health and attacks 30% faster for 5 seconds. 22 s recharge.');
  h.traits('Ghoul Laborer','Blood: vampires heal 20% of the damage they deal.','Feral: lycans deal 40% more damage below half health.');
  h.purpose('Revenant Laboratory','Raises the fallen: every 6 seconds, a biological corpse within 10 tiles of the laboratory or 6 tiles of a Blood Mage rises as one of your Revenant Soldiers for 20 Ore, while you have room. Also trains revenants and horrors.');
  for(const n of ['Vampire Operative','Vampire Duelist','Vampire Marksman','Ancient Vampire'])h.traits(n,'Blood: heals 20% of the damage it deals (35% with Vampire Ballistic Weave).');
  for(const n of ['Lycan Tracker','Lycan Assault Trooper','Lycan Heavy Fighter'])h.traits(n,'Feral: deals 40% more damage below half health.');
  h.traits('Blood Mage','Necromancy: while you have a Revenant Laboratory, corpses within 6 tiles of a Blood Mage rise as Revenant Soldiers.');
  h.ability('Lycan Tracker','howl','Howl','Lycans within 6 tiles attack 30% faster and move 20% faster for 6 seconds. 30 s recharge.');
  h.ability('Vampire Operative','mesmerize','Mesmerize','Stuns an enemy unit within 5 tiles for 2.5 seconds. 20 s recharge.');
  h.ability('Ancient Vampire','drain','Blood Drain','Deals 30 damage to every enemy within 4 tiles and heals by the total. 25 s recharge.');
  h.ability('Wraith','phase','Phase','Cannot be targeted or harmed for 3 seconds. 20 s recharge.');
  h.ability('Blood Mage','rite','Blood Rite','Spends 3 Blood to heal units within 5 tiles by 40. 30 s recharge.');
  h.traits('Stitched Horror','Bursts on death, poisoning enemies within 2.5 tiles for 6 damage per second for 5 seconds.');
  h.trait('night_weapons1','Vampire Anatomical Marksmanship','Vampire Marksmen land 15% of shots as triple-damage headshots.');
  h.trait('night_armor1','Vampire Ballistic Weave','Vampires heal 35% of the damage they deal instead of 20%.');
  h.trait('night_weapons2','Lycan Pack Strikes','Lycans deal 6% more damage for each lycan within 5 tiles, up to +24%.');
  h.trait('night_armor2','Lycan Dermal Regeneration','Lycans regenerate 2 health per second.');
  h.trait('night_weapons3','Revenant Ordnance Binding','Revenants explode on death for 30 damage within 2 tiles.');
  h.trait('night_armor3','Revenant Reinforced Bodies','Each revenant rises once at 30% health when first destroyed.');
 },
 outgoing(g,u,t,info,H){const d=g.def(u);let m=1;
  if(lycan(g,u)){if(u.hp<u.maxHp*.5){m*=1.4;H.float(g,u,'Feral +40%','#ff8a6a',{gap:5});}if(H.has(g,u.owner,'night_weapons2'))m*=1+.06*Math.min(4,H.allies(g,u,5,v=>lycan(g,v)).length);}
  if(d.name==='Vampire Marksman'&&H.has(g,u.owner,'night_weapons1')&&Math.random()<.15){m*=3;H.float(g,t,'Critical x3','#ff6a6a',{gap:1});}return m;},
 afterHit(g,u,t,v,info,H){if(vampire(g,u))H.favor(g,g.players[u.owner],v*.03,u);if(vampire(g,u)&&u.hp<u.maxHp){H.heal(g,u,v*(H.has(g,u.owner,'night_armor1')?.35:.2));const f=H.fx(u);if(!(f.feedFx>g.time)){f.feedFx=g.time+1.5;g.effects.push({kind:'heal',x:u.x,y:u.y,owner:u.owner,time:.7,max:.7});H.float(g,u,'Feeds','#ff6a8a',{gap:3});}}},
 incoming(g,e,v,src,info,H){if(e.kind==='unit'&&revenant(g,e)&&H.has(g,e.owner,'night_armor3')&&!e.rose&&H.wouldKill(g,e,v)){e.rose=true;e.hp=e.maxHp*.3;g.effects.push({kind:'heal',x:e.x,y:e.y,owner:e.owner,time:1,max:1});H.float(g,e,'Rises again!','#c8b0ff',{force:true,big:true});return 0;}return v;},
 onDeath(g,e,source,H){if(e.kind!=='unit')return;const d=g.def(e);if(d.biological&&!e.summoned&&!d.worker)H.favor(g,g.players[e.owner],1,e);
  if(d.name==='Stitched Horror')for(const x of H.enemies(g,e,2.5))H.dot(g,x,'horror',6,5,e.owner);
  if(revenant(g,e)&&H.has(g,e.owner,'night_weapons3')){for(const x of H.enemies(g,e,2))H.hurt(g,x,30,e.owner);H.boom(g,e,2);}},
 tick(g,p,dt,H){const regen=H.has(g,p.id,'night_armor2');
  for(const u of g.entitiesByKind('unit'))if(u.owner===p.id&&u.hp>0&&u.hp<u.maxHp&&regen&&lycan(g,u))H.heal(g,u,2*dt);
  const labs=g.entitiesByKind('building').filter(b=>b.owner===p.id&&b.type==='night_b6'&&b.hp>0&&b.progress>=1);if(!labs.length)return;
  p.raiseClock=(p.raiseClock||0)+dt;if(p.raiseClock<6)return;p.raiseClock=0;
  const mages=g.entitiesByKind('unit').filter(u=>u.owner===p.id&&u.hp>0&&!u.embarkedBy&&g.def(u).name==='Blood Mage');
  const type=root.FD.factions.night.units.find(u=>u.name==='Revenant Soldier'),body=g.effects.find(e=>e.kind==='corpse'&&e.time>1&&root.FD.units[e.type]?.biological&&(labs.some(b=>H.dist(b,e)<=10)||mages.some(m=>H.dist(m,e)<=6)));
  if(!type||!body||p.stock[0]<20||g.population(p.id)+(type.pop||1)>g.capacity(p.id))return;
  p.stock[0]-=20;body.time=0;const r=H.spawn(g,type.id,p.id,body.x,body.y);if(r){H.float(g,r,'The dead rise','#c8b0ff',{force:true,big:true});H.ring(g,r,1.5,'#c8b0ff',p.id);}},
 abilities:{
  bloodfrenzy:{target:'none',cooldown:22,use(g,u,t,H){H.heal(g,u,30);const f=H.fx(u);f.hasteUntil=g.time+5;f.haste=.3;},ai(g,u,H){return H.enemies(g,u,2.5,e=>e.kind==='unit').length>0&&u.hp<u.maxHp*.8;}},
  drain:{target:'none',cooldown:25,use(g,u,t,H){const hit=H.enemies(g,u,4);if(!hit.length)return false;for(const e of hit)H.hurt(g,e,30,u.owner);H.heal(g,u,30*hit.length);},ai(g,u,H){return H.enemies(g,u,4).length>=2||u.hp<u.maxHp*.4&&H.enemies(g,u,4).length>0;}},
  phase:{target:'none',cooldown:20,use(g,u,t,H){H.fx(u).phaseUntil=g.time+3;},ai(g,u,H){return u.hp<u.maxHp*.5&&g.time-(u.hitAt??-99)<1;}},
  howl:{target:'none',cooldown:30,use(g,u,t,H){const pack=[u,...H.allies(g,u,6,v=>lycan(g,v))];for(const v of pack){const f=H.fx(v);f.hasteUntil=g.time+6;f.haste=.3;f.moveHaste=.2;g.effects.push({kind:'heal',x:v.x,y:v.y,owner:u.owner,time:.6,max:.6});}},ai(g,u,H){return H.enemies(g,u,7).length>=2&&H.allies(g,u,6,v=>lycan(g,v)).length>=2;}},
  mesmerize:{target:'enemy',range:5,cooldown:20,valid:(g,u,t)=>t.kind==='unit',use(g,u,t,H){H.stun(g,t,2.5);},ai(g,u,H){return H.enemies(g,u,5,t=>t.kind==='unit').sort((a,b)=>b.maxHp-a.maxHp)[0]||false;}},
  rite:{target:'none',cooldown:30,use(g,u,t,H){const hurt=H.allies(g,u,5,v=>v.hp<v.maxHp),p=g.players[u.owner];if(!hurt.length||(p.special||0)<3)return false;p.special-=3;for(const v of hurt)H.heal(g,v,40);},ai(g,u,H){return (g.players[u.owner].special||0)>=3&&H.allies(g,u,5,v=>v.hp<v.maxHp*.6).length>=3;}}
 }
});
})(globalThis);
