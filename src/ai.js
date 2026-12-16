'use strict';
// Shared strategic perception. All plans use the same private fog knowledge as a player.
(function(root){
const D=root.FD||(typeof require!=='undefined'?require('./data.js'):null),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Ordered from a forgiving learning opponent to the strongest challenge controller.
// `grade` is the competence rank that every capability gate reads. It is deliberately
// decoupled from `level` (the menu position) so that the ladder can be recalibrated
// without silently moving behaviour between tiers. Standard carries grade 10: it is the
// former Apocalypse controller, preserved exactly, and now the reference baseline.
const levels=[
 // id,name,grade,think,workerTarget,maxMilitary,minAttack,attackRatio,memory,scouts,techPace,productionLimit
 ['gentle','Sandbox',1,4,7,16,12,1.85,35,1,1.8,1],
 ['relaxed','Relaxed',2,3.2,9,24,11,1.6,40,1,1.5,1],
 ['easy','Easy',4,2.4,10,32,9,1.4,45,1,1.25,2],
 ['standard','Standard',10,.3,32,136,6,1.0,180,3,.8,4],
 ['challenging','Standard',11,.3,32,136,6,1.0,180,3,.8,4],
 ['veteran','Veteran',12,.3,32,136,6,1.0,180,3,.8,4],
 ['expert','Expert',13,.3,32,136,6,1.0,180,3,.8,4],
 ['master','Master',14,.3,32,136,6,1.0,180,3,.8,4],
 ['nightmare','Nightmare',15,.3,32,136,6,1.0,180,3,.8,4],
 ['apocalypse','Apocalypse',16,.3,32,136,6,1.0,180,3,.8,4]
].map(([id,name,grade,think,workerTarget,maxMilitary,minAttack,attackRatio,memory,scouts,techPace,productionLimit],index)=>{
 const level=index+1,profile={id,name,level,grade,think,workerTarget,maxMilitary,minAttack,attackRatio,memory,scouts,techPace,productionLimit:grade>=9?Math.min(13,grade-3):productionLimit,
  economyRates:Object.freeze({gather:1,production:1}),
  adaptiveEconomy:grade>=5,forecastFire:grade>=7,screenArtillery:grade>=8,domainMicro:grade>=6,
  investmentBuffer:grade>=5?1+(grade-5)*.16:0,
  tacticalInterval:Math.max(.3,2.4-(grade-4)*.35),
  counterWeight:Math.max(0,Math.min(1.2,(grade-3)/7)),constructionCrew:grade>=9?3:grade>=6?2:1,
  focusFire:grade>=4,kite:grade>=4,abilities:grade>=4,flank:grade>=6,splashFocus:grade>=8,
  retreatRatio:grade<=3?1.55:grade<=5?1.4:grade<=7?1.28:1.2,
  withdrawHealth:grade>=8?.3:.24,regroupDelay:Math.max(10,34-grade*2),attackDelay:Math.max(10,48-grade*4),
  assembleTime:grade>=8?12:20,reinforceDelay:grade>=8?10:18,reinforceMinimum:grade>=8?4:5,reinforceReserve:grade>=8?1:2,
  flankFraction:grade>=8?.32:.25,flankLimit:grade>=8?8:5,
  // Collection capacity: how many paid collection sites per resource the controller will
  // charter, how early it starts and how many workers it wants before expanding. These are
  // purchased under ordinary rules; nothing here changes prices, rates or yields.
  expansionLimit:3,expansionAt:110,expansionWorkers:9,expansionSites:1,
  // Stronger controllers earn their edge from more reliable information and
  // deliberate use of terrain, never from modified economic or combat rules.
  intelligenceLed:grade>=11,intelFreshness:grade>=14?55:70,
  fortifyApproaches:grade>=12,operationalMemory:grade>=16,
  // Home defence: hold back a real share of the army. Crude fixed share at low grades;
  // capable grades size the guard against observed enemy strength.
  garrisonFraction:grade<=2?.12:grade<=4?.16:.18,adaptiveGarrison:grade>=11};
 // Standard preserves the former Apocalypse profile verbatim. Levels below it are
 // progressively less capable; levels above it add collection reach and decision
 // commitment, the two competences the former ladder had saturated.
 const tuning={
  // Gentle (Sandbox): learning mode — slow, small army, no micro, no aggression for 10 minutes.
  gentle:{think:6,workerTarget:16,maxMilitary:20,minAttack:4,attackRatio:1.5,techPace:3.6,
   attackNotBefore:600,expansionLimit:3,expansionAt:200,expansionWorkers:6,
   focusFire:false,kite:false,abilities:false,flank:false,domainMicro:false,
   splashFocus:false,forecastFire:false,screenArtillery:false},

  // Relaxed: basic economy, small army, no micro — attacks but won't outplay anyone.
  relaxed:{think:4.5,workerTarget:22,maxMilitary:32,minAttack:6,attackRatio:1.3,techPace:2,productionLimit:1,
   expansionLimit:4,expansionAt:160,expansionWorkers:6,
   focusFire:false,kite:false,abilities:false,flank:false,domainMicro:false,
   splashFocus:false,forecastFire:false,screenArtillery:false},

  // Easy: a thin economy and a slow hand — it usually loses the first fight it picks.
  easy:{think:3,workerTarget:28,maxMilitary:48,minAttack:6,attackRatio:1.15,techPace:2,
   expansionLimit:5,expansionAt:130,expansionWorkers:7,
   // Weaker by decisions, not by getting stuck: slow tech and a smaller standing army leave it
   // light for the first fight that decides the game, its choices come infrequently so it reacts
   // late, one production building per kind, late expansion, no focus fire, kiting or abilities,
   // and a defence that only rouses once the enemy reaches the headquarters. Its collector reach
   // still lets income grow; techPace stays at Relaxed's 2 so the ladder stays monotone.
   productionLimit:1,focusFire:false,kite:false,abilities:false,lateDefense:true,recoveryCoordination:true},

  // Standard: the baseline — solid all-around play. Everything below gates off Standard features.
  standard:{techPace:.7,think:.15,workerTarget:40,maxMilitary:156,investmentBuffer:.55,
   macroForecast:true,battleAssessment:true,pressureProduction:true,recoveryCoordination:true,
   expansionLimit:6,expansionAt:110,expansionWorkers:9},

  // Challenging: Standard + commitment + adaptive garrison + early raids.
  // NEW: starts counterattacking after a successful defense, scouts more aggressively.
  challenging:{secureFirstIncome:true,homeTowers:true,resourceDefense:true,operationalPriorities:true,renewableUpgradeBudget:true,boundedRecon:true,
   // Decision competences (economic judgement, finishing, timing): see ai.js helpers.
   goalRealism:true,spendDown:true,spendDownFloat:260,timingPush:true,adaptivePush:true,fieldControl:true,fieldShare:.2,techPace:.7,think:.14,workerTarget:44,maxMilitary:170,investmentBuffer:.5,
   macroForecast:true,battleAssessment:true,pressureProduction:true,recoveryCoordination:true,
   commitment:true,adaptiveGarrison:true,
   counterattackAfterDefense:true,  // NEW: launches attack right after repelling enemy
   aggressiveScouts:true,           // NEW: scouts push deeper into enemy territory
   expansionLimit:7,expansionAt:100,expansionWorkers:8,memory:200,scouts:4},

  // Veteran: Challenging + counter-production + choke point awareness.
  // NEW: picks unit composition to counter what it sees, fortifies choke points with towers.
  veteran:{
   // Decision competences (economic judgement, finishing, timing): see ai.js helpers.
   goalRealism:true,spendDown:true,spendDownFloat:160,timingPush:true,adaptivePush:true,fieldControl:true,fieldShare:.2,workforceSpend:true,huntSweep:true,techPace:.7,think:.13,workerTarget:48,maxMilitary:185,investmentBuffer:.45,
   macroForecast:true,battleAssessment:true,pressureProduction:true,recoveryCoordination:true,
   commitment:true,adaptiveGarrison:true,counterattackAfterDefense:true,aggressiveScouts:true,
   counterProduction:true,          // NEW: builds units that counter enemy composition
   chokePointTowers:true,           // NEW: builds towers at choke points
   expansionLimit:7,expansionAt:92,expansionWorkers:7,memory:220,scouts:4},

  // Expert: Veteran + economic raids + multi-prong attacks.
  // NEW: sends fast units to kill enemy workers/extractors while main army fights.
  expert:{
   // Decision competences (economic judgement, finishing, timing): see ai.js helpers.
   goalRealism:true,spendDown:true,spendDownFloat:160,timingPush:true,adaptivePush:true,workforceSpend:true,huntSweep:true,armyAware:true,fieldControl:true,homeTowers:true,techPace:.7,think:.12,workerTarget:52,maxMilitary:200,investmentBuffer:.4,
   macroForecast:true,battleAssessment:true,pressureProduction:true,recoveryCoordination:true,
   commitment:true,adaptiveGarrison:true,counterattackAfterDefense:true,aggressiveScouts:true,
   counterProduction:true,chokePointTowers:true,
   economicRaids:true,             // NEW: raids target extractors & depots, not just workers
   multiProngAttack:true,          // NEW: splits force to attack from two directions
   expansionLimit:7,expansionAt:84,expansionWorkers:7,memory:240,scouts:4},

  // Master: Expert + choke point traps + reserve management + emergency production.
  // NEW: plants traps at narrow passes, keeps a reserve force for opportunities.
  master:{
   // Decision competences (economic judgement, finishing, timing): see ai.js helpers.
   goalRealism:true,spendDown:true,spendDownFloat:140,timingPush:true,adaptivePush:true,workforceSpend:true,huntSweep:true,armyAware:true,fieldControl:true,homeTowers:true,productionGrowth:true,techPace:.7,think:.11,workerTarget:56,maxMilitary:215,investmentBuffer:.36,
   macroForecast:true,battleAssessment:true,pressureProduction:true,recoveryCoordination:true,
   commitment:true,adaptiveGarrison:true,counterattackAfterDefense:true,aggressiveScouts:true,
   counterProduction:true,chokePointTowers:true,economicRaids:true,multiProngAttack:true,
   chokePointTraps:true,           // NEW: plants traps at narrow passes
   reserveForce:true,              // NEW: keeps a tactical reserve for counterattacks/flanks
   emergencyProduction:true,       // NEW: builds extra production after repeated failures
   expansionLimit:7,expansionAt:78,expansionWorkers:6,memory:260,scouts:5},

  // Nightmare: Master + relentless pressure + map-wide harassment + tech rushing.
  // NEW: never lets up — constant raids, attacks while rebuilding, hits everywhere.
  nightmare:{
   // Decision competences (economic judgement, finishing, timing): see ai.js helpers.
   goalRealism:true,spendDown:true,spendDownFloat:110,timingPush:true,adaptivePush:true,workforceSpend:true,huntSweep:true,armyAware:true,fieldControl:true,homeTowers:true,productionGrowth:true,decoyFeint:true,armyEdge:1.3,techPace:.65,think:.10,workerTarget:60,maxMilitary:230,investmentBuffer:.32,
   macroForecast:true,battleAssessment:true,pressureProduction:true,recoveryCoordination:true,
   commitment:true,adaptiveGarrison:true,counterattackAfterDefense:true,aggressiveScouts:true,
   counterProduction:true,chokePointTowers:true,economicRaids:true,multiProngAttack:true,
   chokePointTraps:true,reserveForce:true,emergencyProduction:true,
   relentlessPressure:true,        // NEW: attacks again immediately after retreating
   simultaneousRaids:true,         // NEW: runs 2 raid squads at once
   techRush:true,                  // NEW: prioritizes upgrades before maxing economy
   expansionLimit:8,expansionAt:72,expansionWorkers:6,memory:280,scouts:5,
   regroupDelay:7,retreatRatio:1.15,flankFraction:.38,flankLimit:10},

  // Apocalypse: Nightmare plus adaptive operational planning; strength is measured in matches.
  // Uses observed opportunities, paid counters and persistent reconnaissance.
  apocalypse:{
   // Decision competences (economic judgement, finishing, timing): see ai.js helpers.
   goalRealism:true,spendDown:true,spendDownFloat:80,timingPush:true,adaptivePush:true,workforceSpend:true,huntSweep:true,armyAware:true,fieldControl:true,homeTowers:true,productionGrowth:true,decoyFeint:true,economicTargeting:true,armyEdge:1.35,feintSize:5,fieldShare:.3,techPace:.6,think:.08,workerTarget:64,maxMilitary:250,investmentBuffer:.25,
   macroForecast:true,battleAssessment:true,pressureProduction:true,recoveryCoordination:true,
   commitment:true,adaptiveGarrison:true,counterattackAfterDefense:true,aggressiveScouts:true,
   counterProduction:true,chokePointTowers:true,economicRaids:true,multiProngAttack:true,
   chokePointTraps:true,reserveForce:true,emergencyProduction:true,
   relentlessPressure:true,simultaneousRaids:true,techRush:true,
   precisionStrike:true,           // NEW: targets the weakest point of enemy defense
   fullMapControl:true,            // NEW: maintains vision over entire map with scout rotation
   adaptiveComposition:true,       // NEW: shifts entire army composition mid-game based on threats
   expansionLimit:10,expansionAt:60,expansionWorkers:5,memory:360,scouts:6,
   regroupDelay:5,retreatRatio:1.1,flankFraction:.42,flankLimit:12,
   reinforceDelay:6,reinforceMinimum:2,reinforceReserve:0,assembleTime:8}
 };
 // Cumulative decision skills; Standard and all lower profiles remain unchanged.
 const skills=grade>10?{firingDiscipline:true,volleyAllocation:grade>=12,
  localEngagement:grade>=13,cooldownManeuver:grade>=14,
  threatEfficiency:grade>=15,screenedAdvance:grade>=16}:{};
 // Tactical repertoire is cumulative. It adds choices, never economic or combat multipliers.
 const rank=id==='gentle'?0:id==='relaxed'?1:id==='easy'?2:id==='standard'?3:4;
 const playbook=Object.freeze({rank,fortifications:rank>=1,chokepoints:rank>=3,raids:rank>=1,flanking:rank>=2,ambushes:rank>=2,economicDenial:rank>=3,attrition:rank>=3,feints:rank>=4,multiProng:rank>=4,concurrentRaids:rank>=4,
  /* Learned from a player (Wizards, small islands, 16 December 2026): on an island cut off from every rival, hold the
     shore with a dense ring of towers, put the economy on deep extraction, and fight with aircraft, not ground troops
     that need ferries. */airFortress:rank>=3});
 return Object.freeze({...profile,playbook,...(tuning[id]||{}),...skills,...(id==='challenging'?{volleyAllocation:true,cooldownManeuver:true,threatEfficiency:true}:{})});
});
const configs=Object.fromEntries(levels.map(c=>[c.id,c]));
const routerConfig=Object.freeze({...configs.apocalypse,id:'openrouter',name:'OpenRouter Strategist',externalStrategy:true});
// Original save IDs remain valid; only the ten named levels appear in setup.
// Players choose Sandbox through Hard. Stronger profiles remain for tests and calibration only.
// One opponent for now (2026-12-15): Sandbox, deliberately weak for free play, and Standard, the strongest AI we have
// (the 'challenging' profile). Easier and harder levels will be drawn from it later; old saves and setups naming
// relaxed, easy, standard or hard all play the full-strength AI meanwhile.
const playableIds=['gentle','challenging'];
function playable(value){if(value==='openrouter'||value==='gentle')return value;return 'challenging';}
// configFor still returns each named profile (tests and calibration read them); a game plays only what playable() allows.
function configFor(value){if(value==='openrouter')return routerConfig;return configs[value==='normal'?'standard':value==='hard'?'expert':value]||configs.challenging;}
// Old menu names in saves or settings (relaxed, easy, standard, normal, hard, none) play the Standard menu level, the calibrated
// Challenging profile. Named upper profiles stay available to tests and calibration only; the menu offers Sandbox and Standard.
function configuration(g,p){const v=p?.aiDifficulty||g.options.difficulty;return configFor(['relaxed','easy','standard','normal','hard',undefined,null,''].includes(v)?'challenging':v);}

function state(p){if(!p.aiState)p.aiState={};const s=p.aiState;s.contacts=s.contacts||{};s.scoutVisited=s.scoutVisited||{};s.metrics=s.metrics||{decisions:0,observations:0,scoutOrders:0,targetChanges:0};return s;}
function observe(g,p,enemy,config){const s=state(p),seen=new Set();for(const e of enemy){seen.add(e.id);if(!s.contacts[e.id])s.metrics.observations++;s.contacts[e.id]={id:e.id,kind:e.kind,type:e.type,owner:e.owner,x:e.x,y:e.y,hp:e.hp,maxHp:e.maxHp,size:e.size||0,seenAt:g.time};}
 for(const [id,e]of Object.entries(s.contacts))if(!seen.has(Number(id))&&(g.time-e.seenAt>config.memory||g.visible(p.id,e)))delete s.contacts[id];return Object.values(s.contacts);
}
function targetList(g,p,ctx){const s=state(p),byId=new Map(),live=o=>g.players[o]&&g.players[o].defeatedAt==null;for(const e of Object.values(p.knowledge||{}))if(e.kind==='building'&&e.hp>0&&g.hostile(p.id,e.owner)&&live(e.owner))byId.set(e.id,{...e,seenAt:e.seenAt??0});for(const e of ctx.enemy)if(e.kind==='building'&&live(e.owner))byId.set(e.id,{...e,seenAt:g.time});
 const force=ctx.military.filter(u=>!u.aiScoutUntil||u.aiScoutUntil<g.time),anchor=force.length?{x:force.reduce((n,u)=>n+u.x,0)/force.length,y:force.reduce((n,u)=>n+u.y,0)/force.length}:p.home,values={hq:100,inf:82,armor:90,air:90,elite:95,lab:65,counter:62,extractor:70,depot:65,house:40,defense:25,wall:-120};
 const targets=[...byId.values()].map(e=>{const d=D.buildings[e.type],guard=ctx.knownEnemies.reduce((n,v)=>{if(v.id===e.id||dist(v,e)>10)return n;const vd=v.kind==='unit'?D.units[v.type]:D.buildings[v.type],fresh=Math.max(.15,1-(g.time-v.seenAt)/ctx.config.memory);return n+fresh*(vd.kind==='defense'?25:vd.damage>0?Math.min(20,Math.sqrt(v.hp)*vd.damage/(vd.cooldown||1.25)/55):0);},0);return{...e,score:(values[d.kind]||45)+(g.time>360&&['hq','inf','armor','air','elite'].includes(d.kind)?45:0)-dist(anchor,e)*1.25-guard+(e.hp<e.maxHp*.4?18:0),guard};});targets.sort((a,b)=>b.score-a.score||a.id-b.id);
 // Penalize remembered unreachable strongholds, without inspecting unrevealed ground.
 if(g.time>=(s.routeReviewAt||0)){s.routeReviewAt=g.time+8;s.routePenalty={};const probe=force.find(u=>!D.units[u.type].air&&!D.units[u.type].naval&&!u.embarkedBy)||ctx.workers[0];if(probe)for(const t of targets.slice(0,4)){const dest=g.approach(probe,t,1),route=g.path(probe,dest),end=route.at(-1)||probe;if(dist(end,dest)>3)s.routePenalty[t.id]=90;}}
 // A position that threw back an attack in the last six minutes is not struck again the same way: it scores lower
 // (more per failure) until the army is 1.6 times the force that failed there. With other rivals in the game the next
 // blow falls where the enemy is weaker (round 19: Insects lost 30-50 units three times at the same Dragon towers).
 const repulses=(s.attackHistory||[]).filter(h=>h.result!=='success'&&g.time-h.time<360&&h.x!=null);
 if(repulses.length)for(const t of targets){const near=repulses.filter(h=>Math.hypot(h.x-t.x,h.y-t.y)<16);if(!near.length)continue;const sent=Math.max(...near.map(h=>h.sent||0));if(force.length<sent*1.6)t.score-=40*near.length;}
 for(const t of targets){t.score-=s.routePenalty?.[t.id]||0;
 if(ctx.config.precisionStrike)t.score+=Math.min(25,(1-t.hp/Math.max(1,t.maxHp))*30)-t.guard*.45;
  // The top controller records failed approaches. It changes objectives after a
  // genuine withdrawal instead of repeatedly feeding a rebuilt army into the
  // same known defense; this uses only its own prior operations and observations.
  if((ctx.config.operationalMemory||ctx.config.playbook?.attrition)&&(s.attackHistory||[]).some(h=>h.targetId===t.id&&h.result==='retreat'&&g.time-h.time<180))t.score-=110;
 }targets.sort((a,b)=>b.score-a.score||a.id-b.id);
 // Keep a useful objective through small scouting fluctuations, but never retain a
 // route known to be unusable or override an urgent, substantially better target.
 if(ctx.config.commitment&&targets.length){const old=targets.find(t=>t.id===s.committedTarget);
  if(old&&!(s.routePenalty?.[old.id])&&targets[0].score-old.score<18&&g.time<(s.commitUntil||0))targets.splice(0,0,...targets.splice(targets.indexOf(old),1));
  if(targets[0].id!==s.committedTarget){s.committedTarget=targets[0].id;s.commitUntil=g.time+18;}
 }if(g.time>=(s.targetAnalysisAt||0)){s.targetAnalysisAt=g.time+10;g.recordMatchEvent?.('targetSelection',{owner:p.id,selected:targets[0]?.id||null,anchor,candidates:targets.slice(0,12).map(t=>({id:t.id,type:t.type,x:t.x,y:t.y,seenAt:t.seenAt,score:t.score,guard:t.guard,routePenalty:s.routePenalty?.[t.id]||0})),commitUntil:s.commitUntil});}return targets;
}
// Where to look for an opponent, reasoned only from the player's own position: the map centre (on the
// way to everything), then the mirror point and the two quarter turns nearest first. A spot drops out once its ground
// is explored or one of the player's land or air units has been near it (a passing ship cannot see
// inland), so searchers move on after a visit.
// Living enemies whose town the player has never seen. With several opponents, finding the first one is not the end
// of scouting: in a four-player match an AI knew one enemy base by minute 5 and the other two only after 36 and 43
// minutes (or never), while the human player had found all three by minute 9. Uses only the player's own knowledge.
function unfoundEnemies(g,p){if(!Array.isArray(g.players))return Object.values(p.knowledge||{}).some(e=>e.kind==='building'&&e.owner!=null&&e.owner!==p.id)?0:1;const known=new Set(Object.values(p.knowledge||{}).filter(e=>e.kind==='building'&&e.owner!=null&&['hq','inf','armor','counter','house','research'].includes(D.buildings[e.type]?.kind)).map(e=>e.owner));return g.players.filter(o=>o.id!==p.id&&o.defeatedAt==null&&g.hostile(p.id,o.id)&&!known.has(o.id)).length;}
function likelyEnemyAreas(g,p){const n=g.n,h=p.home;if(!h)return[];const c=(n-1)/2,dx=h.x-c,dy=h.y-c,seen=(x,y)=>x<0||y<0||x>=n||y>=n||p.explored[Math.floor(y)*n+Math.floor(x)],visited=p.aiLikelyVisited||(p.aiLikelyVisited={});
 const turns=[{x:c-dy,y:c+dx},{x:c+dy,y:c-dx}].sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y)),units=(g.entitiesByKind?g.entitiesByKind('unit'):(g.entities||[]).filter(e=>e.kind==='unit')).filter(u=>u.owner===p.id&&u.hp>0&&!u.embarkedBy&&!D.units[u.type]?.naval);
 // Large maps: after the centre, the mirror and the two turns, keep a long-range objective by adding a ring of far
 // sectors around home (nearest ring first). Only the player's own explored map decides which are still unknown;
 // without this a scout on a 700-tile map spent the match filling in ground next to its own base.
 // Spokes, not rings: each direction is followed outward before the next, starting with the direction toward the
 // map centre (where most of the map lies) and fanning out to either side of it.
 const far=[];if(n>=180){const toC=Math.atan2(-dy,-dx);for(const k of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6])for(const r of [.3,.48,.66,.85].map(v=>v*n)){const a=toC+k*Math.PI/6;far.push({x:Math.max(6,Math.min(n-7,h.x+Math.cos(a)*r)),y:Math.max(6,Math.min(n-7,h.y+Math.sin(a)*r))});}}
 // Several rivals: the mirror point assumes one opponent opposite. Instead eight directions around home, near ring
 // first, ordered so the first few point in different directions (scouts fan over the first three): a round-19 test
 // Draconian start near the centre sent every scout south while all three rivals lay north and east.
 const rivals=Array.isArray(g.players)?g.players.filter(o=>o.id!==p.id&&o.defeatedAt==null&&(!g.hostile||g.hostile(p.id,o.id))).length:1;
 let list=[{x:c,y:c},{x:c-dx,y:c-dy},...turns,...far];
 // Round 22: from a home on the map edge, fixed radii put half the ring off the map, clamped back onto the edge beside
 // home, and the outer ring stopped short of the far corner. Symbiotes explored 32% of a 400-tile map in 30 minutes
 // and never found the Primate base 275 tiles away. Each direction is now spaced along its own distance to the edge.
 if(rivals>=2){const toC=Math.atan2(-dy,-dx)||0,ring=[],edge=a=>{const cx=Math.cos(a),cy=Math.sin(a);let t=Infinity;if(cx>1e-6)t=Math.min(t,(n-7-h.x)/cx);if(cx<-1e-6)t=Math.min(t,(6-h.x)/cx);if(cy>1e-6)t=Math.min(t,(n-7-h.y)/cy);if(cy<-1e-6)t=Math.min(t,(6-h.y)/cy);return Math.max(0,t);};
  for(const v of [.35,.65,.95])for(const k of v<.5?[0,4,2,6,1,5,3,7]:[0,4,2,6,1,5,3,7,.5,4.5,2.5,6.5,1.5,5.5,3.5,7.5]){const a=toC+k*Math.PI/4,L=edge(a);if(L<n*.25)continue;ring.push({x:h.x+Math.cos(a)*L*v,y:h.y+Math.sin(a)*L*v});}list=ring;}
 return list.filter(q=>{const key=Math.round(q.x)+':'+Math.round(q.y);if(visited[key])return false;if(units.some(u=>Math.hypot(u.x-q.x,u.y-q.y)<22)){visited[key]=true;return false;}if(Object.values(p.knowledge||{}).some(e=>e.kind==='building'&&e.owner!=null&&e.owner!==p.id&&Math.hypot(e.x-q.x,e.y-q.y)<30))return false;
  return q.x>2&&q.y>2&&q.x<n-2&&q.y<n-2&&Math.hypot(q.x-h.x,q.y-h.y)>n*.2&&[[0,0],[7,0],[-7,0],[0,7],[0,-7]].filter(([ox,oy])=>!seen(q.x+ox,q.y+oy)).length>=2;});}
// An area counts as searched once a unit has come within 22 tiles or most of it is seen: a centre that is water or
// behind cliffs used to stay the first objective all game and drew round-13 scouts back from the enemy's side.
// Unexplored tiles around a point, sampled as the frontier search samples them.
function localUnknown(g,p,q,radius){const n=g.n,x=Math.floor(q.x),y=Math.floor(q.y);let k=0;for(let dy=-6;dy<=6;dy+=3)for(let dx=-6;dx<=6;dx+=3){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<n&&yy<n&&dx*dx+dy*dy<=radius*radius&&!p.explored[yy*n+xx])k++;}return k;}
function explorationGoal(g,p,u,ctx){const s=state(p),n=g.n,radius=Math.min(10,D.units[u.type].vision||8),recon=p.aiReconTarget;let best=null,score=-Infinity;const routes=[];// Searching for Ore with a deposit already seen but no known way to it (across a wall in a labyrinth, say): head
 // for the unexplored ground nearest that deposit, not the nearest unexplored ground anywhere. A round-11 labyrinth
 // match left both AIs without an Ore collector for 50 minutes while their scouts charted dead ends.
 const oreAim=p.aiOreSearch?Object.values(p.knowledge||{}).filter(e=>e.kind==='resource'&&e.resource===0&&e.amount>150).sort((a,b)=>dist(a,p.home)-dist(b,p.home))[0]:null;
 // Dedicated scouts fan out: each takes a different one of the likeliest enemy areas (by unit id), so two or three
 // scouts search two or three directions at once instead of following each other.
 // Enemy troops seen away from our base point at theirs: aim 35 tiles beyond the nearest sighting, along the line from
 // our home (round-13 scouts met Dragon soldiers 60 tiles short of their town, fled, and turned back).
 const sightings=!oreAim&&unfoundEnemies(g,p)?(ctx.knownEnemies||[]).filter(e=>D.units[e.type]&&!D.units[e.type].naval&&dist(e,p.home)>30).sort((a,b)=>dist(a,p.home)-dist(b,p.home)):[],beyond=sightings[0]?(()=>{const e=sightings[0],d=dist(e,p.home)||1;return{x:Math.max(4,Math.min(n-5,e.x+(e.x-p.home.x)/d*35)),y:Math.max(4,Math.min(n-5,e.y+(e.y-p.home.y)/d*35))};})():null;
 const areas=!oreAim&&unfoundEnemies(g,p)?[...(beyond?[beyond]:[]),...likelyEnemyAreas(g,p)]:[],fan=!D.units[u.type].worker&&areas.length>1?u.id%Math.min(3,areas.length):0;
 // Workers searching for Ore sweep nearest-first; only soldiers steer toward the guessed enemy areas (round 16: four
 // Primate workers followed the mirror-point guess south-west for eight minutes while Ore lay 36 tiles north).
 const likely=oreAim||(D.units[u.type].worker?null:areas[fan])||null;
 // Marching into the dark: frontier scouting fills in the pocket the scout already stands in, which can take the whole
 // match when the way out crosses unexplored ground (round-13 Narrows: the planned route to the enemy ran through
 // unexplored land beside home while three scouts circled the charted pocket). Half the soldier scouts, and all of them
 // after ten minutes, walk straight to their likely area as a player would click there; a stalled march gives it up.
 if(likely&&!oreAim&&!D.units[u.type].worker&&!D.units[u.type].air&&(u.id%2===0||g.time>600)){const key='march:'+Math.round(likely.x)+':'+Math.round(likely.y);if(!((s.scoutVisited[key]||0)>g.time)&&!g.blocked(likely.x,likely.y,false,p.id)){const path=g.path(u,likely),end=path.at(-1)||u;if(path.length&&dist(end,likely)<6)return{x:end.x,y:end.y,key};}}
 // A worker sent looking for Ore walks straight to a deposit it has already seen, as a player would click on it; the
 // walk itself charts the way in. Each deposit is tried once per few minutes.
 // Exploration that has stopped revealing anything (a maze where every reachable edge is charted from the wrong side
 // of a wall): send the scout into the unexplored ground around home, nearest first, and let it find a way in, as a
 // player clicking into the dark would. Points that cannot be reached are dropped by the normal stall check.
 if(s.blindUntil>g.time&&!D.units[u.type].air){let pick=null,val=Infinity;for(const r of [18,26,36,48,64])for(let k=0;k<16;k++){const a=k*Math.PI/8,q={x:Math.floor(p.home.x+Math.cos(a)*r)+.5,y:Math.floor(p.home.y+Math.sin(a)*r)+.5},key='blind:'+r+':'+k;if(q.x<2||q.y<2||q.x>n-3||q.y>n-3||p.explored[Math.floor(q.y)*n+Math.floor(q.x)]||(s.scoutVisited[key]||0)>g.time)continue;const v=r*2+dist(u,q)*.5+(oreAim?dist(q,oreAim):0);if(v<val){val=v;pick={...q,key};}}if(pick)return pick;}
 if(oreAim&&D.units[u.type].worker&&!((s.scoutVisited['ore:'+oreAim.id]||0)>g.time)){const q=g.approach(u,oreAim,.7);if(q&&!g.blocked(q.x,q.y,false,p.id)&&dist(u,q)>2&&g.knownRoute(u,q))return{x:q.x,y:q.y,key:'ore:'+oreAim.id};}
 // An operation with stale intelligence gets a targeted perimeter check before
 // another random frontier sweep. The destination is an observed location, not
 // hidden state, and normal route/fog checks still apply.
 if(recon&&recon.x!==undefined&&recon.y!==undefined){const a=Math.atan2(u.y-recon.y,u.x-recon.x),q={x:recon.x+Math.cos(a)*Math.max(5,radius-1),y:recon.y+Math.sin(a)*Math.max(5,radius-1)},key='recon:'+recon.id;
  if(q.x>1&&q.y>1&&q.x<n-1&&q.y<n-1&&g.known(p.id,q)&&!g.blocked(q.x,q.y,!!D.units[u.type].air,p.id)){const path=g.path(u,q);if(dist(path.at(-1)||u,q)<2.5)return{...q,key,recon:true};}}
 // Cache terrain-only frontier candidates across scouts. Plan from reachable known
 // ground: an unexplored destination across cliffs used to trigger repeated map-wide A*.
 const air=!!D.units[u.type].air,regions=air?null:g.navRegions(p.id,false),from=regions?g.regionsFrom(regions,u.x,u.y):null;
 g.scoutFrontiers??=new Map();const cacheKey=p.id+':'+air+':'+radius;let cached=g.scoutFrontiers.get(cacheKey);
 if(!cached||g.time-cached.at>2||cached.nav!==g.navVersion){const points=[];for(let y=2;y<n-2;y+=3)for(let x=2;x<n-2;x+=3){const i=y*n+x;if(!p.explored[i]||g.blocked(x+.5,y+.5,air,p.id))continue;let gain=0;for(let dy=-6;dy<=6;dy+=3)for(let dx=-6;dx<=6;dx+=3){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<n&&yy<n&&dx*dx+dy*dy<=radius*radius&&!p.explored[yy*n+xx])gain++;}if(gain)points.push({x:x+.5,y:y+.5,key:x+':'+y,gain});}cached={at:g.time,nav:g.navVersion,points};g.scoutFrontiers.set(cacheKey,cached);}
 for(const q of cached.points){if((s.scoutVisited[q.key]||0)>g.time||regions&&!from.has(regions.label(Math.floor(q.y)*n+Math.floor(q.x))))continue;
 const danger=ctx.enemy.reduce((a,e)=>{const d=g.def(e);return a+(d.damage>0||d.kind==='defense'?Math.max(0,12-dist(q,e))*5:0);},0),separation=(ctx.config.recoveryCoordination?[...ctx.military,...ctx.workers]:ctx.military).some(v=>v.id!==u.id&&v.aiScoutUntil>g.time&&v.aiScoutGoal&&dist(v.aiScoutGoal,q)<9)?25:0,farAim=likely&&(oreAim||dist(u,likely)>60),value=q.gain*2.5-dist(u,q)*(farAim?.3:.65)-danger-separation-(likely?dist(q,likely)*(farAim?.7:.35):0)+(areas.length&&!D.units[u.type].worker?dist(q,p.home)*.25:0);
 if(value>score){score=value;best={x:q.x,y:q.y,key:q.key,unknown:localUnknown(g,p,q,radius)};}}
 if(best)return best;
 // Once charted, revisit unseen ground in bounded rotating batches. Hidden enemies
 // are never inspected; searching a previously empty sector can discover a new base.
 if(!best&&!routes.length&&!ctx.targets.length){const width=Math.ceil((n-4)/12),total=width*width;let probes=0;for(let j=0;j<Math.min(64,total)&&probes<12;j++){const index=(s.revisitCursor||0)%total;s.revisitCursor=index+1;const q={x:2.5+(index%width)*12,y:2.5+Math.floor(index/width)*12},key='revisit:'+index;if(q.x>=n-1||q.y>=n-1||!p.explored[Math.floor(q.y)*n+Math.floor(q.x)]||g.visible(p.id,q)||(s.scoutVisited[key]||0)>g.time||g.blocked(q.x,q.y,!!D.units[u.type].air,p.id))continue;probes++;if(air||from.has(regions.label(Math.floor(q.y)*n+Math.floor(q.x)))){best={...q,key};break;}s.scoutVisited[key]=g.time+60;}}
 // Even with targets known, every second assignment rechecks the ground that has gone longest unseen, nearest home
 // first: a landing party can build a new base in an area scouted long ago (the enemy's own island included).
 // Round 23: four Human Riflemen hid for 32 minutes on explored ground 12 tiles from their destroyed town while a
 // 200-strong Dragon army knew no target and the game ran out. With a rival still alive and nothing left to chart, the
 // stale ground is revisited too, the places its buildings were last seen first.
 const foeSites=s.foeSites??=[];for(const e of Object.values(p.knowledge||{}))if(e.kind==='building'&&e.owner!=null&&e.owner>=0&&e.owner!==p.id&&g.hostile(p.id,e.owner)&&!foeSites.some(q=>Math.hypot(q.x-e.x,q.y-e.y)<10)){foeSites.push({x:e.x,y:e.y});if(foeSites.length>40)foeSites.shift();}
 if(!best&&(ctx.targets.length||unfoundEnemies(g,p))&&(s.revisitFlip=!s.revisitFlip)){const step=12,w=Math.ceil(n/step);s.sectorSeen??={};let pick=null,val=-Infinity;const hunting=!ctx.targets.length;
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){const q={x:Math.min(n-2,i*step+6)+.5,y:Math.min(n-2,j*step+6)+.5},k=i+':'+j,idx=Math.floor(q.y)*n+Math.floor(q.x);if(!p.explored[idx])continue;if(g.visible(p.id,q)){s.sectorSeen[k]=g.time;continue;}
   if((s.scoutVisited['stale:'+k]||0)>g.time||g.blocked(q.x,q.y,air,p.id)||regions&&!from.has(regions.label(idx)))continue;const age=g.time-(s.sectorSeen[k]??0);if(age<240)continue;
   const v=age-dist(q,p.home)*(hunting?.3:1.5)-dist(q,u)*.5+(hunting&&foeSites.some(f=>Math.hypot(f.x-q.x,f.y-q.y)<30)?400:0)-ctx.knownEnemies.reduce((a,e)=>a+((g.def(e)?.damage>0||g.def(e)?.kind==='defense')&&dist(e,q)<12?60:0),0);if(v>val){val=v;pick={...q,key:'stale:'+k};}}
  if(pick)best=pick;}
 if(!best){for(const t of ctx.targets){const angle=Math.atan2(u.y-t.y,u.x-t.x),q={x:t.x+Math.cos(angle)*9,y:t.y+Math.sin(angle)*9},key='watch:'+t.id;if((s.scoutVisited[key]||0)>g.time||g.blocked(q.x,q.y,!!D.units[u.type].air,p.id))continue;best={...q,key};break;}}return best;
}
function scout(g,p,ctx){const s=state(p),candidates=ctx.military.filter(u=>D.units[u.type].role==='scout'&&u.hp>u.maxHp*.45&&!u.returning&&!(u.aiWithdrawUntil>g.time)).sort((a,b)=>D.units[b.type].speed-D.units[a.type].speed||a.id-b.id),stealth=ctx.knownEnemies.some(e=>D.units[e.type]?.stealth);let count=Math.min(ctx.config.scouts,Math.max(1,Math.floor(ctx.military.length/12)));if(ctx.config.aggressiveScouts)count=Math.min(ctx.config.scouts,Math.max(1,Math.floor(ctx.military.length/8)));if(ctx.config.scouts===0)count=0;if(stealth&&ctx.targets.length)count=Math.max(0,Math.min(count,candidates.length-1));
 // Free-for-all: one scout per unfound rival (up to three) after the opening. With one scout a round-19 test Human AI
 // knew none of three rival bases after 15 minutes on a 200-tile map.
 const unfound=unfoundEnemies(g,p);if(unfound>=2&&g.time>150&&ctx.config.scouts!==0)count=Math.max(count,Math.min(3,unfound));let chosen=candidates.slice(0,count);
 // Every tier needs discovery even without a dedicated scout type. Preserve active
 // economic/transport/combat assignments and use healthy idle soldiers, fastest first: one at first, two (three on maps
 // of 300 tiles and more) after the opening, each searching its own direction.
 // Soldiers fill in for missing scouts. Enemies far from home and from our soldiers do not stop the search (with three
 // rivals some unit is nearly always in sight somewhere); an enemy close to our soldiers is fought first.
 if(chosen.length<Math.min(3,Math.max(1,unfound))&&unfound&&!ctx.enemy.some(e=>e.kind==='unit'&&(D.units[e.type]?.damage>0&&dist(e,p.home)<25||ctx.military.some(m=>dist(m,e)<20)))&&!p.operation&&g.time>75){const reserve=ctx.military.filter(u=>!D.units[u.type].air&&!D.units[u.type].naval&&!D.units[u.type].transport&&D.units[u.type].damage>0&&u.hp>u.maxHp*.8&&!u.aiLogistics&&!u.embarkedBy&&!p.defenseIds?.includes(u.id)&&!p.aiRaid?.ids.includes(u.id)&&!(u.aiWithdrawUntil>g.time)&&(!u.order||u.order.kind==='hold'||u.aiScoutUntil>g.time)).sort((a,b)=>Number(b.aiScoutUntil>g.time)-Number(a.aiScoutUntil>g.time)||D.units[b.type].speed-D.units[a.type].speed||a.id-b.id);chosen=[...chosen,...reserve.filter(u=>!chosen.includes(u)).slice(0,Math.max(0,(g.time>150?Math.max(g.n>=300?3:2,Math.min(3,unfound)):1)-chosen.length))];}
 // Water between the towns stops ground scouts: after six minutes with no enemy building known, one flyer (an armed
 // aircraft, or an empty air transport) explores too.
 if(unfoundEnemies(g,p)&&g.time>360&&!chosen.some(u=>D.units[u.type].air)){const flyer=(ctx.own||[]).filter(u=>u.kind==='unit'&&u.hp>u.maxHp*.6&&D.units[u.type]?.air&&!D.units[u.type].worker&&!u.aiLogistics&&!u.embarkedBy&&!(D.units[u.type].transport&&(ctx.own||[]).some(e=>e.embarkedBy===u.id))&&!(u.aiWithdrawUntil>g.time)&&(!u.order||['hold','move','stop'].includes(u.order.kind)||u.aiScoutUntil>g.time)).sort((a,b)=>(b.aiScoutUntil>g.time)-(a.aiScoutUntil>g.time)||D.units[b.type].speed-D.units[a.type].speed)[0];if(flyer)chosen=[...chosen,flyer];}
 const seekIncome=p.aiOreSearch||(ctx.config.recoveryCoordination||p.aiState?.recovery?.stalled)&&(p.aiSustainability?.remaining[0]===0||p.aiState?.recovery?.stalled);
 // With no Ore known at all every worker but one searches (each takes a different frontier): workers standing at
 // home with nothing to gather are wasted, as three of five Elder workers were for four minutes in round 11.
 // Workerless civilizations (Machines) search with their builders: with three starting builders and no Ore in sight a
 // round-14 Machine AI sat 15 minutes on 245 Ore because only workers ever went looking.
 const seekers=ctx.workers.length?ctx.workers:(ctx.economicUnits||[]);
 if(!chosen.length&&!stealth&&g.time>(seekIncome?10:75)&&seekers.length>=(seekIncome?2:Math.min(8,Math.max(2,ctx.config.workerTarget)))&&(p.aiReconTarget||ctx.targets.length===0||seekIncome||ctx.config.recoveryCoordination&&p.aiSustainability?.cost.some((cost,r)=>p.stock[r]<cost&&(p.aiSustainability.remaining[r]||0)<cost-p.stock[r]))){const noOre=!Object.values(p.knowledge||{}).some(e=>e.kind==='resource'&&e.resource===0&&e.amount>0),budget=p.aiOreSearch?(noOre?Math.max(1,seekers.length-1):Math.min(2,Math.max(1,seekers.length-1))):noOre&&seekIncome?Math.min(3,Math.max(1,seekers.length-1)):seekIncome&&ctx.config.recoveryCoordination?Math.min(Math.max(1,seekers.length-2),1+Math.floor((ctx.config.level-3)/3)):1;const active=seekers.filter(u=>u.aiScoutUntil>g.time&&u.hp>u.maxHp*.45),free=seekers.filter(u=>!active.includes(u)&&!u.aiLogistics&&!u.embarkedBy&&!['build','repair','extract'].includes(u.order?.kind)&&u.carry<1&&u.hp>u.maxHp*.8).sort((a,b)=>dist(b,p.home)-dist(a,p.home));chosen=[...active,...free].slice(0,budget);}
 const chosenIds=new Set(chosen.map(u=>u.id));for(const u of [...ctx.military,...ctx.workers])if(u.aiScoutUntil>g.time&&!chosenIds.has(u.id)){u.aiScoutUntil=0;u.aiScoutGoal=null;}
 // Intelligence refresh (with every rival found, or with two scouts out while one is still hunted): a scout revisits the one whose army was seen longest ago
 // (2.5 minutes or more), looking in from the side facing us, so production keeps answering what rivals build now.
 if(g.time>240&&(!unfoundEnemies(g,p)||chosen.length>=2)){const I=p.aiIntel||(p.aiIntel={foes:{},at:g.time}),bases=new Map();
  for(const e of Object.values(p.knowledge||{}))if(e.kind==='building'&&e.owner!=null&&e.owner>=0&&e.owner!==p.id&&g.players[e.owner]?.defeatedAt==null&&g.hostile(p.id,e.owner)&&D.buildings[e.type]?.kind==='hq'&&!bases.has(e.owner))bases.set(e.owner,e);
  const age=o=>{const F=I.foes[o];if(!F)return 1e9;let last=-1e9;for(const u of Object.values(F.units))last=Math.max(last,u.at);for(const b of Object.values(F.buildings))last=Math.max(last,b.at);return g.time-Math.max(last,F.reconAt||-1e9);};
  const stale=[...bases.keys()].filter(o=>age(o)>150).sort((a,b)=>age(b)-age(a))[0];
  const runner=stale!=null&&!chosen.some(u=>u.aiScoutGoal?.key?.startsWith?.('intel:'))?chosen.filter(u=>!D.units[u.type].worker&&D.units[u.type].damage>=0&&!D.units[u.type].transport).sort((a,b)=>D.units[b.type].speed-D.units[a.type].speed)[0]:null;
  if(runner){const b=bases.get(stale),ang=Math.atan2(p.home.y-b.y,p.home.x-b.x),q={x:Math.max(2,Math.min(g.n-2,b.x+Math.cos(ang)*9)),y:Math.max(2,Math.min(g.n-2,b.y+Math.sin(ang)*9))};
   (I.foes[stale]||(I.foes[stale]={units:{},buildings:{},near:-1e9,past:null,pastAt:g.time})).reconAt=g.time;runner.aiScoutGoal={x:q.x,y:q.y,key:'intel:'+stale};runner.aiScoutStarted=g.time;runner.aiScoutProgressAt=g.time;runner.aiScoutLast={x:runner.x,y:runner.y};g.order([runner.id],{kind:'move',x:q.x,y:q.y});}}
 for(const u of chosen){u.aiScoutUntil=g.time+ctx.config.think+3;const ud=D.units[u.type],threat=ctx.enemy.filter(e=>{const d=g.def(e);return(d.damage>0||d.kind==='defense')&&(!ud.air||d.aa||d.kind==='defense')&&dist(u,e)<(d.kind==='defense'?10:(d.range||1)+2.3);}).sort((a,b)=>dist(u,a)-dist(u,b))[0];
 if(threat||u.hp<u.maxHp*.45){const away=threat?Math.atan2(u.y-threat.y,u.x-threat.x):Math.atan2(p.home.y-u.y,p.home.x-u.x);let goal={x:Math.max(1,Math.min(g.n-1,u.x+Math.cos(away)*6)),y:Math.max(1,Math.min(g.n-1,u.y+Math.sin(away)*6))};if(g.blocked(goal.x,goal.y,!!ud.air,p.id))goal={x:p.home.x+3,y:p.home.y+3};if(g.time>=(u.aiScoutReorder||0)){g.order([u.id],{kind:'move',...goal});u.aiScoutReorder=g.time+2;}if(u.aiScoutGoal)s.scoutVisited[u.aiScoutGoal.key]=g.time+35;u.aiScoutGoal=null;continue;}
 if(u.aiScoutGoal&&u.aiScoutLast&&dist(u,u.aiScoutLast)>1){u.aiScoutProgressAt=g.time;u.aiScoutLast={x:u.x,y:u.y};}
 const previous=u.aiScoutGoal,arrived=previous&&dist(u,previous)<3,stalled=previous&&(u.stuck>2||g.time-(u.aiScoutProgressAt||0)>Math.max(25,ctx.config.think*2));if(previous&&(arrived||stalled)){s.scoutVisited[previous.key]=g.time+(stalled?55:ctx.config.fullMapControl?12:24);
  // Walls and cliffs block sight: a frontier that revealed nothing on arrival is dead for fifteen minutes, or scouts in a
  // labyrinth circle the same pocket forever (a round-11 Reptilian AI never found Ore 29 tiles from home).
  if(arrived&&previous.unknown!=null&&localUnknown(g,p,previous,Math.min(10,D.units[u.type].vision||8))>=previous.unknown)s.scoutVisited[previous.key]=g.time+900;u.aiScoutGoal=null;}
 if(!u.aiScoutGoal){const goal=explorationGoal(g,p,u,ctx);if(!goal){u.aiScoutUntil=0;continue;}u.aiScoutGoal=goal;u.aiScoutStarted=g.time;u.aiScoutProgressAt=g.time;u.aiScoutLast={x:u.x,y:u.y};s.metrics.scoutOrders++;g.order([u.id],{kind:'move',x:goal.x,y:goal.y});}else if(!u.order&&g.time>=(u.aiScoutReorder||0)){g.order([u.id],{kind:'move',x:u.aiScoutGoal.x,y:u.aiScoutGoal.y});u.aiScoutReorder=g.time+3;}
  if(p.aiReconTarget&&g.visible(p.id,{x:p.aiReconTarget.x,y:p.aiReconTarget.y})){p.aiReconTarget=null;p.aiReconRequestedAt=0;}}
 for(const [key,expiry]of Object.entries(s.scoutVisited))if(expiry+120<g.time)delete s.scoutVisited[key];
 // Watch whether scouting still reveals ground: a minute with almost nothing new switches to blind probing.
 if(chosen.length&&p.explored&&g.time>=(s.revealCheckAt||0)){const now=p.explored.reduce((a,v)=>a+(v?1:0),0);if(s.revealCount!=null&&now-s.revealCount<30&&g.time>120)s.blindUntil=g.time+180;s.revealCount=now;s.revealCheckAt=g.time+60;}
}
// Builders lent to the economy by a workerless civilization (Machines): up to four already building keep their jobs,
// and two more, the idle ones nearest home first, are always free for the next project. A fixed crew of three busy on
// far extractors left round-11 Machines capped at 44 population with 3,400 Ore and 24 idle builders at home.
function builderCrew(g,p,own,canDevelop){if(!canDevelop)return [];const all=own.filter(e=>e.kind==='unit'&&D.units[e.type].builder),busy=all.filter(e=>['build','repair'].includes(e.order?.kind)).sort((a,b)=>a.id-b.id).slice(0,4),home=p.home||{x:0,y:0};
 const free=all.filter(e=>!busy.includes(e)&&!['build','repair'].includes(e.order?.kind)).sort((a,b)=>Number(!!a.order)-Number(!!b.order)||Math.hypot(a.x-home.x,a.y-home.y)-Math.hypot(b.x-home.x,b.y-home.y)||a.id-b.id);return [...busy,...free.slice(0,Math.max(2,3-busy.length))];}
function context(g,p){const f=D.factions[p.faction],config=configuration(g,p),owned=g.ownedEntities?g.ownedEntities():g.entities,own=owned.filter(e=>e.hp>0&&e.owner===p.id),workers=own.filter(e=>e.kind==='unit'&&D.units[e.type].worker),canDevelop=own.some(e=>e.kind==='building'&&(e.progress<1||D.buildings[e.type]?.autonomousRate&&e.lastExtraction>g.time-30||e.hp<e.maxHp&&p.stock[0]>0))||f.buildings.some(d=>['hq','extractor','house'].includes(d.kind)&&g.affordable(p.id,d.cost)&&!g.missing(p.id,d).length),builders=builderCrew(g,p,own,canDevelop),economicUnits=[...workers,...builders],military=own.filter(e=>e.kind==='unit'&&!D.units[e.type].worker&&!builders.includes(e)),buildings=own.filter(e=>e.kind==='building'),ready=buildings.filter(b=>b.progress>=1),enemy=owned.filter(e=>e.hp>0&&e.owner!==undefined&&g.hostile(p.id,e.owner)&&g.visible(p.id,e)&&g.detectable(p.id,e)),ctx={f,own,workers:economicUnits,military,buildings,ready,enemy,config,difficulty:config.id};ctx.knownEnemies=observe(g,p,enemy,config);ctx.targets=targetList(g,p,ctx);ctx.target=ctx.targets[0]||null;return ctx;}
// Upper-tier economic judgement. These use the player's own stock, queues and
// known income only, and buy everything at normal prices through the normal queue.
// Goal realism: a savings goal whose missing resource has had no income for a long
// time is shelved so that banked resources return to work instead of idling.
function goalRealism(g,p,s){const e=p.aiState?.economy;if(!e)return;const h=s.stockHistory||(s.stockHistory=[]);if(!h.length||g.time-h.at(-1).t>=5){h.push({t:g.time,stock:[...p.stock],gathered:[...(p.gathered||[0,0,0,0])]});while(h.length>14)h.shift();}
 if(!e.goal||!e.goalCost||g.time-(e.goalAt??g.time)<30||h.length<7)return;const old=h[0];
 const starved=e.goalCost.some((c,i)=>c>p.stock[i]&&(p.gathered?.[i]||0)-(old.gathered[i]||0)<Math.max(8,(c-p.stock[i])*.15));
 if(starved){e.failedSites=e.failedSites||{};e.failedSites[e.goal]=g.time+75;e.goal=null;e.goalAt=g.time;}}
// Spend-down: idle production with a large bank is lost tempo. Queue the most
// cost-effective available combat unit in each idle production building.
function spendDown(g,p,ctx,config){const e=p.aiState?.economy||{},hold=[0,1,2,3].map(i=>Math.max(e.goalCost?.[i]||0,p.aiReserve?.[i]||0)),threshold=config.spendDownFloat||260;if(p.stock[0]<hold[0]+threshold)return;
 // A wanted water crossing holds the price of its transport (and dock), not the whole bank: a dock that cannot be
 // placed used to stop all spare production while thousands of resources piled up.
 const crossing=p.aiLogistics?.needsTransport&&p.aiLogistics?.transportWanted;if(crossing&&ctx.military.length>=8&&!g.entities.some(u=>u.owner===p.id&&u.hp>0&&u.type===crossing)){const t=D.units[crossing],dock=D.factions[p.faction].buildings.find(b=>b.kind==='dock'),hasDock=dock&&g.entities.some(b=>b.owner===p.id&&b.type===dock.id&&b.hp>0);for(let i=0;i<4;i++)hold[i]+=(t?.cost[i]||0)+(hasDock?0:dock?.cost[i]||0);if(p.stock[0]<hold[0]+threshold)return;}
 const f=D.factions[p.faction];
 // Workforce first: an idle headquarters below the paid worker target is lost income.
 if(config.workforceSpend){const worker=f.units.find(u=>u.worker||u.builder&&u.role!=='scout'),hq=ctx.ready.find(b=>b.type===worker?.building&&!(b.queue||[]).length),count=g.entities.filter(u=>u.owner===p.id&&u.hp>0&&u.kind==='unit'&&(D.units[u.type].worker||D.units[u.type].builder)).length;
  // Never grow the workforce faster than the army that has to protect it.
  const covered=ctx.military.length>=Math.max(4,count*.6)||!ctx.knownEnemies.some(e=>e.kind==='unit'&&D.units[e.type]?.damage>0&&g.time-(e.seenAt??0)<120);
  if(worker&&hq&&covered&&count<(f.autonomousEconomy?3:config.workerTarget)&&g.population(p.id)+(worker.pop||1)<=g.capacity(p.id)&&worker.cost.every((v,i)=>!v||p.stock[i]-v>=hold[i]))g.queue(hq.id,worker.id);}
 const armed=ctx.military.length;if(armed>=config.maxMilitary)return;
 for(const b of ctx.ready){const bd=D.buildings[b.type];if(!bd||!['inf','counter','armor','air','elite'].includes(bd.kind)||(b.queue||[]).length)continue;
  const choices=f.units.filter(u=>(!config.operationalPriorities||!p.aiSustainability?.tradeFirst||u.cost.every((v,i)=>p.stock[i]-v>=(p.aiSustainability.cost[i]||0)))&&u.building===b.type&&!u.worker&&u.damage>0&&!u.transport&&!u.naval&&u.role!=='merchant'&&!g.missing(p.id,u,b).length&&u.cost.every((v,i)=>(!v||p.stock[i]-v>=hold[i]))&&g.population(p.id)+(u.pop||1)<=g.capacity(p.id));
  if(!choices.length)continue;
  // Price each resource by how scarce it is right now: banked Oil, Aetherite or Rift Crystal is cheap, so stronger
  // units that use it win over basic Ore-only units instead of the surplus sitting unused.
  const weight=[1,...[1,2,3].map(i=>p.stock[i]>=400?.25:p.stock[i]>=150?.6:1.2)],value=u=>(u.damage/(u.cooldown||1.25))*Math.sqrt(u.hp)*(1+(u.range||1)*.08)/Math.max(20,u.cost.reduce((a,c,i)=>a+c*weight[i],0));
  // Spare-capacity recruitment must respect the same observed counters as the
 // main economy planner; otherwise spending a surplus undoes its composition.
 const economy=root.FractureAIEconomy||(typeof require!=='undefined'?require('./ai-economy.js'):null);
 const army=[...ctx.military.map(u=>D.units[u.type]),...ctx.ready.flatMap(b=>(b.queue||[]).filter(q=>q.kind==='unit').map(q=>D.units[q.type]).filter(Boolean))];
 const score=u=>value(u)*(config.counterProduction?Math.exp(economy.counterDemand(u,ctx.knownEnemies||[],army,g.time,config.adaptiveComposition)/24):1);
 const u=choices.sort((a,c)=>score(c)-score(a)||a.id.localeCompare(c.id))[0];if(g.queue(b.id,u.id).ok&&p.stock[0]<hold[0]+threshold)break;}}
// Pickets: no enemy base found is no reason to stand at home. Until one is found, the AI assumes an attack is coming
// along the likeliest routes nearest to it: part of the idle army holds the planned chokes and outposts on those routes
// (or points on the guessed routes themselves), nearest first, one more post for every 25 free soldiers, up to four.
// The rest fans out in hunt sweeps. Posts come from the player's own route guesses and explored map only.
function picketLines(g,p,ctx,config){const s=state(p);if(ctx.targets.some(decisive)||p.operation||g.time<180||g.time<(s.picketAt||0)){if(ctx.targets.some(decisive)||p.operation)s.pickets=[];return;}
 s.picketAt=g.time+10;
 const busy=new Set([...(p.defenseIds||[]),...(p.aiRaid?.ids||[]),...(p.aiFeint?.ids||[]),...(s.fieldGuard||[]),...(s.frontierPatrols||[]).flatMap(t=>t.ids)]);
 const free=ctx.military.filter(u=>{const d=D.units[u.type];return !busy.has(u.id)&&!d.air&&!d.naval&&!d.transport&&d.damage>0&&d.role!=='scout'&&!(u.aiScoutUntil>g.time)&&!u.aiLogistics&&!u.embarkedBy&&!(u.aiWithdrawUntil>g.time)&&u.hp>u.maxHp*.5;});
 if(free.length<6){s.pickets=[];return;}
 const posts=[],far=q=>Math.hypot(q.x-p.home.x,q.y-p.home.y),clear=q=>!posts.some(v=>Math.hypot(v.x-q.x,v.y-q.y)<14);
 for(const plan of (p.aiLogistics?.defensePlans||[]).filter(a=>a.kind==='choke').sort((a,b)=>far(a)-far(b)))if(clear(plan))posts.push({x:plan.x,y:plan.y});
 for(const route of (p.aiState?.dangerRoutes||[]).slice().sort((a,b)=>b.danger-a.danger)){const q=(route.points||[]).find(v=>far(v)>=16&&far(v)<=40);if(q&&clear(q))posts.push({x:q.x,y:q.y});}
 const count=Math.min(4,posts.length,1+Math.floor(free.length/25));if(!count){s.pickets=[];return;}
 const chosen=posts.slice(0,count),share=Math.floor(free.length*.45/count),prior=new Map((s.pickets||[]).flatMap(t=>t.ids.map(id=>[id,t.key])));
 const pool=[...free].sort((a,b)=>Number(prior.has(b.id))-Number(prior.has(a.id)));s.pickets=[];
 for(const post of chosen){const key=Math.round(post.x)+':'+Math.round(post.y),mine=pool.filter(u=>prior.get(u.id)===key).slice(0,share);for(const u of pool.filter(u=>!prior.has(u.id)||!chosen.some(c=>Math.round(c.x)+':'+Math.round(c.y)===prior.get(u.id))).sort((a,b)=>Math.hypot(a.x-post.x,a.y-post.y)-Math.hypot(b.x-post.x,b.y-post.y))){if(mine.length>=share)break;if(!mine.includes(u)&&!s.pickets.some(t=>t.ids.includes(u.id)))mine.push(u);}
  if(!mine.length)continue;s.pickets.push({key,x:post.x,y:post.y,ids:mine.map(u=>u.id)});
  // Stand on the home side of the post, so towers and walls built there are in front of the soldiers.
  const a=Math.atan2(p.home.y-post.y,p.home.x-post.x),spot={x:post.x+Math.cos(a)*3,y:post.y+Math.sin(a)*3},away=mine.filter(u=>Math.hypot(u.x-spot.x,u.y-spot.y)>7&&!u.windup&&!(u.order&&['attackMove','move'].includes(u.order.kind)&&Math.hypot((u.order.x??0)-spot.x,(u.order.y??0)-spot.y)<3));
  if(away.length&&!g.blocked(spot.x,spot.y,false,p.id))g.order(away.map(u=>u.id),{kind:'attackMove',x:spot.x,y:spot.y,formation:'line'});}
 if(s.pickets.length&&!/Sweeping/.test(p.plan||''))p.plan='Holding the likeliest approaches while searching for the enemy';}
// Hunt: when no enemy structure is known and the field army is idle, search the
// map in separate groups instead of waiting. Destinations are reachable cells
// chosen from the player's own map knowledge, preferring places not recently seen.
// Walls, traps, collectors and deep mines do not keep a civilization alive, so once only those are known the
// army hunts the remaining units instead of waiting.
const decisive=t=>!['wall','trap','extractor','deepMine'].includes(D.buildings[t.type]?.kind);
function huntSweep(g,p,ctx,config){const s=state(p);if(ctx.targets.some(decisive)||p.operation||g.time<Math.max(240,config.attackNotBefore||0)||g.time<(s.huntAt||0))return;
 s.huntAt=g.time+18;
 // Search reachable frontiers in bounded groups, not thousands of distant hidden
 // cells. Keep a marching patrol committed until it arrives or stops progressing.
 const picketed=new Set((s.pickets||[]).flatMap(t=>t.ids));
 const free=ctx.military.filter(u=>!picketed.has(u.id)&&!D.units[u.type].air&&!D.units[u.type].naval&&!D.units[u.type].transport&&D.units[u.type].damage>0&&!(u.aiScoutUntil>g.time)&&!u.aiLogistics&&!u.embarkedBy&&!(u.aiWithdrawUntil>g.time)&&!p.defenseIds?.includes(u.id)&&!p.aiRaid?.ids.includes(u.id)&&u.hp>u.maxHp*.5);
 // Once structures are gone, pursue observed survivors without reading hidden units.
 const contacts=[...(ctx.enemy||[]),...(ctx.knownEnemies||[]).filter(e=>!(ctx.enemy||[]).some(v=>v.id===e.id)&&g.players[e.owner]?.defeatedAt==null)].filter(e=>e.kind==='unit'&&D.units[e.type]).sort((a,b)=>Number(D.units[b.type]?.worker)-Number(D.units[a.type]?.worker)||dist(a,p.home)-dist(b,p.home));
 for(const target of contacts){const squad=free.filter(u=>g.canTarget(u,target)&&(D.units[u.type].air||g.knownRoute(u,g.approach(u,target,1))));if(!squad.length)continue;
  const guards=(ctx.enemy||[]).filter(e=>dist(e,target)<10),power=units=>units.reduce((n,u)=>n+Math.sqrt(Math.max(0,u.hp))*(D.units[u.type]?.damage||D.buildings[u.type]?.damage||0)/(D.units[u.type]?.cooldown||D.buildings[u.type]?.cooldown||1.25),0);
  if(power(squad)<power(guards)*1.2)continue;
  g.order(squad.map(u=>u.id),{kind:'attackMove',x:target.x,y:target.y,formation:'line'});s.frontierPatrols=[];p.plan='Pursuing observed survivors after the enemy town falls';return;
 }
 const release=team=>{const ids=free.filter(u=>team.ids.includes(u.id)&&u.order?.kind==='attackMove'&&Math.hypot(u.order.x-team.x,u.order.y-team.y)<1).map(u=>u.id);if(ids.length)g.order(ids,{kind:'stop'});};
 const active=new Set();s.frontierPatrols=(s.frontierPatrols||[]).filter(team=>{const units=free.filter(u=>team.ids.includes(u.id));if(!units.length)return false;const lead=units[0];if(dist(lead,team)<3){release(team);return false;}if(!team.last||dist(lead,team.last)>1){team.last={x:lead.x,y:lead.y};team.progressAt=g.time;}if(g.time-team.progressAt>54){s.scoutVisited[team.key]=g.time+120;release(team);return false;}units.forEach(u=>active.add(u.id));return true;});
 let pool=free.filter(u=>!active.has(u.id)&&(!u.order||u.order.kind==='hold'));
 // A large idle army searches in more and bigger groups: a few teams of four left hundreds of soldiers at home for
 // half an hour on large maps while the enemy base stayed undiscovered.
 const limit=Math.min(8,(config.huntSweep?3:1)+Math.floor(free.length/40)),teamSize=free.length>=40?Math.min(12,Math.floor(free.length/10)):4;
 // Track when our units last covered each 10x10 area; with the map fully explored, search the stalest reachable one.
 const cell=10,cols=Math.ceil(g.n/cell),covered=s.coveredAt||(s.coveredAt=new Float64Array(cols*cols));for(const u of ctx.military.concat(ctx.workers||[]))covered[Math.floor(u.y/cell)*cols+Math.floor(u.x/cell)]=g.time;
 const stale=lead=>{let best=null,age=-1;const air=!!D.units[lead.type].air,regions=air?null:g.navRegions(p.id,false),from=regions?g.regionsFrom(regions,lead.x,lead.y):null;for(let i=0;i<covered.length;i++){const q={x:(i%cols)*cell+cell/2,y:Math.floor(i/cols)*cell+cell/2,key:'stale:'+i};if(q.x>=g.n-1||q.y>=g.n-1||g.blocked(q.x,q.y,air,p.id)||(s.scoutVisited[q.key]||0)>g.time)continue;if(regions&&!from.has(regions.label(Math.floor(q.y)*g.n+Math.floor(q.x))))continue;const a=g.time-covered[i]+dist(q,lead)*.5;if(a>age){age=a;best=q;}}return best;};
 while(pool.length>=1&&s.frontierPatrols.length<limit){const lead=pool[0],goal=explorationGoal(g,p,lead,ctx)||stale(lead);if(!goal)break;const team=pool.slice(0,Math.min(teamSize,pool.length));pool=pool.slice(team.length);s.scoutVisited[goal.key]=g.time+90;s.frontierPatrols.push({...goal,ids:team.map(u=>u.id),last:{x:lead.x,y:lead.y},progressAt:g.time});g.order(team.map(u=>u.id),{kind:'attackMove',x:goal.x,y:goal.y,formation:'column'});}
 if(s.frontierPatrols.length)p.plan='Sweeping reachable approaches for resources and enemy positions';
}
// Production growth: a bank that stays high while every production building is
// busy means production capacity, not money, is the limit. Pay for one more
// building of the most used production kind, placed on open known ground near home.
function productionGrowth(g,p,ctx,config){const s=state(p),e=p.aiState?.economy||{},hold=[0,1,2,3].map(i=>Math.max(e.goalCost?.[i]||0,p.aiReserve?.[i]||0));if(g.time<(s.growthAt||0)||g.time<200)return;s.growthAt=g.time+12;
 const production=ctx.buildings.filter(b=>['inf','counter','armor','air','elite'].includes(D.buildings[b.type]?.kind));if(production.some(b=>b.progress<1))return;
 const busy=production.every(b=>(b.queue||[]).length);if(!busy||p.stock[0]<hold[0]+(config.spendDownFloat||260)+120){s.floatSince=null;return;}
 if(s.floatSince==null){s.floatSince=g.time;return;}if(g.time-s.floatSince<20||production.length>=(config.productionCap||10))return;
 const count={};for(const b of production)count[b.type]=(count[b.type]||0)+1;const type=Object.keys(count).sort((a,b)=>count[a]-count[b])[0],d=D.buildings[type];
 if(!d||!g.affordable(p.id,d.cost.map((v,i)=>v+(v?hold[i]:0))))return;
 const worker=ctx.workers.filter(w=>['gather','returnCargo'].includes(w.order?.kind)||!w.order).sort((a,b)=>Math.hypot(a.x-p.home.x,a.y-p.home.y)-Math.hypot(b.x-p.home.x,b.y-p.home.y))[0];if(!worker)return;
 for(const r of [8,10,12,14])for(let k=0;k<12;k++){const a=k*Math.PI/6+(g.time%7)*.1,q={x:Math.floor(p.home.x+Math.cos(a)*r)+.5,y:Math.floor(p.home.y+Math.sin(a)*r)+.5};
  if(q.x<3||q.y<3||q.x>g.n-3||q.y>g.n-3||!g.known(p.id,q)||g.placement(type,p.id,q.x,q.y))continue;const end=g.path(worker,q).at(-1)||worker;if(Math.hypot(end.x-q.x,end.y-q.y)>d.size+2)continue;
  if(g.build(type,p.id,q.x,q.y,[worker.id]).ok){s.floatSince=null;p.plan='Adding production capacity for a growing bank';return;}}}
// Strategy — field control: an Ore field away from the headquarters is where a poorer
// start wins or loses. Keep a standing guard on the most exposed own Ore collector (or the
// planned one) so workers are not driven off by small raids.
function fieldControl(g,p,ctx,config){const s=state(p);if(g.time<(s.fieldAt||0))return;s.fieldAt=g.time+8;
 const fields=ctx.buildings.filter(b=>{const d=D.buildings[b.type];return d?.kind==='extractor'&&d.resource==='ore'&&Math.hypot(b.x-p.home.x,b.y-p.home.y)>12;});
 const goal=p.aiState?.economy?.goal||'',planned=/^(expansion|ore-drop):/.test(goal)?Object.values(p.knowledge||{}).find(n=>n.kind==='resource'&&String(n.id)===goal.split(':')[1]):null;
 const field=fields.sort((a,b)=>Math.hypot(b.x-p.home.x,b.y-p.home.y)-Math.hypot(a.x-p.home.x,a.y-p.home.y))[0]||planned;if(!field){s.fieldGuard=[];return;}
 const busy=new Set([...(p.operation?.ids||[]),...(p.defenseIds||[]),...(p.aiRaid?.ids||[]),...(p.aiFeint?.ids||[])]),free=ctx.military.filter(u=>!busy.has(u.id)&&!D.units[u.type].air&&D.units[u.type].damage>0&&!(u.aiScoutUntil>g.time)&&!(u.aiWithdrawUntil>g.time));
 const want=Math.min(free.length,Math.max(2,Math.ceil(ctx.military.length*(config.fieldShare||.25))));const guard=free.sort((a,b)=>Math.hypot(a.x-field.x,a.y-field.y)-Math.hypot(b.x-field.x,b.y-field.y)).slice(0,want);s.fieldGuard=guard.map(u=>u.id);
 const away=guard.filter(u=>Math.hypot(u.x-field.x,u.y-field.y)>6&&!u.windup);if(away.length){const a=Math.atan2(field.y-p.home.y,field.x-p.home.x);g.order(away.map(u=>u.id),{kind:'attackMove',x:field.x-Math.cos(a)*2,y:field.y-Math.sin(a)*2,formation:'line'});}}
// Tactics — home towers: when the strongest enemy army seen recently outweighs ours,
// pay for a tower between the headquarters and the direction that army came from,
// so the coming fight happens under friendly fire support.
function homeTowers(g,p,ctx,config){const s=state(p);if(g.time<(s.towerAt||0)||g.time<150)return;s.towerAt=g.time+15;const C=root.FractureAICombat||(typeof require!=='undefined'?require('./ai-combat.js'):null);
 const seen=ctx.knownEnemies.filter(e=>e.kind==='unit'&&(D.units[e.type]?.damage||0)>0&&!D.units[e.type]?.worker&&g.time-(e.seenAt??0)<90);if(seen.length<3)return;
 const towers=ctx.buildings.filter(b=>D.buildings[b.type]?.kind==='defense'&&Math.hypot(b.x-p.home.x,b.y-p.home.y)<14);if(towers.length>=(config.towerLimit||2)||towers.some(b=>b.progress<1))return;
 if(C.power(g,ctx.military,seen)>=C.power(g,seen,ctx.military)*.9)return;const d=D.factions[p.faction].buildings.find(b=>b.kind==='defense');if(!d||!g.affordable(p.id,d.cost))return;
 const c={x:seen.reduce((n,e)=>n+e.x,0)/seen.length,y:seen.reduce((n,e)=>n+e.y,0)/seen.length},a=Math.atan2(c.y-p.home.y,c.x-p.home.x),worker=ctx.workers.filter(w=>!['build','repair'].includes(w.order?.kind)).sort((x,y)=>Math.hypot(x.x-p.home.x,x.y-p.home.y)-Math.hypot(y.x-p.home.x,y.y-p.home.y))[0];if(!worker)return;
 for(const r of [5,6.5,8])for(const da of [0,.35,-.35,.7,-.7]){const q={x:Math.floor(p.home.x+Math.cos(a+da)*r)+.5,y:Math.floor(p.home.y+Math.sin(a+da)*r)+.5};if(!g.known(p.id,q)||g.placement(d.id,p.id,q.x,q.y))continue;if(g.build(d.id,p.id,q.x,q.y,[worker.id]).ok){p.plan='Fortifying the approach of a stronger observed army';return;}}}
// Deceit — decoy feint: as the main assault assembles, a few fast troops strike a
// different known enemy structure far from the real objective, drawing defenders away
// before the main army advances. They withdraw once hurt or after a short time.
function decoyFeint(g,p,ctx,config){const op=p.operation,f=p.aiFeint;
 if(f){const units=f.ids.map(id=>g.entity(id)).filter(u=>u&&u.hp>0);if(g.time>f.until||!units.length||units.every(u=>u.hp<u.maxHp*.5)){if(units.length)g.order(units.map(u=>u.id),{kind:'move',x:p.home.x,y:p.home.y,formation:'column'});p.aiFeint=null;p.nextFeint=g.time+60;}return;}
 if(!op||op.phase!=='assemble'||op.feinted||g.time<(p.nextFeint||0))return;op.feinted=true;
 const main=op.target,decoy=(ctx.targets||[]).filter(t=>Math.hypot(t.x-main.x,t.y-main.y)>18).sort((a,b)=>b.score-a.score)[0];if(!decoy)return;
 const guards=ctx.knownEnemies.filter(e=>g.time-(e.seenAt??0)<65&&dist(e,decoy)<12&&D.units[e.type]?.damage>0&&!D.units[e.type]?.worker||g.time-(e.seenAt??0)<65&&dist(e,decoy)<12&&D.buildings[e.type]?.kind==='defense');
 if(guards.length>2)return;
 const force=op.ids.map(id=>g.entity(id)).filter(Boolean),fast=force.filter(u=>{const d=D.units[u.type];return d.damage>0&&!d.air&&d.speed>=1.6&&!['siege','support','giant','tank'].includes(d.role);}).sort((a,b)=>D.units[b.type].speed-D.units[a.type].speed);
 const n=Math.min(config.feintSize||4,Math.floor(force.length*.18));if(n<2||fast.length<n)return;const ids=fast.slice(0,n).map(u=>u.id),probe=g.entity(ids[0]),q=g.approach(probe,decoy,1);if(Math.hypot((g.path(probe,q).at(-1)||probe).x-q.x,(g.path(probe,q).at(-1)||probe).y-q.y)>3)return;
 op.ids=op.ids.filter(id=>!ids.includes(id));op.initial=Math.max(op.ids.length,op.initial-ids.length);p.aiFeint={ids,target:decoy.id,until:g.time+50};g.order(ids,{kind:'attackMove',x:decoy.x,y:decoy.y,formation:'column'});op.changed=g.time;p.plan='Feinting toward a secondary target before the main assault';}
// Army-aware timing: compare the whole field army with the enemy army actually
// observed recently, not just the target's local guard, and strike when ahead.
function armyAware(g,p,ctx,config){if(p.operation||!ctx.military.length)return;const C=root.FractureAICombat||(typeof require!=='undefined'?require('./ai-combat.js'):null);
 const seen=ctx.knownEnemies.filter(e=>e.kind==='unit'&&(D.units[e.type]?.damage||0)>0&&!D.units[e.type]?.worker&&g.time-(e.seenAt??0)<(config.armyMemory||120));if(!seen.length)return;
 const ours=C.power(g,ctx.military.filter(u=>D.units[u.type].damage>0),seen),theirs=C.power(g,seen,ctx.military);
 if(ctx.military.length<config.maxMilitary*.9&&ours<theirs*(config.armyEdge||1.2)){p.attackAt=Math.max(p.attackAt||0,g.time+2);p.plan='Massing until the field army outweighs the observed enemy army';}}
// Strategy — timing attack: hold the workforce at a lean size and pour income into a
// continuously produced army, then strike in a fixed window before the opponent's
// greedier economy pays off. Afterwards the full economic plan resumes. Only the
// AI's own spending and attack thresholds change; prices and rates do not.
function timingPlan(g,p,config){if(!config.timingPush)return config;const at=config.pushAt||330,window=config.pushWindow||300;
 if(g.time<at)return{...config,workerTarget:Math.min(config.workerTarget,config.pushWorkers||14),spendDown:true,spendDownFloat:Math.min(config.spendDownFloat||260,40)};
 // An adaptive push keeps reading the enemy army it has seen: when behind, it holds under its
 // towers and lets the enemy's push break first, then counter-attacks into the weakened opponent.
 if(g.time<at+window)return{...config,attackRatio:Math.min(config.attackRatio,.75),minAttack:Math.min(config.minAttack,5),garrisonFraction:.06,regroupDelay:6,attackDelay:6,spendDown:true,spendDownFloat:Math.min(config.spendDownFloat||260,60),armyAware:!!config.adaptivePush,armyEdge:config.adaptivePush?1:config.armyEdge,counterattackAfterDefense:true,homeTowers:config.homeTowers||!!config.adaptivePush};
 return config;}
// Ore lifeline (all levels): Ore pays for every collector, transport and soldier. When it runs
// dry while other resources pile up, use the shared market at its normal prices: spend Trade
// Credits on Ore, or sell a lot of the largest surplus. Never sells into a price collapse.
// A huge idle surplus (Machines in round 11 sat on 8,800 Oil with no Ore once their own selling halved the price) is
// still worth selling at a fifth of the base price: idle goods buy nothing.
function oreLifeline(g,p){if(!g.hasMarket||!g.hasMarket(p.id)||p.stock[0]>=160)return;const s=state(p);if(g.time<(s.lifelineAt||0))return;s.lifelineAt=g.time+2;
 if((p.tradeCredits||0)>=g.buyPrice(0)){g.exchange(p.id,0);return;}
 const base=i=>g.basePrice?g.basePrice(i):[20,30,30,60][i],surplus=[1,2,3].filter(i=>p.stock[i]>=260&&g.marketPrices()[i]>=base(i)*(p.stock[i]>=1500?.2:.5)).sort((a,b)=>(p.stock[b]-260)*g.sellPrice(b)-(p.stock[a]-260)*g.sellPrice(a))[0];
 if(surplus!==undefined)g.sellResource(p.id,surplus);}
// Watchdog: an AI that spends nothing and makes no attack progress for three minutes while it holds resources is
// stuck behind a plan that cannot happen (a dock with no known shore, a site that cannot be placed, a reserve for
// a goal it never reaches). It drops its goals, reserves, operation and transport plan and plans again from where
// it stands. Built walls, buildings and units are untouched.
// Situation assessment every two minutes, as a commander re-reads the map: income per resource, idle workers,
// population against capacity, bank, operation progress, known rivals. Remembered failures (sites, routes) are cleared
// so nothing stays ruled out on old information, an operation that has not gained ground in four minutes is called
// off, and idle workers are put back to work. Every assessment is logged so the play-by-play shows what the AI saw.
function assess(g,p,ctx,s){if(g.time<120||g.time<(s.assessAt||0))return;s.assessAt=g.time+120;
 const gathered=(p.gathered||[0,0,0,0]).map(Math.round),last=s.assessGathered||gathered,income=gathered.map((v,i)=>v-last[i]);s.assessGathered=gathered;
 const workers=ctx.workers.filter(w=>!w.embarkedBy),idle=workers.filter(w=>!w.order||['idle','stop'].includes(w.order.kind)),pop=g.population(p.id),cap=g.capacity(p.id);
 const op=p.operation,opStuck=op&&op.phase!=='retreat'&&g.time-Math.max(op.changed||0,op.progressAt||0)>240,found=Object.keys(p.aiIntel?.foes||{}).filter(o=>p.aiIntel.foes[o].base).length;
 const actions=[];const e=s.economy;
 if(e){const n=Object.keys(e.failedSites||{}).length;if(n){e.failedSites={};actions.push('cleared '+n+' failed plans');}e.buildScans={};e.siteWalks={};e.routes={};}
 s.routePenalty={};
 if(opStuck){const ids=(op.ids||[]).filter(id=>g.entity(id));if(ids.length)g.order(ids,{kind:'stop'});p.operation=null;actions.push('called off a stalled operation');}
 // Idle workers with nothing gathered: send each to the nearest known deposit it can walk to that has this side's own
 // collector on it (nothing is mined without one; sending them to a bare deposit only left them standing there).
 if(idle.length>=3){const known=Object.values(p.knowledge||{}).filter(n=>n.kind==='resource'&&n.amount>100&&g.entity(n.id)&&g.collectorOn(g.entity(n.id),p.id));let sent=0;
  for(const w of idle.slice(0,8)){const n=known.filter(n=>g.entity(n.id)?.amount>0).sort((a,b)=>dist(a,w)-dist(b,w)).find(n=>g.knownRoute?g.knownRoute(w,g.approach(w,n,.7)):true);if(n){g.order([w.id],{kind:'gather',target:n.id});sent++;}}
  if(sent)actions.push('sent '+sent+' idle workers to deposits');else if(workers.length&&idle.length>=workers.length*.5)actions.push('workers idle with no deposit in reach');}
 g.recordMatchEvent?.('situationAssessment',{owner:p.id,income,stock:p.stock.map(Math.round),workers:workers.length,idleWorkers:idle.length,population:pop,capacity:cap,army:ctx.military.length,rivalsFound:found,operation:op?{phase:op.phase,target:op.target?.id||null}:null,goal:e?.goal||null,actions});}
// Last stand: a player that can no longer rebuild (no builder with the means to build, nothing it can train) throws its
// remaining armed units, workers included, at the nearest enemy it knows of that they can walk to, instead of standing
// idle (two fighters left alone on an island sat beside enemies until the time limit). Checked every 10 s.
function lastStand(g,p,ctx,s){if(g.time<(s.lastStandAt||0)||!g.hopeless)return;s.lastStandAt=g.time+10;if(!g.hopeless(p.id))return;
 const armed=ctx.own.filter(u=>u.kind==='unit'&&u.hp>0&&!u.embarkedBy&&D.units[u.type]?.damage>0&&!D.units[u.type].transport&&(!u.order||['idle','stop','move','gather','returnCargo'].includes(u.order.kind)));if(!armed.length)return;
 const foes=[...ctx.enemy,...Object.values(p.knowledge||{}).filter(e=>(e.kind==='unit'||e.kind==='building')&&e.owner!=null&&g.hostile(p.id,e.owner))].filter(e=>{const x=g.entity(e.id);return x&&x.hp>0;});
 for(const u of armed){const t=foes.filter(e=>!D.units[u.type].naval||g.map[Math.floor(e.y)*g.n+Math.floor(e.x)]?.water).sort((a,b)=>dist(a,u)-dist(b,u)).find(e=>!g.knownRoute||D.units[u.type].air||g.knownRoute(u,g.approach(u,e,1)));
  if(t)g.order([u.id],{kind:'attackMove',x:t.x,y:t.y});}
 p.plan='No way left to rebuild: every remaining unit attacks';}
function watchdog(g,p,s){const spent=p.spentTotal||0,op=p.operation,progress=op?.progressAt||op?.changed||0;
 if(spent!==s.watchSpent||op&&progress>(s.watchProgress||0)||s.watchAt==null){s.watchSpent=spent;s.watchProgress=progress;s.watchAt=g.time;return;}
 if(g.time<300||g.time-s.watchAt<180||p.stock[0]<150)return;
 s.watchAt=g.time;s.watchResets=(s.watchResets||0)+1;
 const e=s.economy;if(e){e.goal=null;e.goalCost=null;e.goalAt=g.time;e.failedSites={};}
 p.aiReserve=[0,0,0,0];p.aiStrategistDecision=null;
 if(op){const ids=(op.ids||[]).filter(id=>g.entity(id));if(ids.length)g.order(ids,{kind:'stop'});p.operation=null;}
 const L=p.aiLogistics;if(L){delete L.transportWanted;L.needsTransport=false;L.next=0;L.defenseAt=0;L.chokeDefenseAt=0;}
 if(s.recovery){s.recovery.stalled=false;s.recovery.retryAt=0;}s.frontierPatrols=[];s.routePenalty={};s.chokePoints=null;s.chokeReviewAt=0;s.huntAt=0;
 g.recordMatchEvent?.('aiRestart',{owner:p.id,stock:p.stock.map(Math.round),resets:s.watchResets});p.plan='Nothing moved for three minutes: drawing up a new plan';}
// Units taking damage with no enemy in sight mean stealthed attackers (round 18: two Goblin Sappers killed 22 Wizards
// workers over three minutes while 85 soldiers stood elsewhere). A human sees the same thing: pull the workers there back,
// send the nearest detector with an escort, and plan for stealth in production for the next five minutes.
function hiddenAttackers(g,p,ctx,s){if(g.time<(s.hiddenCheckAt||0))return;s.hiddenCheckAt=g.time+3;
 const own=g.entities.filter(e=>e.owner===p.id&&e.hp>0&&e.hitAt>g.time-3.2&&!e.embarkedBy);if(!own.length)return;
 const hit=own.find(e=>!ctx.enemy.some(v=>dist(v,e)<Math.max(9,(g.def(v)?.range||0)+3))&&!g.entities.some(v=>v.kind==='building'&&v.hp>0&&v.owner!=null&&g.hostile(p.id,v.owner)&&dist(v,e)<9));if(!hit)return;
 const fresh=!s.hiddenThreat||g.time-s.hiddenThreat.time>20||dist(s.hiddenThreat,hit)>14;s.hiddenThreat={x:hit.x,y:hit.y,time:g.time};s.hiddenAt=g.time;if(!fresh)return;
 const workers=ctx.workers.filter(w=>dist(w,hit)<12&&!w.embarkedBy);if(workers.length){g.order(workers.map(w=>w.id),{kind:'move',x:p.home.x,y:p.home.y});for(const w of workers)w.aiMoveUntil=g.time+40;}
 const detector=ctx.military.filter(u=>D.units[u.type].detector&&u.hp>u.maxHp*.4).sort((a,b)=>dist(a,hit)-dist(b,hit))[0];
 const escort=ctx.military.filter(u=>u!==detector&&D.units[u.type].damage>0&&!D.units[u.type].naval&&!u.embarkedBy&&dist(u,hit)<60&&!(p.operation?.ids||[]).includes(u.id)).sort((a,b)=>dist(a,hit)-dist(b,hit)).slice(0,8);
 if(detector){g.order([detector.id],{kind:'move',x:hit.x,y:hit.y});detector.aiScoutUntil=g.time+45;}
 if(escort.length)g.order(escort.map(u=>u.id),{kind:'attackMove',x:hit.x,y:hit.y});
 if(!workers.length&&!detector&&!escort.length)return;p.plan=detector?'Hunting unseen attackers with a detector':escort.length?'Sweeping for unseen attackers':'Pulling workers back from unseen attackers';g.recordMatchEvent?.('hiddenAttackers',{owner:p.id,x:Math.round(hit.x),y:Math.round(hit.y),workersPulled:workers.length,detector:detector?.id||null,escort:escort.length});}
function step(g,p){const s=state(p),config=timingPlan(g,p,configuration(g,p));if(g.time<(s.nextThink||0))return;s.nextThink=g.time+config.think-.04;s.metrics.decisions++;const ctx=context(g,p);watchdog(g,p,s);assess(g,p,ctx,s);lastStand(g,p,ctx,s);hiddenAttackers(g,p,ctx,s);if(config.externalStrategy)root.FractureOpenRouter?.request(g,p,ctx);const planner=root.FractureAIEconomy||(typeof require!=='undefined'?require('./ai-economy.js'):null);planner.evacuate(g,p,ctx);planner.recover(g,p,ctx);if(g.time>=(s.nextEconomy||0))planner.sustainability(g,p,ctx);const logistics=root.FractureAILogistics||(typeof require!=='undefined'?require('./ai-logistics.js'):null);logistics?.step(g,p,ctx);(root.FractureAIBases||(typeof require!=='undefined'?require('./ai-bases.js'):null))?.step(g,p,ctx);ctx.military=ctx.military.filter(u=>!u.aiLogistics&&!u.embarkedBy&&!D.units[u.type].transport&&!D.units[u.type].naval&&D.units[u.type].role!=='merchant');ctx.workers=ctx.workers.filter(u=>!u.aiLogistics&&!u.embarkedBy&&u.order?.kind!=='extract');if((ctx.target?.id||null)!==(s.targetId||null)){s.targetId=ctx.target?.id||null;s.metrics.targetChanges++;}const economy=root.FractureAIEconomy||(typeof require!=='undefined'?require('./ai-economy.js'):null),combat=root.FractureAICombat||(typeof require!=='undefined'?require('./ai-combat.js'):null);if(g.time>=(s.nextEconomy||0)){if(config.goalRealism)goalRealism(g,p,s);economy.step(g,p,{...ctx,config,military:ctx.own.filter(u=>u.kind==='unit'&&!D.units[u.type].worker&&!D.units[u.type].naval&&!D.units[u.type].transport&&D.units[u.type].role!=='merchant')});if(config.id!=='gentle')oreLifeline(g,p);if(config.spendDown)spendDown(g,p,ctx,config);if(config.productionGrowth)productionGrowth(g,p,ctx,config);s.nextEconomy=g.time+Math.max(.8,config.think)-.04;}scout(g,p,ctx);if(config.armyAware)armyAware(g,p,ctx,config);if(config.decoyFeint||config.playbook?.feints)decoyFeint(g,p,ctx,config);const held=new Set(p.aiFeint?.ids||[]);combat.step(g,p,held.size?{...ctx,config,military:ctx.military.filter(u=>!held.has(u.id)||p.defenseIds?.includes(u.id))}:{...ctx,config});if(config.fieldControl)fieldControl(g,p,ctx,config);if(config.homeTowers)homeTowers(g,p,ctx,config);picketLines(g,p,ctx,config);huntSweep(g,p,ctx,config);}
root.FractureAI={step,context,observe,targetList,explorationGoal,likelyEnemyAreas,unfoundEnemies,scout,configs,levels,playableIds,playable,configFor,configuration,competences:{goalRealism,spendDown,huntSweep,armyAware,productionGrowth,fieldControl,homeTowers,decoyFeint}};if(typeof module!=='undefined')module.exports=root.FractureAI;
})(globalThis);
