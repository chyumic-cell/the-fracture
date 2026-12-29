'use strict';
(function(root){
const D=root.FD||(typeof require!=='undefined'?require('./data.js'):null),C=root.FractureCombat||(typeof require!=='undefined'?require('./combat.js'):null),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const teams=root.FractureAITeams||(typeof require!=='undefined'?require('./ai-teams.js'):null);
const config=(g,p)=>(root.FractureAI||(typeof require!=='undefined'?require('./ai.js'):null)).configuration(g,p);
const def=e=>e.kind==='unit'?D.units[e.type]:D.buildings[e.type];
function expectedHit(g,u,t){const d=def(u),td=def(t),weapons=g.researchLevels(u.owner,'weapons',d),damage=d.damage*(1+weapons*.12)*(u.focusUntil>g.time?1.18:1)*C.multiplier(d,td,t.kind==='building')*(g.height(u.x,u.y)>g.height(t.x,t.y)?1.1:1);return Math.max(1,damage-(td.armor||0)-g.researchLevels(t.owner,'armor',td)*2-(g.branchUpgrade(t.owner,td,'protection')?2:0)-(t.bracedUntil>g.time?5:0));}
// Walls are not the objective: while a unit can still walk to its goal (the operation target, or where its attack-move
// leads), enemy wall in reach is ignored, so a breach wide enough to pass is used at once and the army hits what stands
// behind it. A wall is attacked when it truly closes the way, or when there is no goal left (the enemy is beaten).
// Cached 4 s per unit.
function wallOpen(g,p,u){if(u.order?.kind==='attackMove'&&Number.isFinite(u.order.x))u.aiMoveGoal={x:u.order.x,y:u.order.y};else if(u.order&&u.order.kind!=='attack')u.aiMoveGoal=null;// an attack order on a wall keeps the goal it interrupted
 const op=p.operation,inOp=op&&op.ids?.includes(u.id)&&op.target,goal=inOp?op.target:u.aiMoveGoal;if(!goal)return false;
 const c=u.aiWallOpen;if(c&&c.until>g.time&&Math.abs(c.x-goal.x)<1&&Math.abs(c.y-goal.y)<1)return c.ok;
 const t=inOp?g.entity(op.target.id):null,q=g.approach(u,t||{...goal,size:2.5},1),route=g.path(u,q),end=route.at(-1)||u,ok=dist(end,q)<2.5&&detourOk(u,route,q);u.aiWallOpen={until:g.time+4,x:goal.x,y:goal.y,ok};return ok;}
// A gap is worth using only when the way through it is at most 12 tiles (about one side of a fort) longer than the
// straight line: an opening on the far side of the fort means breaking a new hole here, a second point of attack.
function detourOk(from,route,goal){let len=0,last=from;for(const q of route){len+=dist(last,q);last=q;}return len<=dist(from,goal)+12;}
function detachedIds(p){return new Set([...(p.aiRaid?.ids||[]),...(p.aiRaidExtra?.ids||[]),...(p.aiSecondary?.ids||[])]);}
function exploitBreach(g,p,ctx){
 const op=p.operation;if(!op||op.phase!=='advance'||g.time<(op.breachReviewAt||0))return;op.breachReviewAt=g.time+5;
 const force=op.ids.map(id=>g.entity(id)).filter(u=>u&&u.hp>0&&!u.embarkedBy&&!u.aiLogistics&&!def(u).air&&!def(u).naval);
 if(!force.length||!ctx.enemy.some(e=>def(e)?.kind==='wall'&&force.some(u=>dist(u,e)<12)))return;
 const old=g.entity(op.target.id),wallTarget=D.buildings[op.target.type]?.kind==='wall'||old&&def(old).kind==='wall';
 const candidates=(wallTarget?ctx.targets:[op.target,...ctx.targets]).filter(t=>t.type&&D.buildings[t.type]?.kind!=='wall');
 for(const target of candidates.slice(0,4)){
  const probe=force[0],goal=g.approach(probe,target,1),route=g.path(probe,goal);
  if(dist(route.at(-1)||probe,goal)>2.5||!detourOk(probe,route,goal))continue;
  if(wallTarget){op.target={id:target.id,type:target.type,kind:target.kind,x:target.x,y:target.y};op.changed=g.time;op.flank=[];}
  for(const u of force){u.aiBypassWallsUntil=g.time+7;const current=g.entity(u.order?.target);if((wallTarget||current&&def(current)?.kind==='wall')&&!u.windup)g.order([u.id],{kind:'attackMove',x:target.x,y:target.y,formation:'column'});}
  p.plan='Exploiting an open breach to attack the position behind the walls';return;
 }
 // A new obstruction removes the bypass on the next review; normal breaching resumes.
 for(const u of force)u.aiBypassWallsUntil=0;
}
function center(us,fallback){return us.length?{x:us.reduce((n,u)=>n+u.x,0)/us.length,y:us.reduce((n,u)=>n+u.y,0)/us.length}:fallback;}
// Ground counts: a unit standing a level or more above the opponents' average gets a fifth more weight, one below them a tenth
// less (round 19: Symbiote defenders with twice the numbers attacked Dragons uphill in six groups and traded 0.16-0.32).
function power(g,units,opponents=[]){const oh=opponents.length&&g.height?opponents.reduce((n,e)=>n+g.height(e.x,e.y),0)/opponents.length:null;return units.reduce((n,u)=>{const lift=oh==null?1:(h=>h>=oh+1?1.2:h<=oh-1?.9:1)(g.height(u.x,u.y));const d=def(u);if(!d||u.hp<=0)return n;const damage=d.kind==='defense'?23:d.damage||0;if(!damage)return n+(d.heal||0)*6;const compatible=opponents.length?opponents.filter(e=>{const td=def(e);return(!td.air||d.aa||d.kind==='defense')&&(!d.airOnly||td.air);}):[];if(opponents.length&&!compatible.length)return n;let match=1;if(compatible.length)match=compatible.reduce((n,e)=>n+C.multiplier(d,def(e),e.kind==='building'),0)/compatible.length;return n+lift*Math.sqrt(u.maxHp||d.hp)*(u.hp/(u.maxHp||d.hp))*damage/(d.cooldown||(d.kind==='defense'?1.5:1.25))*match*(d.splash?1.15:1)*Math.sqrt(d.brood||1);},0);}
function order(g,u,o,delay=1.8){if(u.windup&&!u.windup.fired&&(['move','hold'].includes(o.kind)||o.kind==='attack'&&o.target!==u.windup.target))return false;const old=u.order;if(old?.kind===o.kind&&(o.kind==='attack'?old.target===o.target:o.x===undefined||Math.hypot((old.x??0)-o.x,(old.y??0)-o.y)<1.2))return false;if(g.time<(u.aiOrderAt||0)&&o.kind!=='attack')return false;g.order([u.id],o);u.aiOrderAt=g.time+delay;return true;}
function safePoint(g,p,u,desired,enemies){let best=null,score=Infinity;const a=Math.atan2(desired.y-u.y,desired.x-u.x),r=Math.min(5,Math.max(1.2,dist(u,desired)));for(const offset of [0,.5,-.5,1,-1,1.6,-1.6]){const q={x:clamp(u.x+Math.cos(a+offset)*r,1,g.n-1),y:clamp(u.y+Math.sin(a+offset)*r,1,g.n-1)},i=Math.floor(q.y)*g.n+Math.floor(q.x);if(!p.explored[i]||g.blocked(q.x,q.y,!!def(u).air,p.id))continue;const danger=enemies.reduce((n,e)=>{const d=def(e);return n+((d.damage||d.kind==='defense')&&(!def(u).air||d.aa||d.kind==='defense')?Math.max(0,(d.range||(d.kind==='defense'?8:0))+1-dist(e,q))*5:0);},0),value=dist(q,desired)+danger;if(value<score){score=value;best=q;}}return best;}
function fallbackPoint(g,p,us){const c=center(us,p.home),support=g.entities.filter(e=>e.owner===p.id&&e.hp>0&&(e.kind==='building'&&e.progress>=1&&['hq','defense'].includes(def(e).kind)||e.kind==='unit'&&def(e).heal)).sort((a,b)=>dist(c,a)-dist(c,b))[0];return{x:clamp((support||p.home).x+3,1,g.n-1),y:clamp((support||p.home).y+3,1,g.n-1)};}
function flankPoint(g,p,op,us,enemies){const c=center(us,p.home),a=Math.atan2(op.target.y-c.y,op.target.x-c.x),probe=us.find(u=>!def(u).air)||us[0];let best=null,score=Infinity;for(const side of [-1,1])for(const radius of [5,7]){const q={x:op.target.x-Math.cos(a)*2+Math.sin(a)*radius*side,y:op.target.y-Math.sin(a)*2-Math.cos(a)*radius*side};if(!g.known(p.id,q)||g.blocked(q.x,q.y,!!def(probe).air,p.id))continue;const route=g.path(probe,q);if(!route.length||dist(route.at(-1),q)>2)continue;const risk=enemies.filter(e=>dist(e,q)<7).reduce((n,e)=>n+(def(e).kind==='defense'?30:def(e).damage||0),0),value=route.length+risk*.3;if(value<score){score=value;best=q;}}return best;}
// Use artillery's real range advantage; escorts should not charge a fortified
// target while a protected battery can dismantle it from outside its reach.
function siegeScreen(g,p,op,us,cfig,enemies){
 if(!cfig.battleAssessment||op.phase!=='advance'||!g.visible(p.id,op.target))return false;
 const target=g.entity(op.target.id),td=target&&def(target);if(!target||target.kind!=='building'||!td?.damage)return false;
 const battery=us.filter(u=>def(u).role==='siege'&&!def(u).air&&g.range(u)>g.range(target)+1),escorts=us.filter(u=>!battery.includes(u)&&!(op.flank||[]).includes(u.id)&&!def(u).air);
 if(!battery.length||!escorts.length||dist(center(us,p.home),target)>24)return false;
 if(g.time<(op.screenReviewAt||0))return !!op.siegeCoverIds?.length;
 op.screenReviewAt=g.time+6;const c=center(escorts,p.home),angle=Math.atan2(c.y-target.y,c.x-target.x),radius=g.attackReach(target,escorts[0])+2;
 const q={x:target.x+Math.cos(angle)*radius,y:target.y+Math.sin(angle)*radius},probe=escorts[0];
 if(!g.known(p.id,q)||g.blocked(q.x,q.y,false,p.id)||dist(g.path(probe,q,true).at(-1)||probe,q)>2){op.siegeCoverIds=[];return false;}
 op.siegeCoverIds=escorts.map(u=>u.id);
 for(const [i,u]of escorts.entries()){const current=g.entity(u.order?.target);if(u.windup||current?.kind==='unit'&&g.canTarget(u,current))continue;const side=(i-(escorts.length-1)/2)*.9,slot={x:q.x-Math.sin(angle)*side,y:q.y+Math.cos(angle)*side};if(!g.known(p.id,slot)||g.blocked(slot.x,slot.y,false,p.id))continue;if(dist(u,slot)>3||u.order?.kind==='attack'&&current?.kind==='building')order(g,u,{kind:'attackMove',...slot,formation:'line'},3);}
 for(const u of battery)if(!u.windup&&u.order?.target!==target.id)order(g,u,{kind:'attack',target:target.id},3);
 p.plan='Screening artillery outside enemy fortification range';return true;
}
// Area damage seen on the other side (splash weapons, or buildings with blast spells such as Fireball): advance in open
// order. Round 10: 24 Wizards with 12 Fireballs killed 59 tightly packed Symbiotes for the loss of 2.
function splashThreat(g,p){const s=p.aiState||(p.aiState={});if(g.time<(s.splashAt||0))return s.splash;s.splashAt=g.time+15;const known=Object.values(s.contacts||{}).concat(Object.values(p.knowledge||{}).filter(e=>e.kind==='building'&&e.owner!=null&&g.hostile(p.id,e.owner)));
 s.splash=known.some(e=>(D.units[e.type]?.splash||0)>0||(D.buildings[e.type]?.powers||[]).some(pw=>/damage|blast|fire|meteor|storm|bombard|explo/i.test(pw.description||'')));return s.splash;}
function operationStep(g,p,enemies){const cfig=config(g,p),op=p.operation;if(!op)return false;let us=(op.ids||[]).map(id=>g.entity(id)).filter(u=>u&&!u.aiLogistics&&!u.embarkedBy&&!(u.aiWithdrawUntil>g.time));if(!us.length){const h=p.aiState||(p.aiState={});(h.attackHistory||(h.attackHistory=[])).push({time:g.time,sent:op.initial||0,survived:0,targetId:op.target?.id,x:op.target?.x,y:op.target?.y,result:'destroyed'});if(h.attackHistory.length>8)h.attackHistory.shift();p.operation=null;p.attackAt=g.time+15;return false;}const c=center(us,p.home),near=enemies.filter(e=>dist(e,c)<11&&(!def(e).worker)),health=us.reduce((n,u)=>n+u.hp/u.maxHp,0)/us.length,ratio=cfig.retreatRatio;
 if(op.phase!=='retreat'&&((cfig.adaptiveEconomy?health<.28||us.length<(op.initial||us.length)*.5&&near.length&&power(g,near,us)>power(g,us,near)*.9:health<.4||us.length<(op.initial||us.length)*.5)||near.length&&power(g,near,us)>power(g,us,near)*ratio&&dist(c,p.home)>12)){op.phase='retreat';op.changed=g.time;op.withdrawTo=fallbackPoint(g,p,us);p.plan='Withdrawing survivors behind support';g.order(us.map(u=>u.id),{kind:'move',...op.withdrawTo,formation:'column'});}
 if(op.phase==='advance'&&!near.length){const remaining=dist(c,op.target);if(op.bestDistance===undefined||remaining<op.bestDistance-2){op.bestDistance=remaining;op.lastProgress={...c};op.progressAt=g.time;}else if(g.time-op.progressAt>Math.max(60,dist(op.rally||p.home,op.target)/Math.max(.6,Math.min(...us.map(u=>def(u).speed||1)))*2+30)){if(op.target.id)(p.aiState.routePenalty||={})[op.target.id]=90;g.order(us.map(u=>u.id),{kind:'stop'});p.operation=null;p.attackAt=g.time+8;return false;}}
 if(op.phase==='retreat'){if(dist(c,op.withdrawTo||p.home)<5||g.time-op.changed>40){g.order(us.map(u=>u.id),{kind:'hold'});
  // Learn from the failed attack
  if(cfig.grade>=5){const h=p.aiState||{};h.attackHistory||(h.attackHistory=[]);
   h.attackHistory.push({time:g.time,sent:op.initial,survived:us.length,targetId:op.target?.id,x:op.target?.x,y:op.target?.y,result:'retreat'});
   if(h.attackHistory.length>8)h.attackHistory.shift();
   const recent=h.attackHistory.filter(a=>g.time-a.time<300);
   const failures=recent.filter(a=>a.result==='retreat').length;
   p.attackAt=failures>=2?g.time+cfig.regroupDelay*(1+failures*.15):g.time+cfig.regroupDelay;}
  else p.attackAt=g.time+cfig.regroupDelay;
  if(cfig.relentlessPressure){const fresh=us.filter(u=>u.hp>u.maxHp*.7),known=enemies.filter(e=>def(e).damage>0&&dist(e,op.target)<12);
   if(fresh.length>=cfig.minAttack&&power(g,fresh,known)>power(g,known,fresh)*1.4)p.attackAt=Math.min(p.attackAt,g.time+6);
  }
  p.operation=null;}return true;}
 if(op.phase==='assemble'){p.plan='Staging armor, ranged troops and support';if((us.filter(u=>dist(u,op.rally)<5).length>=us.length*.7||g.time-op.changed>cfig.assembleTime)&&!teams?.waiting(g,p)){op.phase='advance';op.changed=g.time;const main=us.filter(u=>!(op.flank||[]).includes(u.id));g.order(main.map(u=>u.id),{kind:'attackMove',x:op.target.x,y:op.target.y,formation:splashThreat(g,p)?'open':'line',face:Math.atan2(op.target.y-c.y,op.target.x-c.x)});if(op.flank?.length){op.side=op.side||flankPoint(g,p,op,us,enemies);if(op.side){op.flankPending=true;g.order(op.flank,{kind:'move',...op.rally,formation:'column'});}else{g.order(op.flank,{kind:'attackMove',x:op.target.x,y:op.target.y,formation:'wedge'});op.flankCommitted=true;}}p.plan=op.side?'Coordinated assault with a separate flank':'Combined-arms assault';}return true;}
 if(op.flankPending){const main=us.filter(u=>!op.flank.includes(u.id));if(dist(center(main,p.home),op.target)<14||main.some(u=>u.windup)||g.time-op.changed>40){op.flankPending=false;g.order(op.flank,{kind:'attackMove',x:op.side.x,y:op.side.y,formation:'column'});}}
 if(op.flank?.length&&!op.flankCommitted&&!op.flankPending){const wing=us.filter(u=>op.flank.includes(u.id));if(op.side&&wing.some(u=>dist(u,op.side)<3)||g.time-op.changed>25){const wc=center(wing,c),soft=enemies.filter(e=>e.kind==='unit'&&['siege','support','worker'].includes(def(e).role)).sort((a,b)=>dist(wc,a)-dist(wc,b))[0],target=soft||op.target;g.order(op.flank,{kind:'attackMove',x:target.x,y:target.y,formation:'wedge'});op.flankCommitted=true;}}
 // Record successful attacks for adaptive learning
 if(op.target.id&&g.visible(p.id,op.target)&&!enemies.some(e=>e.id===op.target.id)){if(cfig.grade>=5){const h=p.aiState||{};h.attackHistory||(h.attackHistory=[]);h.attackHistory.push({time:g.time,sent:op.initial,survived:us.length,targetId:op.target.id,result:'success'});if(h.attackHistory.length>8)h.attackHistory.shift();}}
 if(op.target.id&&g.visible(p.id,op.target)&&!enemies.some(e=>e.id===op.target.id)||g.time-Math.max(op.changed,op.progressAt||0)>Math.max(105,dist(op.rally||p.home,op.target)/Math.max(.6,Math.min(...us.map(u=>def(u).speed||1)))*2+90)){p.operation=null;p.attackAt=g.time+4;return false;}
 if(cfig.battleAssessment&&!siegeScreen(g,p,op,us,cfig,enemies))op.siegeCoverIds=[];
 // Recover stragglers without repeatedly overwriting fighting units' target orders.
 if(g.time>=(op.reorderAt||0)){op.reorderAt=g.time+7;const idle=us.filter(u=>!op.siegeCoverIds?.includes(u.id)&&!u.order&&dist(u,op.target)>4&&!(u.aiMoveUntil>g.time));if(idle.length)g.order(idle.map(u=>u.id),{kind:'attackMove',x:op.target.x,y:op.target.y,formation:'line'});}
 return true;
}
// Judge a pursuit at the firing position, using only visible opponents and
// nearby friendly support. Distant armies cannot make an isolated chase safe.
function safePursuit(g,p,ctx,u,target){
 const reach=g.attackReach(u,target),distance=dist(u,target);
 if(ctx.config.grade<7||distance<=reach+.2)return true;
 const step=Math.max(0,distance-reach+.15),q={x:u.x+(target.x-u.x)*step/distance,y:u.y+(target.y-u.y)*step/distance};
 // Do not query an enemy's fog/detector state to predict its ability to fire.
 const threatReach=e=>(def(e).range||0)+(u.size||.35)+(g.height(e.x,e.y)>g.height(u.x,u.y)?(def(e).range||0)*.08:0);
 const foes=ctx.enemy.filter(e=>(def(e).damage>0||def(e).kind==='defense')&&(!def(u).air||def(e).aa)&&(!def(e).airOnly||def(u).air)&&dist(e,q)<=threatReach(e)+2);
 if(!foes.length)return true;
 const allies=ctx.military.filter(v=>!v.returning&&!v.embarkedBy&&!(v.aiWithdrawUntil>g.time)&&dist(v,u)<7&&dist(v,q)<9);
 const towers=ctx.ready.filter(b=>def(b).kind==='defense'&&foes.some(e=>g.canTarget(b,e)&&dist(b,e)<=g.attackReach(b,e)));
 // Stay outside a tower's range when it cannot currently shoot us and local
 // force cannot overwhelm its escort. In-range shots are never suppressed.
 const entering=foes.some(e=>e.kind==='building'&&dist(u,e)>threatReach(e)&&dist(q,e)<=threatReach(e));
 if(ctx.config.localEngagement&&foes.length&&power(g,[...allies,...towers],foes)<power(g,foes,allies)*.85)return false;
 return !entering||power(g,[...allies,...towers],foes)>=power(g,foes,allies)*1.3;
}
// Reconsider a newly fortified objective before marching into its weapons.
// Require a substantial advantage and a reachable, similarly close alternative
// so routine scouting changes do not make an army oscillate between targets.
function reassess(g,p,ctx){
 const op=p.operation;if(ctx.config.grade<8||!op||op.phase!=='advance'||g.time<(op.reviewAt||0))return;
 op.reviewAt=g.time+8;
 const us=op.ids.map(id=>g.entity(id)).filter(u=>u&&u.hp>0&&!u.embarkedBy&&!u.aiLogistics);
 if(!us.length||us.some(u=>u.windup))return;
 const c=center(us,p.home),old=ctx.targets.find(t=>t.id===op.target.id);
 if(!old||dist(c,old)<12)return;
 const guard=t=>ctx.knownEnemies.filter(e=>dist(e,t)<10&&g.time-e.seenAt<25&&(def(e).damage>0||def(e).kind==='defense'));
 const oldGuard=guard(old);if(power(g,oldGuard,us)<power(g,us,oldGuard)*.9)return;
 const probe=us.find(u=>!def(u).air)||us[0];
 for(const t of ctx.targets){if(t.id===old.id||t.score<old.score-5||dist(c,t)>dist(c,old)+8)continue;
  const opposition=guard(t);if(power(g,opposition,us)>power(g,us,opposition)*.55)continue;
  const q=g.approach(probe,t,1);if(dist(g.path(probe,q).at(-1)||probe,q)>3)continue;
  op.target={id:t.id,type:t.type,kind:t.kind,x:t.x,y:t.y};op.changed=g.time;op.lastProgress={...c};op.bestDistance=dist(c,t);op.progressAt=g.time;op.flank=[];op.flankPending=false;op.flankCommitted=true;op.siegeCoverIds=[];
  g.order(us.map(u=>u.id),{kind:'attackMove',x:t.x,y:t.y,formation:'line'});p.plan='Redirecting the assault toward a vulnerable strategic target';return;
 }
}
// Choke points are tripwires: enemies at one raise an alert (soldiers before savings for 90 seconds) and count as a
// threat to defend there, before they reach the town.
// A tower away from the town that has enemies in range is a tripwire too. The response is a counter-strike at the
// attackers (the normal defence picks enough soldiers and attacks the cluster), not a muster at the choke.
function chokeAnchors(g,p,ctx){const chokes=[...(p.aiLogistics?.defensePlans||[]).filter(a=>a.kind==='choke').map(a=>({x:a.x,y:a.y})),...ctx.ready.filter(b=>def(b).kind==='defense'&&dist(b,p.home)>12).map(b=>({x:b.x,y:b.y}))];
 if(chokes.some(c=>ctx.enemy.some(e=>def(e)?.damage>0&&!def(e).worker&&dist(e,c)<12))){const st=p.aiState||(p.aiState={});if(!(st.tripwireUntil>g.time))g.recordMatchEvent?.('tripwire',{owner:p.id});st.tripwireUntil=g.time+90;}
 return chokes;}
function defend(g,p,ctx){const late=ctx.config.lateDefense,anchors=(late?[p.home,...chokeAnchors(g,p,ctx),...(ctx.alliedAnchors||[])]:[p.home,...chokeAnchors(g,p,ctx),...(ctx.alliedAnchors||[]),...ctx.ready.filter(b=>['hq','depot','extractor',...(ctx.config.resourceDefense?['deepMine','inf','armor','air','market','defense']:[])].includes(def(b).kind)),...ctx.workers]).filter(Boolean),threats=ctx.enemy.filter(e=>{const d=def(e);return(d.damage>0||d.kind==='defense')&&anchors.some(a=>dist(a,e)<(a===p.home?(late?8:15):a.kind==='unit'?6:ctx.config.resourceDefense?16:10));}).filter(e=>dist(e,p.home)<15||!ctx.enemy.some(b=>b.kind==='building'&&b.owner===e.owner&&b.hp>0&&def(b).kind==='defense'&&dist(b,e)<g.range(b)+2));
 // Leash: a threat standing under its own towers away from our headquarters is not chased; defenders that
 // follow raiders into a tower line die there in small groups and leave the base empty.
 if(!threats.length){
  if(ctx.config.counterattackAfterDefense&&p.defenseIds?.length&&ctx.military.filter(u=>u.hp>u.maxHp*.65).reduce((n,u)=>n+1/(def(u)?.brood||1),0)>=ctx.config.minAttack){p.attackAt=g.time;p.aiCounterattackUntil=g.time+18;}
  p.defenseIds=[];return;}
 const focus=threats.map(e=>({e,score:threats.filter(v=>dist(v,e)<7).reduce((n,v)=>n+(def(v).worker?2:def(v).damage||15),0)-dist(e,p.home)*.6+(ctx.config.grade>=7?anchors.reduce((n,a)=>n+(dist(a,e)<(a.kind==='unit'?6:10)?a===p.home?0:a.kind==='unit'?12:def(a)?.kind==='hq'?90:def(a)?.kind==='extractor'?55:30:0),0):0)})).sort((a,b)=>b.score-a.score)[0].e,cluster=threats.filter(e=>dist(e,focus)<9),required=power(g,cluster)*1.3,available=ctx.military.filter(u=>u.hp>u.maxHp*.3&&!u.returning&&!(u.aiWithdrawUntil>g.time)&&!(u.aiScoutUntil>g.time)).sort((a,b)=>{if(ctx.config.grade<7)return dist(a,focus)-dist(b,focus);const cost=u=>dist(u,focus)/Math.max(.5,def(u).speed)+(p.operation?.ids.includes(u.id)?5:0)-(p.defenseIds?.includes(u.id)?2:0);return cost(a)-cost(b)||a.id-b.id;}),chosen=[];let strength=0;
 const townFront=ctx.config.resourceDefense&&dist(focus,p.home)<26;
 const economicFront=ctx.config.resourceDefense&&(ctx.ready.some(b=>['extractor','deepMine'].includes(def(b).kind)&&dist(b,focus)<12)||ctx.workers.some(w=>!(w.aiScoutUntil>g.time)&&dist(w,focus)<6));
 for(const u of available){if(def(u).airOnly&&!cluster.some(e=>def(e).air))continue;if(def(u).damage<=0&&chosen.length<3)continue;if(ctx.config.recoveryCoordination&&def(u).damage>0&&!cluster.some(e=>g.canTarget(u,e)))continue;if(ctx.config.grade>=7&&!def(u).air&&!g.knownRoute(u,g.approach(u,focus,1)))continue;chosen.push(u);strength+=power(g,[u],cluster);if(chosen.length>=2&&strength>=required||!economicFront&&!townFront&&dist(focus,p.home)>18&&chosen.length>=Math.max(2,Math.ceil(available.length*.25)))break;}
 p.defenseIds=chosen.map(u=>u.id);if(!chosen.length)return;
 let cover=null;if(ctx.config.grade>=5&&power(g,cluster,chosen)>power(g,chosen,cluster)*.7){const towers=ctx.ready.filter(b=>def(b).kind==='defense'&&dist(b,focus)<17&&!cluster.some(e=>def(e).role==='siege'&&g.range(e)>g.range(b)));for(const b of towers.sort((a,b)=>dist(a,focus)-dist(b,focus))){const angle=Math.atan2(b.y-focus.y,b.x-focus.x),q={x:b.x+Math.cos(angle)*2.5,y:b.y+Math.sin(angle)*2.5},probe=chosen.find(u=>!def(u).air)||chosen[0];if(g.known(p.id,q)&&!g.blocked(q.x,q.y,!!def(probe).air,p.id)&&dist(g.path(probe,q,true).at(-1)||probe,q)<1.5){cover=q;break;}}}
 // Reinforcements count only after they arrive: do not feed a larger invasion
 // one squad at a time while the rest of the defense is still crossing the map.
 let regroup=false;
 if(ctx.config.grade>=7){const local=chosen.filter(u=>dist(u,focus)<12),support=ctx.ready.filter(b=>def(b).kind==='defense'&&dist(b,focus)<g.range(b)+4);
  const rallyCenter=center(chosen,p.home),cohesive=power(g,chosen.filter(u=>dist(u,rallyCenter)<8),cluster);
  const assembled=cohesive>=strength*.7&&(dist(rallyCenter,p.home)<14||ctx.ready.some(b=>dist(b,rallyCenter)<10&&dist(b,focus)<24));
  if(!assembled&&power(g,[...local,...support],cluster)<power(g,cluster,local)*.8&&strength>power(g,local,cluster)*1.3){
   if(!cover){const base=ctx.ready.filter(b=>['hq','defense'].includes(def(b).kind)).sort((a,b)=>dist(a,focus)-dist(b,focus))[0];if(base){const angle=Math.atan2(base.y-focus.y,base.x-focus.x),q={x:base.x+Math.cos(angle)*5,y:base.y+Math.sin(angle)*5},probe=chosen.find(u=>!def(u).air)||chosen[0];if(g.known(p.id,q)&&!g.blocked(q.x,q.y,!!def(probe).air,p.id)&&dist(g.path(probe,q).at(-1)||probe,q)<2)cover=q;}}
   regroup=!!cover;
  }
 }
 p.plan=regroup?'Concentrating defenders before counterattacking the invasion':cover?'Drawing the attack into supporting tower fire':'Intercepting threats with a local defense group';for(const u of chosen)if((regroup||dist(u,focus)>g.range(u)+(focus.size||.3))&&!u.windup)order(g,u,{kind:regroup?'move':'attackMove',x:(cover||focus).x,y:(cover||focus).y,formation:'line'},3);
 if(p.operation&&p.operation.phase!=='retreat'){const removed=ctx.config.grade>=7?p.operation.ids.filter(id=>p.defenseIds.includes(id)).length:chosen.length;p.operation.ids=p.operation.ids.filter(id=>!p.defenseIds.includes(id));p.operation.initial=Math.max(p.operation.ids.length,p.operation.initial-removed);if(!p.operation.ids.length)p.operation=null;}
}
// Standing home garrison. Previously the controller committed everything but a hard cap of
// three units, so a counter-attack met an empty base. Every tier now holds back a real
// proportion of its army; capable tiers (adaptiveGarrison) size that reserve against the
// enemy strength they have actually observed instead of using a flat fraction, so they
// neither over-garrison against a weak opponent nor leave home open against a strong one.
function homeGuard(g,p,ctx,available){
 const cfig=ctx.config,armed=available.filter(u=>def(u).damage>0);
 if(armed.length<=2)return 0;
 let fraction=cfig.garrisonFraction??.18;
 // Finishing: a garrison exists to meet a counter-attack. When no armed enemy has been seen
 // anywhere for a long while, holding troops at home only prevents the match from resolving,
 // so the guard shrinks and the army commits. Applies at every tier.
 const armedSeen=(ctx.knownEnemies||[]).some(e=>e.kind==='unit'&&(def(e)?.damage||0)>0&&g.time-(e.seenAt??g.time)<90);
 if(!armedSeen&&armed.length>=6)fraction*=.35;
 if(cfig.adaptiveGarrison){
  const ours=power(g,armed)||1;
  const seen=(ctx.knownEnemies||[]).filter(e=>e.kind==='unit'&&(def(e)?.damage||0)>0&&g.time-(e.seenAt??g.time)<90);
  const theirs=power(g,seen);
  fraction=Math.max(armedSeen?.08:.04,Math.min(.38,theirs/ours*.3));
  // A known threat already inside our territory always warrants a stronger guard.
  if((ctx.knownEnemies||[]).some(e=>(def(e)?.damage||0)>0&&dist(e,p.home)<26))fraction=Math.max(fraction,.26);
 }
 return Math.max(cfig.reinforceReserve??1,Math.min(Math.floor(armed.length*.4),Math.ceil(available.length*fraction)));
}
function chooseAttack(g,p,ctx){if(g.time<Math.max(p.attackAt||0,ctx.config.attackNotBefore||0)||p.aiStrategistDefenseUntil>g.time)return;const defence=new Set(p.defenseIds||[]),available=ctx.military.filter(u=>u.hp>u.maxHp*.55&&!u.returning&&!(u.aiWithdrawUntil>g.time)&&!(u.aiScoutUntil>g.time)&&!detachedIds(p).has(u.id)&&!defence.has(u.id)),finishing=ctx.config.grade>=8&&(ctx.targets||[]).some(t=>g.visible(p.id,t)&&t.hp<t.maxHp*.5&&power(g,ctx.knownEnemies.filter(e=>e.id!==t.id&&dist(e,t)<10),available)<power(g,available)*.5),opportunity=ctx.config.grade>=5&&(ctx.targets||[]).some(t=>g.visible(p.id,t)&&(t.progress<.8||['extractor','depot'].includes(def(t)?.kind))&&power(g,ctx.knownEnemies.filter(e=>e.id!==t.id&&dist(e,t)<12&&g.time-e.seenAt<25),available)<power(g,available)*.45),recentHist=(p.aiState?.attackHistory||[]).filter(a=>g.time-a.time<600),recentFails=recentHist.filter(a=>a.result==='retreat'||a.result==='destroyed');
 // Discipline: an attack that failed means the next one must be clearly larger (35% plus two), up to most of the
 // army the civilization can field. The AI masses instead of feeding soldiers into a defense one group at a time.
 let adaptMin=0;if(ctx.config.grade>=3&&recentFails.length){const largest=Math.max(...recentFails.map(a=>a.sent||0));adaptMin=Math.min(Math.ceil(largest*1.35)+2,Math.max(ctx.config.minAttack||6,Math.floor((ctx.config.maxMilitary||40)*.85)));}
 // Shortcuts (finishing a damaged building, hitting exposed construction) still respect the escalation after a
 // failed attack, so a beaten army is never fed back in two or three units at a time.
 const minimum=Math.max(finishing?2:opportunity?Math.max(3,7-Math.floor(ctx.config.grade/2)):Math.min(ctx.config.minAttack,Math.max(2,Math.floor(ctx.config.maxMilitary*.4))),adaptMin),reserve=finishing?0:opportunity?1:homeGuard(g,p,ctx,available);const readyCount=available.filter(u=>def(u).damage>0&&!def(u).airOnly).reduce((n,u)=>n+1/(def(u).brood||1),0);if(g.time>=(p.attackAnalysisAt||0)){p.attackAnalysisAt=g.time+10;g.recordMatchEvent?.('attackReadiness',{owner:p.id,available:readyCount,minimum,reserve,finishing,opportunity,adaptMin,selected:readyCount>=minimum+reserve?'evaluate targets':'assemble'});}if(readyCount<minimum+reserve)return;
 const ordered=[...available].sort((a,b)=>dist(b,p.home)-dist(a,p.home));let force=ordered.slice(0,Math.max(minimum,ordered.length-reserve));/* Player game 2026-12-16: Humans and Reptilians sat at 200/200 for an hour, waiting for odds a fortified base never offered. At the population cap with money to rebuild, losses are replaced at once: accept a harder fight. */const cap=g.time>1200&&p.stock[0]>=2000?g.capacity(p.id):0,maxedOut=cap>=150&&g.population(p.id)>=cap-6;let target=null,candidates=(ctx.targets||[]).slice(0,8);const choice=p.aiStrategistDecision;if(choice?.expires<=g.time)p.aiStrategistDecision=null;else if(choice?.action==='attack'){const preferred=candidates.find(t=>t.id===choice.targetId);if(preferred)candidates=[preferred,...candidates.filter(t=>t!==preferred)];}// Where earlier attacks were beaten (retreat or wiped out). Another way in is preferred while one exists.
 const beaten=(p.aiState?.attackHistory||[]).filter(a=>g.time-a.time<900&&a.x!==undefined&&(a.survived||0)<(a.sent||0)*.6);
 for(const candidate of candidates){
  const nearBeaten=beaten.filter(a=>dist(a,candidate)<26).length;
  if(nearBeaten&&candidates.some(o=>o!==candidate&&!beaten.some(a=>dist(a,o)<26)))continue;
  // A stranded detachment must not veto an attack by troops already on the
  // target's island. Count only forces that can join over discovered ground.
  if(ctx.config.operationalPriorities&&ordered.some(u=>!def(u).air)&&!g.knownRoute(ordered.find(u=>!def(u).air),g.approach(ordered.find(u=>!def(u).air),candidate,1))){
   const reachable=ordered.filter(u=>def(u).air||g.knownRoute(u,g.approach(u,candidate,1)));
   if(reachable.filter(u=>def(u).damage>0&&!def(u).airOnly).length<minimum)continue;
   force=reachable.slice(0,Math.max(minimum,reachable.length-reserve));
  }
  // Player game 2026-12-16: every target was across water, so the Humans' 26 gunships stayed home beside the army
  // that could not walk there. Aircraft go on their own when the ground force cannot reach.
  const walker=force.find(u=>!def(u).air);if(walker){const q=g.approach(walker,candidate,1),route=g.path(walker,q);if(dist(route.at(-1)||walker,q)>3){(p.aiState.routePenalty||={})[candidate.id]=90;const air=force.filter(u=>def(u).air&&def(u).damage>0&&!def(u).transport);if(air.length>=Math.max(minimum,6))force=air;else continue;}}
  // High-tier attacks are intelligence-led: an old sighting triggers a normal
  // scouting pass before committing the field army, with a bounded wait so a
  // lost scout can never freeze the game.
  const stale=ctx.config.intelligenceLed&&g.time-(candidate.seenAt??0)>ctx.config.intelFreshness;
  if(stale&&ctx.config.boundedRecon){
   const state=p.aiState||(p.aiState={}),waits=state.reconWaits||(state.reconWaits={});
   if(waits[candidate.id]===undefined)waits[candidate.id]=g.time+30;
   if(g.time<waits[candidate.id]){p.aiReconTarget={id:candidate.id,x:candidate.x,y:candidate.y};p.aiReconRequestedAt=g.time;p.plan='Refreshing intelligence before a cautious advance';continue;}
   // After one bounded reconnaissance attempt, approach the remembered location
   // with the normal combat controller. This grants no vision or hidden targets.
  }else if(stale){if(!p.aiReconRequestedAt||g.time-p.aiReconRequestedAt>34){p.aiReconTarget={id:candidate.id,x:candidate.x,y:candidate.y};p.aiReconRequestedAt=g.time;p.plan='Refreshing reconnaissance before committing the field army';}return;}
  // A fortified position fires from further out than its centre: every tower within 18 tiles counts, and a position that has
  // already beaten us, or that holds many towers, is never attacked at a discount just because we are at the population cap.
  const fort=ctx.knownEnemies.filter(e=>def(e).kind==='defense'&&dist(e,candidate)<18&&g.time-e.seenAt<300).length,
   guard=ctx.knownEnemies.filter(e=>(dist(e,candidate)<10&&g.time-e.seenAt<65)||(def(e).kind==='defense'&&dist(e,candidate)<18&&g.time-e.seenAt<300)),
   friendlyPower=power(g,[...force,...(ctx.alliedMilitary||[]).filter(u=>dist(u,candidate)<18)],guard),
   fortFactor=(fort>=6?1.3:1)*(1+Math.min(3,nearBeaten)*.4),
   discount=maxedOut&&fort<4&&!nearBeaten?.6:1;
  if(!guard.length||friendlyPower>power(g,guard,force)*(ctx.military.length>=ctx.config.maxMilitary*.75||g.time>900?Math.min(1,ctx.config.attackRatio):ctx.config.attackRatio)*discount*fortFactor){target=candidate;break;}}
 if(!target){p.plan=ctx.targets?.length?'Building counters before challenging the defended position':'Scouting for resources and enemy positions while developing the economy';return;}const c=center(force,p.home),a=Math.atan2(target.y-c.y,target.x-c.x),origin=dist(c,p.home)>13?c:p.home;let rally={x:origin.x+Math.cos(a)*(origin===p.home?6:1),y:origin.y+Math.sin(a)*(origin===p.home?6:1)};const probe=force.find(u=>!def(u).air)||force[0];if(g.blocked(rally.x,rally.y,!!def(probe).air,p.id))rally={x:probe.x,y:probe.y};const fast=force.filter(u=>def(u).damage>0&&def(u).speed>=1.65&&!['siege','support','giant','tank'].includes(def(u).role)),op={ids:force.map(u=>u.id),initial:force.length,phase:'assemble',changed:g.time,rally,target:{id:target.id,type:target.type,kind:target.kind,x:target.x,y:target.y},flank:[]};if((ctx.config.flank||ctx.config.playbook?.flanking)&&force.length>=(ctx.config.playbook?.rank===2?8:12)&&fast.length>=4){op.side=flankPoint(g,p,op,force,ctx.enemy);if(op.side)op.flank=fast.sort((a,b)=>def(b).speed-def(a).speed).slice(0,Math.min(ctx.config.flankLimit,Math.floor(force.length*ctx.config.flankFraction))).map(u=>u.id);}p.operation=op;teams?.schedule(g,p);p.attackAt=g.time+ctx.config.attackDelay;g.order(op.ids,{kind:'move',...rally,formation:'line',face:a});p.plan='Gathering a balanced attack group';}
// Allocate shots from visible intelligence only. Never chase a distant priority
// target while a useful, unsaturated target can be hit from the current position.
function firingCandidates(g,ctx,u,targets,committed){
 if(!ctx.config.firingDiscipline)return targets;
 const fireable=targets.filter(t=>dist(u,t)<=g.attackReach(u,t)&&(!def(u).minRange||dist(u,t)>=def(u).minRange+(t.size||.35)));
 const live=ts=>ts.filter(t=>t.hp>(committed.get(t.id)||0));
 if(ctx.config.volleyAllocation){const available=live(fireable);if(available.length)return available;}
 if(fireable.length)return fireable;
 return targets;
}
function micro(g,p,ctx){const committed=new Map();for(const shot of g.projectiles)if(shot.owner===p.id){const t=ctx.enemy.find(e=>e.id===shot.target),damage=ctx.config.forecastFire&&t?Math.max(1,shot.damage-(def(t).armor||0)-(t.bracedUntil>g.time?5:0)):shot.damage;committed.set(shot.target,(committed.get(shot.target)||0)+damage);}if(ctx.config.forecastFire)for(const ally of ctx.military){const t=ctx.enemy.find(e=>e.id===ally.windup?.target);if(t&&ally.windup&&!ally.windup.fired)committed.set(t.id,(committed.get(t.id)||0)+expectedHit(g,ally,t));}const retreating=p.operation?.phase==='retreat'?new Set(p.operation.ids):new Set(),front=ctx.military.filter(u=>def(u).damage>0&&!['siege','support'].includes(def(u).role)&&!(u.aiWithdrawUntil>g.time)),frontCenter=center(front,p.home);
 // Assign ready weapons first; a reloading soldier must not reserve a victim
 // before an ally who can fire now. Existing projectiles/windups stay committed.
 const shooters=ctx.config.grade>=9?[...ctx.military].sort((a,b)=>a.cooldown-b.cooldown||a.id-b.id):ctx.military;
 for(const u of shooters){const d=def(u);if(u.returning||u.aiScoutUntil>g.time||retreating.has(u.id)||ctx.config.forecastFire&&(p.aiRaid?.ids.includes(u.id)||p.aiRaidExtra?.ids.includes(u.id)))continue;
  if(p.faction==='dragons'&&u.dragonMaturity<.75&&u.hp<u.maxHp*.72&&!(u.aiWithdrawUntil>g.time)&&ctx.enemy.some(e=>g.canTarget(e,u)&&dist(e,u)<g.attackReach(e,u)+2)){const sanctuary=(ctx.own||[]).filter(b=>b.type==='dragons_b2'&&b.progress>=1&&!ctx.enemy.some(e=>dist(e,b)<10)).sort((a,b)=>dist(a,u)-dist(b,u))[0];u.aiWithdrawUntil=g.time+15;u.aiWithdrawTo=sanctuary?{x:sanctuary.x,y:sanctuary.y}:fallbackPoint(g,p,[u]);g.recordMatchEvent?.('preserveImmatureDragon',{owner:p.id,unit:u.id,maturity:u.dragonMaturity,health:u.hp/u.maxHp,sanctuary:sanctuary?.id});if(!u.windup||u.windup.fired)g.order([u.id],{kind:'move',...u.aiWithdrawTo});continue;}
  if(u.aiMoveUntil>g.time&&u.order?.kind==='move')continue;
  if(u.hp<u.maxHp*ctx.config.withdrawHealth&&!(u.aiWithdrawUntil>g.time)&&(!ctx.config.recoveryCoordination&&ctx.config.grade<8||(ctx.own||[]).some(v=>v.kind==='unit'&&def(v).heal&&dist(u,v)<24)||ctx.config.recoveryCoordination&&(p.faction==='symbiotes'||p.faction==='machines'&&p.stock[0]>.2)&&(ctx.own||[]).some(v=>v.kind==='building'&&v.progress>=1&&dist(u,v)<12))){u.aiWithdrawUntil=g.time+12;u.aiWithdrawTo=fallbackPoint(g,p,[u]);if(!u.windup||u.windup.fired)g.order([u.id],{kind:'move',...u.aiWithdrawTo});continue;}
  if(u.aiWithdrawUntil>g.time){if(u.hp>u.maxHp*.75){u.aiWithdrawUntil=0;u.aiWithdrawTo=null;}else{if(u.aiWithdrawTo&&(!u.windup||u.windup.fired))order(g,u,{kind:'move',...u.aiWithdrawTo},2);continue;}}
  if(d.heal){const wounded=(ctx.own||ctx.military).filter(v=>v.kind==='unit'&&!def(v).worker&&!v.embarkedBy&&v!==u&&v.hp>0&&v.hp<v.maxHp*.9&&!(v.aiScoutUntil>g.time)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(wounded&&dist(u,wounded)>4.3){const away=Math.atan2(p.home.y-wounded.y,p.home.x-wounded.x),q={x:wounded.x+Math.cos(away)*2.4,y:wounded.y+Math.sin(away)*2.4};order(g,u,{kind:'move',...q},2);}else if(!wounded&&dist(u,frontCenter)>7)order(g,u,{kind:'move',x:frontCenter.x+(p.home.x-frontCenter.x)*.12,y:frontCenter.y+(p.home.y-frontCenter.y)*.12},3);if(wounded&&ctx.military.filter(v=>v.hp<v.maxHp*.7&&dist(u,v)<5).length>=2)g.ability([u.id]);continue;}
  if(d.damage<=0)continue;
  // Never stand under fire that cannot be answered (Yi Sun-sin: do not fight a fleet on its own terms). A unit in reach
  // of a ship, aircraft or anything else it cannot target, with nothing it can hit within reach, steps out of that reach
  // instead of dying in place (round 19: seven Centaur Archers fell to one warship from the shore, killing nothing).
  // Round 20: melee could target a ship, just never reach it: one Outrigger Scout killed 58 Ironhand Frontiersmen on
  // the beach. A ship is out of reach of anything on land with less than 2.5 reach.
  {const answers=e=>g.canTarget(u,e)&&!(def(e)?.naval&&!d.naval&&g.attackReach(u,e)<2.5);
   const hitters=ctx.enemy.filter(e=>(def(e)?.damage||0)>0&&g.canTarget(e,u)&&!answers(e)&&dist(e,u)<g.attackReach(e,u)+1.5);
   if(hitters.length&&!u.windup&&!ctx.enemy.some(e=>answers(e)&&dist(u,e)<=g.range(u)+1+(e.size||.35))){let vx=0,vy=0,need=0;for(const e of hitters){const l=Math.max(.5,dist(u,e));vx+=(u.x-e.x)/l;vy+=(u.y-e.y)/l;need=Math.max(need,g.attackReach(e,u)+2.5-l);}
    const l=Math.hypot(vx,vy)||1,q={x:Math.max(1,Math.min(g.n-2,u.x+vx/l*Math.max(3,need))),y:Math.max(1,Math.min(g.n-2,u.y+vy/l*Math.max(3,need)))};
    if(!g.blocked(q.x,q.y,false,p.id)){order(g,u,{kind:'move',...q},1);u.aiMoveUntil=g.time+3;continue;}}}
  if(ctx.config.grade>=9&&!u.windup&&u.cooldown>.2){const danger=g.projectiles.find(shot=>shot.splash>0&&g.hostile(p.id,shot.owner)&&g.visible(p.id,shot)&&shot.target!==u.id&&g.entity(shot.target)&&dist(u,g.entity(shot.target))<shot.splash+.2&&(()=>{const remaining=(shot.flight||0)-(shot.elapsed||0),escape=(shot.splash+.3-dist(u,g.entity(shot.target)))/Math.max(.1,d.speed);return remaining<1.4&&remaining>escape+.1&&u.cooldown>escape+.2;})());if(danger){const impact=g.entity(danger.target),a=Math.atan2(u.y-impact.y,u.x-impact.x),step=Math.max(.6,danger.splash+.4-dist(u,impact)),q=safePoint(g,p,u,{x:u.x+Math.cos(a)*step,y:u.y+Math.sin(a)*step},ctx.enemy),travel=q?dist(u,q)/Math.max(.1,d.speed):Infinity,remaining=(danger.flight||0)-(danger.elapsed||0);if(q&&dist(q,impact)>danger.splash+.1&&travel+.1<Math.min(remaining,u.cooldown)&&order(g,u,{kind:'move',...q},travel)){u.aiMoveUntil=g.time+travel;continue;}}}
  const targets=ctx.enemy.filter(e=>!((u.aiBypassWallsUntil>g.time||wallOpen(g,p,u))&&def(e).kind==='wall')&&g.canTarget(u,e)&&!(def(e)?.naval&&!d.naval&&g.attackReach(u,e)<2.5)&&dist(u,e)<=Math.max(6.5,g.range(u)+1)+(e.size||.35));if(!targets.length){if(u.aiPursuitHeld){const resume=u.aiPursuitResume;u.aiPursuitHeld=false;u.aiPursuitResume=null;if(u.order?.kind==='hold'&&resume)order(g,u,resume,1);}continue;}
  if(u.windup){if(!ctx.config.forecastFire&&!u.windup.fired)committed.set(u.windup.target,(committed.get(u.windup.target)||0)+d.damage);continue;}
  if(ctx.config.screenArtillery&&d.minRange){const close=targets.filter(e=>e.kind==='unit'&&!def(e).air&&dist(u,e)<d.minRange+(e.size||.35)+.8).sort((a,b)=>dist(a,u)-dist(b,u))[0];if(close){const a=Math.atan2(u.y-close.y,u.x-close.x),q=safePoint(g,p,u,{x:u.x+Math.cos(a)*2.5,y:u.y+Math.sin(a)*2.5},ctx.enemy);if(q&&dist(q,close)>dist(u,close)+.5){order(g,u,{kind:'move',...q},.8);u.aiMoveUntil=g.time+.8;continue;}}}
  // Spread ranged troops during weapon cooldown before a visible artillery
  // battery fires into a dense group. Do not cancel shots or abandon firing range.
  if(ctx.config.grade>=6&&d.range>=3&&d.role!=='siege'&&u.cooldown>.45){const battery=ctx.enemy.find(e=>def(e).splash>0&&dist(u,e)<g.range(e)+3),nearby=battery?ctx.military.filter(v=>v.id!==u.id&&dist(v,u)<Math.max(1.6,def(battery).splash)):[];if(nearby.length>=Math.max(2,5-Math.floor(ctx.config.grade/2))){const c=center(nearby,u),angle=dist(c,u)>.05?Math.atan2(u.y-c.y,u.x-c.x):(u.id%8)*Math.PI/4,q=safePoint(g,p,u,{x:u.x+Math.cos(angle)*1.8,y:u.y+Math.sin(angle)*1.8},ctx.enemy);if(q&&dist(q,c)>dist(u,c)+.65&&dist(u,q)/d.speed+.15<u.cooldown&&targets.some(t=>dist(q,t)<=g.attackReach(u,t))&&order(g,u,{kind:'move',...q},dist(u,q)/d.speed)){u.aiMoveUntil=g.time+dist(u,q)/d.speed;continue;}}}
  const closeMelee=targets.filter(e=>e.kind==='unit'&&!def(e).air&&(def(e).range<2&&dist(u,e)<Math.max(2.1,g.range(u)*.5)||ctx.config.forecastFire&&g.range(u)>g.range(e)+.8&&d.speed>=def(e).speed&&dist(u,e)<g.attackReach(e,u)+1)).sort((a,b)=>dist(a,u)-dist(b,u))[0];if(ctx.config.kite&&d.range>=4&&d.speed>1.3&&closeMelee&&u.cooldown>.35){const a=Math.atan2(u.y-closeMelee.y,u.x-closeMelee.x),q=safePoint(g,p,u,{x:u.x+Math.cos(a)*1.6,y:u.y+Math.sin(a)*1.6},ctx.enemy);if(q&&dist(q,closeMelee)>dist(u,closeMelee)+.5){order(g,u,{kind:'move',...q},.65);u.aiMoveUntil=g.time+.65;continue;}}
  const viable=ctx.config.grade>=7?targets.filter(e=>safePursuit(g,p,ctx,u,e)):targets,candidates=firingCandidates(g,ctx,u,viable,committed);if(!candidates.length){if(u.order?.kind==='attack'||u.order?.kind==='attackMove'){const resume=u.order.kind==='attackMove'?{...u.order}:p.operation?.ids.includes(u.id)?{kind:'attackMove',x:p.operation.target.x,y:p.operation.target.y}:null;if(order(g,u,{kind:'hold'},1)){u.aiPursuitHeld=true;u.aiPursuitResume=resume;}}continue;}
  const target=candidates.map(e=>{const td=def(e),dd=dist(u,e),inRange=dd<=g.attackReach(u,e),remaining=e.hp-(committed.get(e.id)||0);let score=(inRange?32:0)-dd*2+(td.role==='siege'?26:td.heal?22:td.kind==='defense'?18:td.worker?(ctx.config.economicTargeting&&inRange?24:3):12)+(1-e.hp/e.maxHp)*14;if(d.bonus==='armor'&&(td.armored||td.armor>=3))score+=20;if(d.bonus==='air'&&td.air)score+=25;if(d.bonus==='light'&&['melee','rifle','worker','scout'].includes(td.role))score+=10;if(d.bonus==='building'&&e.kind==='building')score+=38;if(e.kind==='building'&&d.role!=='siege')score-=16;if(remaining<=0)score-=70;if(ctx.config.grade>=5)score+=Math.max(-12,Math.min(25,(C.multiplier(d,td,e.kind==='building')-1)*18))*ctx.config.counterWeight;if(ctx.config.forecastFire){const expected=expectedHit(g,u,e);score+=Math.min(28,expected/Math.max(1,e.hp)*20);if(inRange&&remaining>0&&expected>=remaining)score+=25;if(C.category(d)==='breacher'&&e.kind!=='building')score-=60;if(d.minRange&&dd<d.minRange+(e.size||.35))score-=80;}if(ctx.config.battleAssessment&&e.kind==='unit'&&td.damage>0){const canHurt=(!d.air||td.aa)&&(!td.airOnly||d.air),danger=canHurt?td.damage*C.multiplier(td,d)/(td.cooldown||1.25):0;score+=Math.min(30,danger*expectedHit(g,u,e)/Math.max(1,e.hp));}if(ctx.config.threatEfficiency&&inRange&&remaining>0){const hit=expectedHit(g,u,e),shots=Math.ceil(remaining/Math.max(1,hit)),threat=td.damage?td.damage/(td.cooldown||1.25):td.heal?td.heal*2:0;score+=Math.min(40,threat/Math.max(1,shots)*2);}
 if(ctx.config.splashFocus&&d.splash)score+=Math.min(35,targets.filter(t=>t.id!==e.id&&dist(t,e)<d.splash).length*9);if(!ctx.config.focusFire)score=(inRange?32:0)-dd*2;return{e,score};}).sort((a,b)=>b.score-a.score||a.e.id-b.e.id)[0]?.e;if(!target)continue;
  // Reposition during reload only when we can finish moving before the next
  // shot, keep the target in range, and move onto discovered traversable ground.
  if(ctx.config.cooldownManeuver&&!u.windup&&d.range>=4&&u.cooldown>.7){
   const threats=targets.filter(e=>def(e).damage>0&&(!d.air||def(e).aa)&&(!def(e).airOnly||d.air)&&dist(u,e)<g.attackReach(e,u)+1);
   if(threats.length){const threat=threats.sort((a,b)=>dist(u,a)-dist(u,b))[0],a=Math.atan2(u.y-threat.y,u.x-threat.x),step=Math.min(1.4,(u.cooldown-.3)*d.speed),q=safePoint(g,p,u,{x:u.x+Math.cos(a)*step,y:u.y+Math.sin(a)*step},ctx.enemy);
    if(q&&dist(q,threat)>dist(u,threat)+.5&&dist(q,target)<=g.attackReach(u,target)&&dist(u,q)/d.speed+.2<u.cooldown&&order(g,u,{kind:'move',...q},dist(u,q)/d.speed)){u.aiMoveUntil=g.time+dist(u,q)/d.speed;continue;}
   }
  }
  if(ctx.config.screenedAdvance&&d.range>=4&&dist(u,target)>g.attackReach(u,target)&&ctx.enemy.some(e=>def(e).range<2&&def(e).damage>0&&dist(e,target)<4)){
   const screen=front.some(v=>v!==u&&dist(v,target)<dist(u,target)-1&&dist(v,u)<6);
   if(!screen&&u.cooldown>0){const resume=u.order?.kind==='attackMove'?{...u.order}:{kind:'attackMove',x:target.x,y:target.y};if(order(g,u,{kind:'hold'},.6)){u.aiPursuitHeld=true;u.aiPursuitResume=resume;}continue;}
  }
  const reach=g.attackReach(u,target),allowedChase=d.range<2?4:d.role==='siege'?1.5:2;if(dist(u,target)>reach+allowedChase)continue;
  // Ability windows are tied to an actual encounter, rather than used at random.
  if(ctx.config.abilities&&d.detector&&ctx.enemy.some(e=>def(e).stealth)&&dist(u,target)<9)g.ability([u.id]);else if(ctx.config.abilities&&!d.armored&&dist(u,target)<=reach&&u.abilityCooldown<=0)g.ability([u.id]);else if(ctx.config.abilities&&d.armored&&dist(u,target)<=reach&&targets.length>=2&&u.abilityCooldown<=0)g.ability([u.id]);
  order(g,u,{kind:'attack',target:target.id},.75);if(!ctx.config.forecastFire||u.cooldown<=ctx.config.think+.25)committed.set(target.id,(committed.get(target.id)||0)+(ctx.config.forecastFire?expectedHit(g,u,target):d.damage));
 }
}
function reinforce(g,p,ctx){const op=p.operation;if(!op||op.phase!=='advance'||g.time<(op.reinforceAt||op.changed+12))return;op.reinforceAt=g.time+ctx.config.reinforceDelay;const assigned=new Set([...op.ids,...(p.defenseIds||[]),...detachedIds(p)]),fresh=ctx.military.filter(u=>!assigned.has(u.id)&&u.hp>u.maxHp*.6&&!u.returning&&!(u.aiScoutUntil>g.time)&&!(u.aiWithdrawUntil>g.time)),front=op.ids.map(id=>g.entity(id)).filter(Boolean);if(fresh.length<(ctx.config.grade>=7?Math.max(2,ctx.config.reinforceMinimum-Math.floor((ctx.config.grade-5)/2)):ctx.config.reinforceMinimum)||!front.length)return;const reserve=ctx.config.reserveForce?homeGuard(g,p,ctx,fresh):ctx.config.reinforceReserve;if(fresh.length-reserve<2)return;const wave=(ctx.config.grade>=7?[...fresh].sort((a,b)=>dist(a,center(front,p.home))-dist(b,center(front,p.home))):fresh).slice(0,Math.max(2,fresh.length-reserve)),destination=center(front,p.home);if(wave.length<Math.max(4,Math.ceil((op.initial||0)/3)))return;g.order(wave.map(u=>u.id),{kind:'attackMove',...destination,formation:'column'});op.ids.push(...wave.map(u=>u.id));op.initial+=wave.length;p.plan='Reinforcing the assault in a protected group';}
// A small separate raid is justified only by observed, lightly defended workers.
// It cannot inspect hidden economies and gives up quickly when defenders respond.
function raid(g,p,ctx){
 if(ctx.config.grade<9&&!ctx.config.playbook?.raids)return;
 const danger=ctx.enemy.filter(e=>def(e).damage>0&&!def(e).worker&&dist(e,p.home)<13),active=p.aiRaid;
 if(active){active.ids=active.ids.filter(id=>!p.defenseIds?.includes(id));const units=active.ids.map(id=>g.entity(id)).filter(Boolean),target=ctx.enemy.find(e=>e.id===active.target),guards=target?ctx.enemy.filter(e=>e.id!==target.id&&def(e).damage>0&&dist(e,target)<8):[];
  if(danger.length>=2||units.length<2||units.some(u=>u.hp<u.maxHp*.45)||g.time-active.started>35||!target||power(g,guards,units)>power(g,units,guards)*.8){for(const u of units)if(!u.windup)g.order([u.id],{kind:'attackMove',...fallbackPoint(g,p,units)});p.aiRaid=null;p.nextRaid=g.time+25;return;}
  for(const u of units)if(!u.windup&&u.order?.target!==target.id)order(g,u,{kind:'attack',target:target.id},2);return;
 }
 if(danger.length||ctx.military.length<(ctx.config.grade>=14?3:ctx.config.grade>=11?4:ctx.config.grade===10?4:6)||g.time<(p.nextRaid||(ctx.config.grade>=14?40:ctx.config.grade>=11?55:ctx.config.grade===10?70:100)))return;
 // Upper tiers also raid enemy extractors and depots — economic harassment
 const raidTargets=(ctx.config.economicRaids||ctx.config.playbook?.economicDenial)?[...ctx.enemy.filter(e=>(def(e).worker||def(e).role==='merchant')&&dist(e,p.home)>15),...ctx.enemy.filter(e=>e.kind==='building'&&['extractor','depot'].includes(def(e)?.kind)&&dist(e,p.home)>15)].filter(e=>!ctx.knownEnemies.some(v=>v.id!==e.id&&def(v).damage>0&&!def(v).worker&&dist(v,e)<(def(v).range||1)+4)):ctx.enemy.filter(e=>(def(e).worker||def(e).role==='merchant')&&dist(e,p.home)>15&&!ctx.knownEnemies.some(v=>v.id!==e.id&&def(v).damage>0&&!def(v).worker&&dist(v,e)<(def(v).range||1)+4));
 const workers=raidTargets.sort((a,b)=>dist(a,p.home)-dist(b,p.home));
 const target=workers[0];if(!target)return;const available=ctx.military.filter(u=>!def(u).air&&def(u).damage>0&&def(u).speed>=1.6&&!['siege','support','tank','giant'].includes(def(u).role)&&u.hp>u.maxHp*.8&&!p.defenseIds?.includes(u.id)&&!p.operation?.ids.includes(u.id)&&!p.aiSecondary?.ids.includes(u.id)&&!p.aiRaidExtra?.ids.includes(u.id)&&!(u.aiScoutUntil>g.time)&&!(u.aiWithdrawUntil>g.time)&&!u.returning).sort((a,b)=>dist(a,target)-dist(b,target)),units=available.slice(0,ctx.config.grade>=14?5:ctx.config.grade>=11?4:ctx.config.grade===10?3:2);if(units.length<2)return;
 const route=g.path(units[0],g.approach(units[0],target,1));if(dist(route.at(-1)||units[0],target)>3)return;
 p.aiRaid={ids:units.map(u=>u.id),target:target.id,started:g.time};g.order(p.aiRaid.ids,{kind:'attackMove',x:target.x,y:target.y,formation:'wedge'});p.plan='Raiding exposed workers and trade routes while preserving the main army';
}
// A real bait-and-withdraw maneuver, based only on visible opponents and
// completed friendly defenses. Nothing changes the enemy's orders or statistics.
function raidExtra(g,p,ctx){
 if(!ctx.config.simultaneousRaids&&!ctx.config.playbook?.concurrentRaids)return;
 const first=p.aiRaid,next=p.nextRaid,second=p.aiRaidExtra,secondNext=p.nextRaidExtra;
 const occupied=new Set(first?.ids||[]);
 p.aiRaid=second||null;p.aiRaidExtra=first||null;p.nextRaid=secondNext||0;
 try{raid(g,p,{...ctx,military:ctx.military.filter(u=>!occupied.has(u.id)),enemy:ctx.enemy.filter(e=>e.id!==first?.target)});}
 finally{p.aiRaidExtra=p.aiRaid;p.nextRaidExtra=p.nextRaid;p.aiRaid=first;p.nextRaid=next;}
}
function ambush(g,p,ctx){
 if(ctx.config.grade<8&&!ctx.config.playbook?.ambushes)return;
 let op=p.aiAmbush;
 if(op){const bait=g.entity(op.bait),tower=g.entity(op.tower),enemy=ctx.enemy.find(e=>e.id===op.target),guards=op.guards.map(id=>g.entity(id)).filter(Boolean);
  const release=()=>{p.aiAmbush=null;p.nextAmbush=g.time+65;};
  if(!bait||!tower||tower.progress<1||!guards.length||g.time-op.started>28){release();return;}
  if(!enemy||bait.hp<bait.maxHp*.5||dist(bait,enemy)<g.range(enemy)+2||g.time-op.started>5)op.phase='withdraw';
  if(op.phase==='probe'){if(!bait.windup)order(g,bait,{kind:'attack',target:enemy.id},1);}
  else{const a=Math.atan2(op.y-tower.y,op.x-tower.x),back={x:tower.x-Math.cos(a)*3,y:tower.y-Math.sin(a)*3};if(!bait.windup)order(g,bait,{kind:'move',...back},1);}
  if(enemy&&dist(enemy,tower)<g.range(tower)+1){g.order(guards.map(u=>u.id),{kind:'attackMove',x:enemy.x,y:enemy.y});release();p.plan='Springing a defended counterattack';}
  return;
 }
 if(g.time<(p.nextAmbush||180)||ctx.military.length<6)return;
 const towers=ctx.ready.filter(b=>def(b).kind==='defense'),free=ctx.military.filter(u=>!p.operation?.ids.includes(u.id)&&!p.aiRaid?.ids.includes(u.id)&&!(u.aiScoutUntil>g.time)&&!u.returning&&u.hp>u.maxHp*.8&&def(u).damage>0&&!def(u).air);
 for(const tower of towers){const traps=ctx.own.filter(e=>e.kind==='building'&&def(e).kind==='trap'&&e.progress>=1&&dist(e,tower)<9);if(!traps.length&&!ctx.config.playbook?.ambushes)continue;
  const enemy=ctx.enemy.find(e=>e.kind==='unit'&&!def(e).air&&!def(e).naval&&!def(e).worker&&dist(e,tower)>g.range(tower)+1&&dist(e,tower)<19);if(!enemy)continue;
  const bait=free.filter(u=>def(u).speed>=Math.max(1.65,def(enemy).speed+.1)&&dist(u,tower)<9).sort((a,b)=>def(b).speed-def(a).speed)[0],guards=free.filter(u=>u!==bait&&dist(u,tower)<10).slice(0,5);if(!bait||guards.length<3)continue;
  const q=g.approach(bait,enemy,1),route=g.path(bait,q);if(dist(route.at(-1)||bait,q)>2)continue;
  const opposition=ctx.enemy.filter(e=>dist(e,enemy)<8);if(power(g,opposition,guards)>power(g,[...guards,tower],opposition)*1.15)continue;
  p.aiAmbush={bait:bait.id,guards:guards.map(u=>u.id),tower:tower.id,target:enemy.id,x:enemy.x,y:enemy.y,phase:'probe',started:g.time};g.order(p.aiAmbush.guards,{kind:'hold'});g.order([bait.id],{kind:'attack',target:enemy.id});p.plan=traps.length?'Drawing a visible patrol toward a mined defensive position':'Drawing a visible patrol into tower fire and waiting guards';return;
 }
}
// Multi-prong pressure: grade >= 13 sends a secondary harassment force toward a different target
// while the main army is engaged, splitting the enemy's attention.
function secondaryPressure(g,p,ctx){
 if(!(ctx.config.multiProngAttack||ctx.config.playbook?.multiProng)||!p.operation||p.operation.phase!=='advance'||p.aiSecondary)return;
 if(g.time<(p.nextSecondary||300))return;
 const mainTarget=p.operation.target,assigned=new Set([...p.operation.ids,...(p.defenseIds||[]),...detachedIds(p)]);
 const available=ctx.military.filter(u=>!assigned.has(u.id)&&def(u).damage>0&&u.hp>u.maxHp*.7&&!u.returning&&!(u.aiScoutUntil>g.time)&&!(u.aiWithdrawUntil>g.time));
 if(available.length<(ctx.config.grade>=15?3:4))return;
 // Find a target far from the main attack
 const alt=(ctx.targets||[]).find(t=>{
  if(t.id===mainTarget.id||dist(t,mainTarget)<=15)return false;
  const guards=ctx.knownEnemies.filter(e=>dist(e,t)<11&&g.time-e.seenAt<65);
  const small=available.slice(0,Math.min(5,available.length-1));
  if(power(g,guards,small)>power(g,small,guards)*.65)return false;
  const probe=small.find(u=>!def(u).air)||small[0];if(!probe)return false;
  const goal=g.approach(probe,t,1);return dist(g.path(probe,goal).at(-1)||probe,goal)<3;
 });
 if(!alt)return;
 const force=available.sort((a,b)=>dist(a,alt)-dist(b,alt)).slice(0,Math.min(available.length-1,ctx.config.grade>=15?5:4));
 p.aiSecondary={ids:force.map(u=>u.id),target:alt.id,goal:{x:alt.x,y:alt.y},started:g.time};
 g.order(force.map(u=>u.id),{kind:'attackMove',x:alt.x,y:alt.y,formation:'wedge'});
 p.plan='Applying pressure on a secondary objective while the main force engages';
}
function tickSecondary(g,p,ctx){
 if(!p.aiSecondary)return;
 const s=p.aiSecondary,units=s.ids.map(id=>g.entity(id)).filter(u=>u&&u.hp>0&&!p.defenseIds?.includes(u.id)),visible=ctx.enemy.find(e=>e.id===s.target),target=visible||(ctx.targets||[]).find(e=>e.id===s.target);
 if(!units.length||g.time-s.started>90||!target||!visible&&g.visible(p.id,target)){
  if(units.length)g.order(units.map(u=>u.id),{kind:'attackMove',...p.home});
  p.aiSecondary=null;p.nextSecondary=g.time+40;return;
 }
 // Withdraw if too much opposition
 const guards=ctx.enemy.filter(e=>def(e).damage>0&&dist(e,target)<10);
 if(guards.length&&power(g,guards,units)>power(g,units,guards)*1.2){
  g.order(units.map(u=>u.id),{kind:'attackMove',...fallbackPoint(g,p,units)});
  p.aiSecondary=null;p.nextSecondary=g.time+30;return;
 }
}
function step(g,p,ctx){ctx.config={...config(g,p),...ctx.config};ctx.knownEnemies=ctx.knownEnemies||[];teams?.prepare(g,p,ctx);ambush(g,p,ctx);if(p.aiAmbush){const held=new Set([p.aiAmbush.bait,...p.aiAmbush.guards]);ctx={...ctx,military:ctx.military.filter(u=>!held.has(u.id))};}defend(g,p,ctx);raid(g,p,ctx);raidExtra(g,p,ctx);reassess(g,p,ctx);exploitBreach(g,p,ctx);if(p.operation)operationStep(g,p,ctx.enemy);if(!p.operation)chooseAttack(g,p,ctx);secondaryPressure(g,p,ctx);tickSecondary(g,p,ctx);reinforce(g,p,ctx);micro(g,p,ctx);}
root.FractureAICombat={step,chooseAttack,exploitBreach,operationStep,power,firingCandidates,safePursuit,micro,ambush,siegeScreen,reinforce,secondaryPressure,tickSecondary,defend,raid,raidExtra,detachedIds};if(typeof module!=='undefined')module.exports=root.FractureAICombat;
})(globalThis);
