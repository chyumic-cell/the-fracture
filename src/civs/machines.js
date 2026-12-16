'use strict';
// Machines: the network. Energy shields, powered production, salvage, recall, overclock and fortress mode.
(function(root){
const M=root.FractureCivMechanics||(typeof require!=='undefined'?require('../civ-mechanics.js'):null);
const NODES=['machines_b0','machines_b1','machines_b2'],PRODUCTION=['inf','armor','air','elite','dock','counter'];
M.register('machines',{
 identity:'The network: recharging energy shields, production that needs power, salvage from every wreck, Recall, Overclock and Fortress Mode.',
 data(h){
  h.f.autonomousEconomy=true;h.f.startUnits=['machines_u2','machines_u2','machines_u3'];
  for(const name of ['Blade Drone','Pulse Sentry','Recon Spider']){const u=h.unit(name);u.builder=true;u.mechanicalRepair=true;}
  h.move('Blade Drone','Central Kernel');
  for(const b of h.f.buildings)if(['extractor','deepMine'].includes(b.kind)){b.autonomousRate=b.kind==='deepMine'?2.4:3;b.civilizationPurpose='Autonomous '+b.resource+' extraction; no assigned workers.';}

  for(const n of ['Blade Drone','Pulse Sentry'])h.ability(n,'overcharge','Shield Overcharge','Instantly refills its energy shield and doubles it for 5 seconds. 25 s recharge.');
  {const u=h.unit('Pulse Sentry');u.armor=(u.armor||0)+1;u.cost[1]+=10;}
  // One notch up after rounds 10-11 (Machines lost field fights 0.4 to 1 in value; the line units traded about 0.5).
  for(const n of ['Blade Drone','Pulse Sentry']){const u=h.unit(n);u.hp=Math.round(u.hp*1.1);u.damage=Math.round(u.damage*1.1*10)/10;}
  h.purpose('Reclamation Station','Network node and salvage yard: any unit destroyed within 10 tiles, yours or the enemy\'s, returns 20% of its Ore cost. Powers production within 10 tiles and builds Repair Drones.');
  h.move('Repair Drone','Reclamation Station');
  h.traits('Blade Drone','Builder and mechanical repair unit. Every machine carries an energy shield worth 30% of its health that recharges after 6 seconds without damage.');
  const retired=h.unit('Construction Drone');retired.retired=true;retired.worker=false;retired.builder=true;h.f.units=h.f.units.filter(u=>u!==retired);
  h.ability('Command Relay','recall','Recall','Teleports up to 10 of your units within 6 tiles back to the Central Kernel. 90 s recharge.');
  h.ability('Hunter-Killer','overclock','Overclock','+60% attack speed for 6 seconds, then shuts down for 3 seconds. 25 s recharge.');
  h.ability('Juggernaut','fortress','Fortress Mode','Toggle. Cannot move; +50% range and shields recharge twice as fast. Switching takes 3 seconds.');
  h.purpose('Charge Node','Population housing and a power node: production buildings within 10 tiles of the Central Kernel, a Charge Node or a Reclamation Station work at full speed; unpowered production runs at half speed.');
  h.trait('machines_weapons1','Target Sharing','Machines deal 20% more damage to a target another machine hit in the last 2 seconds.');
  h.trait('machines_armor1','Shield Capacitors','Energy shields hold 50% of health instead of 30%.');
  h.trait('machines_weapons2','Distributed Interception','Anti-air hits on aircraft also strike a second aircraft within 3 tiles for half damage.');
  h.trait('machines_armor2','Ablative Plating','The first 30 damage a machine takes every 15 seconds is absorbed.');
  h.trait('machines_weapons3','Network Overcharge','Powered production runs 25% faster.');
  h.trait('machines_armor3','Salvage Protocols','Salvage returns 35% of Ore cost instead of 20%.');
  // No walls and no plain guard tower: the Defense Node becomes a Force-Field Projector, and every
  // machine structure carries its own point-defense turret.
  const node=h.rename('Defense Node','Force-Field Projector');node.hp=Math.round(node.hp*1.15);
  h.purpose('Force-Field Projector','Projects a visible force-field dome 7 tiles across. Enemies inside move more slowly and attack more slowly; every machine structure inside the dome thickens the field (the first counts fully, each further one half as much as the one before). Destroy the projectors to bring the dome down. Its turret also fires.');
  h.f.buildings=h.f.buildings.filter(b=>b.kind!=='wall');
  for(const b of h.f.buildings)if(!['defense','hq','wall','trap','deepMine'].includes(b.kind)&&!b.armed){b.armed=true;b.damage=b.damage||7;b.range=b.range||6;b.cooldown=b.cooldown||1.6;}
 },
 productionMul(g,b,H){if(!PRODUCTION.includes(g.def(b).kind))return 1;const powered=H.ownBuildingNear(g,b.owner,b,10,NODES);if(!powered)H.float(g,b,'Unpowered: half speed','#ff9a7a',{gap:6});return powered?(H.has(g,b.owner,'machines_weapons3')?1.25:1):.5;},
 outgoing(g,u,t,info,H){const s=t.fx?.machineHit;return H.has(g,u.owner,'machines_weapons1')&&s&&s.at>g.time-2&&s.by!==u.id?1.2:1;},
 afterHit(g,u,t,v,info,H){H.fx(t).machineHit={by:u.id,at:g.time};
  if(H.has(g,u.owner,'machines_weapons2')&&t.kind==='unit'&&g.def(t).air&&g.def(u).aa){const o=H.enemies(g,u,99,e=>e!==t&&e.kind==='unit'&&g.def(e).air&&H.dist(e,t)<=3)[0];if(o)H.hurt(g,o,v*.5,u.owner);}},
 incoming(g,e,v,src,info,H){if(e.kind==='unit'&&H.has(g,e.owner,'machines_armor2')){const f=H.fx(e);if(!(f.ablativeAt>g.time)){f.ablativeAt=g.time+15;v-=Math.min(30,v);}}return v;},
 anyDeath(g,p,e,source,H){if(e.kind!=='unit'||!H.ownBuildingNear(g,p.id,e,10,['machines_b2']))return;const share=H.has(g,p.id,'machines_armor3')?.35:.2,n=Math.round((g.def(e).cost?.[0]||0)*share);p.stock[0]+=n;if(n>0)H.float(g,{x:e.x,y:e.y,owner:p.id},'Salvage +'+n+' Ore','#8fd3ff',{force:true});},
 tick(g,p,dt,H){const cap=H.has(g,p.id,'machines_armor1')?.5:.3;
  for(const u of g.entitiesByKind('unit')){if(u.owner!==p.id||u.hp<=0)continue;const f=H.fx(u),max=u.maxHp*cap;if(f.shieldMax!==max){if(f.shieldMax===undefined)f.shield=max;f.shieldMax=max;}f.shieldRate=f.deployed?.24:.12;
   if(f.overheatAt&&f.overheatAt<=g.time){f.overheatAt=0;f.stunUntil=g.time+3;}}},
 abilities:{
  overcharge:{target:'none',cooldown:25,use(g,u,t,H){const f=H.fx(u);if(!f.shieldMax)return false;f.shield=f.shieldMax*2;H.ring(g,u,1,'#8fd3ff',u.owner);},ai(g,u,H){const f=u.fx||{};return f.shieldMax&&(f.shield||0)<f.shieldMax*.3&&H.enemies(g,u,7).length>0;}},
  recall:{target:'none',cooldown:90,use(g,u,t,H){const k=g.entitiesByKind('building').find(b=>b.owner===u.owner&&b.type==='machines_b0'&&b.hp>0);if(!k)return false;const group=[u,...H.allies(g,u,6,v=>v.owner===u.owner&&!g.def(v).worker)].slice(0,10);
    group.forEach((v,i)=>{const a=i*.63;v.x=k.x+Math.cos(a)*(3+i*.2);v.y=k.y+Math.sin(a)*(3+i*.2);v.order=null;v.path=[];v.destination=null;g.effects.push({kind:'heal',x:v.x,y:v.y,owner:v.owner,time:.8,max:.8});});},
   ai(g,u,H){const near=H.allies(g,u,6,v=>v.owner===u.owner);return H.enemies(g,u,8).length>=3&&near.length>=3&&near.reduce((n,v)=>n+v.hp/v.maxHp,0)/near.length<.4;}},
  overclock:{target:'none',cooldown:25,use(g,u,t,H){const f=H.fx(u);f.hasteUntil=g.time+6;f.haste=.6;f.overheatAt=g.time+6;},ai(g,u,H){return H.enemies(g,u,g.range(u)+.5).length>0;}},
  fortress:{target:'toggle',use(g,u,t,H){const f=H.fx(u);f.deployed=!f.deployed;f.deployRange=1.5;f.deployingUntil=g.time+3;},
   ai(g,u,H){const f=u.fx||{},r=g.def(u).range;if(f.deployingUntil>g.time)return false;return f.deployed?!H.enemies(g,u,r*1.7).length:H.enemies(g,u,r*1.5).length>=2;}}
 }
});
})(globalThis);
