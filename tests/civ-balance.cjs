'use strict';
// Civilization balance round-robin: every civilization plays every other, on both starting sides,
// across several layouts, both AIs at the same difficulty, no bonuses. Runs games in parallel worker
// processes. Time limits are not wins: they are scored separately by surviving value.
//
//   node tests/civ-balance.cjs [--sides 1 --flip N] [--early-stop] [--workers 4] [--seconds 1500] [--size 100] [--difficulty standard]
//        [--layouts natural,rivers,steppes] [--seeds 1] [--only humans,wizards] [--out docs/civ-balance.json]
//
// A single game:  node tests/civ-balance.cjs --game '<json spec>'
const fs=require('fs'),path=require('path'),{fork}=require('child_process');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>=0?process.argv[i+1]:fallback;};

function playGame(spec){
 const D=require('../src/data.js'),{Game}=require('../src/simulation.js');
 const opts={size:spec.size,seed:spec.seed,layout:spec.layout,factions:spec.factions,difficulty:spec.difficulty,resourceAmount:spec.resourceAmount??2,startingResources:spec.startingResources!==false,neutralSettlements:spec.settlements!==false,resourcePlacement:spec.resourcePlacement||'random',spectate:true};if(spec.theme)opts.theme=spec.theme;const g=new Game(opts);
 g.players.forEach(p=>{p.ai=true;p.aiDifficulty=spec.difficulty;});
 // Free-for-all: every per-player measure covers all players, not just two.
 const P=g.players.map((_,i)=>i),foesOf=o=>P.filter(i=>i!==o&&g.players[i].team!==g.players[o].team),liveFoe=o=>foesOf(o).find(i=>g.players[i].defeatedAt==null)??foesOf(o)[0];
 const start=Date.now();let error=null;
 // Is the AI really playing? Count powers cast, and watch for stalls: 4+ minutes alive with no gathering and no training.
 const casts=P.map(()=>({})),up=g.usePower.bind(g);g.usePower=(...a)=>{const r=up(...a);if(r?.ok){const b=g.entity(a[0]);if(b&&casts[b.owner]){const pd=D.buildings[b.type]?.powers?.find(p=>p.key===a[1]);const k=pd?.patron?'patron':pd?.signature?'signature':'building';casts[b.owner][k]=(casts[b.owner][k]||0)+1;}}return r;};
 // Idleness, sampled every 5 s: unit-seconds with no order (idle) and with a movement order but no movement (stuck),
 // separately for workers and army; every stall of 4+ minutes and all time spent in stalls of 1+ minute; and the
 // economy milestones a strong player races for (first deep mine, three Ore collectors working at once).
 const idle=P.map(()=>({workerIdle:0,workerAll:0,armyIdle:0,armyStuck:0,armyAll:0,stalls:0,stallTime:0,inStall:0,deepMineAt:null,ore3At:null})),lastPos=new Map();
 const sampleIdle=()=>{for(const o of P){if(g.players[o].defeatedAt!=null)continue;const m=idle[o];let ore=0;for(const e of g.entities){if(e.owner!==o||e.hp<=0)continue;const d=g.def(e);if(!d)continue;
   if(e.kind==='building'){if((e.progress??1)>=1){if(d.kind==='deepMine'&&m.deepMineAt===null)m.deepMineAt=Math.round(g.time);if((d.kind==='extractor'||d.kind==='deepMine')&&d.resource==='ore'&&g.entities.some(n=>n.kind==='resource'&&n.resource===0&&n.amount>0&&Math.max(Math.abs(n.x-e.x),Math.abs(n.y-e.y))<1.05))ore++;}continue;}
   if(e.kind!=='unit'||e.embarkedBy)continue;const k=e.order?.kind,noOrder=!k||k==='stop'||k==='idle',was=lastPos.get(e.id),moved=was?Math.hypot(e.x-was.x,e.y-was.y):1;lastPos.set(e.id,{x:e.x,y:e.y});
   if(d.worker||d.builder&&!(d.damage>0)){m.workerAll+=5;if(noOrder)m.workerIdle+=5;}else if(d.damage>0&&!d.transport){m.armyAll+=5;if(noOrder)m.armyIdle+=5;else if(['move','attackMove'].includes(k)&&moved<.2)m.armyStuck+=5;}}
  if(ore>=3&&m.ore3At===null)m.ore3At=Math.round(g.time);}};
 // Resource starvation: every 30 s, for each resource, if nothing of it was gathered in the last 30 s and the stock is
 // short (under 60, or under 120 for Ore), the cause is classified from the actual game state. Episodes of 2+ minutes
 // are recorded with their dominant cause. The report maps causes to remedies.
 const starve=P.map(()=>({last:[0,0,0,0],run:[null,null,null,null],episodes:[]}));
 const starveCause=(o,r)=>{const p=g.players[o],name=D.resources[r],f=D.factions[p.faction];const own=g.entities.filter(e=>e.owner===o&&e.hp>0);
  const cols=own.filter(b=>b.kind==='building'&&(b.progress??1)>=1&&['extractor','deepMine'].includes(g.def(b)?.kind)&&g.def(b).resource===name);
  if(cols.some(b=>g.def(b).kind==='deepMine'))return'deep mine without miners';
  const live=cols.filter(b=>g.entities.some(n=>n.kind==='resource'&&n.resource===r&&n.amount>0&&Math.max(Math.abs(n.x-b.x),Math.abs(n.y-b.y))<1.05));
  const workers=own.filter(u=>u.kind==='unit'&&(g.def(u)?.worker));
  if(live.length)return p.faction==='machines'||workers.length?'workers not sent to its collectors':'no workers';
  const kn=Object.values(p.knowledge||{}).filter(n=>n.kind==='resource'&&n.resource===r&&n.amount>150);
  const claimed=n=>g.entities.some(b=>b.kind==='building'&&b.hp>0&&b.owner!==o&&Math.max(Math.abs(b.x-n.x),Math.abs(b.y-n.y))<1.05);
  const free=kn.filter(n=>!claimed(n)),cd=f.buildings.find(b=>b.kind==='extractor'&&b.resource===name);
  const exhausted=cols.length>0,deepTech=p.tech.includes(f.id+'_deep_extraction');
  if(exhausted&&!free.length)return deepTech?'deposits spent, deep mine not built':'deposits spent, no deep extraction research';
  if(!kn.length)return'no known deposit';
  if(!free.length)return'only enemy-held deposits known';
  if(cd&&cd.cost.some((v,i)=>p.stock[i]<v))return'cannot afford a collector';
  return cols.length?'deposits spent, new collector not built':'no collector built';};
 // Play-by-play, the same reading as a human replay: economy milestones, workforce and its recovery, supply blocks,
 // idle factories with money banked, unspent bank, where units die, attack sizes and outcomes, and unit tiers.
 const book=P.map(()=>({ms:{},workersPeak:0,workersLow:null,workersNow:0,rebuilt:null,capped:0,idleFactory:0,bankAvg:0,bankHigh:0,samples:0,deaths:{home:0,enemyBase:0,field:0},killed:0}));
 const homeOf=o=>{const b=g.entities.find(e=>e.owner===o&&e.kind==='building'&&g.def(e)?.kind==='hq'&&e.hp>0);return b||g.players[o].home||null;};const homes=P.map(homeOf);
 const rec0=g.recordMatchEvent?.bind(g);g.recordMatchEvent=(t,d)=>{if(t==='loss'&&d&&book[d.owner]&&D.units[d.unitType]&&!D.units[d.unitType].worker){const o=d.owner,b=book[o],near=(h)=>h&&Math.hypot(d.x-h.x,d.y-h.y)<20;b.deaths[near(homes[o])?'home':foesOf(o).some(i=>near(homes[i]))?'enemyBase':'field']++;if(d.attacker!=null&&d.attacker!==o&&book[d.attacker])book[d.attacker].killed++;}return rec0?.(t,d);};
 const mark=(o,k)=>{if(book[o].ms[k]==null)book[o].ms[k]=Math.round(g.time);};
 const sampleBook=()=>{for(const o of P){const p=g.players[o];if(p.defeatedAt!=null)continue;const b=book[o],f=D.factions[p.faction];let workers=0,oreCols=0,res=new Set(),factories=0,idleF=0;
  for(const e of g.entities){if(e.owner!==o||e.hp<=0)continue;const d=g.def(e);if(!d)continue;
   if(e.kind==='unit'){if(d.worker)workers++;else if(d.damage>0&&!d.transport)mark(o,'firstSoldier');continue;}
   if(e.kind!=='building'||(e.progress??1)<1)continue;
   if(d.kind==='extractor'||d.kind==='deepMine'){res.add(d.resource);if(d.resource==='ore')oreCols++;}
   if(['inf','counter','armor','air','elite'].includes(d.kind)){factories++;if(!(e.queue||[]).length)idleF++;}}
  if(oreCols>=1)mark(o,'oreCollector1');if(oreCols>=3)mark(o,'oreCollector3');if(res.size>=4)mark(o,'allFour');if(factories>=2)mark(o,'factory2');
  if(p.tech.includes(f.id+'_economy'))mark(o,'economyTech');if(p.tech.includes(f.id+'_deep_extraction'))mark(o,'deepTech');
  if((p.aiState?.attackHistory||[]).length||p.operation?.phase==='advance')mark(o,'firstAttack');
  b.workersNow=workers;b.workersPeak=Math.max(b.workersPeak,workers);if(b.workersPeak>=6&&workers<=b.workersPeak*.5){b.workersLow=b.workersLow==null?workers:Math.min(b.workersLow,workers);if(b.rebuilt==null)b.rebuilt=false;b.dropAt??=Math.round(g.time);}
  if(b.rebuilt===false&&workers>=b.workersPeak*.8){b.rebuilt=true;b.rebuildTime=Math.round(g.time)-b.dropAt;}
  const stock=p.stock[0]+p.stock[1]+p.stock[2]+p.stock[3],cap=g.capacity(o),pop=g.population(o);
  if(cap<200&&pop>=cap-1&&p.stock[0]>=100)b.capped+=5;if(idleF&&p.stock[0]>=200)b.idleFactory+=5*idleF;
  b.samples++;b.bankAvg+=(stock-b.bankAvg)/b.samples;if(stock>=1500)b.bankHigh+=5;}};
 // Wall holes, every 60 s: each cell of every planned wall line (town ring or choke) that an enemy can walk through.
 // A line counts once construction on it has begun; the measure is how long walls stay open, not how many there are.
 const wallsOf=P.map(()=>({holeTime:0,started:null,sealedAt:null,holesEnd:null,cellsEnd:0,lines:0,maxHoles:0,townChecks:0,breached:0,trapped:0,breachEnd:null,trappedEnd:null}));
 // The real test of a walled town: can an enemy walk from outside the ring to the headquarters, and can our own units
 // walk from the headquarters out past the ring (through the gates)? Searched on the actual map with the game's own
 // blocking rules (8 directions, no squeezing between two diagonal blocks, no step across a cliff of 2+ levels).
 const reach=(owner,starts,goal,box)=>{const [x0,y0,x1,y1]=box,w=x1-x0+1,seen=new Uint8Array(w*(y1-y0+1)),q=[];const ok=(x,y)=>x>=x0&&y>=y0&&x<=x1&&y<=y1&&!g.blocked(x+.5,y+.5,false,owner,true);
  for(const [x,y] of starts)if(ok(x,y)&&!seen[(y-y0)*w+x-x0]){seen[(y-y0)*w+x-x0]=1;q.push(x,y);}
  for(let i=0;i<q.length;i+=2){const x=q[i],y=q[i+1];if(goal(x,y))return true;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(!ok(nx,ny)||g.cliffBetween(x,y,nx,ny)||dx&&dy&&(!ok(x+dx,y)||!ok(x,y+dy)||g.cliffBetween(x,y,x+dx,y)||g.cliffBetween(x,y,x,y+dy)))continue;const k=(ny-y0)*w+nx-x0;if(seen[k])continue;seen[k]=1;q.push(nx,ny);}}return false;};
 const townTest=(o,plan)=>{const hq=g.entities.find(e=>e.owner===o&&e.kind==='building'&&e.hp>0&&g.def(e)?.kind==='hq'&&Math.max(Math.abs(e.x-plan.x),Math.abs(e.y-plan.y))<=Math.max(...plan.cells.map(q=>Math.max(Math.abs(q.x-plan.x),Math.abs(q.y-plan.y))))-1);if(!hq)return null;
  const R=Math.max(...plan.cells.map(q=>Math.max(Math.abs(q.x-plan.x),Math.abs(q.y-plan.y)))),cx=Math.floor(plan.x),cy=Math.floor(plan.y),m=R+5,box=[Math.max(1,cx-m),Math.max(1,cy-m),Math.min(g.n-2,cx+m),Math.min(g.n-2,cy+m)];
  const hs=Math.ceil((g.def(hq).size||1))+1,nearHq=(x,y)=>Math.abs(x+.5-hq.x)<=hs&&Math.abs(y+.5-hq.y)<=hs,outside=(x,y)=>Math.max(Math.abs(x-cx),Math.abs(y-cy))>=R+3;
  const border=[];for(let x=box[0];x<=box[2];x++)border.push([x,box[1]],[x,box[3]]);for(let y=box[1];y<=box[3];y++)border.push([box[0],y],[box[2],y]);
  const home=[];for(let y=Math.floor(hq.y)-hs;y<=Math.floor(hq.y)+hs;y++)for(let x=Math.floor(hq.x)-hs;x<=Math.floor(hq.x)+hs;x++)home.push([x,y]);
  // The enemy walks from its own base over the whole map, so closed pockets beside the ring do not count as outside;
  // our units must get well past the ring (12 tiles).
  const foes=foesOf(o),foe=g.entities.find(e=>foes.includes(e.owner)&&e.kind==='building'&&e.hp>0&&g.def(e)?.kind==='hq')||g.entities.find(e=>foes.includes(e.owner)&&e.kind==='unit'&&e.hp>0&&!g.def(e)?.air);
  const all=[1,1,g.n-2,g.n-2],fs=[];if(foe){const r=Math.ceil(g.def(foe).size||1)+1;for(let y=Math.floor(foe.y)-r;y<=Math.floor(foe.y)+r;y++)for(let x=Math.floor(foe.x)-r;x<=Math.floor(foe.x)+r;x++)fs.push([x,y]);}
  const far=(x,y)=>Math.max(Math.abs(x-cx),Math.abs(y-cy))>=R+12,wide=[Math.max(1,cx-R-13),Math.max(1,cy-R-13),Math.min(g.n-2,cx+R+13),Math.min(g.n-2,cy+R+13)];
  return{breach:fs.length?reach(foe.owner,fs,nearHq,all):false,exit:reach(o,home,far,wide)||!fs.length};};
 const sampleHoles=()=>{for(const o of P){const p=g.players[o],w=wallsOf[o];if(p.defeatedAt!=null)continue;const plans=p.aiLogistics?.defensePlans||[];let cells=0,holes=0,lines=0;
  for(const plan of plans){const built=plan.cells.some(q=>g.entities.some(b=>b.owner===o&&b.kind==='building'&&b.hp>0&&g.def(b)?.kind==='wall'&&Math.floor(b.x)===Math.floor(q.x)&&Math.floor(b.y)===Math.floor(q.y)));if(!built)continue;lines++;
   for(const q of plan.cells){cells++;if(!g.blocked(q.x,q.y,false,liveFoe(o),true))holes++;}}
  if(!lines)continue;
  for(const plan of plans.filter(a=>a.kind==='town')){const t=townTest(o,plan);if(!t)continue;w.townChecks++;if(t.breach)w.breached++;if(!t.exit)w.trapped++;w.breachEnd=t.breach;w.trappedEnd=!t.exit;}
  w.started??=Math.round(g.time);w.lines=lines;w.cellsEnd=cells;w.holesEnd=holes;w.maxHoles=Math.max(w.maxHoles,holes);if(holes)w.holeTime+=60;else w.sealedAt??=Math.round(g.time);}};
 const sampleStarve=()=>{for(const o of P){const p=g.players[o],st=starve[o];if(p.defeatedAt!=null)continue;for(let r=0;r<4;r++){const got=p.gathered[r]-st.last[r];st.last[r]=p.gathered[r];
   const short=p.stock[r]<(r===0?120:60);if(got<1&&short&&g.time>90){const c=starveCause(o,r);if(!st.run[r])st.run[r]={r,start:Math.round(g.time-30),causes:{}};st.run[r].causes[c]=(st.run[r].causes[c]||0)+30;}
   else if(st.run[r]){closeStarve(st,r);}}}};
 const closeStarve=(st,r)=>{const e=st.run[r];st.run[r]=null;const len=Object.values(e.causes).reduce((a,b)=>a+b,0);if(len>=120)st.episodes.push({resource:D.resources[r],start:e.start,length:len,cause:Object.entries(e.causes).sort((a,b)=>b[1]-a[1])[0][0],causes:e.causes});};
 const marks=P.map(()=>({t:0,v:0})),stall=P.map(()=>0),peak=P.map(()=>0),trained=o=>Object.values(g.players[o].matchStats?.trained||{}).reduce((a,b)=>a+b,0),activity=o=>g.players[o].gathered.reduce((a,b)=>a+b,0)+trained(o)*50;
 // A game is decided when one side has been overwhelmingly ahead (5x the value, the other down to a token army)
 // for two minutes: it is scored as that side's win instead of playing out the hunt for the last buildings.
 let leadSince=null,leader=null,early=false;const quickValue=o=>{let v=0,army=0;for(const e of g.entities){if(e.owner!==o||e.hp<=0)continue;const d=g.def(e);if(!d?.cost)continue;v+=d.cost[0]+d.cost[1]*1.5+d.cost[2]*1.5+d.cost[3]*3;if(e.kind==='unit'&&!d.worker)army++;}return{v,army};};
 // Maneuver track for the qualitative review: every armed unit's position every 5 s (only when saving analysis).
 const track=[],trackTypes={};let nextTrack=0;const sampleTrack=()=>{const u=[];for(const e of g.entities){if(e.kind!=='unit'||e.hp<=0||e.owner==null||e.owner<0)continue;const d=g.def(e);if(!d||!(d.damage>0)&&!d.transport)continue;if(d.worker&&!(d.damage>8))continue;trackTypes[e.id]=e.type;u.push([e.owner,e.id,Math.round(e.x*10)/10,Math.round(e.y*10)/10,e.embarkedBy?1:0]);}track.push({t:Math.round(g.time),u});};
 // A log-limited game (--log-stop) ends when its analysis log fills, before any event is compacted away: a complete
 // record of the opening and middle, where a full-length game shows how matches end.
 let logFull=false;
 try{while(g.time<spec.seconds&&g.winner===null){if(spec.logStop&&(g.analysisRecord?.().events.length||0)>=spec.logStop){logFull=true;break;}g.tick(.15);if(spec.analysisOut&&g.time>=nextTrack){nextTrack=g.time+5;sampleTrack();}
  if(Math.floor(g.time/30)!==Math.floor((g.time-.15)/30))for(const o of P){if(g.players[o].defeatedAt!=null)continue;const v=activity(o);if(v>marks[o].v+1){const len=g.time-30-marks[o].t;if(len>=60)idle[o].stallTime+=len;if(len>=240)idle[o].stalls++;marks[o]={t:g.time,v};}else stall[o]=Math.max(stall[o],g.time-marks[o].t);peak[o]=Math.max(peak[o],g.entities.filter(e=>e.owner===o&&e.kind==='unit'&&e.hp>0&&!g.def(e)?.worker).length);}
  if(Math.floor(g.time/5)!==Math.floor((g.time-.15)/5)){sampleIdle();sampleBook();}
  if(Math.floor(g.time/30)!==Math.floor((g.time-.15)/30))sampleStarve();
  if(Math.floor(g.time/60)!==Math.floor((g.time-.15)/60))sampleHoles();
  if(spec.earlyStop&&Math.floor(g.time/10)!==Math.floor((g.time-.15)/10)&&g.time>600){const qv=P.map(o=>g.players[o].defeatedAt==null?quickValue(o):null),lead=P.find(i=>qv[i]&&P.every(j=>j===i||!qv[j]||g.players[j].team===g.players[i].team||qv[i].v>qv[j].v*5&&qv[j].army<=3))??null;
   if(lead===null||lead!==leader){leader=lead;leadSince=lead===null?null:g.time;}else if(g.time-leadSince>=120){g.winner=g.players[lead].team??lead;early=true;break;}}}}catch(e){error=String(e&&e.stack||e).slice(0,400);}
 for(const o of P){const len=(g.players[o].defeatedAt??g.time)-marks[o].t;if(len>=60)idle[o].stallTime+=len;if(len>=240)idle[o].stalls++;}
 for(const st of starve)for(let r=0;r<4;r++)if(st.run[r])closeStarve(st,r);
 // Surviving value: what each side still has on the field and in the bank.
 const value=owner=>{let v=0;for(const e of g.entities){if(e.owner!==owner||e.hp<=0)continue;const d=g.def(e);if(!d?.cost)continue;v+=d.cost.reduce((a,b,i)=>a+b*[1,1.5,1.5,3][i],0)/(e.kind==='unit'&&d.brood||1)*(e.kind==='building'?Math.min(1,e.progress??1):1)*(e.hp/(e.maxHp||e.hp||1));}const p=g.players[owner];return v+p.stock.reduce((a,b,i)=>a+b*[1,1.5,1.5,3][i],0)*.5;};
 const values=P.map(value),techs=g.players.map(p=>p.tech.length),army=P.map(o=>g.entities.filter(e=>e.owner===o&&e.kind==='unit'&&e.hp>0&&!g.def(e)?.worker).length);
 const civTech=g.players.map(p=>p.tech.filter(id=>D.research[id]?.kind==='trait').length);
 // Qualitative review: save the full match analysis record (timeline, plans, events) for this game.
 if(spec.analysisOut)try{g.analysisSnapshot?.();fs.writeFileSync(spec.analysisOut,JSON.stringify({...(g.analysisExport?g.analysisExport():g.analysisRecord()),scores:g.players.map(p=>({id:p.id,faction:p.faction})),currentConfiguration:spec,track,trackTypes}));}catch(e){error=error||String(e);}
 const rec=g.analysisRecord?.();return{...spec,logFull,droppedEvents:rec?.droppedEvents||0,winner:g.winner,seconds:Math.round(g.time),values:values.map(Math.round),techs,army,civTech,abilities:g.players.map(p=>p.aiState?.metrics?.abilities||null),wallMs:Date.now()-start,error,early,
  play:P.map(o=>{const p=g.players[o],k=kind=>p.tech.filter(id=>D.research[id]?.kind===kind).length;return{casts:casts[o],powers:Object.values(casts[o]).reduce((a,b)=>a+b,0),upgrades:k('upgrade'),powerTech:k('power'),patron:k('patron'),civTech:k('trait'),research:p.tech.length,trained:trained(o),peakArmy:peak[o],stall:Math.round(stall[o]),stalls:idle[o].stalls,stallTime:Math.round(idle[o].stallTime),lived:Math.round(g.players[o].defeatedAt??g.time),workerIdlePct:idle[o].workerAll?Math.round(100*idle[o].workerIdle/idle[o].workerAll):null,armyIdlePct:idle[o].armyAll?Math.round(100*idle[o].armyIdle/idle[o].armyAll):null,armyStuckPct:idle[o].armyAll?Math.round(100*idle[o].armyStuck/idle[o].armyAll):null,deepMineAt:idle[o].deepMineAt,ore3At:idle[o].ore3At,starvation:starve[o].episodes,book:(b=>{const p=g.players[o],f=D.factions[p.faction],tr=p.matchStats?.trained||{},units=f.units.filter(u=>!u.worker&&u.damage>0&&!u.transport&&!u.naval);let basic=0,adv=0;for(const [id,n] of Object.entries(tr)){const u=D.units[id];if(!u||u.worker||!(u.damage>0)||u.transport)continue;if(u.cost.slice(1).some(v=>v>0)&&units.indexOf(u)!==0&&units.indexOf(u)!==1)adv+=n;else basic+=n;}
   const own=g.entities.filter(e=>e.owner===o&&e.kind==='building'),cnt=k=>own.filter(e=>g.def(e)?.kind===k).length,deepRes=['oil','aether','rift'].filter(r=>own.some(e=>e.hp>0&&g.def(e)?.kind==='deepMine'&&g.def(e).resource===r));
   return{wallLines:wallsOf[o],walls:cnt('wall'),traps:cnt('trap'),towers:cnt('defense'),markets:cnt('market'),houses:cnt('house'),deepSecondary:deepRes,secondaryGathered:p.gathered.slice(1).map(Math.round),milestones:b.ms,workersPeak:b.workersPeak,workersLow:b.workersLow,workersEnd:b.workersNow,rebuilt:b.rebuilt,rebuildTime:b.rebuildTime??null,cappedTime:b.capped,idleFactoryTime:b.idleFactory,bankAvg:Math.round(b.bankAvg),bankHighTime:b.bankHigh,deaths:b.deaths,kills:b.killed,attacks:(p.aiState?.attackHistory||[]).map(a=>({at:Math.round(a.time),sent:a.sent,survived:a.survived,result:a.result})),advancedShare:basic+adv?Math.round(100*adv/(basic+adv)):null};})(book[o])};})};
}

if(process.argv.includes('--game')){process.stdout.write(JSON.stringify(playGame(JSON.parse(arg('game'))))+'\n');process.exit(0);}
if(process.send&&process.argv.includes('--worker')){process.on('message',spec=>{let r;try{r=playGame(spec);}catch(e){r={...spec,error:String(e)};}process.send(r);});return;}

const D=require('../src/data.js');
const civs=(arg('only')?arg('only').split(','):Object.keys(D.factions)),layouts=arg('layouts','natural,rivers,steppes').split(','),seeds=Number(arg('seeds',1));
const seconds=Number(arg('seconds',1500)),size=Number(arg('size',100)),difficulty=arg('difficulty','standard'),workers=Number(arg('workers',4)),out=arg('out','docs/civ-balance.json');
// --mix: every game draws its own world from its seed (reproducible and recorded with the game): any of the 11
// standard layouts or the 9 world layouts, map size 100-700 (weighted to smaller maps; 500+ get 50% more time), scarce/standard/rich/abundant resources, starting deposits on or off,
// settlements on or off, and random/balanced/contested placement.
const mix=process.argv.includes('--mix'),MIX_LAYOUTS=['natural','mountain-passes','steppes','labyrinth','rivers','narrows','mediterranean','continental','coastal','small-islands','large-islands','kareth-lochs','kareth-canyons','kareth-fjords','elyndra-wildwood','elyndra-terraces','elyndra-lakes','morvane-rifts','morvane-craters','morvane-spires'];
function mixed(seed,seconds){let x=(seed*2654435761>>>0)||1;const r=k=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x%k;};const layout=MIX_LAYOUTS[r(MIX_LAYOUTS.length)],theme=layout.startsWith('elyndra')?'Elyndra':layout.startsWith('morvane')?'Morvane':'Kareth';
 return{layout,theme,resourceAmount:[.5,1,2,4][r(4)],startingResources:r(3)!==0,settlements:r(2)===0,resourcePlacement:['random','balanced','contested'][r(3)],// Bigger maps get longer games: 50 minutes up to 100 tiles, 75 at 200, 90 at 300-400, two hours at 500+.
...(size=>({size,seconds:Math.round(seconds*(size>=500?2.4:size>=300?1.8:size>=200?1.5:1))}))([100,100,200,200,300,400,500,700][r(8)])};}
const specs=[];let n=0;
const sides=Number(arg('sides',2)),flip=Number(arg('flip',0)),earlyStop=process.argv.includes('--early-stop');
for(let i=0;i<civs.length;i++)for(let j=i+1;j<civs.length;j++)for(const layout of layouts)for(let s=0;s<seeds;s++)for(const side of (sides===1?[((i+j+flip)%2)]:[0,1])){const a=civs[i],b=civs[j];specs.push({id:n++,factions:side?[b,a]:[a,b],layout,seed:Number(arg('seedbase',1000))+s*97+layouts.indexOf(layout)*13+i*7+j,size,seconds,difficulty,earlyStop,resourceAmount:Number(arg('resources',1)),startingResources:arg('deposits','on')!=='off',settlements:arg('settlements','on')!=='off',resourcePlacement:arg('placement','random'),...(arg('theme',null)?{theme:arg('theme')}:{})});if(mix)Object.assign(specs.at(-1),mixed(specs.at(-1).seed,specs.at(-1).seconds));}
const results=[],started=Date.now();let next=0;
const save=()=>{const summary=summarize(results);fs.writeFileSync(out,JSON.stringify({settings:{civs,layouts:mix?['mixed']:layouts,seeds,seconds,size,difficulty,mix},summary,results},null,1));};
function summarize(rs){const civ={};for(const c of civs)civ[c]={games:0,wins:0,losses:0,limits:0,limitLead:0,valueShare:0,errors:0};const pair={};
 for(const r of rs){const [a,b]=r.factions;for(const c of [a,b])civ[c].games++;if(r.error){civ[a].errors++;civ[b].errors++;}
  const key=[a,b].sort().join('|');pair[key]??={[a]:0,[b]:0,limits:0};
  if(r.winner===0||r.winner===1){const w=r.factions[r.winner],l=r.factions[1-r.winner];civ[w].wins++;civ[l].losses++;pair[key][w]++;}
  else{civ[a].limits++;civ[b].limits++;pair[key].limits++;const lead=r.values[0]>r.values[1]*1.25?0:r.values[1]>r.values[0]*1.25?1:-1;if(lead>=0)civ[r.factions[lead]].limitLead++;}
  const total=(r.values?.[0]||0)+(r.values?.[1]||0)||1;civ[a].valueShare+=(r.values?.[0]||0)/total;civ[b].valueShare+=(r.values?.[1]||0)/total;}
 for(const c of Object.values(civ)){c.winRate=c.games?c.wins/c.games:0;c.decisiveWinRate=c.wins+c.losses?c.wins/(c.wins+c.losses):null;c.valueShare=c.games?c.valueShare/c.games:0;c.score=c.games?(c.wins+.5*c.limits+.25*(c.limitLead-(c.limits-c.limitLead)))/c.games:0;}
 return{civ,pair};}
function launch(){const w=fork(__filename,['--worker'],{stdio:['ignore','inherit','inherit','ipc']});const feed=()=>{if(next>=specs.length){w.kill();return;}w.send(specs[next++]);};w.on('message',r=>{results.push(r);const done=results.length;const el=(Date.now()-started)/1000;process.stdout.write(`[${done}/${specs.length}] ${r.factions.join(' v ')} ${r.layout} -> ${r.winner===null?'time limit':r.factions[r.winner]} (${r.seconds}s, ${Math.round(r.wallMs/1000)}s wall)${r.error?' ERROR '+r.error.slice(0,80):''} eta ${Math.round(el/done*(specs.length-done)/60)}m\n`);save();feed();});feed();}
console.log(`civ-balance: ${specs.length} games, ${workers} workers, ${seconds}s each, ${layouts.join('/')}, ${difficulty}`);
for(let i=0;i<Math.min(workers,specs.length);i++)launch();
process.on('exit',()=>{save();const s=summarize(results);console.log('\nCivilization       games  wins  losses limits  win%  decisive%  value');for(const [c,v] of Object.entries(s.civ).sort((a,b)=>b[1].score-a[1].score))console.log(c.padEnd(18),String(v.games).padStart(5),String(v.wins).padStart(5),String(v.losses).padStart(7),String(v.limits).padStart(6),(v.winRate*100).toFixed(0).padStart(5),(v.decisiveWinRate==null?'-':(v.decisiveWinRate*100).toFixed(0)).padStart(10),v.valueShare.toFixed(2).padStart(6));});
