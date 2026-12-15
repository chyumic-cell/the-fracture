'use strict';
// Forward air bases and backup forts.
// - Forward air bases: aircraft refuel only at their own air buildings, so a far enemy (or a far unexplored
//   region) is out of reach from home. A worker walks as far as the ground allows toward the goal and builds an air
//   building there with a tower beside it; the next one goes further on once it stands.
// - Backup forts (maps of 300+ tiles): instead of keeping everything in one town, the AI finds an area that is easy
//   to hold, a plateau or pocket whose edge is cliff or water except for a few ramps or gaps, builds a second
//   headquarters inside and fortifies each entrance (wall with gate, tower, mines).
// Only the player's own map knowledge is used.
(function(root){
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function D(){return root.FD||(typeof require!=='undefined'?require('./data.js'):null);}
const snap=q=>({x:Math.floor(q.x)+.5,y:Math.floor(q.y)+.5});
function known(g,p,q){const x=Math.floor(q.x),y=Math.floor(q.y);return x>1&&y>1&&x<g.n-2&&y<g.n-2&&!!p.explored[y*g.n+x];}
function land(g,p,x,y){if(x<0||y<0||x>=g.n||y>=g.n)return false;const i=y*g.n+x;if(!p.explored[i])return false;const t=p.knownTiles[i];return!(t&128)&&!g.rockTerrain(t&127);}
function height(p,g,x,y){return p.knownTiles[y*g.n+x]&127;}
function freeWorker(g,p,ctx){return (ctx.workers||[]).filter(u=>!u.embarkedBy&&!u.aiLogistics&&!['build','repair'].includes(u.order?.kind)&&!(u.aiScoutUntil>g.time)&&!u.carry).sort((a,b)=>dist(a,p.home)-dist(b,p.home))[0];}
function place(g,p,type,near,radius=4){const c=snap(near);let best=null;for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){const q={x:c.x+dx,y:c.y+dy};if(!known(g,p,q)||g.placement(type,p.id,q.x,q.y))continue;if(!best||dist(q,c)<dist(best,c))best=q;}return best;}
function reachable(g,u,q){const goal=g.approach(u,{...q,size:1},1.5);return dist(g.path(u,goal).at(-1)||u,goal)<2;}

// Where the flyers need to go: a known enemy building, otherwise the largest unexplored direction (map centre first).
function airGoal(g,p,ctx){const enemy=Object.values(p.knowledge||{}).filter(e=>e.kind==='building'&&g.hostile(p.id,e.owner)&&g.players[e.owner]?.defeatedAt==null).sort((a,b)=>dist(a,p.home)-dist(b,p.home))[0];
 if(enemy)return {x:enemy.x,y:enemy.y,enemy:true};const c={x:g.n/2,y:g.n/2};return dist(c,p.home)>40?c:null;}

function forwardAirBase(g,p,ctx,s){
 const F=D(),f=F.factions[p.faction],air=f.buildings.find(b=>b.kind==='air');if(!air||g.n<300||g.time<480||g.time<(s.airBaseAt||0))return;s.airBaseAt=g.time+30;
 if(g.missing(p.id,air).length||!g.affordable(p.id,air.cost)||p.stock[0]<air.cost[0]+250)return;
 const fields=g.entitiesByKind('building').filter(b=>b.owner===p.id&&b.hp>0&&(g.def(b).kind==='air'||g.def(b).airService));if(!fields.length)return;// the first air building is the home economy's job
 if(fields.some(b=>b.progress<1))return;// one at a time
 const goal=airGoal(g,p,ctx);if(!goal)return;const nearest=fields.reduce((m,b)=>dist(b,goal)<dist(m,goal)?b:m,fields[0]);
 // Close enough already: aircraft can reach it and come back.
 if(dist(nearest,goal)<55)return;
 const u=freeWorker(g,p,ctx);if(!u)return;
 // Candidate sites: known land, 30-50 tiles beyond the nearest air building toward the goal, closer to the goal.
 const cands=[];for(let y=4;y<g.n-4;y+=6)for(let x=4;x<g.n-4;x+=6){const q={x:x+.5,y:y+.5},d=dist(q,nearest);if(d<28||d>55||dist(q,goal)>=dist(nearest,goal)-15||!land(g,p,x,y))continue;cands.push(q);}
 cands.sort((a,b)=>dist(a,goal)-dist(b,goal));
 for(const q of cands.slice(0,10)){if(!reachable(g,u,q))continue;const site=place(g,p,air.id,q,3);if(!site)continue;
  const r=g.build(air.id,p.id,site.x,site.y,[u.id]);if(r.ok){s.airBases=(s.airBases||0)+1;const plans=p.aiLogistics.defensePlans||(p.aiLogistics.defensePlans=[]);plans.push({...site,kind:'airbase',cells:[],gates:[],gateCells:[],towers:[{x:site.x+3,y:site.y}],mines:[]});
   g.recordMatchEvent?.('forwardAirBase',{owner:p.id,x:site.x,y:site.y,goal:{x:Math.round(goal.x),y:Math.round(goal.y)},count:s.airBases});p.plan='Building a forward air base to extend aircraft range';return;}}
}

// Flood one height level from a seed over known land; returns the region and its entrance cells (walkable steps out).
function pocket(g,p,seed,limit){const n=g.n,h=height(p,g,seed.x,seed.y),seen=new Uint8Array(n*n),cells=[],exits=[];const key=(x,y)=>y*n+x;const q=[[seed.x,seed.y]];seen[key(seed.x,seed.y)]=1;
 while(q.length){const [x,y]=q.pop();cells.push({x,y});if(cells.length>limit)return null;
  for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=n||yy>=n)continue;const k=key(xx,yy);if(seen[k])continue;
   if(!p.explored[k])return null;// unknown edge: cannot judge the pocket
   if(!land(g,p,xx,yy))continue;const hh=height(p,g,xx,yy);
   if(hh===h){seen[k]=1;q.push([xx,yy]);}else if(Math.abs(hh-h)<2){seen[k]=2;exits.push({x,y});}}}
 return {cells,exits,h};}
function clusters(points){const out=[];for(const q of points){const c=out.find(c=>c.some(v=>Math.abs(v.x-q.x)<=1&&Math.abs(v.y-q.y)<=1));if(c)c.push(q);else out.push([q]);}
 // merge touching clusters
 for(let i=0;i<out.length;i++)for(let j=out.length-1;j>i;j--)if(out[j].some(q=>out[i].some(v=>Math.abs(v.x-q.x)<=1&&Math.abs(v.y-q.y)<=1))){out[i].push(...out[j]);out.splice(j,1);}
 return out;}

function backupFort(g,p,ctx,s){
 const F=D(),f=F.factions[p.faction],hq=f.buildings.find(b=>b.kind==='hq');if(!hq||g.n<300||g.time<900||g.time<(s.fortAt||0))return;s.fortAt=g.time+60;
 const hqs=g.entitiesByKind('building').filter(b=>b.owner===p.id&&b.hp>0&&g.def(b).kind==='hq');if(hqs.some(b=>b.progress<1)||hqs.length>=1+Math.min(2,Math.floor((g.time-600)/900)))return;
 if(!g.affordable(p.id,hq.cost)||p.stock[0]<hq.cost[0]+500)return;
 const soldiers=(ctx.military||[]).filter(u=>!g.def(u).worker).length;if(soldiers<10)return;
 const u=freeWorker(g,p,ctx);if(!u)return;
 // Score pockets: few entrances, room for a town, near enough to support, deposits inside welcome.
 let best=null;const deposits=Object.values(p.knowledge||{}).filter(e=>e.kind==='resource'&&e.amount>0);
 for(let y=6;y<g.n-6;y+=9)for(let x=6;x<g.n-6;x+=9){const seed={x,y},d=dist({x:x+.5,y:y+.5},p.home);if(d<22||d>80||!land(g,p,x,y))continue;if(hqs.some(b=>dist(b,{x,y})<25))continue;
  const r=pocket(g,p,seed,1400);if(!r||r.cells.length<140)continue;const gates=clusters(r.exits);if(!gates.length||gates.length>5||gates.some(c=>c.length>9))continue;
  const cx=r.cells.reduce((n,c)=>n+c.x,0)/r.cells.length,cy=r.cells.reduce((n,c)=>n+c.y,0)/r.cells.length,rich=deposits.filter(e=>r.cells.some(c=>Math.abs(c.x+.5-e.x)<1&&Math.abs(c.y+.5-e.y)<1)).length;
  const score=gates.length*10+gates.reduce((n,c)=>n+c.length,0)-rich*6+d*.15-Math.min(400,r.cells.length)/40;
  if(!best||score<best.score)best={score,center:{x:cx+.5,y:cy+.5},gates,cells:r.cells,rich};}
 if(!best)return;
 const site=place(g,p,hq.id,best.center,6);if(!site||!reachable(g,u,site))return;
 const r=g.build(hq.id,p.id,site.x,site.y,[u.id]);if(!r.ok)return;
 // Each entrance becomes a choke: wall on the entrance cells (a gate in the middle when there are three or more),
 // a tower just inside, mines just outside.
 const plans=p.aiLogistics.defensePlans||(p.aiLogistics.defensePlans=[]);
 for(const c of best.gates){const cells=c.map(q=>({x:q.x+.5,y:q.y+.5})),mid=cells[Math.floor(cells.length/2)],inward={x:site.x-mid.x,y:site.y-mid.y},L=Math.hypot(inward.x,inward.y)||1;
  const ordered=cells.slice().sort((a,b)=>dist(a,cells[0])-dist(b,cells[0])),m=ordered[Math.floor(ordered.length/2)],gateCells=ordered.length>=3?ordered.slice(Math.floor(ordered.length/2)-1,Math.floor(ordered.length/2)+2):[];
  plans.unshift({...m,kind:'choke',fort:true,started:true,gates:gateCells.length?[m]:[],gateCells,cells:ordered,towers:[{x:m.x+inward.x/L*3,y:m.y+inward.y/L*3}],mines:[-1,1].map(k=>({x:Math.floor(m.x-inward.x/L*3-inward.y/L*k)+.5,y:Math.floor(m.y-inward.y/L*3+inward.x/L*k)+.5}))});}
 s.forts=(s.forts||0)+1;g.recordMatchEvent?.('backupFort',{owner:p.id,x:site.x,y:site.y,entrances:best.gates.length,area:best.cells.length,deposits:best.rich});p.plan='Building a fortified second base in easily held ground';
}

// Forward attack base: when the enemy town is far away by ground, two workers go ahead (with the army
// nearby when possible) and build an infantry building about 30 tiles short of the target, out of sight of
// its known buildings, with two towers and mines. New units are then trained there instead of marching across
// the whole map, and attacks gather from there. Rebuilt after five minutes if lost.
function forwardAttackBase(g,p,ctx,s){
 const F=D(),f=F.factions[p.faction],inf=(()=>{const all=f.buildings.filter(b=>b.kind==='inf').sort((a,b)=>a.cost[0]-b.cost[0]);return all.find(b=>f.units.some(u=>u.building===b.id&&u.damage>0&&!u.worker&&u.role!=='scout'&&!(u.requires||[]).length))||all[0];})();if(!inf||g.n<300||g.time<900||g.time<(s.forwardAt||0))return;s.forwardAt=g.time+45;
 const enemy=Object.values(p.knowledge||{}).filter(e=>e.kind==='building'&&g.hostile(p.id,e.owner)&&g.players[e.owner]?.defeatedAt==null&&['hq','inf','armor','air','elite'].includes(F.buildings[e.type]?.kind)).sort((a,b)=>dist(a,p.home)-dist(b,p.home))[0];if(!enemy||dist(enemy,p.home)<75)return;
 const mine=g.entitiesByKind('building').filter(b=>b.owner===p.id&&b.hp>0);
 if(mine.some(b=>b.aiForward&&dist(b,enemy)<55))return;// already have one in reach
 if(s.forwardLostAt&&g.time-s.forwardLostAt<300)return;
 const tower=f.buildings.find(b=>b.kind==='defense'),need=inf.cost.map((v,i)=>v+(tower?tower.cost[i]*2:0)+(i===0?300:0));if(!need.every((v,i)=>p.stock[i]>=v)||g.missing(p.id,inf).length)return;
 if((ctx.military||[]).filter(u=>!g.def(u).worker).length<12)return;
 const builders=(ctx.workers||[]).filter(u=>!u.embarkedBy&&!u.aiLogistics&&!['build','repair'].includes(u.order?.kind)&&!u.carry).sort((a,b)=>dist(a,p.home)-dist(b,p.home)).slice(0,2);if(builders.length<2)return;
 const goal=g.approach(builders[0],{...enemy,size:1},2),route=g.path(builders[0],goal);if(dist(route.at(-1)||builders[0],goal)>4)return;// no ground route: the air and sea logistics handle it
 const hostiles=Object.values(p.knowledge||{}).filter(e=>e.kind==='building'&&g.hostile(p.id,e.owner));let site=null;
 for(let i=route.length-1;i>=0;i--){const q=route[i];if(dist(q,enemy)<28||hostiles.some(e=>dist(e,q)<22))continue;if(dist(q,p.home)<40)break;site=place(g,p,inf.id,q,4);if(site)break;}
 if(!site)return;const r=g.build(inf.id,p.id,site.x,site.y,builders.map(u=>u.id));if(!r.ok)return;
 const b=g.entities.find(e=>e.owner===p.id&&e.type===inf.id&&dist(e,site)<1.5);if(b)b.aiForward=true;
 const toward=Math.atan2(enemy.y-site.y,enemy.x-site.x),side=toward+Math.PI/2,plans=p.aiLogistics.defensePlans||(p.aiLogistics.defensePlans=[]);
 plans.push({...site,kind:'forward',cells:[],gates:[],gateCells:[],towers:[-1,1].map(k=>snap({x:site.x+Math.cos(toward)*3+Math.cos(side)*3*k,y:site.y+Math.sin(toward)*3+Math.sin(side)*3*k})),mines:[-1,0,1].map(k=>snap({x:site.x+Math.cos(toward)*7+Math.cos(side)*2*k,y:site.y+Math.sin(toward)*7+Math.sin(side)*2*k}))});
 // Escort: soldiers idling at home walk out to the site.
 const escort=(ctx.military||[]).filter(u=>!g.def(u).air&&!g.def(u).worker&&!u.embarkedBy&&(!u.order||u.order.kind==='hold'||u.order.kind==='stop')&&dist(u,p.home)<25).slice(0,8).map(u=>u.id);if(escort.length)g.order(escort,{kind:'attackMove',x:site.x,y:site.y});
 s.forwardBases=(s.forwardBases||0)+1;s.forwardSite={x:site.x,y:site.y};g.recordMatchEvent?.('forwardAttackBase',{owner:p.id,x:site.x,y:site.y,target:{x:Math.round(enemy.x),y:Math.round(enemy.y)},escort:escort.length,count:s.forwardBases});p.plan='Building a forward attack base near the enemy';
}
function forwardLost(g,p,s){if(!s.forwardSite)return;if(!g.entitiesByKind('building').some(b=>b.owner===p.id&&b.hp>0&&b.aiForward)){s.forwardLostAt=g.time;s.forwardSite=null;const plans=p.aiLogistics.defensePlans||[];for(let i=plans.length-1;i>=0;i--)if(plans[i].kind==='forward')plans.splice(i,1);}}

// Search outposts: no rival base found by the deadline (5 minutes plus 1.2 s per map tile: 9 minutes on 200 tiles,
// 19 on 700) and the hunt goes on, but the army also stakes out ground. A second town (headquarters plus an infantry
// building) goes up as far toward the map centre as the known ground reaches; the idle army moves there. Each later
// one (three minutes apart) heads for the nearest unvisited corner, then the middle of each side, until any rival base
// is found. Rivals who cannot find each other do the same, so they meet over the centre and corners.
function searchOutposts(g,p,ctx,s){
 const F=D(),f=F.factions[p.faction],hq=f.buildings.find(b=>b.kind==='hq'),inf=(()=>{const all=f.buildings.filter(b=>b.kind==='inf').sort((a,b)=>a.cost[0]-b.cost[0]);return all.find(b=>f.units.some(u=>u.building===b.id&&u.damage>0&&!u.worker&&u.role!=='scout'&&!(u.requires||[]).length))||all[0];})();
 if(!hq||g.n<150||g.time<300+g.n*1.2||g.time<(s.outpostAt||0))return;s.outpostAt=g.time+20;
 const kinds=['hq','inf','armor','counter','air','elite','house','research'];
 if(Object.values(p.knowledge||{}).some(e=>e.kind==='building'&&e.owner!=null&&e.owner>=0&&e.owner!==p.id&&g.hostile(p.id,e.owner)&&g.players[e.owner]?.defeatedAt==null&&kinds.includes(F.buildings[e.type]?.kind)))return;
 const mine=g.entitiesByKind('building').filter(b=>b.owner===p.id&&b.hp>0),posts=mine.filter(b=>b.aiOutpost);
 // An outpost town gets its infantry building once the headquarters stands, and the idle army comes over.
 for(const b of posts.filter(b=>g.def(b).kind==='hq'&&b.progress>=1)){if(inf&&!mine.some(x=>g.def(x).kind==='inf'&&dist(x,b)<12)&&!g.missing(p.id,inf).length&&inf.cost.every((v,i)=>p.stock[i]>=v+(i===0?60:0))){const u=(ctx.workers?.length?ctx.workers:(ctx.economicUnits||[])).filter(w=>!w.embarkedBy&&!w.aiLogistics&&!['build','repair'].includes(w.order?.kind)&&!w.carry).sort((a,c)=>dist(a,b)-dist(c,b))[0],q=u&&place(g,p,inf.id,{x:b.x+3,y:b.y+3},5);if(q&&g.build(inf.id,p.id,q.x,q.y,[u.id]).ok){const nb=g.entities.find(e=>e.owner===p.id&&e.type===inf.id&&dist(e,q)<1.5);if(nb)nb.aiOutpost=true;}}
  if(!b.aiRallied){b.aiRallied=true;const idle=(ctx.military||[]).filter(u=>!g.def(u).air&&!g.def(u).naval&&!g.def(u).worker&&!u.embarkedBy&&!u.aiLogistics&&!(u.aiScoutUntil>g.time)&&!p.defenseIds?.includes(u.id)&&(!u.order||['hold','stop','idle'].includes(u.order.kind))).map(u=>u.id);if(idle.length)g.order(idle,{kind:'attackMove',x:b.x+2,y:b.y+2});}}
 if(posts.some(b=>b.progress<1)||s.outpostDone&&g.time-s.outpostDone<180)return;
 const n=g.n,m=8,c=(n-1)/2,done=s.outpostGoals||(s.outpostGoals={}),from=posts.at(-1)||p.home;
 const corners=[{x:m,y:m},{x:n-m,y:m},{x:m,y:n-m},{x:n-m,y:n-m}].sort((a,b)=>dist(a,from)-dist(b,from)),sides=[{x:c,y:m},{x:c,y:n-m},{x:m,y:c},{x:n-m,y:c}].sort((a,b)=>dist(a,from)-dist(b,from));
 const goal=[{x:c,y:c},...corners,...sides].find(q=>done[Math.round(q.x)+':'+Math.round(q.y)]!==true&&dist(q,p.home)>n*.18&&!mine.some(b=>g.def(b).kind==='hq'&&dist(b,q)<n*.18));if(!goal)return;
 const key=Math.round(goal.x)+':'+Math.round(goal.y),spare=hq.cost.map((v,i)=>v+(inf?inf.cost[i]:0)+(i===0?150:0));if(!spare.every((v,i)=>p.stock[i]>=v))return;
 if((ctx.military||[]).filter(u=>!g.def(u).worker).length<6)return;
 const builders=(ctx.workers?.length?ctx.workers:(ctx.economicUnits||[])).filter(u=>!u.embarkedBy&&!u.aiLogistics&&!['build','repair'].includes(u.order?.kind)&&!u.carry&&!(u.aiScoutUntil>g.time)).sort((a,b)=>dist(a,from)-dist(b,from)).slice(0,2);if(!builders.length)return;
 const target=g.approach(builders[0],{...goal,size:1},2),route=g.path(builders[0],target);let site=null;
 for(let i=route.length-1;i>=0&&!site;i--){const q=route[i];if(!known(g,p,q))continue;if(dist(q,p.home)<n*.15||mine.some(b=>g.def(b).kind==='hq'&&dist(b,q)<n*.15))break;site=place(g,p,hq.id,q,5);}
 if(!site||!reachable(g,builders[0],site)){const k=(done[key]||0)+1;done[key]=k>=3?true:k;return;}// three failed tries: next goal
 const r=g.build(hq.id,p.id,site.x,site.y,builders.map(u=>u.id));if(!r.ok)return;
 const b=g.entities.find(e=>e.owner===p.id&&e.type===hq.id&&dist(e,site)<1.5&&e.progress<1);if(b)b.aiOutpost=true;
 done[key]=true;s.outposts=(s.outposts||0)+1;s.outpostDone=g.time;
 const escort=(ctx.military||[]).filter(u=>!g.def(u).air&&!g.def(u).naval&&!g.def(u).worker&&!u.embarkedBy&&!u.aiLogistics&&!(u.aiScoutUntil>g.time)&&(!u.order||['hold','stop','idle'].includes(u.order.kind))).slice(0,8).map(u=>u.id);if(escort.length)g.order(escort,{kind:'attackMove',x:site.x,y:site.y});
 g.recordMatchEvent?.('searchOutpost',{owner:p.id,x:Math.round(site.x),y:Math.round(site.y),goal:key,count:s.outposts});p.plan='No rival found yet: building an outpost town toward '+(s.outposts===1?'the map centre':'unexplored ground');
}
function step(g,p,ctx){if(!p.aiLogistics)return;const s=p.aiLogistics;forwardLost(g,p,s);searchOutposts(g,p,ctx,s);forwardAttackBase(g,p,ctx,s);forwardAirBase(g,p,ctx,s);backupFort(g,p,ctx,s);}
root.FractureAIBases={step,pocket,clusters};if(typeof module!=='undefined')module.exports=root.FractureAIBases;
})(globalThis);
