'use strict';
(function(root){
const D=root.FD||(typeof require!=='undefined'?require('./data.js'):null),C=root.FractureCombat||(typeof require!=='undefined'?require('./combat.js'):null);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), alive=e=>e&&e.hp>0;
const sumCost=(a,b,k=1)=>a.map((v,i)=>v+(b?.[i]||0)*k);
// A reachable open tile beside a site on the site's own level: from below a cliff the top stays unexplored.
function sameLevelSpot(g,p,w,n){const h=g.height(n.x,n.y);let best=null;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const x=Math.floor(n.x)+dx+.5,y=Math.floor(n.y)+dy+.5;if(Math.hypot(dx,dy)<1.4||x<1||y<1||x>g.n-2||y>g.n-2||g.height(x,y)!==h||g.blocked(x,y,false,p.id))continue;const path=g.path(w,{x,y}),end=path.at(-1)||w;if(Math.hypot(end.x-x,end.y-y)>.6)continue;if(!best||path.length<best.c)best={x,y,c:path.length};}return best||(g.approach?g.approach(w,n,1.2):n);}
const definition=e=>e?.kind==='unit'?D.units[e.type]:D.buildings[e?.type];
const queueOf=b=>b.queue||[];
// Identify narrow passages on the map between the AI's base and known enemy positions.
// A choke point is a walkable tile where the number of walkable tiles in a small radius
// is unusually low — a bottleneck. Only considers explored terrain on paths toward enemies.
function counterDemand(u,known,army,time,adaptive=false){
 const enemies=known.filter(e=>e.kind==='unit'&&D.units[e.type]?.damage>0&&time-(e.seenAt??time)<75);
 if(!enemies.length)return 0;
 let score=0,total=0;
 for(const e of enemies){const t=D.units[e.type],fresh=Math.max(.15,1-(time-(e.seenAt??time))/75);
  const effective=a=>(t.air&&!a.aa||a.airOnly&&!t.air)?0:C.multiplier(a,t);
  const covered=army.filter(a=>a.damage>0&&effective(a)>=1.25).length;
  score+=fresh*(effective(u)-1)*24/(1+covered*.25);total+=fresh;
 }
 return Math.max(-24,Math.min(adaptive?36:24,score/Math.max(1,total)*(adaptive?1.5:1)));
}
// Intelligence on every opponent, kept per owner from what this player has actually seen (no hidden knowledge):
//  - each enemy fighter seen, with when and where; it fades over five minutes once out of sight, and is struck off when
//    it is seen to die or its last position is in view and empty;
//  - enemy production buildings seen: an aerie or a foundry announces the units it can train before they appear;
//  - the trend: roles that grew since the sighting three minutes earlier weigh more, so a rival switching to air or
//    armor is answered while it switches, not after its new army arrives;
//  - how much each opponent matters now: armies seen near our base, the target of our own operation, the biggest
//    army. In a free-for-all the nearest danger shapes production most, the others still count.
// The result is an expected enemy army that unit choice counters. Everyone does this, so counters meet counters
// and armies keep shifting: that is intended.
function updateIntel(g,p,ctx,time){
 const I=p.aiIntel||(p.aiIntel={foes:{},at:time}),home=p.home||{x:0,y:0};
 const visible=(ctx.enemy||[]).filter(e=>e.hp>0&&e.owner!=null&&e.owner>=0&&e.owner!==p.id);
 const foe=o=>I.foes[o]||(I.foes[o]={units:{},buildings:{},near:-1e9,past:null,pastAt:time});
 for(const e of visible){const F=foe(e.owner);
  if(e.kind==='unit'){const d=D.units[e.type];if(!d||d.worker||!(d.damage>0)||d.transport||d.role==='merchant')continue;F.units[e.id]={type:e.type,at:time,x:e.x,y:e.y};if(distance(e,home)<26)F.near=time;}
  else if(e.kind==='building'){const d=D.buildings[e.type];if(d&&['inf','counter','armor','air','elite','dock'].includes(d.kind))F.buildings[e.id]={type:e.type,at:time,x:e.x,y:e.y};else if(d?.kind==='hq')F.base={x:e.x,y:e.y,at:time};}}
 const seen=q=>typeof g.visible==='function'&&g.visible(p.id,{x:q.x,y:q.y});
 for(const F of Object.values(I.foes)){
  // A unit not updated this pass whose last position is in view has gone (moved off or died): struck off.
  for(const [id,r] of Object.entries(F.units))if(time-r.at>420||r.at<time&&seen(r))delete F.units[id];
  for(const [id,r] of Object.entries(F.buildings))if(r.at<time&&seen(r))delete F.buildings[id];
  if(time-F.pastAt>=180){F.past=roleCount(F,time);F.pastAt=time;}}
 I.at=time;return I;
}
function roleCount(F,time){const r={};for(const u of Object.values(F.units)){const d=D.units[u.type];if(!d)continue;r[d.role]=(r[d.role]||0)+Math.max(.2,1-Math.max(0,time-u.at-30)/300);}return r;}
// Expected enemy army as a list of entries ({kind,type,seenAt}) the counter logic reads, most 48.
function intelArmy(g,p,time,targetOwner){
 const I=p.aiIntel||{foes:{}};const owners=Object.keys(I.foes).map(Number).filter(o=>g.players?.[o]&&g.players[o].defeatedAt==null&&(!g.hostile||g.hostile(p.id,o)));
 const size=o=>Object.keys(I.foes[o].units).length,biggest=Math.max(1,...owners.map(size),1);
 const weights=new Map();
 for(const o of owners){const F=I.foes[o];let threat=1+(time-F.near<150?1.2:0)+(o===targetOwner?.6:0)+size(o)/biggest*.4;
  const now=roleCount(F,time),past=F.past||{};
  for(const u of Object.values(F.units)){const d=D.units[u.type];if(!d)continue;const fade=Math.max(.2,1-Math.max(0,time-u.at-30)/300),grow=(now[d.role]||0)>(past[d.role]||0)*1.3+2?1.5:1;weights.set(u.type,(weights.get(u.type)||0)+fade*grow*threat);}
  // Production seen: each building stands for two of the combat units it can train.
  for(const b of Object.values(F.buildings)){if(time-b.at>600)continue;const can=Object.values(D.units).filter(u=>u.building===b.type&&u.damage>0&&!u.worker&&!u.transport&&u.role!=='scout'&&u.role!=='merchant');for(const u of can)weights.set(u.id,(weights.get(u.id)||0)+2*threat/can.length);}}
 // Before much is seen (rivals unfound, or a dozen fighters sighted at most), the likeliest army fills the picture: each
 // rival civilization's fighters that are plausible by now (basic infantry first, heavier units from six minutes, elites
 // and giants from fifteen). Civilizations are known from the match setup; sightings replace the guess as they come in.
 const sightedTotal=owners.reduce((n,o)=>n+size(o),0),allRivals=(g.players||[]).filter(o=>o.id!==p.id&&o.defeatedAt==null&&(!g.hostile||g.hostile(p.id,o.id)));
 if(sightedTotal<12)for(const r of allRivals){const f=D.factions[r.faction];if(!f)continue;const rare=u=>u.cost[1]+u.cost[2]+u.cost[3]*2,plausible=f.units.filter(u=>u.damage>0&&!u.worker&&!u.naval&&!u.transport&&!u.summonOnly&&!(u.special>0)&&!['scout','merchant','navalMerchant'].includes(u.role)&&(rare(u)===0||time>360&&rare(u)<120||time>900));
  const share=(12-sightedTotal)/Math.max(1,allRivals.length)/Math.max(1,plausible.length);for(const u of plausible)weights.set(u.id,(weights.get(u.id)||0)+share*(rare(u)===0&&time<900?3:1));}
 const total=[...weights.values()].reduce((a,b)=>a+b,0);if(!total)return[];const scale=Math.min(1,48/total),out=[];
 // Largest-remainder rounding keeps the proportions when many types each carry a small weight.
 const want=Math.max(1,Math.round(total*scale)),rows=[...weights.entries()].map(([type,w])=>({type,exact:w*scale,n:Math.floor(w*scale)}));let left=want-rows.reduce((n,r)=>n+r.n,0);
 for(const r of [...rows].sort((a,b)=>(b.exact-b.n)-(a.exact-a.n)))if(left-->0)r.n++;
 for(const r of rows.sort((a,b)=>b.exact-a.exact))for(let i=0;i<r.n&&out.length<48;i++)out.push({kind:'unit',type:r.type,seenAt:time,intel:true});
 return out;
}
function findChokePoints(g,p,config){
 const state=p.aiState||(p.aiState={});
 if(g.time<(state.chokeReviewAt||0))return state.chokePoints||[];
 state.chokeReviewAt=g.time+20;
 const probe=g.entities.find(e=>e.owner===p.id&&e.hp>0&&e.kind==='unit'&&(D.units[e.type]?.worker||D.units[e.type]?.builder)&&!e.embarkedBy);
 if(!probe)return state.chokePoints=[];state.dangerRoute=null;state.dangerRoutes=[];
 const n0=g.n,targets=Object.values(p.knowledge||{}).filter(e=>e.kind==='building'&&g.hostile(p.id,e.owner)&&['hq','inf','armor'].includes(D.buildings[e.type]?.kind));
 // Fortify supply and expansion routes even before an enemy town is discovered.
 const economic=knownResources(g,p).filter(e=>distance(e,p.home)>24).sort((a,b)=>distance(a,p.home)-distance(b,p.home));
 for(const t of economic)if(targets.length<4&&!targets.some(v=>distance(v,t)<12))targets.push(t);
 // Before any enemy town is found, the likeliest approach is from the middle of the map: fortify that route first
 // (no hidden information is used, only the map's shape).
 // No enemy town found yet: there is still an enemy somewhere. Probe walking routes out of our area in eight
 // directions, a third of the way across the map (the one toward the centre ranks first). In a maze or a pass the
 // routes funnel through the same few openings, which become the chokes; on open ground each direction is its own
 // route and gets an outpost. Only the map's shape and our own knowledge are used.
 if(!targets.some(t=>t.owner!=null&&g.hostile(p.id,t.owner))){const c={x:g.n/2,y:g.n/2},R=Math.min(70,Math.max(30,g.n/3)),toC=Math.atan2(c.y-p.home.y,c.x-p.home.x),guesses=[];
  for(let k=0;k<8;k++){const a=k*Math.PI/4,q={x:Math.floor(Math.max(3,Math.min(g.n-4,p.home.x+Math.cos(a)*R)))+.5,y:Math.floor(Math.max(3,Math.min(g.n-4,p.home.y+Math.sin(a)*R)))+.5};if(distance(q,p.home)<R*.6)continue;
   const i=Math.floor(q.y)*n0+Math.floor(q.x);if(p.explored[i]&&(p.knownTiles[i]&128))continue;guesses.push({...q,kind:'guess',size:0,owner:null,guess:.3+.3*Math.cos(a-toC)});}
  targets.unshift(...guesses.sort((a,b)=>b.guess-a.guess));}
 // Most dangerous first: an enemy's remembered army strength over the distance of its town from ours. Supply
 // routes with no enemy behind them come last.
 const contacts=Object.values(p.aiState?.contacts||{}),armyOf=o=>contacts.filter(e=>e.owner===o&&e.kind==='unit').reduce((n,e)=>{const d=D.units[e.type];return n+(d?.damage>0&&!d.worker?Math.sqrt(Math.max(1,e.hp))*d.damage:0);},0);
 for(const t of targets)t.danger=t.guess?t.guess:t.owner!=null&&g.players[t.owner]&&g.hostile(p.id,t.owner)?(100+armyOf(t.owner))/Math.max(20,distance(t,p.home)):0;
 targets.sort((a,b)=>(b.danger||0)-(a.danger||0));
 const results=[],n=g.n;let landThreat=false;
 // Follow actual discovered walking routes, including bends and ramps. A straight
 // line across a cliff or sea is not a usable defensive approach.
 for(const t of targets.slice(0,targets.some(t=>t.guess)?10:4)){
  const goal=g.approach(probe,t,1),route=g.path(probe,goal);
  if(distance(route.at(-1)||probe,goal)>3)continue;
  if(t.guess||t.owner!=null)landThreat=true;
  // Keep the walking route toward the most dangerous enemy: open ground with no bottleneck still gets an outpost on it.
  if(t.danger>0){const r={owner:t.owner,danger:t.danger,points:route.filter((q,i)=>i%2===0).map(q=>({x:q.x,y:q.y}))};state.dangerRoutes.push(r);if(!state.dangerRoute)state.dangerRoute=r;}
  for(let k=3;k<route.length;k+=3){const q=route[k],cx=Math.floor(q.x),cy=Math.floor(q.y);
   if(distance(q,p.home)<15||distance(q,t)<15||!g.known(p.id,q))continue;
   let walkable=0,total=0,unknown=false;
   for(let oy=-6;oy<=6;oy++)for(let ox=-6;ox<=6;ox++){
    if(Math.hypot(ox,oy)>6)continue;
    const x=cx+ox,y=cy+oy;total++;
    if(x<0||y<0||x>=n||y>=n)continue;
    if(!p.explored[y*n+x]){unknown=true;continue;}
    if(!g.blocked(x+.5,y+.5,false,p.id)&&Math.abs((p.knownTiles[y*n+x]&127)-(p.knownTiles[cy*n+cx]&127))<2)walkable++;
   }
   const ratio=walkable/Math.max(1,total);
   // A ramp (the route climbs or drops a level here) is a natural gate: count it as narrower than it measures.
  const h=v=>v?p.knownTiles[Math.floor(v.y)*n+Math.floor(v.x)]&127:0,ramp=h(route[k-2]||route[k-1])!==h(route[k+2]||route[k+1]);
  if(!unknown&&ratio>.08&&ratio<.68)results.push({x:cx+.5,y:cy+.5,narrow:ratio*(ramp?.55:1),ramp,home:distance(q,p.home),danger:t.danger||0,owner:t.owner,approach:Math.atan2((route[k+1]||q).y-route[k-1].y,(route[k+1]||q).x-route[k-1].x)});
  }
 }
 // Most dangerous enemy first; along its route, narrow places close to home first (each later choke then lies further
 // out, because a new one must be clear of the existing ones).
 results.sort((a,b)=>(b.danger-a.danger)||(a.narrow*40+a.home*.2)-(b.narrow*40+b.home*.2));const unique=[];
 for(const q of results)if(!unique.some(v=>distance(v,q)<10))unique.push(q);
 // No known enemy town and none of the eight probe directions can be walked to: our land is an island no army can
 // reach on foot, so walls across it only take the room houses and factories need (round 19: Primates walled their
 // island with 31 segments and then had no site for a war hall). Sea defence is for towers and the fleet.
 if(!landThreat)return state.chokePoints=[];
 return state.chokePoints=unique.slice(0,12);
}
function segmentDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);}
// The resource list is a view of private memory, refreshed only at visible locations.
// In particular, a depleted deposit outside vision must not change AI decisions.
function knownResources(g,p){
 const current=new Map();for(const e of g.entitiesByKind?g.entitiesByKind('resource'):g.entities||[])if(e.kind==='resource'&&g.visible(p.id,e)&&e.hp>0&&e.amount>0)current.set(e.id,e);
 const result=new Map();for(const e of Object.values(p.knowledge||{}))if(e.kind==='resource'&&e.hp>0&&e.amount>0&&!g.visible(p.id,e))result.set(e.id,{...e,observed:false});
 for(const e of current.values())result.set(e.id,{...e,observed:true});return [...result.values()];
}
// Price the complete renewable-economy chain before any controller spends.
// Already paid foundations/research queues are excluded; all four currencies matter.
function sustainability(g,p,ctx={}){
 const own=(ctx.own||g.entities.filter(e=>e.owner===p.id)).filter(alive),workers=own.filter(e=>e.kind==='unit'&&(definition(e)?.worker||definition(e)?.builder)&&!e.embarkedBy),f=D.factions[p.faction];
 const config=ctx.config||(root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null)).configuration(g,p);
 const firstIncome=config.recoveryCoordination&&g.options.startingResources===false&&(p.gathered?.[0]||0)<1;
 const completed=id=>p.tech.includes(id)||own.some(e=>e.type===id&&e.kind==='building');
 const pending=id=>own.some(e=>e.queue?.some(q=>q.type===id||config.renewableUpgradeBudget&&D.extensions[q.type]?.upgradeTo===id));
 const need=new Map();function add(id){if(!id||completed(id)||pending(id)||need.has(id))return;let d=D.buildings[id]||D.research[id]||D.units[id];if(!d)return;
 // Budget the real collector-upgrade transaction, including its collector and
 // research, rather than reserving money for an unpurchasable mine blueprint.
 if(config.renewableUpgradeBudget&&d.kind==='deepMine')d=Object.values(D.extensions).find(x=>x.upgradeTo===id)||d;
 need.set(id,d);for(const r of d.requires||[])add(r);add(d.research);if(D.research[id]||D.units[id]||config.renewableUpgradeBudget&&d.upgradeTo)add(d.building);}
 const cache=p.aiSupplyRoutes||(p.aiSupplyRoutes={}),nodes=knownResources(g,p),exhausted=Object.values(p.knowledge||{}).filter(n=>n.kind==='resource'&&n.amount<=0);
 const reachable=n=>{const candidates=workers.filter(w=>!w.aiLogistics).sort((a,b)=>distance(a,n)-distance(b,n)).slice(0,3),signature=candidates.map(w=>w.id+':'+Math.floor(w.x/8)+':'+Math.floor(w.y/8)).join(','),c=cache[n.id];if(c&&c.signature===signature&&c.until>g.time)return c.ok;const ok=candidates.some(w=>{return g.knownRoute(w,g.approach(w,n,.7));});cache[n.id]={ok,signature,revision:p.navigationRevision,until:g.time+12};return ok;};
 // Known reachable resources under observed enemy weapons are not a safe
 // financing source for optional spending. Hidden enemy changes remain unknown.
 const visibleThreats=ctx.enemy||g.entities.filter(e=>e.hp>0&&g.hostile(p.id,e.owner)&&g.visible(p.id,e)&&g.detectable(p.id,e)),remembered=Array.isArray(ctx.knownEnemies)?ctx.knownEnemies:[];
 const threats=(config.recoveryCoordination||p.aiState?.recovery?.stalled?[...visibleThreats,...remembered.filter(e=>g.time-(e.seenAt??-999)<18)]:[]).filter(e=>{const d=definition(e);return d?.damage>0&&!d.worker&&!d.concealedTrap;});
 const hostileBases=config.recoveryCoordination?Object.values(p.knowledge||{}).filter(e=>e.kind==='building'&&e.hp>0&&g.hostile(p.id,e.owner)&&['hq','inf','armor','air','elite','defense'].includes(definition(e)?.kind)):[];
 const safeSupply=n=>!threats.some(e=>distance(e,n)<(definition(e).range||1)+5)&&!hostileBases.some(b=>distance(b,n)<12);
 const accessible=nodes.filter(n=>safeSupply(n)&&reachable(n)),remaining=D.resources.map((_,r)=>accessible.filter(n=>n.resource===r).reduce((sum,n)=>sum+n.amount,0));
 const supply=[...accessible,...exhausted.filter(reachable)],mineResources=[];
 let tradeInstead=false;
 // A shaft cannot be built across a cliff. Inspect remembered terrain only;
 // an unexplored footprint is uncertain, not proof that a mine is impossible.
 const mineTerrainPossible=(d,n)=>{for(const radius of [0,.35,.7])for(let k=0;k<(radius?16:1);k++){
  const x=n.x+Math.cos(k*Math.PI/8)*radius,y=n.y+Math.sin(k*Math.PI/8)*radius,reason=g.constructionTerrain(p.id,x,y,d.size);
  if(!reason)return true;if(reason!=='Explore the entire building site first')continue;
  // Partial fog does not erase a cliff already seen inside the footprint.
  const center=Math.floor(y)*g.n+Math.floor(x),height=p.explored[center]?p.knownTiles[center]&127:null;let impossible=false,min=Infinity,max=-Infinity;
  for(let iy=Math.floor(y-d.size);iy<=Math.floor(y+d.size-1e-7);iy++)for(let ix=Math.floor(x-d.size);ix<=Math.floor(x+d.size-1e-7);ix++){
   if(ix<0||iy<0||ix>=g.n||iy>=g.n){impossible=true;continue;}const i=iy*g.n+ix;if(!p.explored[i])continue;const h=p.knownTiles[i]&127;min=Math.min(min,h);max=Math.max(max,h);if(p.knownTiles[i]&128||g.rockTerrain(h)||height!==null&&Math.abs(h-height)>1)impossible=true;
  }
  if(!impossible&&max-min<=2)return true;
 }return false;};
 // Deep Ore is planned from 90 s on, as strong players do: the finite deposits pay for it before they run out.
 // Ore that will really be mined: deposits under its own collectors and unclaimed ones near home. Distant or
 // enemy-held deposits do not postpone the deep mine, which must be started while there is still Ore to pay for it.
 const claimed=n=>g.entities.some(b=>b.kind==='building'&&b.hp>0&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05&&['extractor','deepMine'].includes(g.def(b)?.kind)),mine=n=>g.entities.some(b=>b.kind==='building'&&b.owner===p.id&&b.hp>0&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05),homeOre=accessible.filter(n=>n.resource===0&&(mine(n)||!claimed(n)&&distance(n,p.home||n)<20)).reduce((t,n)=>t+n.amount,0);
 p.aiRenewableTargets||=[];if(workers.length&&g.time>20&&!firstIncome)for(const r of [0,1,2,3]){if(supply.some(n=>n.resource===r)&&(r===0?homeOre:remaining[r])<(r===0?(g.time>=90?1e9:3500):r===1?1200:500)&&!p.aiRenewableTargets.includes(r))p.aiRenewableTargets.push(r);if(p.aiRenewableTargets.includes(r)&&!own.some(b=>b.type===f.id+'_deep_'+D.resources[r])){if(config.recoveryCoordination&&r>0&&mineResources.includes(0))continue;const sites=supply.filter(n=>n.resource===r),d=D.buildings[f.id+'_deep_'+D.resources[r]];if(config.recoveryCoordination&&sites.length&&sites.every(n=>!mineTerrainPossible(d,n))){tradeInstead=true;continue;}mineResources.push(r);add(d.id);}}
 // Oil cannot be gathered without a collection facility; reserve that prerequisite too.
 // Each resource is delivered only to its own collector: a plan that spends Oil, Aetherite or Rift
 // Crystals includes that resource's collector when none stands yet.
 for(let r=0;r<4;r++){const spends=[...need.values()].some(d=>d.cost[r]>0);if((r===0||(r===1?need.size:spends))&&remaining[r]>0&&!own.some(b=>['extractor','deepMine'].includes(definition(b)?.kind)&&definition(b)?.resource===D.resources[r]))add(f.buildings.find(b=>b.kind==='extractor'&&b.resource===D.resources[r])?.id);}
 const maritime=['rivers','narrows','continental','small-islands','large-islands','mediterranean','coastal'].includes(g.options.layout);
 const relocation=maritime&&remaining[0]<1800&&(config.macroForecast?own.filter(e=>e.kind==='unit'&&(definition(e)?.worker||definition(e)?.builder)).length:workers.length)>=(f.autonomousEconomy?2:4)&&(!config.macroForecast||!firstIncome||g.time>60&&!own.some(b=>definition(b)?.kind==='extractor'&&definition(b)?.resource==='ore')||p.aiState?.recovery?.stalled);
 if(relocation&&!own.some(u=>definition(u)?.transport)){add(f.id+'_transport_ship');if(!(ctx.config?.recoveryCoordination||g.options.startingResources===false)||p.stock[1]<(D.units[f.id+'_transport_ship']?.cost[1]||0))add(f.buildings.find(b=>b.kind==='extractor'&&b.resource==='oil')?.id);}
 const outpost=p.aiLogistics?.expansion||p.aiLogistics?.lastExpansion,depot=outpost?.depot&&D.buildings[outpost.depot],site=outpost?.landing||outpost,needsDepot=depot&&!own.some(b=>b.kind==='building'&&['hq','depot','extractor'].includes(definition(b)?.kind)&&distance(b,site)<10);
 if(needsDepot)for(const req of depot.requires||[])add(req);
 const tradeMarket=D.buildings[f.id+'_market'],tradeUnit=D.units[f.id+'_merchant'];
 const missingRare=(config.recoveryCoordination&&g.time<=120?[0]:config.recoveryCoordination?[0,1,2,3]:[1,2,3]).some(r=>[...need.values()].reduce((sum,d)=>sum+d.cost[r],0)>p.stock[r]+remaining[r]);
// A missing resource on a map still mostly unexplored is not yet a shortage: round-14 Colony Insects bought two
 // markets and a merchant at minute 2 while already mining Ore, and fell to the first raid. Before five minutes the
 // trade route is only for a player with no income at all.
 const tradeRecovery=!!(!firstIncome&&(config.recoveryCoordination||p.aiState?.recovery?.stalled)&&(g.time>(config.recoveryCoordination?20:120)&&(missingRare&&(p.gathered?.[0]||0)<1||g.time>300)||tradeInstead&&g.time>(config.recoveryCoordination?20:120))&&workers.length>=1&&(missingRare||tradeInstead)&&tradeMarket&&tradeUnit);let extraMarket=null;
 if(tradeRecovery){const markets=own.filter(e=>e.type===tradeMarket.id);if(markets.length<2){add(tradeMarket.id);need.set(tradeMarket.id,tradeMarket);if(!markets.length)extraMarket=tradeMarket;}if(!own.some(e=>e.type===tradeUnit.id)&&!pending(tradeUnit.id))add(tradeUnit.id);}
 // Ore-starved with a surplus elsewhere: every unit is paid mostly in Ore, so Oil, Aetherite or Rift Crystals
 // pile up while the army stalls. The market (the Ore lifeline sells surplus there) used to wait for 300 banked
 // Ore, which an Ore-starved economy never holds. Reserve the market's own price instead so it is bought next.
 const oreTrade=!!(tradeMarket&&g.time>240&&p.stock[0]<300&&[1,2,3].some(r=>p.stock[r]>=350)&&!own.some(e=>e.type===tradeMarket.id)&&!pending(tradeMarket.id));if(oreTrade)add(tradeMarket.id);
 // Reptilian slaves are trained only at Capture Pens, not at the seat of power. Without pens the workforce can never
 // grow or be replaced, so the pens (and the barracks they need) are part of the survival plan and are paid for
 // before soldiers and towers, once an Ore collector stands (the first Ore always goes to income). A round-10 Reptilian AI never built them and kept its 8 starting slaves for 50 minutes.
 {const workerUnit=f.units.find(u=>u.worker),pens=workerUnit&&D.buildings[workerUnit.building],oreIncome=own.some(e=>e.progress>=1&&['extractor','deepMine'].includes(D.buildings[e.type]?.kind)&&D.buildings[e.type]?.resource==='ore');if(oreIncome&&pens&&pens.kind!=='hq'&&!own.some(e=>e.type===pens.id)&&!pending(pens.id))add(pens.id);}
 let tradeFirst=null;if(tradeRecovery&&config.recoveryCoordination&&(own.filter(e=>e.type===tradeMarket.id&&e.progress>=1).length<2||!own.some(e=>e.type===tradeUnit.id))){const allowed=new Set();const allow=id=>{if(!id||allowed.has(id))return;allowed.add(id);const d=D.buildings[id]||D.units[id]||D.research[id];if(!d)return;for(const req of d.requires||[])allow(req);allow(d.research);if(D.units[id]||D.research[id])allow(d.building);};allow(tradeMarket.id);allow(tradeUnit.id);const house=f.buildings.find(b=>b.kind==='house');if(house&&g.capacity(p.id)-g.population(p.id)<(tradeUnit.pop||1)&&!own.some(b=>b.type===house.id&&b.progress<1)){allow(house.id);need.set(house.id,house);}tradeFirst=[...allowed];}
 // A distant deposit is not useful income until its collection point is paid.
 // Fund that physical expansion as part of the survival chain before luxuries.
 let collectionRecovery=false;
 if(config.recoveryCoordination&&workers.length>=2){
  const serves=(b,r)=>{const d=definition(b);return b?.kind==='building'&&!!d&&((d.kind==='extractor'||d.kind==='deepMine')&&d.resource===D.resources[r]);},drops=own.filter(e=>e.kind==='building'&&e.progress>=1&&serves(e,0));
  const localOre=accessible.filter(n=>n.resource===0&&g.collectorOn(n,p.id)).reduce((sum,n)=>sum+n.amount,0);
  const depot=f.buildings.find(d=>d.kind==='extractor'&&d.resource==='ore');
  if(localOre<350&&depot&&accessible.some(n=>n.resource===0&&n.amount>180&&!own.some(b=>serves(b,0)&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05))){need.set(depot.id,depot);collectionRecovery=true;if(tradeFirst&&!tradeFirst.includes(depot.id))tradeFirst.push(depot.id);}
 }
 // When the full drilling chain cannot be funded, trade is the chosen bridge
 // to it, not an additional simultaneous savings goal. Finish that income
 // source first, then recalculate the research budget from its real income.
 if(config.operationalPriorities&&tradeFirst)for(const [id,d] of need)if(!tradeFirst.includes(id)&&!tradeFirst.includes(d.id))need.delete(id);
 const cost=[0,0,0,0];for(const d of need.values())d.cost.forEach((v,i)=>cost[i]+=v);if(extraMarket)extraMarket.cost.forEach((v,i)=>cost[i]+=v);
 if(needsDepot){if(!config.macroForecast||!need.has(depot.id))depot.cost.forEach((v,i)=>cost[i]+=v);need.set(depot.id,depot);}
 const plan={cost,ids:[...need.keys(),...(config.renewableUpgradeBudget?[...need.values()].filter(d=>d.upgradeTo).map(d=>d.id):[])],remaining,resources:mineResources,relocation,critical:need.size>0&&remaining[0]<cost[0]+600,at:g.time};if(config.recoveryCoordination){plan.resourceWise=true;const serving=(b,r)=>{const d=definition(b);return b?.kind==='building'&&!!d&&((d.kind==='extractor'||d.kind==='deepMine')&&d.resource===D.resources[r]);},drops=own.filter(e=>e.kind==='building'&&e.progress>=1);plan.liquidRemaining=D.resources.map((_,r)=>accessible.filter(n=>n.resource===r&&drops.some(b=>serving(b,r)&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)).reduce((sum,n)=>sum+n.amount,0));}if(collectionRecovery)plan.collectionRecovery=true;if(tradeRecovery)plan.tradeRecovery=true;if(oreTrade)plan.oreTrade=true;if(tradeFirst)plan.tradeFirst=tradeFirst;if(firstIncome||g.options.startingResources===false&&(p.gathered?.[0]||0)<1&&remaining[0]===0)plan.bootstrap=true;p.aiSustainability=plan;p.aiReserve=cost.map((v,i)=>Math.max(v,p.aiReserve?.[i]||0));return plan;
}
function protectedSpend(p,d){const plan=p.aiSustainability;if(!plan)return true;if(plan.tradeFirst&&!plan.tradeFirst.includes(d.id)&&!d.cost.every((v,i)=>v===0||p.stock[i]-v>=(plan.cost[i]||0)))return false;// An upgrade into a planned building (collector to deep mine) is that building's purchase.
 const planned=plan.ids.includes(d.id)||!!d.upgradeTo&&plan.ids.includes(d.upgradeTo);if(plan.bootstrap&&!planned)return false;return planned||d.cost.every((v,i)=>plan.resourceWise&&v===0||p.stock[i]-v>=(plan.cost[i]||0));}
// Preserve private, already explored routes when planning a new foundation.
function keepsRoutes(g,p,d,point,probe,goals,baseRoutes){
 const cells=new Set(),radius=d.size*(22*1.6/48)+.10;
 for(let y=Math.max(0,Math.floor(point.y-d.size));y<=Math.min(g.n-1,Math.floor(point.y+d.size));y++)for(let x=Math.max(0,Math.floor(point.x-d.size));x<=Math.min(g.n-1,Math.floor(point.x+d.size));x++)if(Math.abs(x+.5-point.x)<radius&&Math.abs(y+.5-point.y)<radius)cells.add(y*g.n+x);
 const affected=[];for(const q of goals){const route=baseRoutes?.get(q)||g.path(probe,q,true),end=route.at(-1);baseRoutes?.set(q,route);if(end&&!cells.has(Math.floor(end.y)*g.n+Math.floor(end.x))&&distance(end,q)<2&&route.some(v=>cells.has(Math.floor(v.y)*g.n+Math.floor(v.x))))affected.push(end);}
 if(!affected.length)return true;const original=p.knownNav,cache=g.pathCache;p.knownNav=original.slice();for(const i of cells)p.knownNav[i]=1;g.pathCache=new Map();
 try{return affected.every(q=>distance(g.path(probe,q,true).at(-1)||probe,q)<1.5);}finally{p.knownNav=original;g.pathCache=cache;}
}
// Only private income and actual work count as economic progress. Moving in circles
// must not keep a failed plan alive; a long, moving voyage must not be cancelled.
function recover(g,p,ctx){
 const own=ctx.own||[],state=p.aiState||(p.aiState={}),r=state.recovery||(state.recovery={lastProgress:g.time,next:0,workers:{}});
 if(g.time<r.next)return;r.next=g.time+10;
 const income=(p.gathered||[]).reduce((a,b)=>a+b,0)+own.reduce((n,e)=>n+(e.tradeEarned||0),0);
 const work=own.filter(e=>e.kind==='building').map(e=>[e.id,Math.floor((e.progress||0)*100),...(e.queue||[]).map(q=>q.type+':'+Math.floor(q.remaining))]);
 const signature=JSON.stringify([p.tech,work]);
 if(r.income===undefined||income>r.income+.5||signature!==r.work)r.lastProgress=g.time;
 r.income=income;r.work=signature;r.stalled=g.time-r.lastProgress>=75;
 const ids=new Set();for(const u of own.filter(e=>e.kind==='unit'&&(definition(e)?.worker||definition(e)?.builder))){
  ids.add(u.id);const key=JSON.stringify(u.order||null),old=r.workers[u.id],target=g.entity?.(u.order?.target),workProgress=target&&['build','repair'].includes(u.order?.kind)?[target.progress,target.hp].join(':'):null;
  if(!old||old.key!==key||distance(old,u)>.6||Math.abs(old.carry-(u.carry||0))>.4||old.workProgress!==workProgress){r.workers[u.id]={key,x:u.x,y:u.y,carry:u.carry||0,workProgress,at:g.time};continue;}
  if(g.time-old.at<(r.stalled?35:90)||u.aiLogistics||u.embarkedBy||u.aiScoutUntil>g.time||u.carry>0||u.order?.kind==='extract'||!u.order)continue;
  if(['move','gather','build','repair'].includes(u.order.kind)){g.order([u.id],{kind:'stop'});delete state.economy?.workers?.[u.id];old.at=g.time;}
 }
 for(const id of Object.keys(r.workers))if(!ids.has(Number(id)))delete r.workers[id];
 if(r.stalled&&g.time>=(r.retryAt||0)){
  r.retryAt=g.time+30;r.retries=(r.retries||0)+1;p.aiSupplyRoutes={};
  if(state.economy){state.economy.routes={};state.economy.failedSites={};state.economy.goal=null;}
  state.scoutVisited={};if(p.aiLogistics&&!p.aiLogistics.expansion&&!p.aiLogistics.sortie)p.aiLogistics.nextExpansion=0;
 }
}
// Move a small construction party to a charted, reachable refuge before a town falls.
// The remote headquarters and collector use ordinary construction and prices.
function evacuate(g,p,ctx){
 if(ctx.config?.playbook?.rank===0)return;
 const state=p.aiState||(p.aiState={}),own=(ctx.own||[]).filter(alive),threats=(ctx.enemy||[]).filter(e=>definition(e)?.damage>0&&!definition(e)?.worker),safe=q=>!threats.some(e=>distance(e,q)<(definition(e).range||1)+12);
 const op=state.evacuation;
 if(op){
  const b=g.entity(op.building),crew=op.ids.map(id=>g.entity(id)).filter(alive);
  if(!b||!crew.length||!safe(b)||g.time-op.started>300){for(const u of crew){u.aiLogistics=false;if(u.order?.target===op.building)g.order([u.id],{kind:'stop'});}if(b?.pendingSite)g.cancelConstruction(b.id);state.evacuation=null;state.evacuationAt=g.time+60;return;}
  if(b.progress>=1){p.home={x:b.x,y:b.y};for(const u of crew)u.aiLogistics=false;state.evacuation=null;state.evacuationAt=g.time+180;state.economy&&(state.economy.routes={});return;}
  for(const u of crew){u.aiLogistics=true;if(u.order?.kind!=='build'||u.order.target!==b.id)g.order([u.id],{kind:'build',target:b.id});}return;
 }
 if(g.time<(state.evacuationAt||0))return;state.evacuationAt=g.time+15;
 const home=own.find(e=>e.kind==='building'&&definition(e)?.kind==='hq'&&distance(e,p.home)<12),attack=threats.filter(e=>distance(e,p.home)<18);
 if(!attack.length||home&&home.hp>home.maxHp*.6)return;
 const crew=own.filter(e=>e.kind==='unit'&&(definition(e)?.worker||definition(e)?.builder)&&!e.embarkedBy&&!e.insideMine&&!e.aiLogistics).sort((a,b)=>Number(safe(b))-Number(safe(a))).slice(0,3);
 const f=D.factions[p.faction],hq=f.buildings.find(d=>d.kind==='hq'),collector=f.buildings.find(d=>d.kind==='extractor'&&d.resource==='ore');
 if(!crew.length||!hq||!collector||!hq.cost.every((v,i)=>p.stock[i]>=v+collector.cost[i]))return;
 const sites=knownResources(g,p).filter(n=>n.resource===0&&n.amount>500&&distance(n,p.home)>25&&safe(n)).sort((a,b)=>distance(a,crew[0])-distance(b,crew[0])).slice(0,8);
 for(const n of sites)for(let k=0;k<8;k++){
  const q={x:Math.floor(n.x+Math.cos(k*Math.PI/4)*7)+.5,y:Math.floor(n.y+Math.sin(k*Math.PI/4)*7)+.5};
  if(!g.known(p.id,q)||!safe(q)||g.placement(hq.id,p.id,q.x,q.y))continue;
  const goal=g.approach(crew[0],{...q,size:hq.size},1.3),route=g.path(crew[0],goal);
  if(distance(route.at(-1)||crew[0],goal)>2||route.some(v=>!safe(v)&&distance(v,p.home)>18))continue;
  const result=g.build(hq.id,p.id,q.x,q.y,crew.map(u=>u.id));if(!result.ok)continue;
  const b=result.building;
  if(!b)return;state.evacuation={building:b.id,ids:crew.map(u=>u.id),started:g.time};for(const u of crew)u.aiLogistics=true;p.plan='Evacuating builders to establish a new resource town';return;
 }
}
// Rank normal paid upgrades by their benefit to the field army.
function upgradePriority(config,research,army,enemies,fallback){
 if(!config.macroForecast||!research||army.length<7)return fallback;
 const cost=d=>(d.cost||[]).reduce((sum,v,i)=>sum+v*[1,1.2,1.5,2][i],0);
 const force=army.filter(d=>d.damage>0&&(!research.affectedBuildings||research.affectedBuildings.includes(d.building))),investment=force.reduce((n,d)=>n+cost(d),0);
 const incoming=enemies.filter(d=>d.damage>0),average=incoming.length?incoming.reduce((n,d)=>n+d.damage,0)/incoming.length:20;
 const benefit=research.kind==='weapons'?.12:research.kind==='armor'?Math.min(.25,2/Math.max(8,average)):research.kind==='trait'?.1:0;
 const threshold=Math.max(.75,1.5-(config.grade-4)*.12);
 return investment*benefit>=cost(research)*threshold?96:fallback;
}
function step(g,p,ctx={}){
 const f=ctx.f||D.factions[p.faction];if(!f||!g.order||!g.queue)return;
 const time=g.time||0,own=(ctx.own||g.entities.filter(e=>e.owner===p.id)).filter(alive);
 const workers=(ctx.workers||own.filter(e=>e.kind==='unit'&&definition(e)?.worker)).filter(w=>!w.aiLogistics&&!w.embarkedBy&&w.order?.kind!=='extract'),military=ctx.military||own.filter(e=>e.kind==='unit'&&!definition(e)?.worker);
 const buildings=(ctx.buildings||own.filter(e=>e.kind==='building')).filter(alive),ready=buildings.filter(b=>b.progress>=1),stock=p.stock,tech=p.tech||[];
 // Round 22: Reptilians train their Mindjack Slaves at the Capture Pens. With the headquarters lost and every slave
 // dead, the side sat on 800 Ore beside its pens for 25 minutes because this check gave up before the replacement rule.
 if(!workers.length&&!ready.some(b=>definition(b)?.kind==='hq'||f.units.some(u=>(u.worker||u.builder&&u.role!=='scout')&&u.building===b.type)))return;
 const config=ctx.config||(root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null)).configuration(g,p),strategyTime=time/(config.techPace||1),difficulty=typeof ctx.difficulty==='string'?ctx.difficulty:g.options?.difficulty||'normal';
 // A wiped-out workforce must be replaced before reserving money for optional plans.
 if(!own.some(e=>e.kind==='unit'&&(definition(e)?.worker||definition(e)?.builder))&&!buildings.some(b=>(b.queue||[]).some(q=>(D.units[q.type]?.worker||D.units[q.type]?.builder)))){const worker=f.units.find(u=>u.worker||u.builder&&u.role!=='scout'),base=ready.find(b=>b.type===worker?.building&&!(b.queue||[]).length);if(worker&&base&&g.affordable(p.id,worker.cost)&&g.queue(base.id,worker.id).ok){p.plan='Replacing the last lost worker to restart the economy';return;}}
 const sustainable=sustainability(g,p,ctx);
 const deepWorkers=own.filter(e=>e.kind==='unit'&&definition(e)?.worker&&e.order?.kind==='extract').length;
 // Round 21 terraces (no starting deposits, Ore far away): all four sides held 5 workers for 3-4 minutes beside 200-330
 // Ore waiting for 500 gathered. The cap protects the first income only until an Ore collector works.
 const firstIncomeDefense=config.secureFirstIncome&&g.options.startingResources===false&&(p.gathered?.[0]||0)<500&&!g.entities.some(b=>b.owner===p.id&&b.kind==='building'&&b.hp>0&&(b.progress??1)>=1&&D.buildings[b.type]?.kind==='extractor'&&D.buildings[b.type]?.resource==='ore');
 const workerLimit=f.autonomousEconomy?3:firstIncomeDefense?5:config.workerTarget??config.workers??(difficulty==='hard'?16:difficulty==='easy'?9:13),armyLimit=config.maxMilitary??config.armyLimit??(difficulty==='hard'?64:difficulty==='easy'?30:48);
 const state=(p.aiState||(p.aiState={})).economy||((p.aiState).economy={});state.workers=state.workers||{};state.failedSites=state.failedSites||{};
 for(const id of Object.keys(state.workers))if(!workers.some(w=>w.id===Number(id)))delete state.workers[id];
 const seen=(ctx.enemy||g.entities.filter(e=>alive(e)&&g.hostile(p.id,e.owner)&&g.visible(p.id,e)&&g.detectable(p.id,e)));
 const memories=Array.isArray(ctx.knownEnemies)?ctx.knownEnemies:Object.values(ctx.knownEnemies||{});
 const observed=new Map(memories.filter(e=>time-(e.seenAt??time)<110).map(e=>[e.id??(e.type+':'+e.x+':'+e.y),e]));for(const e of seen)observed.set(e.id,e);
 const threats=[...seen,...memories.filter(e=>time-(e.seenAt??-999)<18)].filter(e=>{const d=definition(e);return d&&(d.damage>0&&!d.worker||d.kind==='defense');});
 const dangerous=(point,margin=4)=>threats.some(e=>distance(e,point)<(definition(e)?.range||5)+margin);
 const safeRoute=(a,b)=>!threats.some(e=>segmentDistance(e,a,b)<(definition(e)?.range||5)+2.8);
 let home=ready.filter(b=>definition(b)?.kind==='hq').sort((a,b)=>distance(a,p.home)-distance(b,p.home))[0]||p.home||workers[0]||buildings[0];if(!home)return;
 // Survivors rebuild where they escaped to instead of repeatedly trying the lost town.
 if(!buildings.some(b=>definition(b)?.kind==='hq')&&workers.length){const refuges=workers.filter(w=>!dangerous(w,8)&&!w.insideMine);if(refuges.length){const ore=knownResources(g,p).filter(n=>n.resource===0&&n.amount>0&&!dangerous(n,8)),score=w=>Math.min(g.n,...ore.map(n=>distance(w,n)))+distance(w,home)*.05;refuges.sort((a,b)=>score(a)-score(b)||a.id-b.id);home=refuges[0];p.home={x:home.x,y:home.y};}}

 const localThreats=threats.filter(e=>distance(e,home)<14),incomeThreatened=config.macroForecast&&threats.some(e=>workers.some(w=>!(w.aiScoutUntil>time)&&['gather','returnCargo','extract'].includes(w.order?.kind)&&distance(w,e)<(definition(e)?.range||1)+5)||ready.some(b=>definition(b)?.kind==='extractor'&&distance(b,e)<12)),threatened=incomeThreatened||p.aiState?.tripwireUntil>g.time||localThreats.length>=3||localThreats.reduce((n,e)=>n+(definition(e)?.damage||23),0)>=40;
 // Cache routes against private map knowledge; distant deposits on another island
 // cannot receive builders or gatherers until a transport establishes a foothold.
 state.routes||={};const probe=workers[0]||military.find(u=>!definition(u)?.air);
 function reachable(n){if(!probe)return false;const cached=state.routes[n.id],key=p.navigationRevision||0,anchors=workers.filter(w=>!w.aiLogistics).sort((a,b)=>distance(a,n)-distance(b,n)).slice(0,3),signature=anchors.map(w=>w.id+':'+Math.floor(w.x/8)+':'+Math.floor(w.y/8)).join(',');if(cached&&cached.until>time&&cached.signature===signature)return cached.ok;const ok=anchors.some(w=>{return g.knownRoute(w,g.approach(w,n,.7));});state.routes[n.id]={ok,key,signature,until:time+12};return ok;}
 function workerReaches(w,n){const key=w.id+':'+n.id,c=state.routes[key],signature=Math.floor(w.x/8)+':'+Math.floor(w.y/8),revision=p.navigationRevision||0;if(c&&c.until>time&&c.signature===signature)return c.ok;const q=g.approach(w,n,.7),reaches=g.knownRoute(w,q),route=reaches?g.path(w,q):[],ok=reaches&&distance(route.at(-1)||w,q)<2&&route.every(v=>p.explored[Math.floor(v.y)*g.n+Math.floor(v.x)]);state.routes[key]={ok,signature,revision,until:time+12};if(config.recoveryCoordination){let last=w,travel=0;for(const q of route){travel+=distance(last,q);last=q;}state.routes[key].travel=travel;}return ok;}
 // The 48 nearest deposits, plus every deposit under one of its own collectors: on a round-18 fjord map a Human
 // collector stood on 1,200 Ore ranked beyond the 48th, and its workers idled for nine minutes beside it.
 const nodes=(()=>{const all=knownResources(g,p).sort((a,b)=>distance(home,a)-distance(home,b)),near=all.slice(0,48);for(const n of all.slice(48))if(g.collectorOn(n,p.id))near.push(n);return near;})().filter(reachable),nodeById=new Map(nodes.map(n=>[n.id,n]));
 const serves=(b,r)=>{const d=definition(b);return b?.kind==='building'&&!!d&&((d.kind==='extractor'||d.kind==='deepMine')&&d.resource===D.resources[r]);},drops=ready.filter(b=>['extractor','deepMine'].includes(definition(b)?.kind));
 const economicSize=f.autonomousEconomy?workers.length+ready.filter(b=>definition(b)?.autonomousRate).length*3:workers.length;
 const queued=buildings.flatMap(b=>queueOf(b).filter(q=>q.kind==='unit').map(q=>D.units[q.type]).filter(Boolean));
 const armyDefs=[...military.map(definition),...queued.filter(d=>!d.worker&&!d.naval&&!d.transport&&d.role!=='merchant')].filter(Boolean),countRole=role=>armyDefs.filter(d=>d.role===role).length;
 const armySize=armyDefs.reduce((n,d)=>n+1/(d.brood||1),0),detectors=armyDefs.filter(d=>d.detector).length;
 // Round 23: Elders counted two Goblin Scouts as their first soldiers and lost every worker to raiders by minute 4.
 // The three-soldier rule counts and buys fighters only.
 const fighters=armyDefs.reduce((n,d)=>n+(d.role!=='scout'&&d.damage>0?1/(d.brood||1):0),0);
 updateIntel(g,p,ctx,time);const intelUnits=intelArmy(g,p,time,g.entity?.(p.operation?.target?.id)?.owner);
 const foes=[...observed.values()],seenUnits=foes.filter(e=>e.kind==='unit'&&!definition(e)?.worker),foeUnits=(intelUnits.length?intelUnits:seenUnits).map(definition).filter(d=>d&&!d.worker);
 const airCount=foeUnits.filter(d=>d.air).length,armorCount=foeUnits.filter(d=>d.armored||d.armor>=3).length,meleeCount=foeUnits.filter(d=>d.range<1.6).length;
 const fortCount=foes.filter(e=>e.kind==='building'&&definition(e)?.kind==='defense').length,stealthSeen=foeUnits.some(d=>d.stealth)||g.time-(p.aiState?.hiddenAt??-1e9)<300;
 const existingType=id=>buildings.filter(b=>b.type===id),hasReady=id=>ready.some(b=>b.type===id),queuedType=id=>buildings.some(b=>queueOf(b).some(q=>q.type===id));
 const islandWar=!!p.aiLogistics?.needsTransport;
 // While an opponent's base is still unfound after the opening, keep two dedicated scouts (three on maps of 300 tiles
 // and more) and replace losses at once: round-13 Wizards and Dragons searched a 300-tile map for 50 minutes with one
 // rifleman each and never met.
 const AIx=root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null),huntingScouts=strategyTime>120&&!threatened&&armySize>=6&&AIx?.unfoundEnemies?.(g,p)?Math.min(g.n>=300?3:2,Math.floor(armySize/4)):0;
 // Hunting scouts are limited by the army they serve and paused under threat: in round 15 a Machine AI with five
 // soldiers kept replacing dead scouts and bought 24 Command Relays (1,155 Ore, a third of its income).
 // With two or more rivals alive one scout cannot keep every army's picture current: a second one from 12 soldiers.
 const rivals=(g.players||[]).filter(o=>o.id!==p.id&&o.defeatedAt==null&&(!g.hostile||g.hostile(p.id,o.id))).length;
 const roles={rifle:3+armySize*.29,melee:1+armySize*.13,aa:Math.max(armySize>=5?1:0,airCount*.75+armorCount*.35,armySize*.10),heavy:armySize>=5?1+armySize*.11:0,tank:armySize>=8?1+armySize*.10:0,siege:armySize>=7?Math.max(1,armySize*.12,fortCount*.8):0,support:armySize>=6?Math.max(1,armySize*.10):0,scout:huntingScouts||Math.min(config.scouts||1,Math.max(1+(rivals>=2&&armySize>=12?1:0),Math.floor(armySize/12))),fighter:airCount?Math.min(4,airCount*.5):armySize>=20?1:0,gunship:armySize>=14?armySize*.09:0,elite:armySize>=16?armySize*.09:0,giant:armySize>=30?1:0,stealth:armySize>=15?1:0};
 if(islandWar){roles.gunship=Math.max(roles.gunship,8);roles.siege=Math.max(roles.siege,3);roles.fighter=Math.max(roles.fighter,airCount?4:0);}
 // Marginal composition value falls as a role is filled, including reserved queues.
 function evaluateUnit(u){
  if(u.naval||u.transport||u.role==='merchant')return -100;if(islandWar&&!u.air&&armyDefs.filter(d=>!d.air&&!d.worker).length>=24)return -100;
  if(u.worker||(u.special||0)>(p.special||0))return -100;
  const desired=roles[u.role]||0,count=countRole(u.role);let value=desired>0?26*(desired-count)/(desired+1):-16;
  if(u.detector&&detectors<(stealthSeen?2:1)&&(!config.macroForecast||stealthSeen||armySize>=4))value+=35;
  if(config.macroForecast&&u.role==='scout'&&!stealthSeen&&armyDefs.filter(d=>d.damage>0&&d.role!=='scout').length<2)value-=30;
  if(u.aa&&!u.airOnly&&airCount)value+=Math.min(14,airCount*3)/(1+armyDefs.filter(d=>d.aa&&!d.airOnly).length*.15);
  if(u.bonus==='armor'&&armorCount)value+=Math.min(12,armorCount*2)/(1+count*.3);
  if((u.splash||u.role==='heavy')&&meleeCount)value+=Math.min(9,meleeCount*1.5)/(1+count*.25);
  if(u.airOnly&&!airCount)value-=20;
  // airFortress playbook: from an island cut off from every rival, aircraft that strike the ground carry the war.
  if(islandWar&&(config.playbook||ctx.config?.playbook)?.airFortress&&u.air&&u.damage>0&&!u.transport&&!u.airOnly){const have=armyDefs.filter(x=>x.air&&x.damage>0&&!x.transport).length;value+=34/(1+have*.04);}
  // ... and ground troops past a home garrison of eight cannot reach anyone without ferries.
  else if(islandWar&&(config.playbook||ctx.config?.playbook)?.airFortress&&!u.air&&u.damage>0&&armyDefs.filter(x=>!x.air&&!x.worker&&x.damage>0).length>=8)value-=24;
  // Signature units carry their civilization's abilities: keep a few in every army.
  if(u.ability&&!u.summonOnly){const have=armyDefs.filter(d=>d.id===u.id).length,kinds=armyDefs.filter(d=>d.ability).length;value+=have===0?(armySize>=4?48:30):have<3?24:12/(1+have*.4);if(kinds===0&&armySize>=6)value+=15;}
  if(config.adaptiveEconomy&&C.category(u)==='breacher'){if(armySize<12)value-=35;else if(armyDefs.filter(d=>C.category(d)==='breacher').length>=Math.max(1,fortCount))value-=25;}
  // Match the real unit schema and combat multipliers, and discount counters
  // already recruited/queued. No invented antiAir/antiArmor role names.
  if(config.counterProduction&&(ctx.knownEnemies?.length||intelUnits.length)&&u.damage>0){
   value+=counterDemand(u,intelUnits.length?intelUnits:ctx.knownEnemies,armyDefs,time,config.adaptiveComposition);
  }
  // Units that spend a surplus of Oil, Aetherite or Rift Crystal turn idle stock into strength.
  if(u.damage>0&&[1,2,3].some(i=>u.cost[i]>0)&&[1,2,3].every(i=>!u.cost[i]||p.stock[i]>=Math.max(250,u.cost[i]*2)))value+=12;
  if(u.role==='scout'&&count>=roles.scout)value-=35;
  else if(u.role==='scout'&&!u.naval&&huntingScouts&&own.filter(e=>e.kind==='unit'&&definition(e)?.role==='scout'&&!definition(e)?.naval).length<huntingScouts)value+=40;
  if(u.role==='support'&&count>=roles.support)value-=30;
  if(u.range>=3&&u.damage>0&&!u.airOnly)value+=2;
  if(config.counterWeight&&foeUnits.length&&u.damage>0){const compatible=foeUnits.filter(t=>(!t.air||u.aa)&&(!u.airOnly||t.air));const matchup=compatible.reduce((n,t)=>n+C.multiplier(u,t),0)/foeUnits.length;value+=Math.max(-14,Math.min(18,(matchup-1)*18))*config.counterWeight;}
  if(config.forecastFire&&foeUnits.length&&u.damage>0&&!u.airOnly){const targets=foeUnits.filter(t=>(!t.air||u.aa)&&(!u.airOnly||t.air));const damage=targets.reduce((n,t)=>n+Math.max(1,u.damage*C.multiplier(u,t)-(t.armor||0)),0)/foeUnits.length;const valuePerCost=damage/(u.cooldown||1.25)*Math.sqrt(u.hp)/(u.cost[0]+u.cost[1]*1.2+u.cost[2]*1.5+u.cost[3]*2+20);value+=Math.min(16,valuePerCost*7)*config.counterWeight;}
  // Evaluate the next recruit against the enemy army we have actually seen.
  // Existing and queued counters reduce its marginal value, so several factories
  // do not all buy the same answer while leaving another threat uncovered.
  if(config.grade>=5&&foeUnits.length&&u.damage>0&&!u.airOnly){
   const efficiency=(a,t)=>{if(t.air&&!a.aa||a.airOnly&&!t.air)return 0;return Math.max(1,a.damage*C.multiplier(a,t)-(t.armor||0))/(a.cooldown||1.25)/(a.cost[0]+a.cost[1]*1.2+a.cost[2]*1.5+a.cost[3]*2+20);};
   let advantage=0;for(const target of foeUnits){const current=armyDefs.filter(a=>a.damage>0&&!a.airOnly),average=current.length?current.reduce((v,a)=>v+efficiency(a,target),0)/current.length:0,candidate=efficiency(u,target);if(average>0)advantage+=Math.max(-1,Math.min(2,candidate/average-1));}
   value+=advantage/foeUnits.length*(8+(config.grade-5)*4);
  }
  value+=g.collaborativeCompositionValue?.(p.id,u.id,armyDefs)||0;
  value-=Math.max(0,armyDefs.filter(d=>d.id===u.id).length-2)*.2;
  // Round 22: the cost-efficiency bonus rated the 42-Ore Familiar (damage 5) as the best answer to Insect infantry, and
  // Wizards trained 25 in seven minutes. Scouts above the wanted number are never an army.
  if(u.role==='scout'&&count>=Math.max(roles.scout||0,huntingScouts||0)+1)return Math.min(value,-60);
  return value;
 }
 const unitValues=new Map();function unitValue(u){const key=u.id+':'+armyDefs.length+':'+p.special;if(!unitValues.has(key))unitValues.set(key,evaluateUnit(u));return unitValues.get(key);}
 const strategistPriorities=p.aiStrategistDecision?.expires>g.time?new Set(p.aiStrategistDecision.unitPriorities||[]):new Set();
 const unitOrder=f.units.filter(u=>!u.worker).map(u=>({u,value:unitValue(u)+(strategistPriorities.has(u.id)?18:0)})).sort((a,b)=>b.value-a.value||a.u.cost[0]-b.u.cost[0]);
 function canPlan(u){
  if(unitValue(u)<1)return false;
  // One useful field army and a productive branch come before a collection of empty factories.
  if(config.forecastFire&&!hasReady(u.building)&&armySize<20&&!islandWar&&!u.detector&&!(u.heal&&armySize>=8)&&!(airCount>0&&u.aa&&!u.airOnly)&&!(armorCount>=2&&u.bonus==='armor'&&armyDefs.filter(d=>d.bonus==='armor').length<Math.ceil(armorCount*.6))&&!(fortCount>=2&&u.role==='siege')&&D.buildings[u.building]?.kind!=='inf')return false;
  if(threatened&&armySize<5)return u.cost.slice(1).every(n=>!n)&&!u.research;
  if(u.detector&&detectors===0)return true;
  if(config.grade>=8&&armySize<6)return !u.requires?.length&&!u.extension&&!u.research;
  if(['elite','giant'].includes(u.role))return strategyTime>240&&armySize>=16;
  if(['fighter','gunship'].includes(u.role))return strategyTime>(airCount>2||islandWar?125:200)&&armySize>=(islandWar?6:9);
  if(['tank','siege'].includes(u.role))return strategyTime>95&&armySize>=6;
  if(u.role==='support')return strategyTime>85&&armySize>=5;
  return strategyTime>40||!u.requires?.length&&!u.extension;
 }
 // This returns the next paid action in an actual unit prerequisite chain.
 function buildingAction(id,priority,label,visiting=new Set()){
  if(existingType(id).length||visiting.has(id))return null;const b=D.buildings[id];if(!b)return null;visiting.add(id);
  for(const req of b.requires||[])if(D.buildings[req]&&!hasReady(req))return buildingAction(req,priority,label,visiting);else if(D.research[req]&&!tech.includes(req))return researchAction(req,priority);
  return{kind:'build',def:b,priority,label:label||b.name,key:'build:'+id};
 }
 function researchAction(id,priority){
  if(tech.includes(id)||queuedType(id))return null;const r=D.research[id];if(!r)return null;
  if(!hasReady(r.building))return buildingAction(r.building,priority,r.name);
  for(const req of r.requires||[])if(D.buildings[req]?!hasReady(req):!tech.includes(req))return D.research[req]?researchAction(req,priority):buildingAction(req,priority,r.name);
  return{kind:'research',def:r,priority,key:'research:'+id};
 }
 function unlockAction(u,priority){
  if(!existingType(u.building).length)return buildingAction(u.building,priority,u.name);
  if(!hasReady(u.building))return null;
  for(const req of u.requires||[])if(D.buildings[req]?!hasReady(req):!tech.includes(req))return D.research[req]?researchAction(req,priority):buildingAction(req,priority,u.name);
  if(u.research&&!tech.includes(u.research))return researchAction(u.research,priority);
  if(u.extension){
   const bs=existingType(u.building);if(bs.some(b=>b.extension===u.extension||queueOf(b).some(q=>q.kind==='extension'&&D.extensions[q.type]?.name===u.extension)))return null;
   const free=bs.find(b=>b.progress>=1&&!b.extension&&!queueOf(b).some(q=>q.kind==='extension')&&(!g.extensionFits||g.extensionFits(b)));
   const ex=f.extensions.find(e=>e.building===u.building&&e.name===u.extension);
   if(free&&ex)for(const req of ex.requires||[])if(D.buildings[req]?!hasReady(req):!tech.includes(req))return D.research[req]?researchAction(req,priority):buildingAction(req,priority,u.name);
   if(free&&ex)return{kind:'extension',def:ex,building:free,priority,key:'extension:'+ex.id};
   // Mutually exclusive extensions need a separate physical production building.
   if(bs.every(b=>b.progress>=1)&&bs.length<Math.min(3,f.extensions.filter(e=>e.building===u.building).length+1)&&armySize>=10)return{kind:'build',def:D.buildings[u.building],priority:priority-3,key:'branch:'+u.building+':'+u.extension,label:u.extension,duplicate:true};
  }
  return null;
 }
 // Reserve money for survival, but do not let a future drilling chain veto the
 // only means of reaching an enemy or replacing a destroyed barracks under attack.
 const defensePower=e=>Math.sqrt(Math.max(0,e.hp||0))*(definition(e)?.damage||0)/(definition(e)?.cooldown||1.25);
 const localArmy=military.filter(e=>distance(e,home)<24&&!definition(e)?.worker);
 const emergencyDefense=config.operationalPriorities&&localThreats.some(e=>e.kind==='unit')&&(armySize<4||localArmy.reduce((n,e)=>n+defensePower(e),0)<localThreats.reduce((n,e)=>n+defensePower(e),0)*1.3);
 const crossingNeeded=config.operationalPriorities&&p.aiLogistics?.needsTransport&&armySize>=6&&!own.some(e=>definition(e)?.transport);
 const missionCritical=a=>!!(a&&(firstIncomeDefense&&a.key?.startsWith('income-guard:')||crossingNeeded&&a.transportPreparation||emergencyDefense&&['inf','hq'].includes(a.def.kind)));
 const priorities=[];function plan(a){if(a&&!priorities.some(b=>b.key===a.key))priorities.push(a);}
 if(p.faction==='reptilians'&&workers.length<20)plan(buildingAction('reptilians_b4',112));
 if(['wizards','infernal'].includes(p.faction)&&workers.length>=10&&(p.special||0)<70){const sites=ready.filter(b=>definition(b)?.workerActivity),capacity=sites.reduce((n,b)=>n+definition(b).workerActivity.capacity,0);if(capacity<Math.min(6,Math.floor((workers.length-7)/3))){const site=f.buildings.find(b=>b.workerActivity);if(site)plan(buildingAction(site.id,78));}}

 const hqDef=f.buildings.find(b=>b.kind==='hq'),inf=/* round 23: Elders' Mixed Barracks trains only Goblin Scouts; the first infantry building must train a fighter */(()=>{const all=f.buildings.filter(b=>b.kind==='inf').sort((a,b)=>a.cost[0]-b.cost[0]);return all.find(b=>f.units.some(u=>u.building===b.id&&u.damage>0&&!u.worker&&u.role!=='scout'&&!(u.requires||[]).length))||all[0];})(),house=f.buildings.find(b=>b.kind==='house');
 if(!existingType(hqDef.id).length)plan(buildingAction(hqDef.id,130));
 if(!existingType(inf.id).length&&!sustainable.bootstrap)plan(buildingAction(inf.id,emergencyDefense?140:120));
 // Secure the remote first Ore field before hiring workers it cannot protect.
 if(firstIncomeDefense){const field=ready.find(b=>definition(b)?.kind==='extractor'&&definition(b).resource==='ore'&&distance(b,home)>14),tower=f.buildings.find(b=>b.kind==='defense');
  // Only when the tower can be built now: its prerequisite building missing, the unaffordable plan topped the list and
  // froze all spending (round-15 Humans and Symbiotes sat on 300 Ore with five workers for four minutes).
  if(field&&tower&&(tower.requires||[]).every(r=>D.buildings[r]?hasReady(r):tech.includes(r))&&!buildings.some(b=>definition(b)?.kind==='defense'&&distance(b,field)<12))plan({kind:'build',def:tower,near:field,priority:142,key:'income-guard:'+field.id});
 }
 // Abandoned foundations: a site nobody has worked on for 90 s is cancelled (its price comes back) instead of blocking
 // its kind forever. One Nocturnal Residences left at 0% from minute 25 kept "a house is pending" true and held a Night
 // Kingdom at 164 population with 1,500 Ore for the rest of the game (round 17). Wall lines are left to their own planner.
 {const idle=state.idleSites||(state.idleSites={}),seen=new Set();for(const b of buildings){if(b.progress>=1||definition(b)?.kind==='wall')continue;seen.add(b.id);const r=idle[b.id];
   if(!r||r.progress!==b.progress||own.some(u=>u.kind==='unit'&&u.order?.target===b.id)){idle[b.id]={progress:b.progress,since:time};continue;}
   if(time-r.since>90&&g.cancelConstruction(b.id))delete idle[b.id];}
  for(const id of Object.keys(idle))if(!seen.has(+id))delete idle[id];}
 const capacity=g.capacity(p.id),population=g.population(p.id),pendingHouse=buildings.some(b=>b.hp>0&&definition(b)?.kind==='house'&&b.progress<1);
 const wavePopulation=config.macroForecast?Math.min(22,ready.filter(b=>['inf','counter','armor','air','elite'].includes(definition(b)?.kind)).length*3+(workers.length<workerLimit?3:0)):0;
 if(capacity<200&&capacity-population<Math.max(wavePopulation,5,Math.min(12,armySize*.25+3))&&!pendingHouse){
   // Civilizations without houses raise their cap their own way: Primates with another war hall (+8),
   // Dragons with a Treasure Vault (+15, beside the hoard itself).
   const vault=f.id==='dragons'?D.buildings.dragons_b7:null;
   const supply=house||(f.id==='primates'?inf:vault),pendingHall=!house&&supply&&buildings.some(b=>b.type===supply.id&&b.progress<1);
   if(supply&&!pendingHall)plan({kind:'build',def:supply,priority:capacity-population<2?125:105,key:'house'});}
 const oilNodes=nodes.filter(n=>n.resource===1&&!dangerous(n,5)),needOil=!(config.recoveryCoordination&&sustainable.bootstrap)&&stock[1]<100&&(armySize>=3||strategyTime>65)&&!buildings.some(b=>definition(b)?.resource==='oil'&&oilNodes.some(n=>distance(b,n)<6));
 // Oil waits for the first Ore collector: Ore pays for everything, including the next worker.
 if(needOil&&buildings.some(b=>b.progress>=1&&serves(b,0))){const oil=oilNodes.filter(n=>!buildings.some(b=>definition(b)?.resource==='oil'&&distance(b,n)<6)).sort((a,b)=>distance(a,home)-distance(b,home))[0];if(oil)plan({kind:'build',def:f.buildings.find(b=>b.resource==='oil'),near:oil,priority:sustainable.ids.includes(f.buildings.find(b=>b.resource==='oil')?.id)?132:stock[1]<60?119:70,key:'oil:'+oil.id});}
 // Insurance: once the charted Ore near the drops runs low, renewable extraction must be paid for while
 // Ore is still in the bank; afterwards the research can never be afforded again.
 {const deep=f.id+'_deep_extraction',left=nodes.filter(n=>n.resource===0&&drops.some(b=>serves(b,0)&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)).reduce((n,e)=>n+e.amount,0);
  // A fresh Ore field takes a 65-Ore collector; deep extraction costs 280 Ore and rare resources. While a safe uncovered field
  // is known, it waits below that collector: a Night Kingdom saved for it from minute 7 to 9 with Ore never above 170, a free
  // field beside it and 600 Oil idle, and lost its army meanwhile.
  const freshField=nodes.some(n=>n.resource===0&&n.amount>300&&!dangerous(n,5)&&!drops.some(b=>serves(b,0)&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)&&safeRoute(home,n));
  if(D.research[deep]&&!tech.includes(deep)&&left<1500&&strategyTime>150&&(p.gathered?.[0]||0)>1000)plan(researchAction(deep,freshField?(left<400?110:96):left<700?129:112));}
 // Every deposit, Ore included, is mined and delivered only at its own collector. The first Ore collector is the first income investment; more follow while the Ore
 // deposits already covered cannot seat the workforce.
 {const d=f.buildings.find(b=>b.resource==='ore'&&b.kind==='extractor'),covered=n=>buildings.some(b=>['extractor','deepMine'].includes(definition(b)?.kind)&&definition(b)?.resource==='ore'&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05),ore=nodes.filter(n=>n.resource===0&&n.amount>150&&!dangerous(n,5)&&safeRoute(home,n)),seats=ore.filter(covered).length*g.resourceWorkerCapacity(p.id),field=ore.filter(n=>!covered(n)&&!((state.failedSites['ore-drop:'+n.id]||0)>time)).sort((a,b)=>distance(a,home)-distance(b,home)).slice(0,4).find(n=>!g.placement(d?.id,p.id,n.x,n.y,false,null,true));
  if(field&&d&&seats<Math.max(3,Math.ceil(economicSize*.6)))plan({kind:'build',def:d,near:field,priority:seats===0?126:workers.length>seats+1?108:72,key:'ore-drop:'+field.id,income:seats===0||workers.length>seats+1});
  // A spent Oil, Aetherite or Rift deposit leaves its collector idle: move that income to a fresh deposit, unless the stock
  // is already high (round-11 Machines founded a new Rift observatory every two minutes while holding 1,500 Rift Crystal).
  for(let r=1;r<4;r++){const name=D.resources[r],cd=f.buildings.find(b=>b.kind==='extractor'&&b.resource===name),on=n=>buildings.some(b=>['extractor','deepMine'].includes(definition(b)?.kind)&&definition(b)?.resource===name&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05),rn=nodes.filter(n=>n.resource===r&&n.amount>60&&!dangerous(n,5)&&safeRoute(home,n));
   if(!cd||stock[r]>600||!buildings.some(b=>definition(b)?.kind==='extractor'&&definition(b)?.resource===name)||rn.some(n=>on(n)&&n.amount>250)||buildings.some(b=>definition(b)?.kind==='extractor'&&definition(b)?.resource===name&&!g.entities.some(n=>n.kind==='resource'&&n.resource===r&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)))continue;const next=rn.filter(n=>!on(n)&&n.amount>250&&!((state.failedSites['collector-next:'+r+':'+n.id]||0)>time)).sort((a,b)=>distance(a,home)-distance(b,home))[0];if(next)plan({kind:'build',def:cd,near:next,priority:stock[r]<100?112:88,key:'collector-next:'+r+':'+next.id,income:true});}}
 // Every non-Ore resource is gathered only at its own collector. Plan the first Aetherite and
 // Rift collectors when a saved-for project needs them or the stock has run dry, so savings
 // goals cannot wait forever on a resource that nobody is able to gather.
 {const goalCost=state.goalCost||[0,0,0,0];for(const r of [2,3]){const name=D.resources[r],rn=nodes.filter(n=>n.resource===r&&!dangerous(n,5)),has=buildings.some(b=>definition(b)?.resource===name&&rn.some(n=>distance(b,n)<6));
  const short=goalCost[r]>stock[r],wanted=short||stock[r]<(r===2?120:60)&&strategyTime>(r===2?100:160);
  if(has||!wanted||config.recoveryCoordination&&sustainable.bootstrap)continue;const site=rn.sort((a,b)=>distance(a,home)-distance(b,home))[0],d=f.buildings.find(b=>b.kind==='extractor'&&b.resource===name);if(!site||!d)continue;
  plan({kind:'build',def:d,near:site,priority:short?121:stock[r]<40?96:66,key:name+':'+site.id});}}
 // Ore income comes first: nearly everything costs Ore. Until an Ore collector stands or is begun, a known Ore
 // deposit reachable by land gets the first collector above every other plan. With none reachable, the Ore for a
 // crossing (dock, transport, then the collector on the far shore) is held back; nothing that would dip below it is
 // bought, and docks and transports are planned only once no Ore is reachable by land. (Island matches with
 // starting deposits off once left three AIs spending their opening stock and never gathering at all.)
 const isCollector=b=>['extractor','deepMine'].includes(definition(b)?.kind),incomeBuilt=buildings.some(isCollector),oreCollectors=buildings.filter(b=>isCollector(b)&&definition(b)?.resource==='ore'),oreUnder=oreCollectors.map(b=>g.entities.filter(n=>n.kind==='resource'&&n.resource===0&&Math.max(Math.abs(n.x-b.x),Math.abs(n.y-b.y))<1.05)),renewableOre=oreCollectors.some((b,i)=>definition(b).kind==='deepMine'||!oreUnder[i].length),collectorOreLeft=oreUnder.flat().reduce((t,n)=>t+(n.amount||0),0),oreBuilt=renewableOre||collectorOreLeft>150,oreRunningOut=!renewableOre&&collectorOreLeft<400;
 // A collector on a nearly worked-out deposit no longer counts: Ore is then held for the next collector, so the
 // economy can move on rather than spend its last Ore and stall with idle workers.
 const oreCollectorDef=f.buildings.find(b=>b.kind==='extractor'&&b.resource==='ore'),firstSite=oreBuilt&&!oreRunningOut||!oreCollectorDef?null:nodes.filter(n=>n.resource===0&&n.amount>150&&!dangerous(n,5)&&!((state.failedSites['first-income:'+n.id]||0)>time)&&!g.entities.some(b=>b.kind==='building'&&b.owner!==p.id&&b.hp>0&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)).sort((a,b)=>distance(a,home)-distance(b,home)).slice(0,3).find(n=>safeRoute(home,n));
 // No usable known Ore while it runs out: workers go looking (see scout in ai.js) instead of standing idle.
 // A first site that cannot be built until more of it is seen (on a plateau above the workers) also calls for searching:
 // the scouts chart the way up to it.
 p.aiOreFloor=oreCollectorDef?oreCollectorDef.cost[0]:0;/* never spend the next Ore collector's price: see oreFloorBlocks in simulation.js */
 p.aiOreSearch=!!oreCollectorDef&&(!oreBuilt||oreRunningOut)&&(!firstSite||!oreBuilt&&(state.failedSites['first-income:'+firstSite.id]||0)>time);
 if(firstSite)plan({kind:'build',def:oreCollectorDef,near:firstSite,priority:150,key:'first-income:'+firstSite.id,income:true});
 const dockDef=f.buildings.find(b=>b.kind==='dock'),shipDef=D.units[f.id+'_transport_ship'],crossingOre=(dockDef&&!buildings.some(b=>definition(b)?.kind==='dock')?dockDef.cost[0]:0)+(shipDef&&!own.some(u=>definition(u)?.transport)?shipDef.cost[0]:0);
 // A sea crossing is reserved for only when Ore is known across water; once deep extraction is researched, a deep
 // mine on a spent deposit is the Ore source and nothing is held back from it.
 const landOre=nodes.some(n=>n.resource===0&&n.amount>150),seaOre=!landOre&&knownResources(g,p).some(n=>n.resource===0&&n.amount>150&&!reachable(n)),deepReady=tech.includes(f.id+'_deep_extraction'),oreReserve=oreBuilt&&!oreRunningOut||deepReady||!oreCollectorDef?0:oreCollectorDef.cost[0]+(seaOre?crossingOre:0);p.aiOreReserve=oreReserve;p.aiOreCrossing=!!oreReserve&&seaOre;
 // Deep-mine first: with the Ore deposits running low and deep Ore the plan, optional spending (walls, traps, towers,
 // powers, upgrades) may not use the Ore the deep extraction research needs (enforced in civ-mechanics).
 {const deep=D.research[f.id+'_deep_extraction'],up=D.extensions[f.id+'_deepen_ore'],want=!renewableOre&&(p.aiRenewableTargets||[]).includes(0);
  p.aiDeepReserve=!want?0:!deepReady?(deep?.cost[0]||0):(up?.cost[0]||0);p.aiDeepHard=want&&collectorOreLeft<400;}
 if(p.aiLogistics?.transportWanted&&!firstSite&&!(landOre&&!oreBuilt)){
  const u=D.units[p.aiLogistics.transportWanted],transportPriority=crossingNeeded?138:sustainable.relocation?131:114;
  // A large army waiting to cross gets a convoy, so it lands together rather than in small groups: up to six ships once
  // sixty troops wait and Ore is plentiful (round-13 Night Kingdom landed 20 at a time from 150 troops and 30,000 Ore).
  const ships=u?own.filter(e=>e.type===u.id).length:0,fleetTarget=u&&u.naval&&p.aiLogistics.needsTransport?Math.max(Math.min(armySize>=60&&stock[0]>600?6:config.grade>=10?3:2,1+Math.floor(armySize/12)),sustainable.relocation?Math.min(4,1+Math.floor(workers.filter(w=>!w.order||['idle','stop'].includes(w.order.kind)).length/10)):0):1;
  if(u&&ships<fleetTarget&&!queuedType(u.id)){
   const next=unlockAction(u,transportPriority);if(next)plan({...next,transportPreparation:true});
   else if(hasReady(u.building)&&!g.missing(p.id,u,ready.find(b=>b.type===u.building)).length)plan({kind:'unit',def:u,priority:ships?transportPriority-6:transportPriority,key:'transport:'+u.id,transportPreparation:true});
  }
 }else if(p.aiLogistics?.needAirTransport)plan(unlockAction(D.units[f.id+'_air_transport'],109));
 if(strategyTime>65&&armySize>=(config.grade>=8?6:4))plan(buildingAction(D.research[f.id+'_economy'].building,68));
 for(const {u,value}of unitOrder)if(canPlan(u)){const urgentAir=config.forecastFire&&airCount>0&&u.role==='aa'&&countRole('aa')<Math.max(1,Math.ceil(airCount*.75)),urgentArmor=config.forecastFire&&armorCount>=2&&u.bonus==='armor'&&armyDefs.filter(d=>d.bonus==='armor').length<Math.ceil(armorCount*.6);plan(unlockAction(u,urgentAir?108:urgentArmor?99:u.detector&&!detectors?88:47+value*.6));}
 if(strategyTime>150&&armySize>=7&&!threatened)for(const r of f.research.filter(r=>['weapons','armor'].includes(r.kind)&&r.affectedBuildings&&armyDefs.some(u=>r.affectedBuildings.includes(u.building))))plan(researchAction(r.id,upgradePriority(config,r,military.map(definition),foeUnits,58)));
 if(!threatened&&stock[0]>300&&economicSize>=6&&tech.includes(f.id+'_economy')){const job=g.civilEconomyProject(p.id,ready,workers);if(job&&!buildings.some(b=>b.type===job.type&&b.progress<1)){if(job.prerequisites)plan(buildingAction(job.type,65));else plan({kind:'build',def:D.buildings[job.type],...job,priority:65,key:'civil-economy:'+job.type+':'+Math.round(job.near.x)+','+Math.round(job.near.y)});}}
 const strategistResearch=p.aiStrategistDecision?.expires>g.time?new Set(p.aiStrategistDecision.researchPriorities||[]):new Set();
 for(const id of strategistResearch)plan(researchAction(id,106));
 if(strategyTime>115&&economicSize>=9&&!threatened)plan(researchAction(f.id+'_economy',config.grade>=7&&economicSize>=12&&armySize>=3?92:69));
 if((strategyTime>130||config.techRush&&strategyTime>95)&&armySize>=7){plan(researchAction(f.id+'_weapons1',upgradePriority(config,D.research[f.id+'_weapons1'],military.map(definition),foeUnits,62)+(config.techRush?12:0)));if(strategyTime>175)plan(researchAction(f.id+'_armor1',upgradePriority(config,D.research[f.id+'_armor1'],military.map(definition),foeUnits,54)));}
 // Civilization technologies and exclusive choices: every one the army can use, valued by benefit.
 let civTechDue=false;if(strategyTime>150&&armySize>=4&&!threatened){
  // Civilization technologies define how each side fights: pace them so one is always being pursued once the army exists.
  const known=f.research.filter(r=>r.kind==='trait'&&tech.includes(r.id)).length,due=known<Math.floor((strategyTime-150)/150)+1;civTechDue=due;
  // A technology at a building not yet raised is still pursued (the building comes first), a little lower.
  const open=f.research.filter(r=>r.kind==='trait'&&!tech.includes(r.id)&&!(r.excludes||[]).some(x=>tech.includes(x))).map(r=>({r,v:upgradePriority(config,r,military.map(definition),foeUnits,64)-(own.some(b=>b.type===r.building&&b.progress>=1)?0:12)})).sort((a,b)=>b.v-a.v);
  open.forEach(({r,v},i)=>plan(researchAction(r.id,i===0&&due?Math.max(v,97):v)));}
 if(strategyTime>270&&armySize>=18&&!threatened){plan(researchAction(f.id+'_weapons2',upgradePriority(config,D.research[f.id+'_weapons2'],military.map(definition),foeUnits,43)));plan(researchAction(f.id+'_armor2',upgradePriority(config,D.research[f.id+'_armor2'],military.map(definition),foeUnits,40)));}
 // Branch upgrades are only purchased for branches that are actually fielding units.
 if(strategyTime>230&&armySize>=15&&!threatened)for(const b of ready)if(armyDefs.filter(u=>u.building===b.type).length>=5)plan(researchAction(b.type+'_specialization',config.macroForecast&&ready.filter(v=>v.type===b.type&&queueOf(v).length).length>=2?95:39));
 if(strategyTime>135&&armySize>=7&&!buildings.some(b=>definition(b)?.kind==='defense')&&(threatened||stock[0]>350))plan(buildingAction(f.buildings.find(b=>b.kind==='defense').id,threatened?84:35));
  // Choke-point fortification: higher-grade AIs identify narrow map passages and fortify them
  if(config.chokePointTowers&&strategyTime>200&&armySize>=12&&stock[0]>400&&(!threatened||p.aiStrategistFortifyUntil>g.time)){
   const chokePoints=findChokePoints(g,p,config);
   const trapDef=f.buildings.find(b=>b.kind==='trap');
   const wallDef=f.buildings.find(b=>b.kind==='wall');
   // Towers cover approaches; route preservation prevents sealing the AI inside.
   const towerDef=f.buildings.find(b=>b.kind==='defense');
   for(const cp of chokePoints.slice(0,config.fullMapControl?3:config.chokePointTraps?2:1)){
    // Build a defense tower at the choke point
    if(towerDef&&!buildings.some(b=>definition(b)?.kind==='defense'&&distance(b,cp)<8)){
     const err=g.placement(towerDef.id,p.id,cp.x,cp.y,false);
     if(!err)plan({kind:'build',def:towerDef,near:cp,priority:66,key:'choke-tower:'+Math.round(cp.x)+','+Math.round(cp.y)});
    }
    // A defense line uses two wall segments beside the known passage instead of
    // sealing its center. keepsRoutes() below rejects any site that would trap
    // workers or close the AI's only route; the clear middle remains the gate lane.
    if(wallDef&&config.fortifyApproaches){
     const dx=cp.x-home.x,dy=cp.y-home.y,len=Math.hypot(dx,dy)||1,perp={x:-dy/len,y:dx/len};
     for(const side of [-1,1]){
      const q={x:Math.round(cp.x+perp.x*2.1*side)+.5,y:Math.round(cp.y+perp.y*2.1*side)+.5};
      if(q.x<=1||q.y<=1||q.x>=g.n-1||q.y>=g.n-1||!g.known(p.id,q)||buildings.some(b=>definition(b)?.kind==='wall'&&distance(b,q)<1.1))continue;
      if(!g.placement(wallDef.id,p.id,q.x,q.y,false))plan({kind:'build',def:wallDef,near:q,exact:true,priority:58,key:'choke-wall:'+Math.round(q.x)+','+Math.round(q.y)});
     }
    }
    // Mine the approach with traps
    if(trapDef&&config.chokePointTraps&&!buildings.some(b=>definition(b)?.kind==='trap'&&distance(b,cp)<6)){
     for(const offset of [{dx:-2,dy:0},{dx:2,dy:0},{dx:0,dy:-2},{dx:0,dy:2}]){
      const tx=cp.x+offset.dx,ty=cp.y+offset.dy;
      if(tx>0&&ty>0&&tx<g.n&&ty<g.n&&g.known(p.id,{x:tx,y:ty})&&!g.blocked(tx,ty,false,p.id)){
       const err=g.placement(trapDef.id,p.id,tx,ty,false);
       if(!err){plan({kind:'build',def:trapDef,near:{x:tx,y:ty},exact:true,priority:74,key:'choke-trap:'+Math.round(tx)+','+Math.round(ty)});break;}
      }
     }
    }
   }
  }
 // Scale renewable income with the paid workforce instead of staffing one shaft
 // forever while extra workers and production buildings wait for Ore.
 const oreMines=ready.filter(b=>b.type===f.id+'_deep_ore'),mineGoal=config.adaptiveEconomy?Math.min(4,Math.floor((workers.length+deepWorkers)/10)):1;
 if(config.adaptiveEconomy&&!threatened&&armySize>=8&&tech.includes(f.id+'_deep_extraction')&&sustainable.remaining[0]<600&&oreMines.length>0&&oreMines.length<mineGoal&&!buildings.some(b=>b.type===f.id+'_deep_ore'&&b.progress<1||queueOf(b).some(q=>q.type===f.id+'_deepen_ore'))){
  // A further shaft is an upgraded Ore collector on a spent deposit: upgrade one that stands there,
  // or claim a spent node with a collector first.
  const up=D.extensions[f.id+'_deepen_ore'],collector=f.buildings.find(b=>b.kind==='extractor'&&b.resource==='ore'),spent=b=>!g.entities.some(e=>e.kind==='resource'&&e.resource===0&&e.amount>0&&distance(e,b)<1.6);
  const site=up&&ready.find(b=>b.type===collector?.id&&queueOf(b).length===0&&!dangerous(b,5)&&spent(b));
  if(site)plan({kind:'extension',def:up,building:site,priority:103,key:'deep-capacity:'+site.id});
  else if(collector&&!buildings.some(b=>b.type===collector.id&&b.progress<1&&spent(b))){const n=Object.values(p.knowledge||{}).filter(n=>n.kind==='resource'&&n.resource===0&&n.amount<=0&&!dangerous(n,5)&&reachable(n)&&!g.placement(collector.id,p.id,n.x,n.y,false,null,true)).sort((a,b)=>distance(a,home)-distance(b,home))[0];if(n)plan({kind:'build',def:collector,near:n,exact:true,priority:103,key:'deep-capacity:'+n.id});}
 }
 // Expand for remaining deposits and long delivery trips; no idle-worker trigger is needed.
 const safeNodes=nodes.filter(n=>!dangerous(n,5)&&safeRoute(home,n));
 const oreLeft=safeNodes.filter(n=>n.resource===0&&distance(n,home)<13).reduce((n,e)=>n+e.amount,0);
 // Secure a sustainable source before spending the last finite deposit. Research
 // follows each faction's real prerequisites and the mine is built only on depletion.
 const remaining=safeNodes.filter(n=>n.resource===0).reduce((n,e)=>n+e.amount,0),deepId=f.id+'_deep_ore',deepTech=f.id+'_deep_extraction';
 const exhausted=Object.values(p.knowledge||{}).filter(e=>e.kind==='resource'&&e.resource===0&&e.amount<=0&&!dangerous(e,5)&&reachable(e));
 for(const r of sustainable.resources){
  const id=f.id+'_deep_'+D.resources[r],priority=sustainable.critical?128:116;
  if(!tech.includes(deepTech))plan(researchAction(deepTech,priority));
  else{
   // Deep mines come from upgrading a collector that stands on a spent deposit; with none in place,
   // first claim a spent node with a collector, then upgrade it.
   const up=Object.values(D.extensions).find(x=>x.upgradeTo===id),collector=f.buildings.find(b=>b.kind==='extractor'&&b.resource===D.resources[r]),spent=b=>!g.entities.some(e=>e.kind==='resource'&&e.resource===r&&e.amount>0&&distance(e,b)<1.6);
   const site=up&&ready.find(b=>b.type===collector?.id&&queueOf(b).length===0&&!dangerous(b,5)&&spent(b));
   if(site)plan({kind:'extension',def:up,building:site,priority:priority+1,key:'deep:'+site.id});
   else{const n=collector&&Object.values(p.knowledge||{}).find(n=>n.kind==='resource'&&n.resource===r&&n.amount<=0&&!dangerous(n,5)&&reachable(n)&&!g.placement(collector.id,p.id,n.x,n.y,false,null,true));if(n)plan({kind:'build',def:collector,near:n,exact:true,priority:priority+1,key:'deep:'+n.id});}
  }
 }

 // The surplus market was reserved in the plan but no rule ever ordered it: a round-14 Elder AI starved on 30 Ore for
 // twelve minutes beside 588 Oil and 697 Aetherite. Order it (and its prerequisite) ahead of soldiers.
 // Also while Ore still flows but the deposits under the collectors are nearly spent and another resource is piling up:
 // a round-18 Human AI mined its two deposits dry at minute 6, was left with 32 Ore beside 1,229 Oil and could never
 // afford the market afterwards.
 const oreDrying=time>150&&stock[0]>=60&&[1,2,3].some(r=>stock[r]>=200)&&nodes.filter(n=>n.resource===0&&buildings.some(b=>serves(b,0)&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)).reduce((n,e)=>n+e.amount,0)<450;
 if((p.aiSustainability?.oreTrade||oreDrying)&&!g.hasMarket?.(p.id)){const m=D.buildings[f.id+'_market'];if(m&&!existingType(m.id).length){const a=(m.requires||[]).every(r=>D.buildings[r]?hasReady(r):tech.includes(r))?buildingAction(m.id,oreDrying?132:124,'surplus market'):(()=>{const r=(m.requires||[]).find(r=>D.buildings[r]&&!hasReady(r));return r?buildingAction(r,oreDrying?130:118,m.name):null;})();if(a)plan({...a,key:'ore-market'});}}
 // Ore-starved with a large idle surplus of something else (e.g. Machines banking 1,000 Oil): sell the surplus down to
 // 300 for Ore at the market, at the same prices a player gets, rather than leave production starved.
 // A large pile (over 900) is also sold while Ore is merely low: round 19 Machines held 100-160 Ore beside 1,600 Oil and
 // 1,500 Aetherite at minute 16, the 150 trigger selling only enough for the next purchase.
 // Round 20 Machines sat at 50-210 Ore beside 400-800 Oil for nine minutes and never passed ten units: a pile three
 // times the Ore stock is idle money too.
 if((p.stock[0]<150||p.stock[0]<600&&[1,2,3].some(i=>p.stock[i]>900)||p.stock[0]<300&&[1,2,3].some(i=>p.stock[i]>Math.max(450,p.stock[0]*3)))&&g.hasMarket?.(p.id)&&time>=(state.surplusTradeAt||0)){state.surplusTradeAt=time+8;for(let k=0;k<4;k++){
  if((p.tradeCredits||0)>=g.buyPrice(0)){if(!g.exchange(p.id,0).ok)break;continue;}
  // Sell down to 250 above the plan (500 until round 17: Wizards with two markets held 471 Oil beside 32 Ore).
  const spare=[1,2,3].filter(i=>p.stock[i]-Math.min(300,sustainable.cost?.[i]||0)>250).sort((x,y)=>g.sellPrice(y,p.id)-g.sellPrice(x,p.id))[0];if(spare===undefined||!g.sellResource(p.id,spare).ok)break;}}
 // Player game 2026-12-16: Humans banked 10,000-67,000 Ore beside 14-200 Oil for 100 minutes; the market only ever
 // sold toward Ore. A large Ore pile now buys whatever is short, at the same prices a player gets.
 if(p.stock[0]>3000&&g.hasMarket?.(p.id)&&time>=(state.oreSaleAt||0)){const want=[1,2,3].filter(i=>p.stock[i]<400).sort((x,y)=>p.stock[x]/g.basePrice(x)-p.stock[y]/g.basePrice(y))[0];if(want!==undefined){state.oreSaleAt=time+8;for(let k=0;k<8;k++){if((p.tradeCredits||0)>=g.buyPrice(want)){if(!g.exchange(p.id,want).ok)break;continue;}if(!g.sellResource(p.id,0).ok)break;}}}
 // Ore pays for collectors, workers and soldiers. With no working Ore collector, convert idle surplus
 // at a market or dock (the same prices a player gets) so the economy can restart.
 if(p.stock[0]<200&&g.hasMarket?.(p.id)&&!buildings.some(b=>b.progress>=1&&serves(b,0)&&nodes.some(x=>x.resource===0&&x.amount>0&&Math.max(Math.abs(x.x-b.x),Math.abs(x.y-b.y))<1.05)))for(let k=0;k<6;k++){
  if((p.tradeCredits||0)>=g.buyPrice(0)){if(!g.exchange(p.id,0).ok)break;continue;}
  // Below the price of a collector, sell down to the last lot: round 20 Humans sat 25 minutes on 48 Ore beside 90 Oil,
  // 95 Aetherite and 99.99 Rift, each just under the old 100 floor, and never rebuilt.
  const floor=p.stock[0]<100?10:100;
  const spare=[1,2,3].filter(i=>p.stock[i]>=floor-1e-6).sort((x,y)=>g.sellPrice(y,p.id)-g.sellPrice(x,p.id))[0];if(spare===undefined||!g.sellResource(p.id,spare).ok)break;
 }
 if((strategyTime>(config.expansionAt??110)&&workers.length>=Math.min(config.expansionWorkers??9,config.workerTarget)||config.recoveryCoordination&&sustainable.collectionRecovery)&&!threatened){
  // Collection capacity is a competence, not a bonus: stronger controllers charter and pay for
  // more collection sites per resource and can hold several foundations in flight at once.
  // Each resource is delivered only to its own collector, so the first collector for Oil, Aetherite and
  // Rift Crystals is a basic requirement, not an expansion: claim the nearest safe deposit of each.
  // They come after the first Ore collector stands: Ore pays for the next worker and every collector.
  if(buildings.some(b=>b.progress>=1&&serves(b,0)))for(let r=1;r<4;r++){if(buildings.some(b=>serves(b,r)))continue;const n=safeNodes.filter(n=>n.resource===r&&n.amount>0).sort((a,b)=>distance(a,home)-distance(b,home))[0],d=n&&f.buildings.find(b=>b.kind==='extractor'&&b.resource===D.resources[r]);if(d)plan({kind:'build',def:d,near:n,priority:r===1?103:r===2?102:101,key:'collector:'+r,income:true});}
  const siteCap=config.expansionLimit??3,inFlight=config.expansionSites??1;
  // Ore collectors on live deposits; with fewer than one per four workers, a new one restores income.
  const liveOre=buildings.filter(b=>serves(b,0)&&nodes.some(x=>x.resource===0&&x.amount>0&&Math.max(Math.abs(x.x-b.x),Math.abs(x.y-b.y))<1.05)).length,oreShort=liveOre<Math.ceil((workers.length+1)/4);
  const candidates=safeNodes.filter(n=>n.amount>180&&(n.resource===0||stock[n.resource]<60)&&buildings.filter(b=>definition(b)?.resource===D.resources[n.resource]&&definition(b)?.kind==='extractor'&&nodes.some(deposit=>deposit.resource===n.resource&&deposit.amount>0&&Math.max(Math.abs(deposit.x-b.x),Math.abs(deposit.y-b.y))<1.05)).length<siteCap&&!buildings.some(b=>serves(b,n.resource)&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)).map(n=>({n,score:(n.resource===0?12:3)+(oreLeft<500&&n.resource===0?15:0)-distance(n,home)*.25})).sort((a,b)=>b.score-a.score);
  const picks=[];for(const c of candidates){if(picks.length>=inFlight)break;if(picks.some(q=>distance(q.n,c.n)<7))continue;picks.push(c);}
  for(const expansion of picks)if(oreLeft<650||stock[0]>260||expansion.n.resource===0&&drops.filter(b=>serves(b,0)).every(b=>distance(b,expansion.n)>13)){const n=expansion.n,d=f.buildings.find(b=>b.resource===D.resources[n.resource]);plan({kind:'build',def:d,near:n,priority:n.resource===0&&!liveOre?120:config.recoveryCoordination&&sustainable.ids.includes(d.id)?133:oreLeft<350?82:45,key:'expansion:'+n.id,income:n.resource===0&&oreShort});}
  // Autonomous collectors (Machines) need no workers: a collector left alone on a far deposit is worth building
  // whenever what it should pull before it is found and destroyed beats its cost plus a later deep-mine upgrade.
  // A site is weighted by need: Ore while short of it, other resources only while their stock is low (a fixed bonus for
  // non-Ore sites left round-11 Machines building Rift observatories on 1,500 Rift Crystal with 47 Ore).
  // Unpowered it runs at half rate (1.5/s); its expected life shrinks the nearer it stands to a known enemy town.
  // One such site at a time (the next once the last remote foundation is finished), never within 20 tiles of a known enemy building (30 of an unexplored area where the enemy
  // town most likely is), nor where enemies were just seen.
  const remoteBusy=state.remoteSite&&buildings.some(b=>b.progress<1&&distance(b,state.remoteSite)<2)||(state.remoteAt||0)>time;
  if(f.autonomousEconomy&&!threatened&&!remoteBusy){const enemyTowns=Object.values(p.knowledge||{}).filter(e=>e.kind==='building'&&g.hostile(p.id,e.owner)&&g.players[e.owner]?.defeatedAt==null);
   // Undiscovered enemy ground counts too: the unexplored areas where an enemy town most likely stands.
   const AI=root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null),likely=enemyTowns.length?[]:(AI?.likelyEnemyAreas?.(g,p)||[]).filter(q=>distance(q,{x:g.n/2,y:g.n/2})>12).slice(0,3);
   // The whole circle of 21 tiles around the deposit must already be explored (sampled every 3 tiles), so no unseen
   // enemy town can stand beside it.
   const charted=n=>{for(let dy=-21;dy<=21;dy+=3)for(let dx=-21;dx<=21;dx+=3){if(dx*dx+dy*dy>441)continue;const x=Math.floor(n.x+dx),y=Math.floor(n.y+dy);if(x<0||y<0||x>=g.n||y>=g.n)continue;if(!p.explored[y*g.n+x])return false;}return true;};
   const remote=knownResources(g,p).filter(n=>n.amount>300&&!dangerous(n,8)&&!((state.failedSites['remote:'+n.id]||0)>time)&&!buildings.some(b=>Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)&&!enemyTowns.some(e=>distance(e,n)<20)&&!likely.some(e=>distance(e,n)<30)&&charted(n)).map(n=>{const d=f.buildings.find(b=>b.kind==='extractor'&&b.resource===D.resources[n.resource]),deep=f.buildings.find(b=>b.kind==='deepMine'&&b.resource===D.resources[n.resource]);if(!d)return null;
    const enemy=Math.min(Infinity,...[...enemyTowns,...likely].map(e=>distance(e,n))),life=600*Math.max(.25,Math.min(1,enemy/(enemy+distance(n,home))*2)),yieldNow=Math.min(n.amount,1.5*life),cost=[...d.cost,...(deep?.cost||[])].reduce((a,v)=>a+v,0),weight=n.resource===0?(stock[0]<400?1.6:1.1):stock[n.resource]>800?0:stock[n.resource]>400?.5:1.2;
    return {n,d,value:yieldNow*weight-cost*1.5,cost:d.cost};}).filter(x=>x&&x.value>0&&x.cost.every((v,r)=>stock[r]>=v+(r===0?150:0))).sort((a,b)=>b.value-a.value||distance(a.n,home)-distance(b.n,home));
   const pick=remote.find(x=>reachable(x.n));if(pick){state.remoteSite={x:pick.n.x,y:pick.n.y};state.remoteAt=time+20;}if(pick)plan({kind:'build',def:pick.d,near:pick.n,exact:true,priority:pick.n.resource===0?70:55,key:'remote:'+pick.n.id,income:true});}
 }
 // Add capacity only when a useful branch is actually saturated and income supports it. Over 400 banked Ore it
 // outranks walls and towers: a round-12 Reptilian AI built 16 rampart segments with one busy barracks and 470 Ore.
 // If repeated attacks have failed, urgently expand production
  if(config.emergencyProduction&&p.aiState?.attackHistory){
   const rH=p.aiState.attackHistory.filter(a=>g.time-a.time<300);
   if(rH.filter(a=>a.result==='retreat').length>=2&&!rH.some(a=>a.result==='success')&&armySize<armyLimit&&stock[0]>180){
    const b2=ready.find(b=>queueOf(b).some(q=>q.kind==='unit'&&!D.units[q.type]?.worker)&&existingType(b.type).length<(config.productionLimit||2)&&f.units.some(u=>u.building===b.type&&unitValue(u)>5));
    if(b2)plan({kind:'build',def:D.buildings[b2.type],priority:98,key:'recovery-capacity:'+b2.type,duplicate:true});}}
  // Under threat this matters most: a round-12 Reptilian AI sat at 7 soldiers and 490 Ore behind one busy barracks for
  // ten minutes because pressure switched this rule off.
  if(strategyTime>150&&armySize<armyLimit&&stock[0]>(config.adaptiveEconomy?220:350)&&(!threatened||stock[0]>300)){const b=ready.find(b=>queueOf(b).some(q=>q.kind==='unit'&&!D.units[q.type]?.worker)&&existingType(b.type).length<(config.productionLimit||2)&&(config.grade<9||existingType(b.type).every(other=>other.progress>=1&&queueOf(other).some(q=>q.kind==='unit'&&!D.units[q.type]?.worker)))&&f.units.some(u=>u.building===b.type&&unitValue(u)>5));if(b)plan({kind:'build',def:D.buildings[b.type],priority:config.adaptiveEconomy||stock[0]>400?94:32,key:'capacity:'+b.type,duplicate:true});}
 // A population-blocked transport must not hold housing and drilling hostage.
 for(let i=priorities.length-1;i>=0;i--)if(priorities[i].kind==='unit'&&g.population(p.id)+(priorities[i].def.pop||1)>g.capacity(p.id))priorities.splice(i,1);
 priorities.sort((a,b)=>b.priority-a.priority);
 // A future investment is still a plan when its last few Ore have not arrived.
 // Reserve it alongside drilling, but only if known income can actually fund it.
 function fundable(d){return config.macroForecast&&!sustainable.bootstrap&&(!sustainable.tradeFirst||sustainable.tradeFirst.includes(d.id))&&d.cost.every((v,i)=>v+(sustainable.ids.includes(d.id)?0:sustainable.cost[i])<=stock[i]+sustainable.remaining[i]||own.some(b=>b.type===f.id+'_deep_'+D.resources[i]&&b.progress>=1&&b.lastExtraction>time-30));}
 // Hold the Ore reserve: only the Ore collector itself, or the dock and transport of a needed crossing, may use it.
 if(oreReserve)for(let i=priorities.length-1;i>=0;i--){const x=priorities[i],d=x.def;if(!d||d.upgradeTo||d.kind==='deepMine'||d.kind==='deep')continue;const crossing=!firstSite&&(d.kind==='dock'||D.units[d.id]?.transport);
  if(d.id===oreCollectorDef.id||crossing)continue;if(stock[0]-(d.cost?.[0]||0)<oreReserve)priorities.splice(i,1);}
 for(let i=priorities.length-1;i>=0;i--)if(!priorities[i].income&&!missionCritical(priorities[i])&&!protectedSpend(p,priorities[i].def)&&!fundable(priorities[i].def)&&(sustainable.bootstrap||sustainable.tradeFirst||!(['hq','inf'].includes(priorities[i].def.kind)&&(!config.recoveryCoordination||!existingType(priorities[i].def.id).length))))priorities.splice(i,1);
 // Hold a small, stable investment goal until it is paid or becomes irrelevant.
 let action=priorities.find(a=>(state.failedSites[a.key]||0)<=time);
 const prior=priorities.find(a=>a.key===state.goal&&a.priority>=45&&(state.failedSites[a.key]||0)<=time);
 if(prior&&action&&action.priority<100&&prior.priority>=action.priority-8&&time-(state.goalAt||0)<40)action=prior;
 // Keep a paid reinforcement cycle available before optional buildings or research.
 const readyChoices=unitOrder.filter(({u,value})=>value>0&&ready.some(b=>b.type===u.building&&!g.missing(p.id,u,b).length));
 const combatBudget=config.adaptiveEconomy?readyChoices.filter(({u})=>u.damage>0&&!u.airOnly).slice(0,2).reduce((n,{u})=>n+u.cost[0],0)*config.investmentBuffer:0;
 const rebuildingArmy=armySize<Math.max(10,Math.min(28,workers.length*1.15),Math.min(32,foeUnits.length*1.2));
 // A weapon/armor upgrade benefits the army already on the field. Do not postpone
 // it forever while replacing casualties; reserve just one affordable reinforcement.
 const improvesArmy=config.forecastFire&&action?.kind==='research'&&['weapons','armor','trait'].includes(action.def.kind)&&armySize>=8;
 const investmentFloor=improvesArmy||config.adaptiveEconomy&&action?.key.startsWith('capacity:')?Math.min(...readyChoices.filter(({u})=>u.damage>0&&!u.airOnly).map(({u})=>u.cost[0]),combatBudget):combatBudget;
 if(config.adaptiveEconomy&&action&&action.priority<100&&rebuildingArmy&&stock[0]-action.def.cost[0]<investmentFloor&&!(config.macroForecast&&!threatened&&armySize>=12&&fundable(action.def)))action=null;
 // Repel an observed superior attack before buying a future research branch.
 if(emergencyDefense&&action?.kind==='research'&&!improvesArmy)action=null;
 // Keep enough Ore for the next Ore collector while the charted Ore near every drop is nearly gone.
 {const oreNear=nodes.filter(n=>n.resource===0&&drops.some(b=>serves(b,0)&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)).reduce((n,e)=>n+e.amount,0),collector=f.buildings.find(b=>b.resource==='ore'&&b.kind==='extractor'),deep=D.research[f.id+'_deep_extraction'];
  if(action&&!missionCritical(action)&&!action.def.upgradeTo&&deep&&!tech.includes(deep.id)&&oreNear<700&&strategyTime>150&&(p.gathered?.[0]||0)>1000&&action.def.id!==deep.id&&!sustainable.ids.includes(action.def.id)&&action.def.kind!=='house'&&action.def.kind!=='extractor'&&deep.cost.some((v,i)=>v&&stock[i]-action.def.cost[i]<v))action=null;
  if(action&&!missionCritical(action)&&!action.def.upgradeTo&&collector&&oreNear<300&&nodes.some(n=>n.resource===0&&n.amount>150&&!drops.some(b=>serves(b,0)&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05))&&!action.def.transport&&action.def.id!==collector.id&&!sustainable.ids.includes(action.def.id)&&action.def.kind!=='house'&&stock[0]-action.def.cost[0]<collector.cost[0]+20)action=null;}
 // With no working Ore drop there is no income to save from: restore income with the best affordable drop, collector or
 // headquarters instead of waiting forever for an unaffordable plan (a beaten Primates player stalled at 242 of 260 Ore).
 if(!action&&!drops.some(b=>serves(b,0)))action=priorities.find(a=>(state.failedSites[a.key]||0)<=time&&a.def?.cost&&a.def.cost.every((v,i)=>v<=stock[i])&&(['extractor','hq','depot'].includes(a.def.kind)||/^(ore-drop|first-income):/.test(a.key)))||null;
 if(action?.key!==state.goal){state.goal=action?.key||null;state.goalAt=time;}
 if(time>=(state.analysisAt||0)){state.analysisAt=time+10;g.recordMatchEvent?.('economicDecision',{owner:p.id,selected:action?.key||null,stock:[...stock],armySize,workers:workers.length,threatened,investmentFloor,reserve:sustainable.cost,candidates:priorities.slice(0,12).map(a=>({key:a.key,priority:a.priority,cost:a.def?.cost,failedUntil:state.failedSites[a.key]||0})),rebuildingArmy,emergencyDefense});}
 state.goalCost=action?.def?.cost||[0,0,0,0];
 function freeWorker(w){if(w.aiLogistics||w.embarkedBy||w.order?.kind==='extract')return false;const s=state.workers[w.id]||{};return w.aiScoutUntil<=time||!w.aiScoutUntil?!dangerous(w,2)&&!(s.fleeUntil>time)&&!['build','repair'].includes(w.order?.kind):false;}
 function builder(near){return workers.filter(freeWorker).filter(w=>safeRoute(w,near)).sort((a,b)=>(a.carry||0)*2+distance(a,near)-(b.carry||0)*2-distance(b,near))[0];}
 let placementChecks=0,placementPaths=0;
 function buildAction(a){
  if(!a.def||g.missing(p.id,a.def).length||!g.affordable(p.id,a.def.cost))return false;
  let near=a.near||home,w=builder(near);
  // A raider over the headquarters must not veto safe construction elsewhere.
  // Keep resource-specific projects fixed to their deposit; ordinary buildings
  // may use a known safe worker/outpost as their construction anchor.
  if(config.recoveryCoordination&&!a.near&&(!w||dangerous(near,3))){
   const shelters=[...ready,...workers].filter(q=>!dangerous(q,4)).sort((a,b)=>distance(a,home)-distance(b,home));
   for(const q of shelters){const candidate=builder(q);if(candidate){near=q;w=candidate;break;}}
  }
  if(!w||dangerous(near,3))return false;
  // An exact known site (a remembered spent deposit) can be founded from knowledge, like the old
  // direct deep-mine order; other projects first send a worker to look.
  if(a.near&&!a.exact&&!g.visible(p.id,a.near)){
   const s=state.workers[w.id]||(state.workers[w.id]={});if(s.project===a.key&&time>s.projectUntil){s.project=null;return false;}
   if(s.project!==a.key){s.project=a.key;s.projectUntil=time+25+distance(w,near)/1.2;}if(w.order?.kind!=='move')g.order([w.id],{kind:'move',x:near.x,y:near.y});a.looking=true;return false;
  }
  const anchors=a.near?[a.near]:[near,...drops.filter(b=>distance(b,near)>10&&safeRoute(near,b))];
  const routeGoals=[],baseRoutes=new Map();if(config.recoveryCoordination){for(const radius of [8,14,22])for(let k=0;k<8;k++){const q={x:Math.floor(home.x+Math.cos(k*Math.PI/4)*radius)+.5,y:Math.floor(home.y+Math.sin(k*Math.PI/4)*radius)+.5};if(g.known(p.id,q)&&!g.blocked(q.x,q.y,false,p.id))routeGoals.push(q);}routeGoals.push(...workers.filter(v=>v.id!==w.id).slice(0,6),...nodes.slice(0,8).map(n=>g.approach(w,n,.7)));}
  const scans=state.buildScans||(state.buildScans={}),signature=[a.def.id,w.id,Math.floor(near.x),Math.floor(near.y),anchors.length].join(':');
  let unexplored=null;let scan=scans[a.key];if(!scan||scan.signature!==signature)scan=scans[a.key]={signature,cursor:0,phase:Math.floor(time/20)%4};let index=0;
  for(const center of anchors){
   // Each anchor gets its own builder: on an island map an Ore collector across the water is built around by a worker
   // standing there, not by the one nearest home who cannot walk to it (round 19: Reptilians held 104 population with
   // 21,000 Ore and collectors on four other islands, their home island full).
   const bw=center===near?w:(workers.filter(freeWorker).filter(v=>distance(v,center)<18).sort((x,y)=>distance(x,center)-distance(y,center))[0]||w);
   const seed=(p.id*.63+(a.def.id.length%5)*.37),radii=a.exact||a.near&&a.def.kind==='extractor'?[0]:a.near?(config.macroForecast?[3.3,4.1,6,8,10]:[3.3,4.1]):[5,7.5,10,12.5,15,18,21,25,30];
   for(const r of radii)for(let i=0;i<18;i++){
    const current=index++;if(current<scan.cursor)continue;
    if(placementChecks>=256||placementPaths>=3){scan.cursor=current;a.deferred=true;return false;}placementChecks++;scan.cursor=current+1;
    const angle=seed+i*Math.PI/9+scan.phase*Math.PI/36,point={x:center.x+Math.cos(angle)*r,y:center.y+Math.sin(angle)*r};
    if(a.def.kind!=='extractor'&&Object.values(p.knowledge||{}).some(n=>n.kind==='resource'&&n.resource<2&&n.amount<=0&&distance(n,point)<a.def.size+1.8))continue;
    if(dangerous(point,4)||!safeRoute(bw,point))continue;{const why=g.placement(a.def.id,p.id,point.x,point.y);if(why){if(/^Explore/.test(why))unexplored=point;continue;}}
    // A foundation must never trap a friendly unit in its newly blocked nav cells.
    {const inWay=own.filter(u=>u.kind==='unit'&&!definition(u)?.air&&Math.hypot(Math.floor(u.x)+.5-point.x,Math.floor(u.y)+.5-point.y)<a.def.size+.5);
     // A collector has exactly one place (on its deposit): units standing there are asked to step aside and the
     // build is tried again shortly, instead of the site being skipped for ever.
     if(inWay.length){if(radii.length===1)for(const u of inWay)if(!['build','repair','extract'].includes(u.order?.kind)){const ang=Math.atan2(u.y-point.y,u.x-point.x)||0,r=a.def.size+1.8;g.order([u.id],{kind:'move',x:point.x+Math.cos(ang)*r,y:point.y+Math.sin(ang)*r});}continue;}}
    placementPaths++;const approach=g.approach(bw,{...point,size:a.def.size},1.3),route=g.path(bw,approach),end=route.at(-1)||bw;if(distance(end,point)>a.def.size+1.8&&!(route.length&&distance(end,approach)<=1.2))continue;
    // Leave the east side of every extension-capable building usable.
    if(f.extensions.some(ex=>ex.building===a.def.id&&!ex.upgradeTo)&&g.extensionFits&&!g.extensionFits({kind:'building',owner:p.id,type:a.def.id,x:point.x,y:point.y,size:a.def.size,id:-1}))continue;
    const urgent=a.priority>=100&&['house','inf','hq','air'].includes(a.def.kind),crew=urgent&&workers.length>=10?workers.filter(v=>v.id!==bw.id&&freeWorker(v)&&!v.carry&&safeRoute(v,point)).sort((a,b)=>distance(a,point)-distance(b,point)).slice(0,(config.constructionCrew||1)-1):[];if(config.recoveryCoordination&&!keepsRoutes(g,p,a.def,point,bw,routeGoals,baseRoutes))continue;if(g.build(a.def.id,p.id,point.x,point.y,[bw.id,...crew.map(v=>v.id)]).ok){state.lastBuild=time;delete scans[a.key];return true;}
   }
  }
  // A site rejected only because part of it is unexplored is not a failure: walk the builder over to look (the first
  // Ore collector of a round-13 Primates AI waited 50 s on a half-seen deposit until a fallback built an Oil well).
  if(unexplored&&!dangerous(unexplored,4)){delete scans[a.key];const walks=state.siteWalks||(state.siteWalks={}),wk=walks[a.key];if(!wk||wk.worker!==w.id)walks[a.key]={worker:w.id,since:time,best:distance(w,unexplored)};else{wk.best=Math.min(wk.best,distance(w,unexplored));if(time-wk.since>20&&wk.best>=distance(w,unexplored)-.5&&distance(w,unexplored)>3){delete walks[a.key];state.failedSites[a.key]=time+60;return false;}if(distance(w,unexplored)<wk.best-1)wk.since=time;}
   const q=sameLevelSpot(g,p,w,unexplored);if(q&&distance(w,q)>.8&&!(w.order?.kind==='move'&&distance(w.order,q)<.5))g.order([w.id],{kind:'move',x:q.x,y:q.y});a.looking=true;return false;}
  delete scans[a.key];state.failedSites[a.key]=time+10;return false;
 }
 // Rescue abandoned projects and repair vulnerable key structures with bounded labor.
 const usable=workers.filter(w=>!w.aiLogistics&&!w.embarkedBy&&w.order?.kind!=='extract'&&!(w.aiScoutUntil>time));
 for(const w of usable)if(['build','repair'].includes(w.order?.kind)&&w.stuck>6){const ws=state.workers[w.id]||(state.workers[w.id]={});ws.failedProject=w.order.target;ws.failedUntil=time+25;g.order([w.id],{kind:'stop'});}
 for(const b of buildings.filter(b=>b.progress<1&&!dangerous(b,5)).sort((a,b)=>(definition(a)?.kind==='hq'?-2:0)-(definition(b)?.kind==='hq'?-2:0)||b.progress-a.progress)){
  const assigned=workers.filter(w=>['build','repair'].includes(w.order?.kind)&&w.order.target===b.id).length;
  if(!assigned){const w=workers.filter(freeWorker).filter(w=>!(state.workers[w.id]?.failedProject===b.id&&state.workers[w.id]?.failedUntil>time)).sort((a,c)=>distance(a,b)-distance(c,b)).find(w=>{const q=g.approach(w,b,1.3),route=g.path(w,q);return distance(route.at(-1)||w,b)<b.size+1.8;});if(w)g.order([w.id],{kind:'build',target:b.id});}
 }
 if(stock[0]>Math.max(90,sustainable.cost[0]+30)&&workers.length>=(f.autonomousEconomy?2:6)){const damaged=ready.filter(b=>b.hp<b.maxHp*.72&&!dangerous(b,5)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(damaged&&!workers.some(w=>w.order?.kind==='repair')){const w=builder(damaged);if(w)g.order([w.id],{kind:'repair',target:damaged.id});}}
 // Strong opponents protect worker growth from speculative technology reservations.
 // Payment and population limits are the same as for a human player.
 if(config.grade>=8&&!threatened&&armySize>=Math.max(4,(workers.length-5)*1.2)&&ready.some(b=>definition(b)?.kind==='inf')&&workers.length+deepWorkers+queued.filter(d=>d.worker||f.autonomousEconomy&&d.builder).length<Math.min(16,workerLimit)&&capacity-g.population(p.id)>2){
  const worker=f.units.find(u=>u.worker||u.builder&&u.role!=='scout'),base=ready.find(b=>b.type===worker?.building&&!queueOf(b).length);
  if(base&&g.affordable(p.id,worker.cost)&&protectedSpend(p,worker))g.queue(base.id,worker.id);
 }
 // Reinvest in a productive workforce while the army can protect its route.
 // This buys ordinary workers with banked resources; it never credits forecast income.
 if(config.recoveryCoordination&&!threatened&&!sustainable.bootstrap&&!sustainable.tradeFirst&&armySize>=3){
  const worker=f.units.find(u=>u.worker||u.builder&&u.role!=='scout'),base=ready.find(b=>b.type===worker?.building&&!queueOf(b).length),headcount=workers.length+deepWorkers+queued.filter(d=>d.worker||f.autonomousEconomy&&d.builder).length;
  const productiveOre=safeNodes.filter(n=>n.resource===0&&drops.some(b=>serves(b,0)&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05)).reduce((n,r)=>n+r.amount,0),growth=Math.min(workerLimit,Math.floor(7+armySize*(.35+config.grade*.06)));
  const protection=readyChoices.filter(({u})=>u.damage>0&&!u.airOnly).reduce((n,{u})=>Math.min(n,u.cost[0]),60);
  if(base&&headcount<growth&&productiveOre>headcount*100&&g.capacity(p.id)-g.population(p.id)>3&&worker.cost.every((v,i)=>!v||stock[i]-v>=(sustainable.cost[i]||0)+(i===0?protection:0))){if(g.queue(base.id,worker.id).ok)queued.push(worker);}
 }
 let bought=false;
 // Housing is a prerequisite to the next production wave. Upper tiers may
 // finance it from cash plus charted liquid supplies, while still preserving
 // the total resources needed to finish their survival chain.
 const fundedHousing=config.grade>=7&&action?.def.kind==='house'&&capacity-population<=Math.max(5,wavePopulation)&&!threatened&&!sustainable.bootstrap&&!sustainable.tradeFirst&&workers.some(w=>['gather','returnCargo','extract'].includes(w.order?.kind))&&action.def.cost.every((v,i)=>!v||stock[i]>=v&&stock[i]-v+(sustainable.liquidRemaining?.[i]||0)>=(sustainable.cost[i]||0)+(i===0?60:0));
 // The first transport on a water map is what makes the enemy reachable at all; a survival
 // reserve for later projects must not veto it.
 const firstCrossing=action?.key?.startsWith('transport:')&&!own.some(e=>e.type===action.def.id)&&!queuedType(action.def.id);
 // With at most one working Ore collector and no attack under way, keep the price of the next one:
 // spending the last Ore on anything else can leave no way to restart income on a map without a market.
 const oreCollector=f.buildings.find(b=>b.kind==='extractor'&&b.resource==='ore'),liveOre=buildings.filter(b=>b.progress>=1&&serves(b,0)&&nodes.some(x=>x.resource===0&&x.amount>0&&Math.max(Math.abs(x.x-b.x),Math.abs(x.y-b.y))<1.05)).length,oreFloor=oreCollector&&(liveOre===0||!threatened&&liveOre<=1)?oreCollector.cost[0]+20:0,
  // Round 21: Symbiotes spent their opening Ore on Oil, Aetherite and Rift collectors and buildings down to 20 Ore just
  // as their Growth Pool finished, so it never trained a 40-Ore Prowler before six Insects arrived. Until three soldiers
  // stand, anything but Ore income leaves the price of the cheapest basic soldier a finished building can train.
  garrisonFloor=fighters<3?Math.min(Infinity,...f.units.filter(u=>u.damage>0&&!u.worker&&u.role!=='scout'&&!u.special&&u.cost.slice(1).every(v=>!v)&&ready.some(b=>b.type===u.building)).map(u=>u.cost[0])):Infinity,
  keepsGarrison=a=>!Number.isFinite(garrisonFloor)||a.key?.startsWith('first-income:')||['extractor','deepMine'].includes(a.def.kind)&&a.def.resource==='ore'||D.units[a.def.id]&&D.units[a.def.id].damage>0||stock[0]-(a.def.cost[0]||0)>=garrisonFloor,
  keepsFloor=a=>keepsGarrison(a)&&(!oreFloor||a.income||['extractor','deepMine'].includes(a.def.kind)||a.def.upgradeTo||sustainable.ids.includes(a.def.id)||stock[0]-(a.def.cost[0]||0)>=oreFloor);
 // The first collector is the income every reserve depends on, so no reserve may veto it.
 const mayBuy=action&&keepsFloor(action)&&(action.key?.startsWith('first-income:')||oreReserve&&!firstSite&&(action.def.kind==='dock'||D.units[action.def.id]?.transport)||missionCritical(action)||!config.macroForecast||firstCrossing||protectedSpend(p,action.def)||fundedHousing||!sustainable.bootstrap&&['hq','inf'].includes(action.def.kind));
 function attempt(a){
  // A site that cannot be built (another side's building in the way, no free edge) is set aside for a minute, so the
  // plan moves on to the next deposit instead of choosing the same impossible site every ten seconds (a player's game:
  // an Infernal AI did that for twenty minutes beside 92 Ore). Not when merely short of money or still looking.
  if(a.kind==='build'){const ok=buildAction(a);if(!ok&&a.near&&!a.looking&&a.def&&g.affordable(p.id,a.def.cost)&&!g.missing(p.id,a.def).length)state.failedSites[a.key]=Math.max(state.failedSites[a.key]||0,time+60);return ok;}
  if(a.kind==='deep'){const w=builder(a.near);return !!(w&&g.build(a.def.id,p.id,a.near.x,a.near.y,[w.id]).ok);}
  const b=a.building||ready.find(b=>b.type===a.def.building&&queueOf(b).length===0);return !!(b&&queueOf(b).length<2&&g.affordable(p.id,a.def.cost)&&g.queue(b.id,a.def.id,a.kind).ok);
 }
 if(mayBuy)bought=attempt(action);
 // A top plan that a spending rule vetoes steps aside for a while, so it cannot block every plan below it.
 else if(action&&!action.deferred)state.failedSites[action.key]=Math.max(state.failedSites[action.key]||0,time+15);
 if(bought){state.goal=null;state.lastInvestment=time;}
 else if(mayBuy&&!action.looking&&!action.deferred&&g.affordable(p.id,action.def.cost))state.failedSites[action.key]=Math.max(state.failedSites[action.key]||0,time+6);
 // A top choice that cannot be carried out right now (its site is being inspected, or it failed)
 // must not freeze the essential plans below it, such as housing, collectors and barracks.
 // Without a working Ore collector no fallback spends Ore on an Oil, Aetherite or Rift extractor: a round-13 Primates AI
 // bought an Oil well while its first Ore collector waited, then could not afford the collector or a worker again.
 const noOreYet=!buildings.some(b=>b.progress>=1&&serves(b,0)&&definition(b)?.kind!=='hq');
 if(!bought&&mayBuy&&!action.deferred&&(action.looking||g.affordable(p.id,action.def.cost)))for(const alt of priorities.filter(a=>a!==action&&a.priority>=100&&!((state.failedSites[a.key]||0)>time)&&!(noOreYet&&['extractor','deepMine'].includes(a.def?.kind)&&a.def.resource!=='ore')).slice(0,4))if(keepsFloor(alt)&&g.affordable(p.id,alt.def.cost)&&attempt(alt)){bought=true;state.lastInvestment=time;break;}
 // Civilization technologies cost mostly Oil and Aetherite. While the top plan waits for other resources,
 // buy a due one if that leaves enough of every resource for the plan it is waiting on.
 if(!bought&&civTechDue){const t=priorities.find(a=>a.kind==='research'&&a.def.kind==='trait'&&!((state.failedSites[a.key]||0)>time));
  if(t&&keepsFloor(t)&&t.def.cost.every((v,i)=>!v||stock[i]-v>=(action&&action!==t?action.def.cost[i]||0:0))&&attempt(t)){bought=true;state.lastInvestment=time;}}
 // Doing something else while waiting: when the top plan is saving for resources it lacks, the next worthwhile plans
 // that leave every resource it needs untouched go ahead now, as a player builds a house or a collector while saving
 // for a factory. One per step, from the first few plans that are not failing.
 if(!bought&&action&&!g.affordable(p.id,action.def.cost)&&!threatened){for(const alt of priorities.filter(a=>a!==action&&a.priority>=50&&a.def?.cost&&!((state.failedSites[a.key]||0)>time)).slice(0,5)){
   if(keepsFloor(alt)&&alt.def.cost.every((v,i)=>!v||stock[i]-v>=(action.def.cost[i]||0)+(sustainable.cost[i]||0))&&attempt(alt)){bought=true;state.lastInvestment=time;g.recordMatchEvent?.('whileWaiting',{owner:p.id,waitingFor:action.key,bought:alt.key});break;}}}
 // Do not reserve an impossible resource forever. Stock accumulation still funds tech,
 // while a paced Ore-only replacement can keep the player alive during a shortage.
 const reserve=[...(!bought&&action&&action.priority>=45?state.goalCost:[0,0,0,0])];for(let i=0;i<4;i++){const survival=sustainable.cost[i]-(bought&&action&&sustainable.ids.includes(action.def.id)?action.def.cost[i]:0);reserve[i]=config.macroForecast&&!bought&&action&&action.priority>=45&&!sustainable.ids.includes(action.def.id)?reserve[i]+survival:Math.max(reserve[i],survival);}reserve[0]=Math.max(reserve[0]||0,oreFloor);p.aiReserve=reserve;
 function spendable(cost,emergency=false){return cost.every((v,i)=>config.recoveryCoordination&&v===0||stock[i]>=v&&((emergency&&(!v||stock[i]-v+(sustainable.liquidRemaining||sustainable.remaining)[i]>=sustainable.cost[i]+(i===0?120:30)))||stock[i]-v>=(reserve[i]||0)));}
 const queuedWorkers=queued.filter(d=>d.worker||f.autonomousEconomy&&d.builder).length;
 const paidProduction=ready.filter(b=>['inf','counter','armor','air','elite','dock'].includes(definition(b)?.kind)).length;
 const growthLimit=config.adaptiveEconomy?Math.max(9,Math.min(workerLimit,Math.max(Math.floor(8+armySize*.55),config.macroForecast?paidProduction*(3+config.grade*.4)+8:config.grade>=9?paidProduction*5+5:0))):workerLimit;
 const targetWorkers=Math.min(workerLimit,growthLimit,Math.max(7,Math.floor(capacity*.55)),safeNodes.length||config.recoveryCoordination&&ready.some(b=>definition(b)?.kind==='deepMine'&&b.lastExtraction>time-30)?workerLimit:7);
 const workerDef=f.units.find(u=>u.worker||u.builder&&u.role!=='scout'),hq=ready.find(b=>b.type===workerDef?.building&&queueOf(b).length<1);
 // Escorts first only when armed opponents have actually been observed recently; otherwise a
 // distant first Ore field would freeze worker growth before any income exists to pay escorts.
 const escortFirst=config.macroForecast&&armyDefs.filter(d=>d.damage>0&&d.role!=='scout').length<2&&nodes.some(n=>n.resource===0)&&!nodes.some(n=>n.resource===0&&distance(n,home)<14)&&memories.some(e=>time-(e.seenAt??-999)<120&&(definition(e)?.damage||0)>0&&!definition(e)?.worker);
 // Workers are the income that funds every savings goal; below the target, and while the existing
 // workforce has work, they need only their own price.
 // Round 21: Myth held 300+ Ore and five workers for two minutes; the long-term reserve and its emergency test (which
 // fails where deposits are sparse) blocked every worker. The first ten workers only need their own price.
 // Round 23: Night trained workers from 41 to 52 while 18-33 stood idle beside spent deposits.
 const idleWorkers=workers.filter(w=>!w.order||['stop','hold','idle'].includes(w.order.kind)).length;
 if(hq&&!escortFirst&&!(incomeThreatened&&armySize<3)&&!sustainable.bootstrap&&(time<240||idleWorkers<Math.max(4,workers.length*.25))&&workers.length+deepWorkers+queuedWorkers<targetWorkers&&(!threatened||workers.length<6)&&((workers.length<Math.min(10,targetWorkers)&&!threatened||workers.length<7)&&workerDef.cost.every((v,i)=>stock[i]>=v)&&stock[0]-workerDef.cost[0]>=Math.min(oreFloor,(garrisonFloor<Infinity?garrisonFloor:0))||spendable(workerDef.cost,workers.length<Math.min(10,targetWorkers)&&!threatened||workers.length<7)||!threatened&&workers.filter(w=>!w.order||w.order.kind==='idle').length<2&&stock[0]-workerDef.cost[0]>=oreFloor&&workerDef.cost.every((v,i)=>stock[i]>=v))&&capacity-g.population(p.id)>1)g.queue(hq.id,workerDef.id);
 // Across water an army that cannot sail is not a threat. With a standing force and no transport,
 // fund the crossing before more troops.
 const crossingDef=p.aiLogistics?.needsTransport&&p.aiLogistics?.transportWanted?D.units[p.aiLogistics.transportWanted]:null,crossingReserve=crossingDef&&armySize>=8&&!threatened&&!own.some(e=>e.type===crossingDef.id)&&!queuedType(crossingDef.id)&&crossingDef.cost.some((v,i)=>v&&stock[i]<v+40);
 if(armySize<armyLimit&&!sustainable.bootstrap&&!crossingReserve){
  const production=ready.filter(b=>queueOf(b).length<1).map(b=>({b,options:unitOrder.filter(({u})=>u.building===b.type&&!g.missing(p.id,u,b).length)})).filter(v=>v.options.length);
  production.sort((a,b)=>(b.options[0]?.value||0)-(a.options[0]?.value||0));
  // The best-available fallback is for when no factory can make a wanted unit. A factory whose only units fill an
  // overfull role stays idle while another can train what is missing: a Night Kingdom with two Lycan compounds
  // (melee only) fielded 72 melee and 9 Marksmen at the 200 cap (round 13), and melee trades worst in the field.
  const wantedElsewhere=b=>ready.some(o=>o!==b&&f.units.some(u=>u.building===o.type&&u.damage>0&&!u.worker&&unitValue(u)>0&&!g.missing(p.id,u,o).length&&u.cost.every((v,i)=>!v||stock[i]>=v||queueOf(o).length)));
  for(const {b,options:originalOptions}of production){
   // Re-evaluate after every paid queue so simultaneous factories fill missing roles.
   const options=config.macroForecast?originalOptions.map(({u})=>({u,value:unitValue(u)})).sort((a,b)=>b.value-a.value||a.u.cost[0]-b.u.cost[0]):originalOptions;
   const emergency=threatened||armySize<4||!(action?.priority>=110)&&time-(state.lastBasic||0)>24&&(!config.macroForecast||armySize<12||!action||!fundable(action.def));
   // Round 21: Symbiotes held a 1,020 Ore reserve for later buildings, trained no soldier in four minutes and lost every
   // Harvester to six Insects at minute 3. Up to three basic soldiers come before any savings goal.
   // Every level keeps training its best available fighter when no unit scores well, and a base under
   // attack pays for basic defenders before any savings goal: an army that cannot grow is never right.
   const choice=options.find(({u,value})=>value>0&&spendable(u.cost))||options.find(({u,value})=>value>0&&emergency&&!u.special&&u.cost.slice(1).every(v=>v===0)&&(spendable(u.cost,true)||(emergencyDefense||threatened)&&u.damage>0&&!u.worker&&stock[0]>=u.cost[0]+(workers.length<2?workerDef.cost[0]:0)+(liveOre===0?oreFloor:0)||fighters<3&&u.damage>0&&!u.worker&&u.role!=='scout'&&stock[0]>=u.cost[0]+(workers.length<6?workerDef.cost[0]:0)))||(armySize===0&&!config.macroForecast?options.find(({u})=>u.damage>0&&!u.special&&u.cost.slice(1).every(v=>v===0)&&u.cost[0]<=stock[0]):null)||(wantedElsewhere(b)?null:options.find(({u,value})=>value>-90&&u.damage>0&&!u.airOnly&&!u.special&&!u.transport&&C.category(u)!=='breacher'&&u.role!=='scout'&&spendable(u.cost)));
   if(choice&&g.queue(b.id,choice.u.id).ok){armyDefs.push(choice.u);state.lastBasic=time;}
  }
 }
 // Upcoming concrete costs determine staffing, rather than worker index modulo four.
 let demand=sumCost([180+workers.length*5,0,0,0],sustainable.cost);if(action)demand=sumCost(demand,action.def.cost);
 for(const {u}of (config.adaptiveEconomy?readyChoices:unitOrder.filter(({u,value})=>value>0&&canPlan(u))).slice(0,3))demand=sumCost(demand,u.cost,1.5);
 if(strategyTime>90&&armySize>=5)demand=sumCost(demand,D.research[f.id+'_economy'].cost,.5);
 demand[0]=Math.max(300,demand[0]);demand[3]=Math.max(sustainable.cost[3],Math.min(70,demand[3]));
 const hostileBases=config.recoveryCoordination?Object.values(p.knowledge||{}).filter(e=>e.kind==='building'&&e.hp>0&&g.hostile(p.id,e.owner)&&['hq','inf','armor','air','elite','defense'].includes(definition(e)?.kind)):[];
 const workable=nodes.filter(n=>!dangerous(n,5)&&!hostileBases.some(b=>distance(b,n)<12)&&!!g.collectorOn(n,p.id));
 const byResource=D.resources.map((r,i)=>workable.filter(n=>n.resource===i));
 // A known Ore field behind a winding, partly uncharted route cannot be planned for from private
 // map knowledge. When workers stand idle for lack of reachable Ore, walk one along that route.
 {const idle=workers.filter(w=>!w.order&&!(w.aiScoutUntil>time)&&!w.carry);if(idle.length>=2&&time>=(state.routeScoutUntil||0)&&!byResource[0].slice(0,4).some(n=>idle.slice(0,2).some(w=>workerReaches(w,n)))){
  const n=byResource[0].slice(0,4).sort((a,b)=>distance(a,home)-distance(b,home))[0],w=n&&idle.sort((a,b)=>distance(a,n)-distance(b,n))[0];if(w){const q=g.approach(w,n,.7),end=g.path(w,q).at(-1)||w;if(distance(end,q)<2){g.order([w.id],{kind:'move',x:q.x,y:q.y});w.aiScoutUntil=time+30;state.routeScoutUntil=time+35;}}}}
 const eligible=usable.filter(w=>definition(w)?.worker&&!['build','repair'].includes(w.order?.kind));
 const quotas=[byResource[0].length?Math.min(eligible.length,Math.max(Math.min(4,eligible.length),Math.ceil(eligible.length*(threatened||config.grade>=8&&workers.length<16?.70:.54)))):0,0,0,0];
 // Staff a missing ingredient of the next concrete investment before spreading
 // workers across aggregate future demand. A fraction of one Rift Crystal must
 // not leave funded drilling research waiting behind another thousand Ore.
 if(config.macroForecast&&action){for(let r=1;r<4;r++)if(action.def.cost[r]>stock[r]&&byResource[r].some(n=>eligible.some(w=>workerReaches(w,n)))){
  if(quotas.reduce((a,b)=>a+b,0)>=eligible.length){if(quotas[0]<=Math.min(2,eligible.length))continue;quotas[0]--;}
  quotas[r]=1;
 }}
 const need=demand.map((v,i)=>byResource[i].length?Math.max(0,v-stock[i])/(i===0?80:i===3?38:55):0);need[0]=Math.max(need[0],.2);
 while(quotas.reduce((a,b)=>a+b,0)<eligible.length){let best=0,score=-1;for(let i=0;i<4;i++){const s=need[i]/(quotas[i]+1);if(s>score&&byResource[i].length){best=i;score=s;}}quotas[best]++;}
 state.desiredWorkers=quotas;state.demand=demand;
 const assigned=[0,0,0,0],nodeUse=new Map();
 // Retain productive assignments, especially while carrying a load, and only move a
 // small surplus after the assignment has lasted long enough to repay its travel.
 const stable=[];for(const w of eligible){
  const s=state.workers[w.id]||(state.workers[w.id]={}),n=nodeById.get(w.order?.target||s.node);
  if(!s.sample||distance(w,s.sample)>.6||Math.abs((w.carry||0)-(s.cargo||0))>.4){s.sample={x:w.x,y:w.y};s.cargo=w.carry||0;s.progressAt=time;}
  if(dangerous(w,3)||n&&dangerous(n,5)){
   const retreat=drops.filter(b=>!dangerous(b,5)).sort((a,b)=>distance(w,a)-distance(w,b))[0]||home;
   if(!(s.fleeUntil>time)){const point=g.approach?g.approach(w,retreat,2):retreat;g.order([w.id],{kind:'move',x:point.x,y:point.y});s.fleeUntil=time+8;s.node=null;}
   continue;
  }
  if(s.fleeUntil>time)continue;
  // Bank cargo before changing jobs or walking to a remembered deposit. A full
  // load is real income only after delivery, and a move order never deposits it.
  if(config.recoveryCoordination&&w.carry>0&&(w.order?.kind==='returnCargo'||w.order?.kind!=='gather'||!n||n.resource!==w.carryType)){
   const drop=g.collectionPoint(w);if(drop&&!dangerous(drop,3)&&safeRoute(w,drop)){
    if(w.order?.kind!=='returnCargo')g.order([w.id],{kind:'returnCargo'});
    stable.push(w.id);continue;
   }
  }
  const stuck=(w.stuck||0)>5||time-(s.progressAt??time)>18&&w.action!=='gather';
  if(stuck&&n){s.avoid=n.id;s.avoidUntil=time+25;s.node=null;s.assignedAt=0;}
  if(n&&!stuck&&workable.some(v=>v.id===n.id)&&safeRoute(w,n)&&(w.order?.kind==='gather'||w.order?.kind==='move'&&s.node===n.id)){
   const r=n.resource,keep=(w.carry||0)>0||time-(s.assignedAt||0)<14||assigned[r]<quotas[r];
   if(keep){assigned[r]++;nodeUse.set(n.id,(nodeUse.get(n.id)||0)+1);stable.push(w.id);if(n.observed&&w.order?.kind!=='gather')g.order([w.id],{kind:'gather',target:n.id});continue;}
  }
  if(s.projectUntil>time&&w.order?.kind==='move')stable.push(w.id);
 }
 for(const w of eligible){
  const s=state.workers[w.id]||(state.workers[w.id]={});if(stable.includes(w.id)||s.fleeUntil>time||dangerous(w,3))continue;
  const resourceOrder=[0,1,2,3].sort((a,b)=>(quotas[b]-assigned[b])-(quotas[a]-assigned[a]));let best=null;
  for(const r of resourceOrder){
   if(r!==0&&stock[r]>Math.max(300,demand[r]*2))continue;
   const candidates=byResource[r].filter(n=>!(n.id===s.avoid&&s.avoidUntil>time)&&safeRoute(w,n)&&workerReaches(w,n));
   candidates.sort((a,b)=>nodeScore(a)-nodeScore(b));if(candidates.length){best=candidates[0];break;}
  }
  function nodeScore(n){
   const servingDrops=drops.filter(b=>serves(b,n.resource));let travel=distance(w,n),haul=servingDrops.length?Math.min(...servingDrops.map(b=>distance(b,n))):distance(home,n)+40;
   if(config.recoveryCoordination){
    travel=state.routes[w.id+':'+n.id]?.travel??travel;state.haulRoutes||={};const cached=state.haulRoutes[n.id],signature=servingDrops.map(b=>b.id).join(',');
    if(cached&&cached.until>time&&cached.signature===signature)haul=cached.length;
    else{
     const start=g.approach(w,n,.7),model={...w,...start};let shortest=Infinity;
     for(const drop of [...servingDrops].sort((a,b)=>distance(a,n)-distance(b,n)).slice(0,1+Math.floor((config.grade-3)/3))){
      const q=g.approach(model,drop,1),route=g.path(model,q);if(distance(route.at(-1)||model,q)>2||route.some(v=>!p.explored[Math.floor(v.y)*g.n+Math.floor(v.x)]))continue;
      let last=model,length=0;for(const point of route){length+=distance(last,point);last=point;}shortest=Math.min(shortest,length);
     }
     haul=Number.isFinite(shortest)?shortest:Math.max(haul,200);state.haulRoutes[n.id]={signature,length:haul,until:time+20};
    }
   }
   return travel+haul*(config.recoveryCoordination?1.5:.65)+(nodeUse.get(n.id)||0)*2.1+(n.observed?0:3);
  }
  // A surplus resource is still worth gathering when Ore has run out and a market turns it into Ore: round 19 Myth
  // left 21 of 35 workers idle on its mined-out island beside a market and Oil and Rift Crystal deposits.
  if(best&&!(best.resource!==0&&stock[best.resource]>Math.max(300,demand[best.resource]*2)&&!(stock[0]<300&&g.hasMarket?.(p.id)&&!nodes.some(n=>n.resource===0&&n.amount>0&&reachable(n))))){const changed=s.node!==best.id||!w.order||w.order.kind==='gather'&&w.order.target!==best.id||w.order.kind!=='gather'&&best.observed;s.node=best.id;assigned[best.resource]++;nodeUse.set(best.id,(nodeUse.get(best.id)||0)+1);if(changed){s.assignedAt=time;s.progressAt=time;if(best.observed)g.order([w.id],{kind:'gather',target:best.id});else{const point=g.approach?g.approach(w,best,.6):best;g.order([w.id],{kind:'move',x:point.x,y:point.y});}}}
  else if(['gather','move'].includes(w.order?.kind)&&!(w.aiScoutUntil>time)&&!(s.projectUntil>time)&&!(w.carry>0))g.order([w.id],{kind:'stop'});
 }
 state.activeWorkers=assigned;state.lastStep=time;
 return{workers:workers.length,army:armySize,threatened,goal:state.goal,nodes:nodeById.size};
}
const api={counterDemand,intelArmy,findChokePoints,recover,evacuate,keepsRoutes,step,knownResources,sustainability,protectedSpend,upgradePriority};root.FractureAIEconomy=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
