'use strict';
// Colony Insects: the hive. Workers become buildings, pheromone ground, the swarm, acid and burrowing sappers.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const GROUND=['insects_b0','insects_b2','insects_b6'],MORPH=['inf','armor','air','lab','elite','defense','counter','support','depot','market','dock'],insect=(g,e)=>e.kind==='unit'&&g.players[e.owner]?.faction==='insects';
const onGround=(g,u,H)=>H.ownBuildingNear(g,u.owner,u,12,GROUND);
M.register('insects',{
 identity:'The hive: workers turn into the buildings they make, pheromone ground speeds and heals the swarm, and every nearby insect makes the others stronger.',
 data(h){
  h.ability('Soldier Ant','frenzy','Frenzy','+40% attack speed for 5 seconds; every insect within 4 tiles adds 5% more. 18 s recharge.');
  {const u=h.unit('Soldier Ant');u.cost=u.cost.map(v=>Math.round(v*.75));u.hp=Math.round(u.hp*.8);u.time=Math.round((u.time||20)*.8);}
  // Morphing: the builder is consumed, so the structure itself is cheaper.
  for(const b of h.f.buildings)if(MORPH.includes(b.kind)&&b.cost)b.cost=b.cost.map(v=>Math.round(v*.8));
  h.f.buildings=h.f.buildings.filter(b=>b.kind!=='wall');// pheromone ground holds the hive, not walls
  h.brood('Soldier Ant',5);h.brood('Acid Spitter',3);h.brood('Warrior Lancer',2);
  const ant=h.unit('Worker Ant');ant.cost=ant.cost.map(v=>Math.round(v*.7));ant.time=Math.round(ant.time*.7);
  h.traits('Worker Ant','Morphing: a Worker Ant becomes the production, research or defence structure it builds and is consumed; those structures cost 20% less, and Worker Ants are 30% cheaper and quicker to hatch. Collectors, housing and the Queen Chamber are built normally.','Pheromone ground: within 12 tiles of the Queen Chamber, a Nutrient Extractor or a Pheromone Relay, insects move 25% faster and regenerate 1 health per second.','Swarm: insects deal 5% more damage for each insect within 4 tiles, up to +25%.');
  h.purpose('Nutrient Extractor','Spreads pheromone ground for 12 tiles and feeds royal jelly: insects within 8 tiles regenerate 2 health per second. Hatches Scout Ant foragers.');
  h.move('Scout Ant','Nutrient Extractor');
  h.purpose('Pheromone Relay','Spreads pheromone ground for 12 tiles: insects there move 25% faster and regenerate.');
  h.ability('Sapper Termite','burrow','Burrow','Toggle. Hidden while burrowed and still. Unburrowing beside an enemy building detonates the sapper for 150 damage.');
  h.traits('Royal Guard','Brood Guard: insects within 4 tiles take 20% less damage.');
  h.traits('Bombardier Caste','Acid shells leave a corrosive pool: enemies within 1.5 tiles of the impact burn for 4 damage per second for 4 seconds.');
  h.trait('insects_weapons1','Armor-Cracking Mandibles','Melee hits strip 1 armor for 6 seconds, stacking to 4.');
  h.trait('insects_armor1','Molting','Insects regenerate 3 health per second after 6 seconds out of combat.');
  h.trait('insects_weapons2','Acid Glands','Ranged insect hits burn for 3 damage per second for 3 seconds.');
  h.trait('insects_armor2','Resin Bulwark','Siege castes take 30% less melee damage.');
  h.trait('insects_weapons3','Paralytic Sting','Flying insects slow ground targets by 40% for 2 seconds.');
  h.trait('insects_armor3','Swarm Flight','Flying insects move 20% faster.');
 },
 outgoing(g,u,t,info,H){if(u.kind!=='unit')return 1;const n=Math.min(5,Math.floor(H.allies(g,u,4,v=>insect(g,v)).reduce((s,v)=>s+1/(g.def(v).brood||1),0)));if(n>=3)H.float(g,u,'Swarm +'+n*5+'%','#c9e07a',{gap:5});return 1+n*.05;},
 afterHit(g,u,t,v,info,H){const d=g.def(u);
  if(H.has(g,u.owner,'insects_weapons1')&&info.melee)H.shred(g,t,1,4,6);
  if(H.has(g,u.owner,'insects_weapons2')&&info.ranged&&!d.air){H.dot(g,t,'acid',3,3,u.owner);H.float(g,t,'Acid','#b8e04a',{gap:2.5});}
  if(H.has(g,u.owner,'insects_weapons3')&&d.air&&t.kind==='unit'&&!g.def(t).air)H.slow(g,t,.4,2);
  if(d.name==='Bombardier Caste')for(const e of H.enemies(g,t,1.5))H.dot(g,e,'acidpool',4,4,u.owner);},
 incoming(g,e,v,src,info,H){if(e.kind!=='unit')return v;
  if(H.allies(g,e,4,a=>g.def(a).name==='Royal Guard').length||g.def(e).name==='Royal Guard')v*=.8;
  if(H.has(g,e.owner,'insects_armor2')&&info.melee&&g.def(e).role==='siege')v*=.7;return v;},
 speedMul(g,u,H){let m=onGround(g,u,H)?1.25:1;if(g.def(u).air&&H.has(g,u.owner,'insects_armor3'))m*=1.2;return m;},
 tick(g,p,dt,H){
  for(const u of g.entitiesByKind('unit')){if(u.owner!==p.id||u.hp<=0||u.embarkedBy||u.hp>=u.maxHp)continue;
   if(onGround(g,u,H)){H.heal(g,u,1*dt);H.float(g,u,'Pheromone ground','#c9e07a',{gap:12});}if(H.ownBuildingNear(g,p.id,u,8,['insects_b2']))H.heal(g,u,2*dt);if(H.has(g,p.id,'insects_armor1')&&g.time-(u.hitAt??-99)>6)H.heal(g,u,3*dt);}
  for(const b of g.entitiesByKind('building')){if(b.owner!==p.id||b.hp<=0)continue;
   if(b.progress<1&&!b.morphBuilder&&MORPH.includes(g.def(b).kind)){const w=g.entitiesByKind('unit').find(u=>u.owner===p.id&&u.hp>0&&u.order?.kind==='build'&&u.order.target===b.id);if(w)b.morphBuilder=w.id;}
   else if(b.progress>=1&&b.morphBuilder){const w=g.entity(b.morphBuilder);b.morphBuilder=0;if(w&&w.hp>0&&MORPH.includes(g.def(b).kind)&&H.dist(w,b)<6){w.hp=0;g.effects.push({kind:'heal',x:b.x,y:b.y,owner:p.id,time:1,max:1});H.float(g,b,'Worker morphed into '+g.def(b).name,'#c9e07a',{force:true,big:true});}}}},
 abilities:{
  frenzy:{target:'none',cooldown:18,use(g,u,t,H){const f=H.fx(u),n=Math.min(5,Math.floor(H.allies(g,u,4,v=>insect(g,v)).reduce((s,v)=>s+1/(g.def(v).brood||1),0)));f.hasteUntil=g.time+5;f.haste=.4+n*.05;},ai(g,u,H){return H.enemies(g,u,2.5,e=>e.kind==='unit').length>0;}},
  burrow:{target:'toggle',use(g,u,t,H){const f=H.fx(u);if(!f.burrowed){g.order([u.id],{kind:'hold'});g.civBurrow(u,true);return;}
    g.civBurrow(u,false);const b=H.enemies(g,u,2.5,e=>e.kind==='building',)[0]||H.near(g,u,2.5,e=>e.owner!==undefined&&g.hostile(e.owner,u.owner),'building')[0];if(b){H.hurt(g,b,150,u.owner);H.boom(g,u,2);H.float(g,b,'Sapper detonation -150','#ffb36b',{force:true,big:true});u.hp=0;}},
   ai(g,u,H){const f=u.fx||{},b=H.near(g,u,2.5,e=>e.owner!==undefined&&g.hostile(e.owner,u.owner),'building')[0];if(f.burrowed)return !!b;return !!b||(H.enemies(g,u,6).length>0&&u.hp<u.maxHp*.5);}}
 }
});
})(globalThis);
