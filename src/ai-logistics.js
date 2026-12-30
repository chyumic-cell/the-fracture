'use strict';
(function(root){
const FAI=()=>root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Field sources that are not the civilization's tower (Insects: the Nutrient Extractor lays pheromone ground).
const FIELD_SOURCE={insects:'insects_b2'};
function defenseBudget(p,d,E){
 if(E.protectedSpend(p,d))return true;
 const plan=p.aiSustainability;
 // Accessible, already served deposits can finance the remaining research chain.
 // Never count unexplored deposits, future colonies or hoped-for trade receipts.
 if(!plan?.liquidRemaining||plan.bootstrap||plan.relocation||plan.tradeFirst||p.aiState?.recovery?.stalled)return false;
 return d.cost.every((cost,r)=>p.stock[r]>=cost&&p.stock[r]-cost+(plan.liquidRemaining[r]||0)>=(plan.cost[r]||0)+(r===0?150:0));
}
// Paid, staged defenses. Build and convert the gates before closing the perimeter.
function fortify(g,p,ctx){
 const book=ctx.config.playbook;if(!book?.fortifications)return;
 const D=root.FD||(typeof require!=='undefined'?require('./data.js'):null),E=root.FractureAIEconomy||(typeof require!=='undefined'?require('./ai-economy.js'):null),s=(p.aiLogistics||={}),rank=book.rank;
 const own=ctx.own.filter(e=>e.hp>0),buildings=own.filter(e=>e.kind==='building'),workers=ctx.workers.filter(w=>!w.embarkedBy&&!w.aiLogistics),wall=D.buildings[p.faction+'_wall'],trap=D.buildings[p.faction+'_trap'],tower=D.factions[p.faction].buildings.find(b=>b.kind==='defense');
 if(!wall||!tower)return;
 const plans=s.defensePlans||(s.defensePlans=[]),at=q=>buildings.find(b=>g.def(b).kind==='wall'&&Math.floor(b.x)===Math.floor(q.x)&&Math.floor(b.y)===Math.floor(q.y));
 for(const plan of plans)for(const q of plan.gates){const mid=at(q);if(mid&&!mid.gateId&&g.gatePlan(mid.id,p.id).ok)g.convertWallToGate(mid.id,p.id);}
 if(g.time<(s.defenseAt||180))return;s.defenseAt=g.time+8;
 const unsafe=q=>ctx.enemy.some(e=>g.def(e)?.damage>0&&!g.def(e).worker&&dist(e,q)<(g.def(e).range||1)+5);
 let w=workers.find(u=>!['build','repair','extract'].includes(u.order?.kind)&&!(u.aiScoutUntil>g.time)&&!u.carry&&!unsafe(u));
 // A gutted workforce is rebuilt before fortifications: round 19 Humans lost 27 of 42 workers at minute 32 and then
 // laid 25 Land Mines over 18 minutes while staying at 11-16 workers with 80 population free.
 s.peakWorkers=Math.max(s.peakWorkers||0,workers.length);if(workers.length<Math.min(20,s.peakWorkers*.6)&&p.stock[0]<600)return;
 if(!w||workers.length<3||p.aiSustainability?.bootstrap||p.aiSustainability?.relocation||p.aiSustainability?.tradeFirst||p.aiState?.recovery?.stalled)return;
 const snap=q=>({x:Math.floor(q.x)+.5,y:Math.floor(q.y)+.5}),known=q=>q.x>1&&q.y>1&&q.x<g.n-2&&q.y<g.n-2&&g.known(p.id,q);
 const viable=q=>known(q)&&!unsafe(q)&&(at(q)||!g.placement(wall.id,p.id,q.x,q.y))&&!Object.values(p.knowledge||{}).some(n=>n.kind==='resource'&&n.amount>0&&Math.max(Math.abs(n.x-q.x),Math.abs(n.y-q.y))<2);
 // Finish already paid defensive foundations before buying another fragment.
 const unfinished=buildings.filter(b=>b.progress<1&&!b.pendingSite&&['wall','defense','trap'].includes(g.def(b).kind)&&!unsafe(b)).sort((a,b)=>b.progress-a.progress);
 for(const b of unfinished)if(!workers.some(u=>u.order?.kind==='build'&&u.order.target===b.id)){
  const goal=g.approach(w,b,1.3);if(dist(g.path(w,goal).at(-1)||w,goal)<1.5){g.order([w.id],{kind:'build',target:b.id});return;}
 }
 const hq=buildings.filter(b=>g.def(b).kind==='hq'&&b.progress>=1).sort((a,b)=>dist(a,p.home)-dist(b,p.home))[0];
 // The ring is the outline of the square plus a bulge around every deposit on or near the line: deposits stay
 // inside with two clear tiles for a collector (the line stays 2+ tiles away), and no wall is placed over or beside them.
 const ringCells=(c,r)=>{const deposits=Object.values(p.knowledge||{}).filter(n=>n.kind==='resource'&&n.amount>0&&Math.max(Math.abs(n.x-c.x),Math.abs(n.y-c.y))<=r+2);
  const allowed=(x,y)=>Math.max(Math.abs(x-c.x),Math.abs(y-c.y))<=r+.01||deposits.some(n=>Math.max(Math.abs(x-n.x),Math.abs(y-n.y))<=3.1);
  // Cliffs (2+ levels), water and rock are natural wall: the line follows the land that can really be walked from the
  // headquarters, and only steps that lead out of it on foot need a wall. Unknown ground is treated as open.
  const tileAt=(x,y)=>{if(x<0||y<0||x>=g.n||y>=g.n)return null;const i=Math.floor(y)*g.n+Math.floor(x);return p.explored[i]?{water:!!(p.knownTiles[i]&128),h:p.knownTiles[i]&127}:{water:false,h:null};};
  const walk=(x,y)=>{const t=tileAt(x,y);return!!t&&!t.water&&!(t.h!==null&&g.rockTerrain(t.h));},step=(ax,ay,bx,by)=>{const a=tileAt(ax,ay),b=tileAt(bx,by);return walk(bx,by)&&(a.h===null||b.h===null||Math.abs(a.h-b.h)<2);};
  const key=(x,y)=>Math.floor(y)*g.n+Math.floor(x),region=new Set(),queue=[{x:Math.floor(c.x)+.5,y:Math.floor(c.y)+.5}];region.add(key(queue[0].x,queue[0].y));
  for(let i=0;i<queue.length;i++){const q=queue[i];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const v={x:q.x+dx,y:q.y+dy};if(region.has(key(v.x,v.y))||!allowed(v.x,v.y)||!step(q.x,q.y,v.x,v.y))continue;if(dx&&dy&&(!step(q.x,q.y,q.x+dx,q.y)||!step(q.x,q.y,q.x,q.y+dy)))continue;region.add(key(v.x,v.y));queue.push(v);}}
  const cells=[];for(const q of queue){let exit=false;for(let dy=-1;dy<=1&&!exit;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const v={x:q.x+dx,y:q.y+dy};if(!region.has(key(v.x,v.y))&&step(q.x,q.y,v.x,v.y)){exit=true;break;}}if(exit)cells.push(q);}
  return cells;};
 // A deposit discovered after the ring was planned and lying on an unbuilt part of it: reshape only that section
 // (same centre and size, same gates where they still lie on the line), so no second ring or extra gates appear.
 for(const plan of plans){if(plan.kind!=='town'||plan.r==null)continue;const deps=Object.values(p.knowledge||{}).filter(n=>n.kind==='resource'&&n.amount>0);
  if(!plan.cells.some(q=>!at(q)&&deps.some(n=>Math.max(Math.abs(n.x-q.x),Math.abs(n.y-q.y))<2)))continue;
  plan.cells=ringCells(plan,plan.r);const on=q=>plan.cells.some(v=>dist(v,q)<.1);plan.gates=plan.gates.filter(on);plan.gateCells=plan.gateCells.filter(on);}
 if(hq&&!plans.some(a=>a.kind==='town'&&dist(a,hq)<10)){
  const c=snap(hq),base=rank===1?7:9;
  // Choose a perimeter that can actually close; a resource/building gap is not a defense.
  // Known water and cliff faces can replace sections of the line.
  let r=base,best=Infinity;
  for(let radius=base;radius<=base+12;radius++){
   let gaps=0,unknown=0;const height=p.knownTiles[Math.floor(c.y)*g.n+Math.floor(c.x)]&127;
   for(let k=-radius;k<=radius;k++)for(const q of [{x:c.x+k,y:c.y-radius},{x:c.x+k,y:c.y+radius},{x:c.x-radius,y:c.y+k},{x:c.x+radius,y:c.y+k}]){
    if(!known(q)){unknown++;continue;}const tile=p.knownTiles[Math.floor(q.y)*g.n+Math.floor(q.x)];
    if(!(tile&128)&&Math.abs((tile&127)-height)<2&&!viable(q))gaps++;
   }
   const score=gaps*8+unknown*12+radius*.1;if(score<best){best=score;r=radius;}
  }
  const cells=ringCells(c,r),gates=[],gateCells=[];
  // One gate per side at most (four in all): on each side, the wall cell nearest the middle of that side whose two
  // neighbours along the line are wall cells too gets the three-piece gate.
  for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
   const side={x:c.x+dx*r,y:c.y+dy*r},facing=cells.filter(q=>(q.x-c.x)*dx+(q.y-c.y)*dy>=Math.abs((q.x-c.x)*-dy+(q.y-c.y)*dx)).sort((a,b)=>dist(a,side)-dist(b,side));
   for(const q of facing){if(gates.some(v=>dist(v,q)<3)||!viable(q))continue;const parts=[-1,0,1].map(k=>({x:q.x-dy*k,y:q.y+dx*k}));if(!parts.every(v=>cells.some(u=>dist(u,v)<.1)&&viable(v)))continue;const goal=g.approach(w,{...q,size:wall.size},1.3);if(dist(g.path(w,goal).at(-1)||w,goal)>1.5)continue;
    gates.push(q);gateCells.push(...parts);break;}
  }
  plans.push({...c,r,kind:'town',gates,gateCells,cells,towers:[{x:c.x+r-3,y:c.y},{x:c.x-r+3,y:c.y},{x:c.x,y:c.y+r-3},{x:c.x,y:c.y-r+3}].slice(0,Math.min(4,rank+1)),mines:gates.flatMap(q=>{const horizontal=Math.abs(q.x-c.x)>Math.abs(q.y-c.y),dx=horizontal?Math.sign(q.x-c.x):0,dy=horizontal?0:Math.sign(q.y-c.y);return[-2,0,2].slice(0,rank===1?1:3).map(k=>({x:q.x+dx*3-dy*k,y:q.y+dy*3+dx*k}));})});
 }
 // Choke points, toward the most dangerous enemy first: a short wall with a gate, a tower behind it and mines in front
 // on a bottleneck (a narrow pass or a ramp between heights) of that enemy's walking route. There is no fixed number:
 // the first needs no army (it is the weak player's best defence); each later one is planned once every earlier
 // one is complete and the army has grown (6 soldiers, plus 3 per choke beyond the first), and each is bought whole only when the bank covers all of it. They start near home and move
 // outward, because a new one must lie clear of the existing ones. Open ground with no bottleneck gets an outpost:
 // the same wall, tower and mines across the route, which an enemy can walk around but not without a fight.
 const chokeDone=plan=>plan.cells.every(q=>at(q)||nearDeposit(q))&&(plan.fields||[]).every(q=>buildings.some(b=>b.type===q.type&&dist(b,q)<3))&&plan.towers.every(q=>buildings.some(b=>g.def(b).kind==='defense'&&dist(b,q)<5));
 // A deposit (and the two tiles around it, kept clear for a collector) cannot carry wall: a line stops short of it.
 const nearDeposit=q=>Object.values(p.knowledge||{}).some(n=>n.kind==='resource'&&n.amount>0&&Math.max(Math.abs(n.x-q.x),Math.abs(n.y-q.y))<2);
 const chokeLine=(cp,outpost)=>{if(nearDeposit(cp))return null;
   const angle=(cp.approach||0)+Math.PI/2,dx=Math.round(Math.cos(angle)),dy=Math.round(Math.sin(angle)),cells=[];let sealed=0;
   for(const sign of [-1,1]){for(let k=1;k<=(outpost?3:8);k++){const q=snap({x:cp.x+dx*k*sign,y:cp.y+dy*k*sign});if(!known(q))break;if(g.blocked(q.x,q.y,false,p.id)||Math.abs((p.knownTiles[Math.floor(q.y)*g.n+Math.floor(q.x)]&127)-(p.knownTiles[Math.floor(cp.y)*g.n+Math.floor(cp.x)]&127))>=2){sealed++;break;}if(nearDeposit(q))break;cells.push(q);}}
   cells.push(snap(cp));cells.sort((a,b)=>(a.x-b.x)*dx+(a.y-b.y)*dy);
   if(!outpost&&(sealed!==2||cells.length<5||cells.length>13))return null;if(outpost&&cells.length<5)return null;
   const mid=cells[Math.floor(cells.length/2)],gateCells=[-1,0,1].map(k=>({x:mid.x+dx*k,y:mid.y+dy*k}));
   const walls=D.factions[p.faction].buildings.some(b=>b.kind==='wall');
   if(walls&&gateCells.some(q=>!cells.some(v=>dist(v,q)<.1)||!viable(q)))return null;
   const towardHome={x:-dy,y:dx},sign=(p.home.x-mid.x)*towardHome.x+(p.home.y-mid.y)*towardHome.y>=0?1:-1;
   return {...mid,kind:'choke',outpost:!!outpost,ramp:!!cp.ramp,danger:cp.danger,from:cp.owner,gates:[mid],gateCells,cells,towers:[{x:mid.x+towardHome.x*sign*4,y:mid.y+towardHome.y*sign*4}],mines:[-1,1].map(k=>({x:mid.x-towardHome.x*sign*4+dx*k,y:mid.y-towardHome.y*sign*4+dy*k}))};};
 if(book.fortifications&&g.time>=(s.chokeDefenseAt||0)){
  s.chokeDefenseAt=g.time+30;
  const chokes=plans.filter(a=>a.kind==='choke'),soldiers=ctx.military.filter(u=>!g.def(u).worker).length;
  if(!chokes.some(a=>!chokeDone(a))&&(!chokes.length||soldiers>=6+3*(chokes.length-1))){
   let added=null;
   for(const cp of E.findChokePoints(g,p,ctx.config)){if(plans.some(a=>dist(a,cp)<14))continue;added=chokeLine(cp,false);if(added)break;}
   // Open ground: an outpost on each danger route in turn (most dangerous first). On a route, the first outpost
   // stands about 18 tiles out and each further one 8 tiles beyond the last.
   for(const route of (p.aiState?.dangerRoutes||[]).slice().sort((a,b)=>b.danger-a.danger)){if(added)break;if(!route.points?.length)continue;
    const held=plans.filter(a=>a.kind==='choke'&&route.points.some(q=>dist(q,a)<6)).length,want=18+8*held;
    for(let i=1;i<route.points.length-1&&!added;i++){const q=route.points[i],d=dist(q,p.home);if(d<want||plans.some(a=>dist(a,q)<14))continue;if(Object.values(p.knowledge||{}).some(e=>e.kind==='building'&&g.hostile(p.id,e.owner)&&dist(e,q)<16))break;
     const a=route.points[i-1],b=route.points[i+1];added=chokeLine({x:Math.floor(q.x)+.5,y:Math.floor(q.y)+.5,approach:Math.atan2(b.y-a.y,b.x-a.x),danger:route.danger,owner:route.owner},true);}}
   if(added){plans.unshift(added);g.recordMatchEvent?.('chokePlanned',{owner:p.id,x:added.x,y:added.y,outpost:added.outpost,ramp:added.ramp,count:chokes.length+1});}
  }
 }
 // Several builders close a line at once: up to four free workers (keeping two at work) each place one piece per
 // round, so a town ring closes in minutes instead of most of the game. Traps wait until the line is sealed.
 // Machines, Insects and Wizards have no walls: force fields, pheromone ground and arcane wards are their perimeter.
 // Their plans keep only the towers (all four sides, since the tower is what slows or burns intruders) and mines.
 // On a choke the field itself is the wall: Machines and Wizards put a projector or sanctum at both ends and the middle
 // of the line; Insects put a Nutrient Extractor (pheromone ground) at both ends and an Acid Spire in the middle.
 // It does not stop an enemy, but slows or burns everything that crosses, and the towers fire on it.
 if(!D.factions[p.faction].buildings.some(b=>b.kind==='wall'))for(const plan of plans){
  if(plan.kind==='choke'&&plan.cells.length&&!plan.fieldLine){plan.fieldLine=true;const ends=[plan.cells[0],plan.cells[plan.cells.length-1]],source=FIELD_SOURCE[p.faction];
   if(source){const fit=end=>{let best=null;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const q=snap({x:end.x+dx,y:end.y+dy});if(dist(q,plan)<2||g.placement(source,p.id,q.x,q.y))continue;if(!best||dist(q,end)<dist(best,end))best=q;}return best||end;};plan.fields=[fit(ends[0]),fit(ends[1])].map(q=>({x:q.x,y:q.y,type:source}));plan.towers=[{x:plan.x,y:plan.y}];}else plan.towers=[ends[0],{x:plan.x,y:plan.y},ends[1]].map(q=>({x:q.x,y:q.y}));}
  plan.cells=[];plan.gates=[];plan.gateCells=[];
  if(plan.kind==='town'&&plan.r!=null&&plan.towers.length<4){const d=plan.r-3;plan.towers=[{x:plan.x+d,y:plan.y},{x:plan.x-d,y:plan.y},{x:plan.x,y:plan.y+d},{x:plan.x,y:plan.y-d}];}
  // Mines on the approach just outside each tower, where intruders enter the field or ward.
  if(!plan.mines.length)plan.mines=plan.towers.flatMap(t=>{const vx=Math.sign(Math.round(t.x-plan.x)),vy=Math.sign(Math.round(t.y-plan.y));return[-1.5,1.5].map(k=>({x:Math.floor(t.x+vx*4-vy*k)+.5,y:Math.floor(t.y+vy*4+vx*k)+.5}));});}
 let lead=true;
 const round=()=>{
 const goals=[...workers.filter(u=>u.id!==w.id).slice(0,6),...buildings.filter(b=>b.progress>=1&&['hq','extractor','deepMine','market'].includes(g.def(b).kind)).map(b=>g.approach(w,b,1))];
 // Preserve the discovered approaches outside the perimeter, not only indoor jobs.
 for(const plan of plans){if(!plan.cells.length)continue;const radius=Math.max(...plan.cells.map(q=>Math.max(Math.abs(q.x-plan.x),Math.abs(q.y-plan.y))))+8;for(let k=0;k<16;k++){const q=snap({x:plan.x+Math.cos(k*Math.PI/8)*radius,y:plan.y+Math.sin(k*Math.PI/8)*radius});if(known(q)&&!g.blocked(q.x,q.y,false,p.id))goals.push(q);}}
 const baseRoutes=new Map();
 const buy=(d,q)=>{
  // Housing comes before more fortification: walls bought while capped at the population limit leave nothing to
  // man them (unless the bank covers both). Deep-mine Ore is protected separately (civ-mechanics). A started line is always finished.
  if(!ctx.enemy.some(e=>g.def(e)?.damage>0&&!g.def(e).worker&&dist(e,p.home)<20)&&g.capacity(p.id)-g.population(p.id)<3&&g.capacity(p.id)<200&&p.stock[0]<d.cost[0]+300)return false;
  q=snap(q);if(!d||!known(q)||unsafe(q)||!defenseBudget(p,d,E)||!g.affordable(p.id,d.cost)||p.stock[0]-d.cost[0]<100||g.placement(d.id,p.id,q.x,q.y))return false;
  if(Object.values(p.knowledge||{}).some(n=>n.kind==='resource'&&n.amount>0&&(d.kind==='wall'?Math.max(Math.abs(n.x-q.x),Math.abs(n.y-q.y))<2:dist(n,q)<3)))return false;
  if(d.kind!=='wall'&&plans.some(plan=>plan.cells.some(c=>Math.max(Math.abs(c.x-q.x),Math.abs(c.y-q.y))<d.size*(22*1.6/48)+.6)))return false;
  const goal=g.approach(w,{...q,size:d.size},1.3);if(dist(g.path(w,goal).at(-1)||w,goal)>1.5)return false;
  const futureGate=d.kind==='wall'&&plans.some(plan=>plan.gateCells.some(v=>dist(v,q)<.1));
  if(d.kind!=='trap'&&!futureGate&&!E.keepsRoutes(g,p,d,q,w,goals,baseRoutes))return false;
  if(g.build(d.id,p.id,q.x,q.y,[w.id]).ok){s.defenseBuiltAt=g.time;s.defensePurchases=(s.defensePurchases||0)+1;p.plan='Building paid defenses with gates for friendly passage';return true;}return false;
 };
 const chokeCost=plan=>{const c=[0,0,0,0],add=(d,n)=>d&&d.cost.forEach((v,i)=>c[i]+=v*n);add(wall,plan.cells.filter(q=>!at(q)).length);add(tower,plan.towers.filter(q=>!buildings.some(b=>g.def(b).kind==='defense'&&dist(b,q)<5)).length);add(trap,plan.mines.filter(q=>!buildings.some(b=>g.def(b).kind==='trap'&&dist(b,q)<1.3)).length);for(const q of plan.fields||[])if(!buildings.some(b=>b.type===q.type&&dist(b,q)<3))add(D.buildings[q.type],1);return c;};
 for(const plan of plans){
  // Towers, mines and field buildings are bought one at a time as soon as they are affordable. Wall goes up in chunks:
  // a purchase round needs the bank for five segments (or the whole opening when it is narrower, three with a gate),
  // so no line is left as a single post, and no plan waits for the price of everything at once.
  const openCells=plan.cells.filter(q=>!at(q)).length,chunk=Math.min(openCells,5),wallOk=!!wall&&openCells>0&&wall.cost.every((v,i)=>p.stock[i]>=v*chunk+(i===0?100:0));
  if(wallOk)plan.started=true;
  // Extra builders in the same round only lay wall: one tower or trap purchase per round at most.
  if(lead)for(const q of plan.fields||[])if(!buildings.some(b=>b.type===q.type&&dist(b,q)<3)&&buy(D.buildings[q.type],q))return true;
  if(lead)for(const q of plan.towers)if(!buildings.some(b=>g.def(b).kind==='defense'&&dist(b,q)<5))for(const [dx,dy]of [[0,0],[2,0],[-2,0],[0,2],[0,-2]])if(buy(tower,{x:q.x+dx,y:q.y+dy}))return true;
  const sealed=plan.cells.every(q=>at(q)||g.blocked(q.x,q.y,false,p.id===0?1:0,true));
  // Mines go in front of a finished gate, or anywhere once the ring is sealed.
  // Mines go down once the bank covers the set still missing (three at most per set).
  {const open=plan.mines.filter(q=>!buildings.some(b=>g.def(b).kind==='trap'&&dist(b,q)<1.3));if(lead&&trap&&open.length&&trap.cost.every((v,i)=>p.stock[i]>=v*Math.min(3,open.length)+(i===0?100:0)))for(const q of open)if(buy(trap,q))return true;}
  if(!wallOk)continue;
  // A missing/unbuildable gate leaves that sector open instead of trapping workers.
  for(const gate of plan.gates){
   const parts=plan.gateCells.filter(q=>dist(q,gate)<1.5);
   if(!parts.every(viable))continue;
   for(const q of parts)if(!at(q)&&buy(wall,q))return true;
  }
  const anchored=q=>buildings.some(b=>g.def(b).kind==='wall'&&Math.max(Math.abs(b.x-q.x),Math.abs(b.y-q.y))<=1.05)||[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{const v={x:q.x+dx,y:q.y+dy};if(!known(v))return false;const a=p.knownTiles[Math.floor(q.y)*g.n+Math.floor(q.x)],b=p.knownTiles[Math.floor(v.y)*g.n+Math.floor(v.x)];return(b&128)||Math.abs((a&127)-(b&127))>=2;});
  // The full town ring waits while a choke point is unfinished, unless the bank can already pay for both.
  if(plan.kind==='town'&&p.stock[0]<900&&plans.some(a=>a.kind==='choke'&&!chokeDone(a)))continue;
  const connected=plan.cells.filter(q=>!at(q)&&anchored(q)).sort((a,b)=>dist(a,w)-dist(b,w));
  for(const q of connected){const gate=plan.gates.filter(v=>at(v)?.gateId).sort((a,b)=>dist(a,q)-dist(b,q))[0];if(gate&&!at(q)&&buy(wall,q))return true;}
  // Some rivers divide a perimeter into more access corridors than its four sides.
  // If closing the remaining strip would trap friendly traffic, provide another
  // real three-piece gate instead of leaving a permanent unguarded opening.
  if(plan.gates.length<4)for(const q of plan.cells){if(at(q)||!viable(q)||plan.gates.some(v=>dist(v,q)<3))continue;
   for(const [dx,dy]of [[1,0],[0,1]]){const parts=[-1,0,1].map(k=>({x:q.x+dx*k,y:q.y+dy*k}));
    if(!parts.every(v=>plan.cells.some(c=>dist(c,v)<.1)&&viable(v)&&!at(v)))continue;
    const goal=g.approach(w,{...q,size:wall.size},1.3);if(dist(g.path(w,goal).at(-1)||w,goal)>1.5)continue;
    plan.gates.push(q);plan.gateCells.push(...parts);g.recordMatchEvent?.('defenseGateAdded',{owner:p.id,kind:plan.kind,x:q.x,y:q.y,reason:'Preserve a separate friendly access corridor'});return true;
   }
  }
  if(sealed)for(const q of plan.mines)if(!buildings.some(b=>g.def(b).kind==='trap'&&dist(b,q)<1.3)&&buy(trap,q))return true;
 } return false;};
 const crew=[w,...workers.filter(u=>u!==w&&!['build','repair','extract'].includes(u.order?.kind)&&!(u.aiScoutUntil>g.time)&&!u.carry&&!unsafe(u))].slice(0,Math.max(1,Math.min(4,workers.length-2)));
 for(const v of crew){w=v;if(!round())break;lead=false;}
}
// Doomsday plan (asked for by the player, 16 December 2026). When the home is falling and only a few builders are
// left, they get away to the far corner of the map, the known ground farthest from every enemy, and start again:
// a new headquarters if it can be paid for, else an Ore collector on a known deposit, else a market. They walk on
// any map where the ground connects; across water they board a ship or an air transport (training one if needed).
function doomsday(g,p,ctx,D,E){
 const st=p.aiState||(p.aiState={}),f=D.factions[p.faction];if(!f||ctx.config.playbook?.rank===0)return false;
 const def=e=>g.def(e),alive=e=>e&&e.hp>0,threats=(ctx.enemy||[]).filter(e=>def(e)?.damage>0&&!def(e)?.worker);
 const release=(op,ok)=>{for(const id of op.ids){const u=g.entity(id);if(u)u.aiLogistics=false;}const t=g.entity(op.transport);if(t)t.aiLogistics=false;st.doomsday=null;st.doomsdayAt=g.time+(ok?600:120);g.recordMatchEvent?.('doomsday',{owner:p.id,result:ok?'founded':'failed',phase:op.phase,x:op.landing.x,y:op.landing.y});return true;};
 // Ore deposits we know of: live ones, and the faded ghosts of spent ones (a new collector there can be deepened).
 const oreSites=withSpent=>{const m=new Map();for(const n of E.knownResources(g,p))if(n.resource===0)m.set(n.id,n);if(withSpent){for(const n of g.entitiesByKind('resource'))if(n.resource===0&&n.hp>0&&n.amount<=0&&g.visible(p.id,n))m.set(n.id,n);for(const n of Object.values(p.knowledge||{}))if(n.kind==='resource'&&n.resource===0&&n.hp>0&&n.amount<=0&&!m.has(n.id))m.set(n.id,n);}return[...m.values()];};
 const op=st.doomsday;
 if(op){
  const crew=op.ids.map(id=>g.entity(id)).filter(alive),t=g.entity(op.transport);
  if(!crew.length||g.time-op.started>480)return release(op,false);
  for(const u of crew)u.aiLogistics=true;p.plan='Doomsday plan: the last builders escape to the far corner of the map';
  if(op.phase==='board'){if(!alive(t))return release(op,false);t.aiLogistics=true;
   const aboard=crew.filter(u=>u.embarkedBy===t.id);
   if(aboard.length===crew.length||aboard.length&&g.time-op.phaseAt>60){for(const u of crew)if(!aboard.includes(u))u.aiLogistics=false;op.ids=aboard.map(u=>u.id);op.phase='sail';op.phaseAt=g.time;g.order([t.id],{kind:'unload',x:op.landing.x,y:op.landing.y});return true;}
   if(g.time-op.phaseAt>150)return release(op,false);
   // The builders walk to a shore and the ship meets them there; an aircraft lands beside them.
   const lead=crew.find(u=>!u.embarkedBy),meet=def(t).air?lead:op.pickup;
   if(lead&&meet){if(!t.order&&dist(t,meet)>(def(t).air?3:5)){const q=def(t).air?{x:lead.x,y:lead.y}:g.coastApproach?.(t,meet);if(q)g.order([t.id],{kind:'move',x:q.x,y:q.y});}
    for(const u of crew){if(u.embarkedBy)continue;if(!def(t).air&&dist(u,meet)>3){if(u.order?.kind!=='move')g.order([u.id],{kind:'move',x:meet.x,y:meet.y});continue;}if(dist(t,u)<(def(t).air?4:7)&&u.order?.kind!=='board')g.board([u.id],t.id,p.id);}}return true;}
  if(op.phase==='sail'){if(!alive(t)){if(!crew.some(u=>!u.embarkedBy))return release(op,false);op.phase='found';op.phaseAt=g.time;return true;}
   if(!g.transportLoad(t).length){op.phase='found';op.phaseAt=g.time;t.aiLogistics=false;return true;}
   if(!t.order)g.order([t.id],{kind:'unload',x:op.landing.x,y:op.landing.y});return true;}
  if(op.phase==='walk'){const near=crew.filter(u=>dist(u,op.landing)<6);if(near.length===crew.length||near.length&&g.time-op.phaseAt>120){op.phase='found';op.phaseAt=g.time;return true;}
   for(const u of crew)if(dist(u,op.landing)>=6&&(u.order?.kind!=='move'||dist(u.order,op.landing)>3))g.order([u.id],{kind:'move',x:op.landing.x,y:op.landing.y});if(g.time-op.phaseAt>240)return release(op,false);return true;}
  if(op.phase==='found'){
   const pending=op.site&&g.entity(op.site);if(pending){if(pending.progress>=1){if(def(pending).kind==='hq')p.home={x:pending.x,y:pending.y};return release(op,true);}for(const u of crew)if(u.order?.kind!=='build'||u.order.target!==pending.id)g.order([u.id],{kind:'build',target:pending.id});return true;}
   if(op.site&&!pending)return release(op,false);
   const a=crew[0],can=d=>d&&d.cost.every((v,i)=>p.stock[i]>=v),hq=f.buildings.find(d=>d.kind==='hq'),col=f.buildings.find(d=>d.kind==='extractor'&&d.resource==='ore'),market=D.buildings[f.id+'_market'];
   const tryAt=(d,points)=>{for(const q of points){if(g.placement(d.id,p.id,q.x,q.y))continue;const r=g.build(d.id,p.id,q.x,q.y,crew.map(u=>u.id));if(r.ok&&r.building){op.site=r.building.id;p.home={x:q.x,y:q.y};return true;}}return false;};
   const ring=(c,r0,r1)=>{const out=[];for(let r=r0;r<=r1;r+=2)for(let k=0;k<12;k++)out.push({x:Math.floor(c.x+Math.cos(k*Math.PI/6)*r)+.5,y:Math.floor(c.y+Math.sin(k*Math.PI/6)*r)+.5});return out;};
   /* a spent deposit on old ground takes a collector too, to be deepened once deep extraction is known */const deep=p.tech.includes(f.id+'_deep_extraction'),ore=oreSites(deep).filter(n=>dist(n,a)<22&&!g.collectorOn?.(n,p.id)).sort((x,y)=>(y.amount>0)-(x.amount>0)||dist(x,a)-dist(y,a));
   if(can(hq)&&tryAt(hq,ring(a,3,11)))return true;
   if(can(col)&&ore.length&&tryAt(col,ore.slice(0,4).map(n=>({x:n.x,y:n.y}))))return true;
   if(market&&can(market)&&(market.requires||[]).every(r=>!D.buildings[r]||ctx.own.some(b=>b.type===r&&b.progress>=1))&&tryAt(market,ring(a,3,9)))return true;
   if(g.time-op.phaseAt>60)return release(op,true);return true;}
  return true;
 }
 if(g.time<(st.doomsdayAt||0)||g.time<300||st.evacuation)return false;st.doomsdayAt=g.time+12;
 const own=ctx.own.filter(alive),builders=own.filter(e=>e.kind==='unit'&&(def(e)?.worker||def(e)?.builder&&def(e).role!=='scout')&&!e.embarkedBy&&!e.insideMine);
 if(!builders.length||builders.length>4)return false;
 const hq=own.find(e=>e.kind==='building'&&def(e)?.kind==='hq'&&e.progress>=1),attack=threats.filter(e=>dist(e,hq||p.home)<20),guards=own.filter(e=>e.kind==='unit'&&def(e)?.damage>0&&!def(e)?.worker&&dist(e,hq||p.home)<20);
 if(hq&&!(hq.hp<hq.maxHp*.4&&attack.length>guards.length))return false;
 if(!hq&&!attack.length&&builders.every(u=>!threats.some(e=>dist(e,u)<20)))return false;
 // The far corner: known open ground farthest from every enemy seen (and from the falling home).
 const hazards=[...threats,...Object.values(p.knowledge||{}).filter(k=>k.owner!=null&&k.owner>=0&&k.owner!==p.id&&g.hostile(p.id,k.owner)&&(k.kind==='building'||D.units[k.type]?.damage>0)),{x:p.home.x,y:p.home.y}];
 const deepKnown=p.tech.includes(f.id+'_deep_extraction'),sites=oreSites(deepKnown),n=g.n,cands=[];for(let y=6;y<n-6;y+=10)for(let x=6;x<n-6;x+=10){const i=y*n+x;if(!p.explored[i]||(p.knownTiles[i]&128))continue;const q={x:x+.5,y:y+.5};const far=Math.min(...hazards.map(h=>dist(h,q)));const ore=sites.some(r=>(r.amount>200||deepKnown&&r.amount<=0)&&dist(r,q)<14);cands.push({q,score:far+(ore?20:0)});}
 cands.sort((a,b)=>b.score-a.score);if(!cands.length||cands[0].score<30)return false;
 const lead=builders[0],ids=builders.map(u=>u.id);
 for(const c of cands.slice(0,6)){const route=g.path(lead,c.q);if(dist(route.at(-1)||lead,c.q)<4&&!route.some(v=>threats.some(e=>dist(e,v)<(def(e).range||1)+3)&&dist(v,lead)>8)){st.doomsday={ids,landing:c.q,phase:'walk',phaseAt:g.time,started:g.time};for(const u of builders)u.aiLogistics=true;g.recordMatchEvent?.('doomsday',{owner:p.id,result:'walk',x:c.q.x,y:c.q.y,crew:ids.length});return true;}}
 // Across water: a transport of our own, or train one where it is still safe to.
 const t=own.filter(e=>e.kind==='unit'&&def(e)?.transport&&!e.aiLogistics&&!threats.some(x=>dist(x,e)<10)).sort((a,b)=>dist(a,lead)-dist(b,lead))[0];
 if(!t){const td=f.units.filter(u=>u.transport&&!u.worker).find(u=>own.some(b=>b.kind==='building'&&b.type===u.building&&b.progress>=1&&!threats.some(x=>dist(x,b)<12))&&u.cost.every((v,i)=>p.stock[i]>=v));if(td&&!own.some(b=>b.queue?.some(q=>q.type===td.id))){const b=own.find(b=>b.kind==='building'&&b.type===td.building&&b.progress>=1);if(b)g.queue(b.id,td.id);}return false;}
 const landing=(def(t).air?cands:cands.filter(c=>g.coastApproach?.(t,c.q)))[0];if(!landing)return false;
 let pickup=null;if(!def(t).air){let best=Infinity;for(let dy=-30;dy<=30;dy++)for(let dx=-30;dx<=30;dx++){const x=Math.floor(lead.x)+dx,y=Math.floor(lead.y)+dy;if(x<2||y<2||x>=n-2||y>=n-2)continue;const i=y*n+x;if(!p.explored[i]||(p.knownTiles[i]&128))continue;let coast=false;for(let k=0;k<8&&!coast;k++){const j=Math.floor(y+Math.sin(k*Math.PI/4)*2)*n+Math.floor(x+Math.cos(k*Math.PI/4)*2);coast=!!(p.knownTiles[j]&128);}if(!coast)continue;const d=Math.hypot(dx,dy)+threats.filter(e=>Math.hypot(e.x-x,e.y-y)<12).length*20;if(d<best){best=d;pickup={x:x+.5,y:y+.5};}}if(!pickup||!g.coastApproach?.(t,pickup))return false;}
 st.doomsday={ids,transport:t.id,landing:landing.q,pickup,phase:'board',phaseAt:g.time,started:g.time};t.aiLogistics=true;for(const u of builders)u.aiLogistics=true;if(dist(t,lead)>4&&def(t).air)g.order([t.id],{kind:'move',x:lead.x,y:lead.y});
 g.recordMatchEvent?.('doomsday',{owner:p.id,result:def(t).air?'fly':'sail',x:landing.q.x,y:landing.q.y,crew:ids.length});return true;
}
function step(g,p,ctx){
 const D=root.FD||(typeof require!=='undefined'?require('./data.js'):null),s=(p.aiLogistics||={next:0}),own=g.entities.filter(e=>e.owner===p.id&&e.hp>0),ready=own.filter(e=>e.kind==='building'&&e.progress>=1),workers=(ctx.workers||own.filter(e=>e.kind==='unit'&&(g.def(e).worker||g.def(e).builder))).filter(e=>!e.embarkedBy),unsafe=q=>ctx.enemy.some(e=>g.def(e)?.damage>0&&dist(e,q)<(g.def(e).range||1)+5);
 const domainCombat=root.FractureAIDomainCombat||(typeof require!=='undefined'?require('./ai-domain-combat.js'):null);domainCombat?.step(g,p,ctx);
 {const EE=root.FractureAIEconomy||(typeof require!=='undefined'?require('./ai-economy.js'):null);if(doomsday(g,p,ctx,D,EE))return;}
 const E=root.FractureAIEconomy||(typeof require!=='undefined'?require('./ai-economy.js'):null),canBuy=d=>p.aiOreReserve>0&&d.kind==='extractor'&&d.resource==='ore'||!(ctx.config.macroForecast&&(d.kind==='dock'||d.transport)&&(p.aiSustainability?.remaining[0]||0)>1800&&own.filter(u=>u.kind==='unit'&&!g.def(u).worker&&!g.def(u).naval&&g.def(u).damage>0&&g.def(u).role!=='scout').length<2)&&E.protectedSpend(p,d);
 // Do not embark the defenders while visible raiders are killing their workers.
 const protectIncome=ctx.config.macroForecast&&ctx.enemy.some(e=>g.def(e)?.damage>0&&[...workers,...ready.filter(b=>['hq','extractor'].includes(g.def(b).kind))].some(a=>dist(e,a)<(g.def(e).range||1)+6));
 if(protectIncome&&s.sortie?.phase==='load'){
  const op=s.sortie,t=g.entity(op.carrier);for(const id of op.ids){const u=g.entity(id);if(u){u.aiLogistics=false;if(!u.embarkedBy&&u.order?.kind==='board')g.order([id],{kind:'stop'});}}
  if(t&&g.transportLoad(t).length)g.order([t.id],{kind:'unload',...op.pickup});s.sortie=null;s.nextSortie=g.time+20;
 }
 const done=id=>D.buildings[id]?g.hasBuilding(p.id,id):p.tech.includes(id),pending=id=>own.some(b=>b.type===id||b.queue?.some(q=>q.type===id));
 function ensure(id,visited=new Set()){
  if(done(id)||pending(id))return done(id);if(visited.has(id))return false;visited.add(id);const d=D.buildings[id]||D.research[id];if(!d)return false;
  for(const req of d.requires||[])if(!done(req)){ensure(req,visited);return false;}
  if(D.research[id]){if(!done(d.building)){ensure(d.building,visited);return false;}const b=ready.find(b=>b.type===d.building&&!b.queue.length);if(b&&canBuy(d))g.queue(b.id,id,'research');return false;}
  if(!g.affordable(p.id,d.cost)||!canBuy(d))return false;
  const w=workers.find(w=>!w.aiLogistics&&!['build','repair','extract'].includes(w.order?.kind)&&!unsafe(w));if(!w)return false;
  if(d.kind==='deepMine'){const up=Object.values(D.extensions).find(x=>x.upgradeTo===id),spent=b=>!g.entities.some(e=>e.kind==='resource'&&e.amount>0&&D.resources[e.resource]===d.resource&&dist(e,b)<4);const c=up&&ready.find(b=>b.type===up.building&&!b.queue?.length&&!unsafe(b)&&spent(b))||up&&ready.find(b=>b.type===up.building&&!b.queue?.length&&!unsafe(b));if(c)g.queue(c.id,up.id,'extension');return false;}
  if(d.kind==='dock'){for(let r=5;r<Math.min(45,g.n/2);r+=2)for(let k=0;k<32;k++){const q={x:p.home.x+Math.cos(k*Math.PI/16)*r,y:p.home.y+Math.sin(k*Math.PI/16)*r};if(unsafe(q)||Object.values(p.knowledge||{}).some(n=>n.kind==='resource'&&n.resource<2&&n.amount<=0&&dist(n,q)<d.size+1.8)||g.placement(id,p.id,q.x,q.y))continue;if(g.build(id,p.id,q.x,q.y,[w.id]).ok)return false;}return false;}
  g.aiBuild(p,d,[w]);return false;
 }

 // Expansion parties use the same physical boarding, unloading, construction,
 // gathering and costs as the player. Only charted deposits are considered.
 if(s.expansion){const op=s.expansion,t=g.entity(op.carrier),party=op.ids.map(id=>g.entity(id)).filter(Boolean),node=g.entity(op.node);
  if(!t||!party.length||!node&&!op.rescue||g.time-op.started>op.budget){for(const u of party)u.aiLogistics=false;if(t&&g.transportLoad(t).length)g.order([t.id],{kind:'unload',...(op.returnLanding||op.pickup)});s.expansion=null;}
  else{t.aiLogistics=true;party.forEach(u=>u.aiLogistics=true);
   if(op.rescue&&op.phase==='recover'&&!t.returning){if(dist(t,op.pickup)>2){if(!t.order)g.order([t.id],{kind:'move',...op.pickup});}else{op.phase='collect';for(const u of party)g.board([u.id],t.id,p.id);}}
   // Clear a narrow beach as each passenger lands, rather than waiting for
   // the whole load while the first worker occupies the only unloading cell.
   if(ctx.config.macroForecast&&op.phase==='cross'&&node){for(const u of party)if(!u.embarkedBy&&g.def(u).worker&&dist(u,op.landing)<20&&!u.order){const edge=g.gatherSpot(u,node);if(edge&&dist(edge,u)>.65)g.order([u.id],{kind:'move',...edge});}}
   if(op.phase==='load'&&!t.returning){if(dist(t,op.pickup)>2){if(!t.order)g.order([t.id],{kind:'move',...op.pickup});}else{for(const u of party)if(!u.embarkedBy&&u.order?.kind!=='board')g.board([u.id],t.id,p.id);if(party.every(u=>u.embarkedBy===t.id)){op.phase='cross';g.order([t.id],{kind:'unload',...op.landing});}}}
   if(op.ferry&&op.phase==='cross'&&!t.returning&&!g.transportLoad(t).length){op.phase='gather';op.phaseAt=g.time;g.order([t.id],{kind:'hold'});for(const u of party)g.order([u.id],{kind:'gather',target:node.id});}
   // Gathering needs our own finished collector on the deposit: build or finish it first, and once it
   // stands the landing is a working outpost, so the party stays and the ship goes home.
   if(op.ferry&&op.phase==='gather'&&node){const name=D.resources[node.resource],site=g.entitiesByKind('building').find(b=>b.owner===p.id&&b.hp>0&&g.def(b).kind==='extractor'&&g.def(b).resource===name&&Math.max(Math.abs(b.x-node.x),Math.abs(b.y-node.y))<1.05),builders=party.filter(u=>(g.def(u).worker||g.def(u).builder)&&!u.embarkedBy);
    if(site&&site.progress>=1){for(const u of party){u.aiLogistics=false;g.order([u.id],{kind:'gather',target:node.id});}op.phase='settled';s.lastExpansion={x:op.landing.x,y:op.landing.y,node:op.node,depot:op.depot,at:g.time,naval:!!g.def(t).naval};s.expansion=null;g.order([t.id],{kind:'move',...op.pickup});}
    else if(site){for(const u of builders)if(u.order?.kind!=='build')g.order([u.id],{kind:'build',target:site.id});op.phaseAt=g.time;}
    else{const depot=D.factions[p.faction].buildings.find(b=>b.kind==='extractor'&&b.resource===name);if(builders.length&&depot&&canBuy(depot))g.aiBuild(p,depot,builders,node,ctx.config.macroForecast?10:4.2);}}
   if(op.ferry&&op.phase==='gather'&&(party.every(u=>u.carry>=12)||node.amount<=0||g.time-op.phaseAt>90&&party.some(u=>u.carry>0))){op.phase='collect';for(const u of party)g.board([u.id],t.id,p.id);}
   if(op.ferry&&op.phase==='collect'){op.collectAt??=g.time;if(ctx.config.macroForecast&&g.time-op.collectAt>25&&party.some(u=>u.embarkedBy===t.id)){for(const u of party)if(!u.embarkedBy){u.aiLogistics=false;g.order([u.id],{kind:'stop'});}op.ids=party.filter(u=>u.embarkedBy===t.id).map(u=>u.id);op.phase='return';g.order([t.id],{kind:'unload',...op.returnLanding});}for(const u of party)if(op.phase==='collect'&&!u.embarkedBy&&u.order?.kind!=='board')g.board([u.id],t.id,p.id);if(op.phase==='collect'&&party.every(u=>u.embarkedBy===t.id)){op.phase='return';g.order([t.id],{kind:'unload',...op.returnLanding});}}
   if(op.ferry&&op.phase==='return'&&!t.returning){if(!g.transportLoad(t).length){op.phase='deliver';for(const u of party)g.order([u.id],{kind:'returnCargo'});}else if(!t.order)g.order([t.id],{kind:'unload',...op.returnLanding});}
   if(op.ferry&&op.phase==='deliver'&&party.every(u=>!u.carry)){for(const u of party){u.aiLogistics=false;g.order([u.id],{kind:'stop'});}s.expansion=null;s.nextExpansion=g.time+2;}
   if(op.phase==='cross'&&!t.returning){if(!g.transportLoad(t).length){const builders=party.filter(u=>g.def(u).worker||g.def(u).builder),depot=D.factions[p.faction].buildings.find(b=>b.kind==='extractor'&&b.resource===D.resources[node.resource]);if(builders.length&&depot&&canBuy(depot))g.aiBuild(p,depot,builders,node,ctx.config.macroForecast?10:4.2);
    // Landed builders keep trying until the collector is actually placed (or the budget runs out): one failed
    // attempt must not strand the party on the far shore with the expedition forgotten.
    const placed=!builders.length||!depot||g.entitiesByKind('building').some(b=>b.owner===p.id&&b.hp>0&&g.def(b).kind==='extractor'&&Math.max(Math.abs(b.x-node.x),Math.abs(b.y-node.y))<1.05);
    if(placed||g.time-op.started>op.budget-2)for(const u of party){u.aiLogistics=false;if(!g.def(u).worker&&!g.def(u).builder)g.order([u.id],{kind:'attackMove',...op.landing});else if(g.def(u).worker&&u.order?.kind!=='build'&&g.visible(p.id,node))g.order([u.id],{kind:'gather',target:node.id});}if(placed||g.time-op.started>op.budget-2){s.lastExpansion={x:op.landing.x,y:op.landing.y,node:op.node,depot:op.depot,at:g.time,naval:!!g.def(t).naval};s.expansion=null;g.order([t.id],{kind:'move',...op.pickup});}}else if(!t.order)g.order([t.id],{kind:'unload',...op.landing});}
  }
 }
 // Scout from charted water toward the fog frontier. Unknown geography and hidden
 // enemy foundations must never influence which route the AI chooses.
 function seaGoal(ship){
  s.visited||={};const candidates=[],likely=ctx.targets.length?null:FAI().likelyEnemyAreas(g,p)[0];
  for(let y=2;y<g.n-2;y+=3)for(let x=2;x<g.n-2;x+=3){const q={x:x+.5,y:y+.5},i=y*g.n+x;
   if(!p.explored[i]||g.blocked(q.x,q.y,'water',p.id)||unsafe(q)||(s.visited[i]||0)>g.time)continue;
   let gain=0;for(let dy=-8;dy<=8;dy+=4)for(let dx=-8;dx<=8;dx+=4){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<g.n&&yy<g.n&&!p.explored[yy*g.n+xx])gain++;}
   if(gain)candidates.push({...q,index:i,score:gain*6-dist(ship,q)*.4-(likely?dist(q,likely)*.6:0)});
  }
  for(const q of candidates.sort((a,b)=>b.score-a.score).slice(0,12)){if(dist(g.path(ship,q).at(-1)||ship,q)>2)continue;s.visited[q.index]=g.time+70;return q;}return null;
 }
 // Preserve actual passengers and assigned landing troops from land combat orders.
 for(const u of own)if(u.order?.kind==='board'&&!g.entity(u.order.target)){u.aiLogistics=false;g.order([u.id],{kind:'stop'});}
 const carriers=own.filter(e=>e.kind==='unit'&&g.def(e).transport&&e.id!==s.expansion?.carrier);let carrier=carriers.find(e=>e.id===s.sortie?.carrier)||(s.needAirTransport?carriers.find(e=>g.def(e).air):null)||carriers.find(e=>g.def(e).naval)||carriers[0];
 function waterBeside(q){let best=null,value=Infinity;for(let y=Math.floor(q.y)-4;y<=q.y+4;y++)for(let x=Math.floor(q.x)-4;x<=q.x+4;x++){const t={x:x+.5,y:y+.5},i=y*g.n+x;if(x<0||y<0||x>=g.n||y>=g.n||!p.explored[i]||g.blocked(t.x,t.y,'water',p.id))continue;const score=dist(t,q);if(score<value){value=score;best=t;}}return best;}
 function pickup(t){if(!g.def(t).naval)return{x:p.home.x+3,y:p.home.y+3};const dock=ready.find(b=>g.def(b).kind==='dock');return dock?waterBeside(dock):null;}
 // Round 21: two Human warships sank six loaded Legion Transports at the Reptilian dock (31 units, nothing killed):
 // the fleet kept loading under fire. A transport under fire from armed ships its escorts cannot match puts its
 // troops ashore (or turns back if nearer home) and the sortie waits a minute.
 if(s.sortie&&carrier){const op=s.sortie,fleet=[carrier,...(op.fleet||[]).slice(1).map(id=>g.entity(id)).filter(t=>t&&t.hp>0)],
  raiders=ctx.enemy.filter(e=>g.def(e)?.naval&&(g.def(e).damage||0)>0&&fleet.some(t=>dist(e,t)<(g.range(e)||5)+3)),
  guard=ctx.military.filter(u=>g.def(u).naval&&(g.def(u).damage||0)>0&&raiders.some(e=>dist(u,e)<14));
  if(raiders.length&&guard.reduce((n,u)=>n+(g.def(u).damage||0)*u.hp,0)<raiders.reduce((n,e)=>n+(g.def(e).damage||0)*e.hp,0)*1.2&&(op.phase!=='cross'||dist(carrier,op.pickup)<dist(carrier,op.landing))){
   for(const t of fleet)if(g.transportLoad(t).length)g.order([t.id],{kind:'unload',...op.pickup});else g.order([t.id],{kind:'move',...op.pickup});
   for(const id of op.ids){const u=g.entity(id);if(u){u.aiLogistics=false;if(!u.embarkedBy)g.order([u.id],{kind:'move',x:p.home.x,y:p.home.y});}}
   s.sortie=null;s.nextSortie=g.time+60;g.recordMatchEvent?.('sortieAborted',{owner:p.id,raiders:raiders.length,phase:op.phase});p.plan='Holding the landing until enemy warships are driven off';
  }}
 if(carrier){carrier.aiLogistics=true;if(!s.sortie&&carrier.order&&(carrier.stuck>2||g.def(carrier).naval&&Number.isFinite(carrier.order.x)&&g.blocked(carrier.order.x,carrier.order.y,'water',p.id)))g.order([carrier.id],{kind:'stop'});if(s.sortie){const op=s.sortie,units=op.ids.map(id=>g.entity(id)).filter(Boolean);units.forEach(u=>u.aiLogistics=op.phase==='load'||!!u.embarkedBy);const escorts=(op.fleet||[]).slice(1).map(id=>g.entity(id)).filter(t=>t&&t.hp>0),groupOf=t=>op.loads?units.filter(u=>op.loads[t.id]?.includes(u.id)):units,fleetLoad=()=>[carrier,...escorts].flatMap(t=>g.transportLoad(t));for(const t of escorts){t.aiLogistics=true;if(t.returning)continue;if(op.phase==='load'){if(dist(t,op.pickup)>3){if(!t.order)g.order([t.id],{kind:'move',...op.pickup});}else for(const u of groupOf(t))if(!u.embarkedBy&&u.order?.kind!=='board')g.board([u.id],t.id,p.id);}else if(op.phase==='cross'&&g.transportLoad(t).length&&!t.order)g.order([t.id],{kind:'unload',...op.landing});}if(op.phase==='cross'){op.landedIds||=[];for(const u of units)if(!u.embarkedBy&&!op.landedIds.includes(u.id)){op.landedIds.push(u.id);if(op.target.recon)u.aiReconUntil=g.time+150;g.order([u.id],{kind:'attackMove',x:op.target.x,y:op.target.y});}}if(op.phase==='load'){
   // Start the passengers' approach while the ship approaches the beach. The
   // normal boarding controller still checks real reach, capacity and cliffs;
   // waiting for the ship alone can leave both sides blocking the shoreline.
   if(ctx.config.operationalPriorities&&!carrier.returning&&dist(carrier,op.pickup)<6)for(const u of groupOf(carrier))if(!u.embarkedBy&&u.order?.kind!=='board')g.board([u.id],carrier.id,p.id);
   if(carrier.returning&&!ctx.config.recoveryCoordination)return;if(!carrier.returning){if(dist(carrier,op.pickup)>2&&(!ctx.config.operationalPriorities||g.transportLoad(carrier).length<Math.min(6,units.length))){if(!carrier.order)g.order([carrier.id],{kind:'move',...op.pickup});}
   else{for(const u of groupOf(carrier))if(!u.embarkedBy&&u.order?.kind!=='board')g.board([u.id],carrier.id,p.id);const load=fleetLoad(),want=Math.min(units.length,10*(1+escorts.length));if(load.length>=want||load.length>=Math.min(6,want)&&g.time-op.started>(escorts.length?50:20)||load.length>=3&&g.time-op.started>60){for(const u of units)if(!u.embarkedBy){u.aiLogistics=false;if(u.order?.kind==='board')g.order([u.id],{kind:'stop'});}op.ids=load.map(u=>u.id);op.phase='cross';for(const t of [carrier,...escorts])if(g.transportLoad(t).length)g.order([t.id],{kind:'unload',...op.landing});else g.order([t.id],{kind:'move',...pickup(t)});}}}
  }else if(op.phase==='cross'&&!fleetLoad().length){op.landed=true;for(const t of escorts)g.order([t.id],{kind:'move',...pickup(t)});for(const u of units){u.aiLogistics=false;g.order([u.id],{kind:'attackMove',x:op.target.x,y:op.target.y});}s.sortie=null;g.order([carrier.id],{kind:'move',...pickup(carrier)});s.nextSortie=g.time+15;}
  else if(op.phase==='cross'&&!carrier.returning&&!carrier.order)g.order([carrier.id],{kind:'unload',...op.landing});
  if(s.sortie&&g.time-op.started>(op.budget||180+g.n*2/(g.def(carrier).speed||1))){s.needAirTransport=true;for(const u of units)if(!u.embarkedBy)u.aiLogistics=false;s.sortie=null;for(const t of [carrier,...escorts])g.order([t.id],{kind:'unload',...pickup(t)});}
 }}else if(s.sortie){for(const id of s.sortie.ids){const u=g.entity(id);if(u)u.aiLogistics=false;}s.sortie=null;}
 for(const u of own.filter(u=>u.aiReconUntil&&!u.embarkedBy)){
  if(ctx.targets.length||u.aiReconUntil<g.time){delete u.aiReconUntil;u.aiLogistics=false;continue;}
  u.aiLogistics=true;if(!u.order||u.stuck>3){const A=root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null),q=A.explorationGoal(g,p,u,ctx);if(q)g.order([u.id],{kind:'attackMove',x:q.x,y:q.y});}
 }
 if(g.time<s.next)return;s.next=g.time+5;fortify(g,p,ctx);
 // An exhausted Ore field can leave two paid markets without the merchant
 // that would restart income. Liquidate only for that concrete, viable route.
 if(ctx.config.operationalPriorities&&p.aiSustainability?.remaining[0]===0&&p.aiState?.recovery?.stalled){
  const merchant=D.units[p.faction+'_merchant'],ports=ready.filter(b=>g.def(b).kind==='market');
  if(merchant&&ports.length>=2&&!own.some(e=>e.type===merchant.id||e.queue?.some(q=>q.type===merchant.id))){
   const model={kind:'unit',type:merchant.id,owner:p.id,...g.approach({kind:'unit',type:merchant.id,owner:p.id,...ports[0]},ports[0],1)};
   if(!unsafe(ports[0])&&ports.slice(1).some(b=>!unsafe(b)&&g.tradeLeg(model,b))){
    if(g.affordable(p.id,merchant.cost)&&!g.missing(p.id,merchant,ports[0]).length)g.queue(ports[0].id,merchant.id);
    else if(p.stock[0]<merchant.cost[0]&&(p.tradeCredits||0)+[1,2,3].reduce((n,i)=>n+Math.floor(Math.max(0,p.stock[i]-(merchant.cost[i]||0))/10)*g.sellPrice(i)*.8,0)>=Math.ceil((merchant.cost[0]-p.stock[0])/10)*g.buyPrice(0)*1.2){
     if((p.tradeCredits||0)>=g.buyPrice(0))g.exchange(p.id,0);
     else{const spare=[1,2,3].filter(i=>p.stock[i]>=10+(merchant.cost[i]||0)&&g.marketPrices()[i]>=g.basePrice(i)*.5).sort((a,b)=>g.sellPrice(b)-g.sellPrice(a))[0];if(spare!==undefined)g.sellResource(p.id,spare);}
    }
   }
  }
 }
 const layouts=root.FractureMapLayouts||(typeof require!=='undefined'?require('./map-layouts.js'):null),maritime=layouts?.isMaritime?layouts.isMaritime(g.options.layout):['rivers','narrows','continental','small-islands','large-islands','mediterranean','coastal'].includes(g.options.layout),probe=workers[0]||ctx.military.find(u=>!g.def(u).air);
 let target=null;for(const t of [...ctx.targets].sort((a,b)=>(['hq','inf','armor','air','elite'].includes(g.def(b)?.kind)?1:0)-(['hq','inf','armor','air','elite'].includes(g.def(a)?.kind)?1:0)).slice(0,5)){if(!probe)break;const q=g.approach(probe,t,2),path=g.path(probe,q);if(dist(path.at(-1)||probe,q)>4){target=t;break;}}
 if(!target&&maritime)target=ctx.knownEnemies.find(e=>e.kind==='unit'&&!D.units[e.type]?.air&&!D.units[e.type]?.naval&&dist(e,p.home)>20);
 // A fleet cannot see a headquarters deep inside an island. Land a paid scouting
 // party on charted foreign shore instead of circling forever waiting to see a base.
 if(!target&&maritime&&carrier&&g.def(carrier).naval&&probe&&!ctx.targets.length){
  const candidates=[],likely=FAI().likelyEnemyAreas(g,p)[0];for(let y=Math.max(2,Math.floor(carrier.y)-48);y<Math.min(g.n-2,carrier.y+48);y+=3)for(let x=Math.max(2,Math.floor(carrier.x)-48);x<Math.min(g.n-2,carrier.x+48);x+=3){
   const q={x:x+.5,y:y+.5},i=y*g.n+x;if(!p.explored[i]||g.blocked(q.x,q.y,false,p.id)||dist(q,p.home)<20||unsafe(q))continue;
   let gain=0;for(let dy=-8;dy<=8;dy+=4)for(let dx=-8;dx<=8;dx+=4)if(x+dx>=0&&y+dy>=0&&x+dx<g.n&&y+dy<g.n&&!p.explored[(y+dy)*g.n+x+dx])gain++;
   if(!gain)continue;const water=waterBeside(q);if(water&&dist(water,q)<2.8)candidates.push({...q,water,score:gain*5-dist(q,carrier)*.2-(likely?dist(q,likely)*.3:0)});
  }
  for(const q of candidates.sort((a,b)=>b.score-a.score).slice(0,8)){if(g.knownRoute(probe,q)||dist(g.path(carrier,q.water).at(-1)||carrier,q.water)>2)continue;target={...q,size:.3,recon:true};break;}
  // While a likely enemy shore is far away, land scouts only where that brings them clearly closer
  // to it; otherwise sail on rather than repeatedly charting the home coast.
  if(target&&likely&&dist(carrier,likely)>60&&dist(target,likely)>dist(carrier,likely)-15)target=null;
 }
 if(target&&probe&&!s.sortie&&(!s.expansion||ctx.military.length>=30)){const choice=g.transportChoices(probe,target,ctx.enemy).find(c=>c.carrier&&c.carrier!==s.expansion?.carrier);if(choice){carrier=g.entity(choice.carrier);s.needAirTransport=choice.mode==='air';}}
 s.needsTransport=!!target||maritime&&!ctx.targets.length||!!p.aiSustainability?.relocation;
 // Fund the crossing before speculative technology. A new ship is not a failed
 // naval plan merely because the global match clock is already several minutes old.
 s.transportWanted=(target||maritime&&g.time>100||p.aiSustainability?.relocation)&&workers.length>=(D.factions[p.faction].autonomousEconomy?2:4)? p.faction+(maritime&&!s.needAirTransport?'_transport_ship':'_air_transport'):null;
 // An air transport is a plan only where it can fly. Round 20 large islands: every side switched to air at minute 4
 // for want of a dock; the Sky Barge flies 32 s (about 75 tiles) and every enemy was 150+ tiles away, so no army ever
 // crossed and three sides sat at full population for 16 minutes. Out of range, keep (or go back to) building a ship.
 const airReaches=()=>{const air=D.units[p.faction+'_air_transport'];if(!air)return false;const goal=target||FAI().likelyEnemyAreas(g,p)[0];if(!goal)return true;const reach=g.flightEndurance({kind:'unit',type:air.id,owner:p.id})*(air.speed||1)*.45;const model={kind:'unit',type:air.id,owner:p.id,x:goal.x,y:goal.y};return dist(p.home,goal)<=reach||(g.aviationFields?.(model)||[]).some(b=>dist(b,goal)<=reach);};
 if(maritime&&s.needAirTransport&&!s.sortie&&D.units[p.faction+'_transport_ship']&&D.factions[p.faction].buildings.some(b=>b.kind==='dock')&&!airReaches()){s.needAirTransport=false;s.shipWantedAt=null;if(s.transportWanted)s.transportWanted=p.faction+'_transport_ship';g.recordMatchEvent?.('transportSwitch',{owner:p.id,to:'ship',reason:'air out of range'});}
 // A ship needs a dock on a known shore. If no dock stands two and a half minutes after a ship is wanted (no shore
 // found, no site that can be placed), fly instead: the air transport's hive or aviary and research are planned
 // like any other unlock.
 {const ship=p.faction+'_transport_ship',dock=D.factions[p.faction].buildings.find(b=>b.kind==='dock');
  if(s.transportWanted===ship&&D.units[p.faction+'_air_transport']){if(dock&&g.entities.some(b=>b.owner===p.id&&b.type===dock.id&&b.hp>0))s.shipWantedAt=null;else{s.shipWantedAt??=g.time;if(g.time-s.shipWantedAt>150&&airReaches()){s.needAirTransport=true;s.transportWanted=p.faction+'_air_transport';g.recordMatchEvent?.('transportSwitch',{owner:p.id,to:'air',reason:'no dock'});}}}}
 // Compare paid replacements at infrastructure that actually exists, rather
 // than letting the map name decide between a ship and an aircraft.
 if(target&&probe&&s.transportWanted){const plans=[];
  for(const suffix of ['transport_ship','air_transport']){const def=D.units[p.faction+'_'+suffix],facility=ready.find(b=>b.type===def.building);if(!facility||g.missing(p.id,def,facility).length)continue;
   const model={kind:'unit',type:def.id,owner:p.id,id:-1,hp:def.hp,x:facility.x,y:facility.y,flight:g.flightEndurance({kind:'unit',type:def.id,owner:p.id}),refuelOrigin:{x:facility.x,y:facility.y,id:facility.id}},start=g.approach(model,facility,1.7);Object.assign(model,start);
   const pickup=def.naval?g.approach(probe,facility,1):probe,dest=g.approach(probe,target,2),choice=g.transportChoices({...probe,...pickup},dest,ctx.enemy,[model]).find(c=>c.carrier);
   if(choice)plans.push({type:def.id,score:choice.score+def.time+def.cost.reduce((sum,v)=>sum+v,0)/8});
  }if(plans.length)s.transportWanted=plans.sort((a,b)=>a.score-b.score)[0].type;
 }
 if(carrier&&g.def(carrier).naval&&!ctx.targets.length){
  const explored=p.explored.reduce((n,v)=>n+(v?1:0),0);
  if(s.navalSurvey?.id!==carrier.id||explored>(s.navalSurvey?.explored||0)+12)s.navalSurvey={id:carrier.id,explored,at:g.time};
  if(g.time-s.navalSurvey.at>120&&(!ctx.config.macroForecast||!target&&!s.sortie&&!s.expansion))s.needAirTransport=true;
 }
 // Once a real reserve is funded, an exhausted home island must not block military voyages forever.
 const recoveryEnabled=ctx.config.recoveryCoordination||p.aiState?.recovery?.stalled;
 // Actual recent extraction, not merely an owned mine, proves that home income survives.
 const renewableOre=ready.some(b=>b.type===p.faction+'_deep_ore'&&b.lastExtraction>g.time-30);
 let urgentRelocation=p.aiSustainability?.relocation&&(!recoveryEnabled||!renewableOre&&p.stock[0]<(p.aiSustainability.cost[0]||0)+600);
 // When repeated expansion searches find no viable site, a waiting army may
 // secure a foothold instead. A real active expansion keeps its transport.
 if(ctx.config.operationalPriorities){
  if(urgentRelocation&&!s.expansion&&!s.sortie){s.relocationWaitSince??=g.time;
   // Round 23: once the army took priority the relocation never became urgent again, and 25-33 Night workers stood
   // idle for 20 minutes beside spent deposits. The expansion gets a one-minute window every three minutes.
   if(g.time-s.relocationWaitSince>180)s.relocationWaitSince=g.time;
   if(g.time-s.relocationWaitSince>60&&ctx.military.filter(u=>g.def(u).damage>0&&!g.def(u).air&&!g.def(u).naval).length>=8)urgentRelocation=false;
  }else s.relocationWaitSince=null;
 }
 // Recover real cargo from an expired ferry or a stranded remote work party.
 // A remembered deposit is not spendable income until its workers can bank it.
 if(ctx.config.macroForecast&&!s.expansion&&!s.sortie){
  for(const t of carriers.filter(t=>!t.returning)){
   const load=g.transportLoad(t),w=load.find(u=>g.def(u).worker);if(!w)continue;
   for(const port of ready.filter(b=>['dock','hq','extractor','deepMine'].includes(g.def(b).kind))){
    const land=g.approach(w,port,1),model={...w,...land,collectionRoute:null};if(!g.known(p.id,land)||g.blocked(land.x,land.y,false,p.id)||unsafe(land)||w.carry>0&&!g.collectionPoint(model))continue;
    const d=g.def(t),water=d.naval?g.coastApproach(t,land):land;if(!water||d.naval&&dist(water,land)>4)continue;
    const route=g.path(t,water);if(dist(route.at(-1)||t,water)>1.5||d.air&&(dist(t,land)/d.speed+8>(t.flight||0)||!g.eligibleAirfields({...t,...land}).length))continue;
    s.expansion={rescue:true,ferry:true,carrier:t.id,ids:load.map(u=>u.id),pickup:{x:t.x,y:t.y},returnLanding:land,phase:'return',started:g.time,budget:240+route.length*5};
    load.forEach(u=>u.aiLogistics=true);g.order([t.id],{kind:'unload',...land});p.plan='Returning stranded passengers and cargo to a functioning collection route';break;
   }
   // Round 22: a Reptilian transport kept sailing for 25 minutes after its town fell. Builders aboard a transport with
   // no headquarters and no port left are landed on safe known ground beside known Ore, so the economy can rebuild
   // from wherever its survivors stand.
   if(!s.expansion&&!ready.some(b=>g.def(b).kind==='hq')){
    const E=root.FractureAIEconomy||(typeof require!=='undefined'?require('./ai-economy.js'):null),d=g.def(t);
    const ore=(E?.knownResources(g,p)||[]).filter(n=>n.resource===0&&n.amount>0&&!unsafe(n)).sort((x,y)=>dist(t,x)-dist(t,y)).slice(0,6);
    for(const n of ore){const land=g.approach(w,n,2);if(!g.known(p.id,land)||g.blocked(land.x,land.y,false,p.id)||unsafe(land))continue;
     const water=d.naval?g.coastApproach(t,land):land;if(!water||d.naval&&dist(water,land)>4)continue;const route=g.path(t,water);if(dist(route.at(-1)||t,water)>1.5)continue;
     if(d.air&&dist(t,land)/d.speed+8>(t.flight||0))continue;
     s.expansion={rescue:true,ferry:true,carrier:t.id,ids:load.map(u=>u.id),pickup:{x:t.x,y:t.y},returnLanding:land,phase:'return',started:g.time,budget:240+route.length*5};
     load.forEach(u=>u.aiLogistics=true);g.order([t.id],{kind:'unload',...land});p.plan='Landing the surviving builders beside known Ore to found a new town';g.recordMatchEvent?.('refound',{owner:p.id,x:Math.round(land.x),y:Math.round(land.y)});break;}
   }
   if(s.expansion)break;
  }
  const stranded=s.expansion?[]:workers.filter(w=>!w.aiLogistics&&w.carry>0&&!unsafe(w)&&!g.collectionPoint(w));
  function boardingShores(w){const result=[w];for(const r of [3,6,9,12])for(let k=0;k<12;k++){const a=k*Math.PI/6,q={x:Math.floor(w.x+Math.cos(a)*r)+.5,y:Math.floor(w.y+Math.sin(a)*r)+.5};if(!g.known(p.id,q)||g.blocked(q.x,q.y,false,p.id)||unsafe(q))continue;const route=g.path(w,q);if(dist(route.at(-1)||w,q)<.8)result.push(q);}return result;}

  let rescue=null;
  for(const w of stranded.slice(0,3))for(const port of ready.filter(b=>['dock','hq','extractor','deepMine'].includes(g.def(b).kind))){
   const land=g.approach(w,port,1),model={...w,...land,collectionRoute:null};if(!g.known(p.id,land)||g.blocked(land.x,land.y,false,p.id)||unsafe(land)||!g.collectionPoint(model))continue;
   for(const departure of boardingShores(w))for(const choice of g.transportChoices({...w,...departure},land,ctx.enemy)){const score=choice.score+dist(w,departure)/g.def(w).speed;if(choice.carrier&&(!rescue||score<rescue.score))rescue={...choice,score,w,land,departure};}
  }
  if(rescue){const t=g.entity(rescue.carrier),pickup=g.def(t).naval?g.coastApproach(t,rescue.departure):{x:rescue.w.x,y:rescue.w.y},ids=stranded.filter(w=>dist(w,rescue.w)<8).slice(0,g.def(t).transport).map(w=>w.id);
   s.expansion={rescue:true,ferry:true,carrier:t.id,ids,pickup,returnLanding:rescue.land,phase:'recover',started:g.time,budget:240+rescue.score*5};
   for(const id of ids)g.entity(id).aiLogistics=true;g.order([t.id],{kind:'move',...pickup});p.plan='Recovering stranded workers and their gathered cargo';
  }
 }
 const assaultReady=target&&ctx.military.filter(u=>!g.def(u).air&&!g.def(u).naval&&g.def(u).damage>0&&!u.embarkedBy).length>=6;
 // A spent home relocates even while a sortie is out: the sortie's own carrier is excluded below (round 23: a
 // nine-minute coastal bombardment kept 27 Night workers idle).
 if(!s.expansion&&(!s.sortie||p.aiSustainability?.relocation)&&(!(ctx.config.recoveryCoordination||p.aiState?.recovery?.stalled)||urgentRelocation||!assaultReady)&&g.time>(s.nextExpansion||100)&&workers.length>=(D.factions[p.faction].autonomousEconomy?3:p.aiOreReserve>0?2:p.aiSustainability?.relocation?4:8)){
  s.nextExpansion=g.time+30;const w=workers.find(u=>!u.aiLogistics&&!['extract','build','repair'].includes(u.order?.kind));
  const nodes=Object.values(p.knowledge||{}).filter(n=>n.kind==='resource'&&n.amount>180&&!unsafe(n)&&dist(n,p.home)>20&&(!(p.aiOreReserve>0)||n.resource===0)&&(!ctx.config.macroForecast||n.resource===0||p.stock[n.resource]<(p.aiSustainability?.cost[n.resource]||0)+80)).sort((a,b)=>(p.aiSustainability?.relocation||p.aiOreReserve>0?Number(b.resource===0)-Number(a.resource===0):0)||(p.stock[a.resource]-(p.aiSustainability?.cost[a.resource]||0))-(p.stock[b.resource]-(p.aiSustainability?.cost[b.resource]||0))||b.amount-a.amount).slice(0,8);
  if(w)for(const node of nodes){const goal=g.approach(w,node,2);if(g.knownRoute(w,goal))continue;
   const docks=ready.filter(b=>g.def(b).kind==='dock'),departures=[{x:w.x,y:w.y},...docks.map(b=>g.approach(w,b,1))];let best=null;
   for(const departure of departures){if(dist(g.path(w,departure).at(-1)||w,departure)>2)continue;for(const radius of (ctx.config.macroForecast?[4,8,12,16].slice(0,2+Math.floor((ctx.config.grade-4)/3)):[4]))for(let k=0;k<12;k++){const a=k*Math.PI/6,q={x:node.x+Math.cos(a)*radius,y:node.y+Math.sin(a)*radius},i=Math.floor(q.y)*g.n+Math.floor(q.x);if(!p.explored[i]||g.blocked(q.x,q.y,false,p.id)||unsafe(q))continue;
    if(ctx.config.macroForecast){const landed={...w,...q,gatherPosition:null},access=g.gatherSpot(landed,node);if(!access)continue;const route=g.path(landed,access);if(dist(route.at(-1)||landed,access)>.75||route.some(v=>!g.known(p.id,v)))continue;}
    for(const choice of g.transportChoices({...w,...departure},q,ctx.enemy)){if(!choice.carrier||choice.carrier===s.sortie?.carrier)continue;if(ctx.config.macroForecast){const ship=g.entity(choice.carrier),water=g.def(ship).naval?g.coastApproach(ship,q):q,cells=[];if(g.def(ship).naval){const pickup=g.coastApproach(ship,departure),first=g.path(ship,pickup,true),second=g.path({...ship,...pickup},water,true);if(dist(first.at(-1)||ship,pickup)>1||dist(second.at(-1)||pickup,water)>1)continue;}for(let yy=Math.floor(q.y)-3;yy<=q.y+3;yy++)for(let xx=Math.floor(q.x)-3;xx<=q.x+3;xx++){const cell={x:xx+.5,y:yy+.5};if(dist(cell,water)<=3.6&&g.known(p.id,cell)&&!g.blocked(cell.x,cell.y,false,p.id)&&Math.abs(g.height(cell.x,cell.y)-g.height(q.x,q.y))<1)cells.push(cell);}cells.sort((a,b)=>dist(a,q)-dist(b,q));if(cells.length<2||cells.slice(0,2).some(cell=>!g.gatherSpot({...w,...cell,gatherPosition:null},node)))continue;}const score=choice.score+dist(w,departure)/g.def(w).speed;if(!best||score<best.score)best={...choice,score,departure,landing:q};}
   }}
   if(!best)continue;const t=g.entity(best.carrier),depot=D.factions[p.faction].buildings.find(b=>b.kind==='extractor'&&b.resource===D.resources[node.resource]);const ferry=!!(!D.factions[p.faction].autonomousEconomy&&recoveryEnabled&&node.resource===0&&!g.affordable(p.id,depot?.cost||[Infinity,0,0,0]));if(!depot||!ferry&&!g.affordable(p.id,depot.cost))continue;const party=workers.filter(u=>!u.aiLogistics&&!['extract','build','repair'].includes(u.order?.kind)&&dist(u,w)<(p.aiSustainability?.relocation?30:12)).slice(0,p.aiSustainability?.relocation?Math.max(3,(g.def(t).transport||10)-2):ferry?3:2);if(party.length<2)continue;// a relocation fills the ship (round 19 Elders: 51 of 53 workers idle, two ferried a trip)
   const guards=ctx.military.filter(u=>!protectIncome&&!g.def(u).air&&!g.def(u).naval&&!u.aiLogistics&&dist(u,w)<14).slice(0,2);if(!ferry)party.push(...guards);
   const pickup=g.def(t).naval?g.coastApproach(t,best.departure):best.departure;if(!pickup)continue;
   s.expansion={depot:depot.id,carrier:t.id,ids:party.map(u=>u.id),node:node.id,pickup,landing:best.landing,phase:'load',started:g.time,budget:(ferry?240:120)+best.score*(ferry?7:3),...(ferry?{ferry:true,returnLanding:best.departure}:{})};party.forEach(u=>u.aiLogistics=true);g.order([t.id],{kind:'move',...pickup});p.plan='Transporting workers and guards to an observed resource island';break;
  }
 }
 // A worker ferry holds its own ship only (carriers excludes it): with an army of 30 waiting, the other ships sail.
 // Round 16: a Colony Insect army of 150 waited ten minutes on a river bank while one ship ferried workers.
 if(carrier&&!s.sortie&&(!s.expansion||ctx.military.length>=30)&&!urgentRelocation&&!protectIncome&&g.time>(s.nextSortie||0)&&!carrier.returning){
  if(target){const available=ctx.military.filter(u=>!g.def(u).air&&!g.def(u).naval&&g.def(u).damage>0&&!u.embarkedBy&&u.hp>u.maxHp*.65&&(!ctx.config.operationalPriorities||!g.knownRoute(u,g.approach(u,target,1))));let embark=pickup(carrier),group=available;
   // Collect stranded forward armies as well as fresh units at the home dock.
   const anchor=[...available].sort((a,b)=>available.filter(u=>dist(u,b)<8).length-available.filter(u=>dist(u,a)<8).length||dist(a,target)-dist(b,target))[0];
   if(anchor){if(!g.def(carrier).naval)embark={x:anchor.x,y:anchor.y};else{let best=Infinity;for(let r=2;r<=15;r+=3)for(let k=0;k<12;k++){const a=k*Math.PI/6,q=waterBeside({x:anchor.x+Math.cos(a)*r,y:anchor.y+Math.sin(a)*r});if(!q||unsafe(q)||dist(q,anchor)>best)continue;const land=g.approach(anchor,{...q,size:.4},1),route=g.path(anchor,land);if(dist(route.at(-1)||anchor,q)<2.8&&dist(g.path(carrier,q).at(-1)||carrier,q)<2){embark=q;best=dist(q,anchor);}}}}
   if(embark)group=available.filter(u=>{const q=g.approach(u,{...embark,size:.4},1),route=g.path(u,q);return dist(route.at(-1)||u,embark)<2.8;});
   const reconnaissance=target.recon&&ctx.config.macroForecast;
   // Idle ships of the same kind sail together so an assault lands as one force, not a trickle.
   const fleet=[carrier];if(!target.recon)for(const c of carriers)if(fleet.length<(ctx.military.length>=60?6:3)&&c!==carrier&&!!g.def(c).naval===!!g.def(carrier).naval&&!g.def(c).air&&!c.returning&&!g.transportLoad(c).length)fleet.push(c);
   const troops=group.sort((a,b)=>reconnaissance?(g.def(a).role==='scout'?-20:0)-(g.def(b).role==='scout'?-20:0)||g.def(b).speed-g.def(a).speed:(['siege','tank'].includes(g.def(a).role)?-3:0)-(['siege','tank'].includes(g.def(b).role)?-3:0)||dist(a,carrier)-dist(b,carrier)).slice(0,reconnaissance?(group.some(u=>g.def(u).role==='scout')?1:2):10*fleet.length),minimumLanding=target.recon?1:g.time-(s.assaultWaitSince??=g.time)>60?3:6;
   let landing=null;const candidates=[];if(target.recon)candidates.push({q:target,water:waterBeside(target),score:-1});
   for(let r=9;r<=31;r+=2)for(let k=0;k<16;k++){const a=k*Math.PI/8,q={x:target.x+Math.cos(a)*r,y:target.y+Math.sin(a)*r},i=Math.floor(q.y)*g.n+Math.floor(q.x);if(!p.explored[i]||g.blocked(q.x,q.y,false,p.id)||unsafe(q))continue;const water=g.def(carrier).naval?waterBeside(q):q;if(!water||g.def(carrier).naval&&dist(water,q)>2.8)continue;
    const ax=q.x-carrier.x,ay=q.y-carrier.y,len=ax*ax+ay*ay||1,risk=ctx.enemy.filter(e=>{if(!g.def(e)?.aa&&!g.def(carrier).naval)return false;const f=Math.max(0,Math.min(1,((e.x-carrier.x)*ax+(e.y-carrier.y)*ay)/len));return dist(e,{x:carrier.x+ax*f,y:carrier.y+ay*f})<g.range(e)+3;}).length;
    candidates.push({q,water,score:dist(carrier,q)+r*.35+risk*35});
   }
   for(const {q,water}of candidates.sort((a,b)=>a.score-b.score).slice(0,12)){if(!probe)break;if(g.def(carrier).naval&&dist(g.path(carrier,water).at(-1)||carrier,water)>2)continue;if(g.def(carrier).air&&((dist(carrier,embark||carrier)+dist(embark||carrier,q))/g.def(carrier).speed+8>(carrier.flight||0)||!g.eligibleAirfields({...carrier,...q}).length))continue;const route=g.path({...probe,...q},g.approach(probe,target,2));if(dist(route.at(-1)||q,target)<(target.size||.4)+4){landing=q;break;}}
   if(troops.length>=minimumLanding&&!landing){s.noLandingSince??=g.time;if(g.time-s.noLandingSince>35)s.needAirTransport=true;}else s.noLandingSince=null;
   if(troops.length>=minimumLanding&&landing){if(ctx.config.macroForecast&&g.def(carrier).naval)s.needAirTransport=false;const crew=fleet.slice(0,Math.max(1,Math.ceil(troops.length/10))),loads={};crew.forEach((t,i)=>loads[t.id]=troops.slice(i*10,i*10+10).map(u=>u.id));s.assaultWaitSince=null;s.sortie={carrier:carrier.id,fleet:crew.map(t=>t.id),loads,pickup:embark||{x:carrier.x,y:carrier.y},ids:troops.map(u=>u.id),target:{x:target.x,y:target.y,recon:!!target.recon},landing,phase:'load',started:g.time,budget:120+(dist(carrier,embark||carrier)+dist(embark||carrier,landing))*2.5/(g.def(carrier).speed||1)};troops.forEach(u=>u.aiLogistics=true);for(const t of crew){t.aiLogistics=true;g.order([t.id],{kind:'move',...s.sortie.pickup});}p.plan='Preparing a transport landing beyond the enemy defenses';}
  }if(!s.sortie&&!carrier.order){const goal=g.def(carrier).naval?seaGoal(carrier):(root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null)).explorationGoal(g,p,carrier,ctx);if(goal)g.order([carrier.id],{kind:'move',x:goal.x,y:goal.y});}
 }
 if(carrier&&!g.transportLoad(carrier).length&&!s.sortie&&!s.expansion&&!carrier.order&&!carrier.returning&&g.def(carrier).naval){const q=seaGoal(carrier);if(q)g.order([carrier.id],{kind:'move',x:q.x,y:q.y});}
 // While no enemy base is known, every other idle empty ship surveys too; shared visit marks spread them out.
 if(!ctx.targets.length)for(const t of carriers)if(t!==carrier&&g.def(t).naval&&!g.transportLoad(t).length&&!t.order&&!t.returning&&t.id!==s.expansion?.carrier&&!(s.sortie?.fleet||[]).includes(t.id)){const q=seaGoal(t);if(q)g.order([t.id],{kind:'move',x:q.x,y:q.y});}
 // Air wings assemble before flying into defended territory. They keep their
 // attack wind-ups, concentrate on one exposed objective and withdraw together.
 const aircraft=own.filter(e=>e.kind==='unit'&&g.def(e).air&&!g.def(e).transport),wing=aircraft.filter(u=>!u.returning&&u.hp>u.maxHp*.5);
 aircraft.forEach(u=>u.aiLogistics=true);
 if(s.airRaid&&!g.entity(s.airRaid.target)&&g.visible(p.id,s.airRaid))s.airRaid=null;
 if(s.airRaid&&(wing.length<Math.max(2,s.airRaid.initial*.4)||g.time-s.airRaid.started>85)){for(const u of aircraft)if(!u.returning&&!u.windup)g.order([u.id],{kind:'move',x:p.home.x+3,y:p.home.y+3});s.airRaid=null;s.airRegroup=g.time+15;}
 if(!s.airRaid&&wing.length>=(ctx.enemy.filter(e=>g.def(e)?.aa&&!g.def(e)?.worker).length<3?2:3)&&g.time>(s.airRegroup||0)){
  const objectives=ctx.targets.filter(t=>wing.some(u=>!g.def(u).airOnly)).map(t=>({t,score:(['hq','air','inf','armor','elite'].includes(g.def(t)?.kind)?100:40)-ctx.knownEnemies.filter(e=>g.def(e)?.aa&&dist(e,t)<10).length*12-dist(t,p.home)*.25})).sort((a,b)=>b.score-a.score);
  if(objectives.length){const t=objectives[0].t;s.airRaid={target:t.id,x:t.x,y:t.y,initial:wing.length,started:g.time};g.order((ctx.config.domainMicro?wing.filter(u=>!(u.aiDomainTargetUntil>g.time)&&!u.windup):wing).map(u=>u.id),{kind:'attackMove',x:t.x,y:t.y});p.plan='Coordinated air strike on enemy production';}
 }
 for(const u of aircraft){if(u.returning||u.windup||u.aiDomainTargetUntil>g.time)continue;if(u.hp<u.maxHp*.35){g.order([u.id],{kind:'move',x:p.home.x+3,y:p.home.y+3});continue;}
  const local=ctx.enemy.filter(e=>g.canTarget(u,e)&&dist(u,e)<=g.attackReach(u,e)+2).sort((a,b)=>(g.def(b)?.aa?50:0)-(g.def(a)?.aa?50:0)||(a.hp-b.hp));
  if(local.length){if(u.order?.target!==local[0].id)g.order([u.id],{kind:'attack',target:local[0].id});}
  else if(s.airRaid&&(!u.order||u.stuck>2))g.order([u.id],{kind:'attackMove',x:s.airRaid.x,y:s.airRaid.y});
  else if(!s.airRaid&&!u.order&&ctx.targets.length)g.order([u.id],{kind:'move',x:p.home.x+4,y:p.home.y+4});
  else if(!s.airRaid&&!u.order&&!ctx.targets.length){const A=root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null),q=A.explorationGoal(g,p,u,ctx);if(q)g.order([u.id],{kind:'move',x:q.x,y:q.y});}
 }
 if(s.lastExpansion?.depot&&!unsafe(s.lastExpansion)){
  const site=s.lastExpansion,d=D.buildings[site.depot],crew=workers.filter(w=>!w.aiLogistics&&dist(w,site)<18&&!['build','repair','extract'].includes(w.order?.kind));
  // Not for a resource already piled high: round-11 Machines kept founding Rift observatories on 2,100 Rift Crystal.
  const glut=d&&d.resource!=='ore'&&(p.stock[D.resources.indexOf(d.resource)]||0)>800;
  if(crew.length&&!glut&&!own.some(b=>b.kind==='building'&&['extractor','deepMine'].includes(g.def(b)?.kind)&&g.def(b)?.resource===d.resource&&dist(b,site)<10)&&canBuy(d))g.aiBuild(p,d,crew,g.entity(site.node)||site,ctx.config.macroForecast?10:4.2);
 }
 if(s.lastExpansion&&g.time-s.lastExpansion.at>12&&!unsafe(s.lastExpansion)){
  const dock=D.buildings[p.faction+'_dock'],near=workers.filter(u=>dist(u,s.lastExpansion)<18&&!['build','repair','extract'].includes(u.order?.kind));
  if(near.length&&!own.some(b=>b.type===dock.id&&dist(b,s.lastExpansion)<24)&&dock.cost.every((v,i)=>p.stock[i]-v>=(p.aiReserve?.[i]||0))){let built=false;for(let r=3;r<19&&!built;r+=2)for(let k=0;k<16;k++){const a=k*Math.PI/8,q={x:s.lastExpansion.x+Math.cos(a)*r,y:s.lastExpansion.y+Math.sin(a)*r};if(unsafe(q)||g.placement(dock.id,p.id,q.x,q.y))continue;const spot=g.approach(near[0],{...q,size:dock.size},1);if(dist(g.path(near[0],spot).at(-1)||near[0],spot)>2)continue;built=g.build(dock.id,p.id,q.x,q.y,[near[0].id]).ok;if(built)break;}}
 }
 // Infernal Empire tower line (a human player's winning plan): towers are summoned, not built, so no worker walks out and nothing is
 // put at risk. Every tower is itself a summoning anchor, so the line creeps toward the threat, and it grows with the banked Ore
 // instead of letting a surplus float. Visible information only: the line leans toward enemies this player has actually seen.
 if(p.faction==='infernal'&&(ctx.config.grade>=6||ctx.config.playbook?.fortifications)&&g.time>300&&g.time>(s.nextSummonLine||0)){
  s.nextSummonLine=g.time+10;const tower=D.factions.infernal.buildings.find(b=>b.kind==='defense'),rank=ctx.config.playbook?.rank||3,bank=p.stock[0],have=own.filter(b=>g.def(b)?.kind==='defense'&&!b.pendingSite);
  const seen=ctx.knownEnemies.filter(e=>g.time-(e.seenAt||0)<150&&dist(e,p.home)<90),pressed=seen.some(e=>g.time-(e.seenAt||0)<45&&dist(e,p.home)<48&&(g.def(e).damage>0||g.def(e).kind==='defense')),
   cap=Math.min(48,rank*2+4+(pressed?4:0)+Math.floor(Math.max(0,bank-300)/250)),probe=workers[0];
  // Under attack a summoned tower is the cheapest, safest reinforcement there is: spend nearly everything on it.
  if(tower&&have.length<cap&&canBuy(tower)&&g.affordable(p.id,tower.cost)&&bank-tower.cost[0]>=(pressed?15:Math.max(160,(p.aiReserve?.[0]||0)))){
   const anchors=[...ready.filter(b=>['hq','extractor','deepMine','market','defense'].includes(g.def(b).kind))];
   let site=null,best=-Infinity;
   for(const anchor of anchors){if(anchor.kind==='building'&&anchor.progress<1)continue;for(let r=4;r<=8.5;r+=2)for(let k=0;k<16;k++){const a=k*Math.PI/8,q={x:Math.floor(anchor.x+Math.cos(a)*r)+.5,y:Math.floor(anchor.y+Math.sin(a)*r)+.5},i=Math.floor(q.y)*g.n+Math.floor(q.x);
    if(q.x<3||q.y<3||q.x>g.n-4||q.y>g.n-4||!p.explored[i]||unsafe(q)||g.placement(tower.id,p.id,q.x,q.y))continue;
    const near=have.reduce((m,b)=>Math.min(m,dist(b,q)),99);if(near<4.5)continue;
    const lean=seen.reduce((n,e)=>n+Math.max(0,dist(e,p.home)-dist(e,q)),0)/Math.max(1,seen.length),home=dist(q,p.home),value=lean*.9+(near<8?14:0)-Math.max(0,home-34)*1.2-(have.length?0:home*.2)+(dist(q,anchor)<6?2:0);
    if(value>best&&(!probe||E.keepsRoutes(g,p,tower,q,probe,[...workers.filter(u=>u.id!==probe.id).slice(0,6),...ready.filter(b=>['hq','extractor','deepMine','market'].includes(g.def(b).kind)).map(b=>g.approach(probe,b,1))]))){best=value;site=q;}}}
   if(site&&g.build(tower.id,p.id,site.x,site.y,[]).ok){s.defenseBuiltAt=g.time;s.summonLine=(s.summonLine||0)+1;p.plan='Summoning an Ash Tower line without risking a single unit';}
  }
 }
 // Fortify charted narrow land approaches with ordinary paid towers. The
 // cliff tests use remembered terrain, never hidden enemy geography.
 if((ctx.config.grade>=6||ctx.config.playbook?.fortifications)&&s.defenseBuiltAt!==g.time&&g.time>(s.nextFortification||180)&&!unsafe(p.home)){
  s.nextFortification=g.time+45;const tower=D.factions[p.faction].buildings.find(b=>b.kind==='defense'),w=workers.find(u=>!u.aiLogistics&&!['build','repair','extract'].includes(u.order?.kind));
  const rank=ctx.config.playbook?.rank||3,anchors=[p.home,...ready.filter(b=>['extractor','deepMine','market'].includes(g.def(b).kind)&&dist(b,p.home)>18).sort((a,b)=>ready.filter(t=>g.def(t).kind==='defense'&&dist(t,a)<14).length-ready.filter(t=>g.def(t).kind==='defense'&&dist(t,b)<14).length)].slice(0,rank+1);
  /* airFortress: an isolated island home keeps a ring of towers that grows with banked Ore (up to 24), closer together */const fortress=!!(ctx.config.playbook?.airFortress&&p.aiLogistics?.needsTransport&&g.time>240),towerCap=fortress?Math.min(24,rank*2+Math.floor(Math.max(0,p.stock[0]-300)/400)):rank*2,spacing=fortress?9:14;
  if(tower&&w&&own.filter(b=>g.def(b)?.kind==='defense').length<towerCap&&canBuy(tower)&&g.affordable(p.id,tower.cost)&&p.stock[0]-tower.cost[0]>=100){
   const closed=(x,y,h)=>{const i=Math.floor(y)*g.n+Math.floor(x);return x>=0&&y>=0&&x<g.n&&y<g.n&&p.explored[i]&&((p.knownTiles[i]&128)||Math.abs((p.knownTiles[i]&127)-h)>=2);};
   let site=null,bestFort=-Infinity;for(const anchor of anchors)for(let r=12;r<=26;r+=2)for(let k=0;k<24;k++){const a=k*Math.PI/12,q={x:Math.floor(anchor.x+Math.cos(a)*r)+.5,y:Math.floor(anchor.y+Math.sin(a)*r)+.5},i=Math.floor(q.y)*g.n+Math.floor(q.x);if(!p.explored[i]||unsafe(q)||g.placement(tower.id,p.id,q.x,q.y)||own.some(b=>g.def(b)?.kind==='defense'&&dist(b,q)<spacing))continue;
    const h=p.knownTiles[i]&127,narrow=closed(q.x-4,q.y,h)&&closed(q.x+4,q.y,h)||closed(q.x,q.y-4,h)&&closed(q.x,q.y+4,h);const shore=fortress&&(closed(q.x-4,q.y,h)||closed(q.x+4,q.y,h)||closed(q.x,q.y-4,h)||closed(q.x,q.y+4,h));if(!narrow&&!shore&&!(r===12&&(ctx.config.playbook?.fortifications||ctx.knownEnemies.some(e=>dist(e,q)<dist(e,p.home)))))continue;const dest=g.approach(w,{...q,size:tower.size},1);if(dist(g.path(w,dest).at(-1)||w,dest)<2){const contact=ctx.knownEnemies.filter(e=>g.time-(e.seenAt||0)<100).reduce((n,e)=>n+Math.max(0,dist(e,p.home)-dist(e,q)),0),income=ready.filter(b=>['extractor','deepMine','depot'].includes(g.def(b).kind)).reduce((n,b)=>n+Math.max(0,14-dist(b,q)),0),value=(narrow?30:0)+contact*.8+income*.7-r*.3;if(value>bestFort){bestFort=value;site=q;}}}
   if(site&&E.keepsRoutes(g,p,tower,site,w,[...workers.filter(u=>u.id!==w.id).slice(0,6),...ready.filter(b=>['hq','extractor','deepMine','market'].includes(g.def(b).kind)).map(b=>g.approach(w,b,1))]))g.build(tower.id,p.id,site.x,site.y,[w.id]);
  }
 }
 // A small paid defensive position leaves a broad escape lane. Walls protect
 // the tower flanks; concealed mines cover the approach, not our collection paths.
 if((ctx.config.grade>=6||ctx.config.playbook?.fortifications)&&s.defenseBuiltAt!==g.time&&g.time>(s.nextTraps||160)){
  s.nextTraps=g.time+12;
  const towers=ready.filter(b=>g.def(b).kind==='defense'&&!unsafe(b)),w=workers.find(u=>!u.aiLogistics&&!['build','repair','extract'].includes(u.order?.kind));
  if(w)for(const tower of towers){
   const contact=[...ctx.knownEnemies].filter(e=>g.time-(e.seenAt||0)<100).sort((a,b)=>dist(a,tower)-dist(b,tower))[0],toward=contact||{x:g.n/2,y:g.n/2},angle=(s.fortificationAngles||={})[tower.id]??(s.fortificationAngles[tower.id]=Math.atan2(toward.y-tower.y,toward.x-tower.x)),dx=Math.cos(angle),dy=Math.sin(angle);
   const rank=ctx.config.playbook?.rank||3,sites=[['trap',4,0],['trap',6,1.8],['wall',1.5,-3.5],['wall',1.5,3.5],['wall',2.7,-3.5],['wall',2.7,3.5],...(rank>=3?[['trap',6,-1.8],['trap',8,0]]:[]),...(rank>=4?[['trap',8,3],['trap',8,-3],['wall',3.9,-3.5],['wall',3.9,3.5]]:[])];
   // Follow a charted approach around bends instead of placing mines along a
   // straight bearing that may point into a cliff. Walls keep their fixed flanks.
   let approach=[];if(ctx.config.grade>=8&&contact){const start=g.approach(w,tower,1.3),probe={...w,...start},route=g.path(probe,contact,true);if(route.length&&dist(route.at(-1),contact)<3)approach=route.filter(q=>dist(q,tower)>=4&&dist(q,tower)<=8);}
   let built=false;for(const [kind,forward,side]of sites){const d=D.buildings[p.faction+'_'+kind],routed=kind==='trap'&&approach.length?approach.reduce((best,q)=>Math.abs(dist(q,tower)-forward)<Math.abs(dist(best,tower)-forward)?q:best):null,q=routed?{x:Math.floor(routed.x)+.5,y:Math.floor(routed.y)+.5}:{x:Math.floor(tower.x+dx*forward-dy*side)+.5,y:Math.floor(tower.y+dy*forward+dx*side)+.5};
    if(!d||!canBuy(d)||!g.affordable(p.id,d.cost)||p.stock[0]-d.cost[0]<100||own.some(b=>g.def(b).kind===kind&&dist(b,q)<1.3)||unsafe(q)||g.placement(d.id,p.id,q.x,q.y))continue;
    if(own.some(u=>u.kind==='unit'&&dist(u,q)<d.size+1)||Object.values(p.knowledge||{}).some(n=>n.kind==='resource'&&dist(n,q)<4))continue;
    const goal=g.approach(w,{...q,size:d.size},1.3);if(dist(g.path(w,goal).at(-1)||w,goal)>1.5)continue;
    if(kind==='wall'&&!E.keepsRoutes(g,p,d,q,w,[...workers.filter(u=>u.id!==w.id).slice(0,6),...ready.filter(b=>['hq','extractor','deepMine','market'].includes(g.def(b).kind)).map(b=>g.approach(w,b,1))]))continue;
    if(g.build(d.id,p.id,q.x,q.y,[w.id]).ok){built=true;s.ambushAnchor={x:tower.x,y:tower.y,tower:tower.id};break;}
   }if(built)break;
  }
 }
 // A secured expansion can support a paid forward aviation facility. It is
 // considered only with a working economy and uses ordinary worker construction.
 if(s.lastExpansion&&ctx.config.grade>=7&&g.time-s.lastExpansion.at>30&&!unsafe(s.lastExpansion)){
  const air=D.factions[p.faction].buildings.find(b=>b.kind==='air'),near=own.filter(u=>(g.def(u)?.worker||g.def(u)?.builder)&&dist(u,s.lastExpansion)<18&&!['build','repair'].includes(u.order?.kind));
  if(air&&near.length&&!own.some(b=>b.type===air.id&&dist(b,s.lastExpansion)<25)&&!g.missing(p.id,air).length&&air.cost.every((v,i)=>p.stock[i]-v>=(p.aiReserve?.[i]||0)+40))g.aiBuild(p,air,near,s.lastExpansion);
 }
 // A rally move is not a trade route. Reassign only genuinely stalled merchants,
 // preserving cargo and progress while a long voyage is moving normally.
 function merchantNeedsRoute(u){
  if(!(ctx.config.recoveryCoordination||p.aiState?.recovery?.stalled))return !u.order;
  const old=u.aiTradeProgress,earned=(u.tradeEarned||0)+(u.settlementEarned||0);
  if(!old||dist(old,u)>.6||old.earned!==earned)u.aiTradeProgress={x:u.x,y:u.y,earned,at:g.time};
  const stalled=g.time-(u.aiTradeProgress?.at||g.time)>35;
  if(stalled)u.aiTradeProgress.at=g.time;
  return !u.order||u.order.kind!=='trade'||stalled;
 }
 // Buy a missing ingredient for an actionable project before filling a distant
 // aggregate reserve. Prices and earned Trade Credits remain the normal ones.
 function tradeResource(){
  if(ctx.config.recoveryCoordination){
   const plan=p.aiSustainability,goal=p.aiState?.economy?.goal?.split(':').slice(1).join(':'),ids=[...new Set([goal,...(plan?.ids||[])].filter(Boolean))];
   const projects=ids.map(id=>D.buildings[id]||D.research[id]||D.units[id]).filter(d=>d&&canBuy(d)&&!pending(d.id)&&!p.tech.includes(d.id)&&(!D.buildings[d.id]||!own.some(b=>b.type===d.id))&&(!d.building||ready.some(b=>b.type===d.building&&!b.queue.length))&&!g.missing(p.id,d).length).map(d=>({d,missing:d.cost.map((v,i)=>Math.max(0,v-p.stock[i]))})).filter(v=>v.missing.some(n=>n>0));
   projects.sort((a,b)=>a.missing.reduce((s,v)=>s+Math.ceil(v/10),0)-b.missing.reduce((s,v)=>s+Math.ceil(v/10),0));
   if(projects.length){const missing=projects[0].missing;return missing.reduce((best,v,i)=>v>missing[best]?i:best,0);}
  }
  return p.stock.map((v,i)=>v-(p.aiSustainability?.cost[i]||0)).reduce((best,v,i,a)=>v<a[best]?i:best,0);
 }
 // New renewable economy uses the same paid prerequisite and worker orders as players.
 if(workers.length>=1&&(recoveryEnabled||!unsafe(p.home))){
  const exhausted=Object.values(p.knowledge||{}).filter(e=>e.kind==='resource'&&e.amount<=0&&!unsafe(e));
  for(const r of [0,1,2,3]){const rich=Object.values(p.knowledge||{}).some(e=>e.kind==='resource'&&e.resource===r&&e.amount>120&&dist(e,p.home)<18);if(!exhausted.some(e=>e.resource===r))continue;
   const id=p.faction+'_deep_'+D.resources[r],mines=ready.filter(b=>b.type===id&&(!recoveryEnabled||!unsafe(b)));for(const [mineIndex,b]of mines.entries()){
   const assigned=workers.filter(w=>w.order?.kind==='extract'&&w.order.target===b.id);
   // Count miners inside the shaft too. Renewable extraction is slower than a
   // reachable surface deposit, so keep it as a reserve while useful ore remains.
   const surface=Object.values(p.knowledge||{}).filter(n=>n.kind==='resource'&&n.resource===r&&n.amount>120&&!unsafe(n)&&dist(n,p.home)<35);
   const probe=workers.find(w=>!w.insideMine),usable=probe&&surface.some(n=>{const q=g.approach(probe,n,.7),route=g.path(probe,q);return dist(route.at(-1)||probe,q)<2;});
   const urgentOre=recoveryEnabled&&r===0&&!usable&&p.stock[0]<(p.aiSustainability?.cost[0]||0)+300;
   // Protect builders and genuinely scarce materials; do not leave workers on
   // surplus Aetherite while the only Ore source is understaffed.
   const protectedCrew=workers.filter(w=>w.aiLogistics||['build','repair'].includes(w.order?.kind)||w.order?.kind==='gather'&&(()=>{const n=g.entity(w.order.target)||p.knowledge?.[w.order.target];return n?.resource>0&&p.stock[n.resource]<(p.aiSustainability?.cost[n.resource]||0)+80;})()).length;
   const workforceCap=recoveryEnabled?16*mines.length:16;const neededTotal=r===0?usable?Math.min(4,Math.floor(workers.length*.15)):urgentOre?Math.min(workforceCap,Math.max(0,workers.length-Math.max(2,protectedCrew))):Math.min(workforceCap,Math.max(4,Math.floor(workers.length*.55))):p.stock[r]<160?4:0;const needed=Math.min(g.mineWorkerCapacity(p.id),Math.floor(neededTotal/mines.length)+(mineIndex<neededTotal%mines.length?1:0));
   for(const w of assigned.slice(needed))if(!w.carry)g.order([w.id],{kind:'stop'});
   for(const w of workers.filter(w=>g.def(w).worker&&!['extract','build','repair'].includes(w.order?.kind)&&!w.aiLogistics&&!(urgentOre&&w.order?.kind==='gather'&&(()=>{const n=g.entity(w.order.target)||p.knowledge?.[w.order.target];return n?.resource>0&&p.stock[n.resource]<(p.aiSustainability?.cost[n.resource]||0)+80;})())).sort((a,c)=>dist(a,b)-dist(c,b)).filter((()=>{let room=Math.max(0,needed-assigned.length);return w=>{if(room<=0)return false;const q=g.approach(w,b,1);if(dist(g.path(w,q).at(-1)||w,q)<2){room--;return true;}return false;};})()))g.order([w.id],{kind:'extract',target:b.id});
  }
  }
  if(!unsafe(p.home)&&(g.time>360&&p.stock[0]>300||p.aiSustainability?.tradeRecovery||p.aiSustainability?.oreTrade||(ctx.config.recoveryCoordination||p.aiState?.recovery?.stalled)&&own.some(e=>g.def(e)?.kind==='market'))){const id=p.faction+'_market',markets=ready.filter(b=>b.type===id);if(!markets.length)ensure(id);else if(markets.length<2&&!own.some(b=>b.type===id&&b.progress<1)){const w=workers.find(w=>!['extract','build','repair'].includes(w.order?.kind));if(w&&canBuy(D.buildings[id])&&(!ctx.config.operationalPriorities||p.stock[0]>=D.buildings[id].cost[0]+D.units[p.faction+'_merchant'].cost[0])){if((ctx.config.recoveryCoordination||p.aiState?.recovery?.stalled)){const d=D.buildings[id],first=markets[0],merchant={kind:'unit',type:p.faction+'_merchant',owner:p.id,...g.approach(w,first,1)};let built=false;for(const radius of [8,10,12,14,18,24,30,38]){for(let k=0;k<32;k++){const q={x:first.x+Math.cos(k*Math.PI/16)*radius,y:first.y+Math.sin(k*Math.PI/16)*radius};if(!g.known(p.id,q)||unsafe(q)||g.placement(id,p.id,q.x,q.y)||Object.values(p.knowledge||{}).some(n=>n.kind==='resource'&&n.resource<2&&n.amount<=0&&dist(n,q)<d.size+1.8))continue;const port={kind:'building',type:id,owner:p.id,size:d.size,...q},approach=g.approach(w,port,1),route=g.path(w,approach);if(dist(route.at(-1)||w,approach)>1.5||!g.tradeLeg(merchant,port))continue;if(g.build(id,p.id,q.x,q.y,[w.id]).ok){built=true;break;}}if(built)break;}}else g.aiBuild(p,D.buildings[id],[w],{x:p.home.x+16,y:p.home.y});}}else if(markets.length>=2){const merchants=own.filter(u=>g.def(u).role==='merchant');if(canBuy(D.units[p.faction+'_merchant'])&&merchants.length<2&&!own.some(b=>b.queue?.some(q=>q.type===p.faction+'_merchant')))g.queue(markets[0].id,p.faction+'_merchant');for(const u of merchants)if(merchantNeedsRoute(u))g.order([u.id],{kind:'trade',target:markets[1].id});}}
  if(!unsafe(p.home)){const r=tradeResource();if((p.tradeCredits||0)>=g.buyPrice(r))g.exchange(p.id,r);}
  // The market is shared: AIs also sell a large surplus to fund the resource they are short of, which
  // lowers that price for everyone. Only near or above the base price, so they never dump into a slump.
  if(!unsafe(p.home)){const need=p.aiSustainability?.cost||[0,0,0,0],short=tradeResource(),spare=i=>p.stock[i]-need[i]-(i===0?900:600),surplus=[0,1,2,3].filter(i=>i!==short).sort((a,b)=>spare(b)-spare(a))[0];if(spare(surplus)>0&&p.stock[short]<need[short]+150&&(p.tradeCredits||0)<g.buyPrice(short)&&g.marketPrices()[surplus]>=g.basePrice(surplus)*.8)g.sellResource(p.id,surplus);}
 }
 if((ctx.config.recoveryCoordination||p.aiState?.recovery?.stalled)&&unsafe(p.home)){const r=tradeResource();if((p.tradeCredits||0)>=g.buyPrice(r))g.exchange(p.id,r);}
 if(g.time>200&&!unsafe(p.home)){
  const docks=ready.filter(b=>g.def(b).kind==='dock'&&!unsafe(b)),type=p.faction+'_merchant_ship',ships=own.filter(u=>u.type===type);
  for(const ship of ships){ship.aiLogistics=true;if(!merchantNeedsRoute(ship))continue;const destinations=docks.filter(b=>dist(ship,b)>8&&g.tradeLeg(ship,b)).sort((a,b)=>dist(ship,b)-dist(ship,a));for(const b of destinations){g.order([ship.id],{kind:'trade',target:b.id});if(ship.order)break;}}
  if(ships.length<2&&!pending(type)&&docks.length>1){
   const probe={...docks[0],kind:'unit',type,owner:p.id},start=g.approach(probe,docks[0],1);Object.assign(probe,start,{type,kind:'unit'});
   const profitable=docks.slice(1).some(b=>dist(b,docks[0])>=12&&!unsafe(b)&&g.tradeLeg(probe,b));
   const d=D.units[type],b=docks.find(b=>!b.queue.length);if(profitable&&b&&d.cost.every((v,i)=>p.stock[i]-v>=(p.aiReserve?.[i]||0)))g.queue(b.id,type);
  }
 }
 if(maritime&&(ctx.enemy.some(e=>g.def(e)?.naval)||carrier&&g.time>220)){
  const id=p.faction+'_dock';if(ensure(id)){const b=ready.find(b=>b.type===id&&!b.queue.length),fleet=own.filter(e=>g.def(e)?.naval&&!g.def(e).transport),enemyAir=ctx.knownEnemies.some(e=>g.def(e)?.air);
   // Size the paid fleet to observed opposition; aircraft call for escorts, not more cannons.
   const contacts=ctx.knownEnemies.filter(e=>g.def(e)?.naval&&!g.def(e).transport),adapt=ctx.config.domainMicro,limit=Math.min(8,2+Math.floor((ctx.config.grade-5)*1.2));
   const warships=adapt?Math.min(limit,Math.max(2,contacts.length+1)):2;
   const escorts=adapt?Math.min(4,Math.max(enemyAir?2:1,Math.ceil(ctx.knownEnemies.filter(e=>g.def(e)?.air).length/2))):enemyAir?2:g.time>330?1:0;
   const wanted=[['scout_boat',!ctx.targets.length?1:0],['escort_ship',escorts],['warship',warships],['siege_ship',g.time>360?(adapt&&ctx.targets.length>2?2:1):0]];
   for(const [suffix,count]of wanted){const u=D.units[p.faction+'_'+suffix];if(fleet.filter(e=>e.type===u.id).length>=count||pending(u.id))continue;let allowed=true;for(const req of u.requires)if(!done(req)){ensure(req);allowed=false;break;}if(allowed&&b&&canBuy(u))g.queue(b.id,u.id);break;}
  }
 }
 // Island survey: while fewer than two Ore deposits are known across the water, an idle transport or scout boat sails to
 // the nearest explored water beside unexplored map, so expansion has somewhere to go. Round 19 Elders, Primates and
 // Myth knew no deposit off their home islands at minute 7, mined them out and left most workers idle for the game.
 if(maritime&&g.time>=(s.surveyAt||0)&&g.time>150){s.surveyAt=g.time+8;
  const offOre=Object.values(p.knowledge||{}).filter(n=>n.kind==='resource'&&n.resource===0&&n.amount>180&&dist(n,p.home)>20).sort((a,b)=>dist(a,p.home)-dist(b,p.home)).slice(0,6),overseas=probe?offOre.filter(n=>!g.knownRoute(probe,g.approach(probe,n,2))).length:offOre.length;
  if(overseas<2){const ships=own.filter(e=>g.def(e)?.naval&&(g.def(e).transport||g.def(e).navalRole==='scout')&&!e.embarkedBy&&!(g.transportLoad?.(e)?.length)&&!(target&&e===carrier)&&e.id!==s.sortie?.carrier&&e.id!==s.expansion?.carrier);
   const ship=ships.find(e=>e.aiSurvey&&e.order?.kind==='move'&&dist(e,e.order)>3)?null:ships.find(e=>!e.order||e.order.kind==='stop'||e.aiSurvey);
   if(ship){let best=null;const n=g.n;for(let y=Math.max(2,Math.floor(ship.y)-80);y<Math.min(n-2,ship.y+80);y+=4)for(let x=Math.max(2,Math.floor(ship.x)-80);x<Math.min(n-2,ship.x+80);x+=4){const i=y*n+x;if(!p.explored[i]||!g.map[i].water)continue;let gain=0;for(let dy=-8;dy<=8;dy+=4)for(let dx=-8;dx<=8;dx+=4){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<n&&Y<n&&!p.explored[Y*n+X])gain++;}if(!gain||unsafe({x,y}))continue;const score=gain*4-dist({x,y},ship)*.15;if(!best||score>best.score)best={x:x+.5,y:y+.5,score};}
    if(best){const route=g.path(ship,best,true);if(dist(route.at(-1)||ship,best)<3){ship.aiSurvey=true;g.order([ship.id],{kind:'move',x:best.x,y:best.y});g.recordMatchEvent?.('islandSurvey',{owner:p.id,ship:ship.id,x:best.x,y:best.y,overseas});}}}}}
 const navalEscort=carriers.find(t=>g.def(t).naval);
 for(const ship of own.filter(e=>g.def(e)?.naval&&g.def(e).damage>0)){if(ctx.config.domainMicro&&ship.windup||ship.aiDomainTargetUntil>g.time)continue;if(ship.stuck>2||ship.order?.kind==='move'&&g.blocked(ship.order.x,ship.order.y,'water',p.id))g.order([ship.id],{kind:'stop'});const target=ctx.enemy.filter(e=>g.canTarget(ship,e)&&dist(e,ship)<g.range(ship)+(e.size||0)+3).sort((a,b)=>dist(a,ship)-dist(b,ship))[0];if(target&&ship.order?.target!==target.id)g.order([ship.id],{kind:'attack',target:target.id});else if(!target&&domainCombat?.bombard(g,p,ship,ctx))continue;else if(!target&&g.def(ship).navalRole==='scout'&&!ship.order){const q=seaGoal(ship);if(q)g.order([ship.id],{kind:'move',x:q.x,y:q.y});}else if(!target&&navalEscort&&g.def(ship).navalRole!=='scout'&&(!ship.order||dist(ship,navalEscort)>9)){const q=g.coastApproach(ship,navalEscort);if(q)g.order([ship.id],{kind:'move',x:q.x,y:q.y});}else if(!target&&!navalEscort&&!ship.order){const t=ctx.targets.find(t=>waterBeside(t));if(t){const q=waterBeside(t);g.order([ship.id],{kind:'move',...q});}}}
}
root.FractureAILogistics={step,fortify,doomsday};if(typeof module!=='undefined')module.exports=root.FractureAILogistics;
})(globalThis);
