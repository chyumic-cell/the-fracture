/* Campaign simulation: deterministic mission rules, real movement and combat, no UI dependencies. */
'use strict';
(function(root){
const D=root.FD||(typeof require!=='undefined'?require('./data.js'):null);
const defs=()=>root.FractureCampaignMissions||(typeof require!=='undefined'?require('./campaign-missions.js'):null);
const stage=()=>root.FractureSceneDirector||(typeof require!=='undefined'?require('./scene-director.js'):null);
const people=()=>root.FractureCast||(typeof require!=='undefined'?require('./campaign-cast.js'):null);
const sim=()=>root.FractureSim||(typeof require!=='undefined'?require('./simulation.js'):null);
const resourceIndex=v=>typeof v==='string'?Math.max(0,D.resources.indexOf(v)):(v??0);
const copy=v=>JSON.parse(JSON.stringify(v)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=(g,p)=>({x:Math.max(4,Math.min(g.n-5,(p?.x??.15)*g.n)),y:Math.max(4,Math.min(g.n-5,(p?.y??.75)*g.n))});
function get(id){const key=typeof id==='number'?'m'+String(id).padStart(2,'0'):String(id).replace(/^mission_/, 'm');return defs().get(key)||defs().get(id);}
function unitDefinition(faction,spec={}){
 const f=D.factions[faction],role=typeof spec==='string'?spec:spec.role;
 if(spec.type&&D.units[spec.type])return D.units[spec.type];
 const exact=f.units.find(u=>role==='worker'?u.worker:u.role===role);if(exact)return exact;
 const groups={ranged:['rifle','archer','mage','spitter'],melee:['melee','brute','giant'],infantry:['rifle','melee','mage'],heavy:['tank','giant','brute'],artillery:['siege'],air:['fighter','bomber'],healer:['support'],antiAir:['aa','rifle'],scout:['scout']};
 return f.units.find(u=>(groups[role]||[]).includes(u.role))||f.units.find(u=>!u.worker&&u.damage>0&&!u.air&&!u.special&&!u.extension&&!u.research)||f.units[1];
}
function buildingDefinition(faction,kind){return D.buildings[kind]||D.factions[faction].buildings.find(b=>b.kind===kind)||D.factions[faction].buildings.find(b=>b.kind==='inf');}
// Cinematics take real time but no battle time: waves, stage limits and alerts all read this clock.
const clock=g=>g.time-(g.campaign?.sceneTime||0);
// A condition is a set of recorded choices: {granary:'burn'}, or {orders:['a','b']} for any of several.
const holds=(g,want)=>!want||Object.entries(want).every(([k,v])=>Array.isArray(v)?v.includes(g.campaign.flags[k]):v===null?g.campaign.flags[k]===undefined:g.campaign.flags[k]===v);
function note(g,message,id){const c=g.campaign;g.say(message,0);c.lastMessage=message;c.events.push({id:id||'note-'+c.events.length,message,time:clock(g)});if(c.events.length>80)c.events.shift();}
function flatten(g,p,r,height=0){for(let y=Math.floor(p.y-r);y<=p.y+r;y++)for(let x=Math.floor(p.x-r);x<=p.x+r;x++){const t=g.tile(x,y);if(t&&Math.hypot(x+.5-p.x,y+.5-p.y)<r){t.water=false;t.height=height;}}}
function corridor(g,a,b,width=3.8){const steps=Math.ceil(distance(a,b)*2);for(let i=0;i<=steps;i++){const f=i/Math.max(1,steps),p={x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};flatten(g,p,width);const t=g.tile(p.x,p.y);if(t)t.road=true;}}
function openSpot(g,p,r=1){for(let ring=0;ring<15;ring++){const count=Math.max(1,ring*8);for(let k=0;k<count;k++){const a=k/count*Math.PI*2,x=Math.floor(p.x+Math.cos(a)*ring)+.5,y=Math.floor(p.y+Math.sin(a)*ring)+.5;if(x<2||y<2||x>g.n-3||y>g.n-3||g.blocked(x,y))continue;if(g.entities.some(e=>e.hp>0&&['building','resource'].includes(e.kind)&&distance(e,{x,y})<(e.size||1)+r+.8))continue;if(g.entities.some(e=>e.hp>0&&e.kind==='unit'&&distance(e,{x,y})<.55))continue;return{x,y};}}throw Error('Campaign has no clear spawn position.');}
function scriptDestination(g,u,p){const s=g.campaign?.sites.find(s=>distance(s,p)<.6),e=s&&g.entity(s.entityId);let q=e?g.approach(u,e,2):p;if(g.blocked(q.x,q.y,!!g.def(u).air))q=openSpot(g,q,.3);return q;}
// Units of any civilization may march in one force; the sprite keeps its own civilization's look.
function enlist(g,id,owner,p){const u=g.spawnUnit(id,owner,p.x,p.y),home=D.units[id]?.faction;if(home&&home!==g.players[owner].faction)u.campaignFaction=home;u.campaignSpawn=true;return u;}
// Until the story names the Chorus (mission 25) its carriers walk in other peoples' uniforms, with one small green mark. Only the drawing
// changes: speed, health and weapons stay the Symbiotes' own. Each mission picks which people they stand among.
const HOSTS={1:'night',4:'night',5:'night',6:'humans',7:'humans',8:'humans',9:'night',10:'humans',11:'humans',12:'night',13:'night',14:'night',15:'humans',16:'humans',17:'night',18:'night',19:'humans',20:'humans',21:'humans',22:'night',23:'humans',24:'night'};
const PACK={night:{melee:['night_u4','night_u5'],heavy:['night_u6'],rifle:['night_u3'],aa:['night_u8']}};
function guiseFor(host,d,id){const list=PACK[host]?.[d.role]||Object.values(D.units).filter(u=>u.faction===host&&u.role===d.role&&!u.air&&!u.naval&&!u.worker&&!u.transport).map(u=>u.id);const fall=PACK[host]?.melee||Object.values(D.units).filter(u=>u.faction===host&&u.role==='melee').map(u=>u.id);const use=list.length?list:fall;return use.length?use[id%use.length]:null;}
function spawnSquad(g,owner,specs,p,order=null){const out=[];for(const spec of specs||[]){if(!holds(g,spec.if))continue;const d=unitDefinition(g.players[owner].faction,spec);for(let k=0;k<(spec.count||1);k++){const q=openSpot(g,p,.3),u=enlist(g,d.id,owner,q);if(spec.yields)u.campaignYields=true;if(spec.name)u.campaignName=spec.name;const host=g.campaign?.guise;if(host&&d.faction==='symbiotes'){const look=guiseFor(host,d,u.id);if(look){u.campaignGuise=look;u.campaignFaction=host;}}out.push(u);if(order){const target=order.x!==undefined?scriptDestination(g,u,order):{};g.order([u.id],{...order,...target});}}}return out;}
function spawnHero(g,id,p){const who=people().get(id),q=openSpot(g,p,.3),u=enlist(g,who.type,0,q);u.maxHp=u.hp=who.hero;u.campaignHero=id;u.campaignActor=id;u.campaignName=who.name;return u;}
function addBuilding(g,owner,kind,p,tag){const d=buildingDefinition(g.players[owner].faction,kind),q=openSpot(g,p,d.size),b=g.spawnBuilding(d.id,owner,q.x,q.y,true);if(tag)b.campaignTag=tag;g.rebuildNav();return b;}
function reveal(g,p,r=9){const player=g.players[0];for(let y=Math.max(0,Math.floor(p.y-r));y<Math.min(g.n,p.y+r);y++)for(let x=Math.max(0,Math.floor(p.x-r));x<Math.min(g.n,p.x+r);x++)if(Math.hypot(x-p.x,y-p.y)<r){const i=y*g.n+x,t=g.tile(x,y);player.explored[i]=1;g.forgetExploredCount?.(player);player.knownTiles[i]=(t.height||0)|(t.water?128:0);player.knownNav[i]=g.nav[i];}}
function siteById(g,id){return g.campaign.sites.find(s=>s.id===id);}
function targetFor(g,o){return siteById(g,o.target)||g.campaign.sites.find(s=>s.id===o.targetTag)||{...g.players[0].home,radius:6};}
function teamUnits(g,owner=0){return g.entities.filter(e=>e.kind==='unit'&&e.hp>0&&!e.campaignNpc&&!e.campaignCivilian&&!e.campaignEscort&&!e.campaignResearcher&&!g.hostile(owner,e.owner));}
function enemiesNear(g,p,r=7){return g.entities.filter(e=>e.hp>0&&e.owner!==undefined&&g.hostile(0,e.owner)&&!e.campaignImmune&&!e.campaignLocked&&['unit','building'].includes(e.kind)&&distance(e,p)<r);}
function friendNear(g,p,r=7){return teamUnits(g).some(e=>!g.def(e).air&&distance(e,p)<r);}
function activeObjective(g,o){return !o.complete&&holds(g,o.if)&&(o.stage||1)<=g.campaign.stage&&(o.requires||[]).every(id=>g.campaign.objectives.find(q=>q.id===id)?.complete);}
function unlockTargets(g){for(const s of g.campaign.sites){const e=g.entity(s.entityId);if(!e)continue;const blockers=g.campaign.objectives.filter(o=>o.target===s.id&&!o.optional&&o.type==='destroy');e.campaignLocked=blockers.length>0&&!blockers.some(o=>activeObjective(g,o));}}
function complete(g,o){const c=g.campaign;if(o.complete)return;o.complete=true;o.progress=o.amount??o.duration??1;o.completedAt=clock(g);const s=targetFor(g,o),e=g.entity(s.entityId);if(['capture','activate','disable'].includes(o.type)){s.secured=true;if(e){e.owner=0;e.campaignImmune=o.type==='disable'||s.keepImmune;if(o.type==='activate')e.hp=e.maxHp;g.rebuildNav();g.updateVision();}}if(o.type==='disable')c.props=c.props.filter(p=>p.id!=='site-'+s.id);if(o.sets)Object.assign(c.flags,copy(o.sets));note(g,'Objective completed: '+o.label,o.id+'-complete');}
function finish(g,status,reason){const c=g.campaign;if(c.status!=='active')return;c.status=status;c.finishedAt=clock(g);c.result=reason;c.checkpointRequested=false;g.winner=status==='victory'?g.players[0].team:-1;if(status==='defeat')c.scene=null;note(g,reason,'mission-'+status);}
function prepareEvacuation(g,o){if(o.evacIds)return;const c=g.campaign,source=siteById(g,o.source)||c.sites.find(s=>s.kind==='rescue')||g.players[0].home,destination=targetFor(g,o);o.evacIds=[];o.arrivedIds=[];o.startedAt=clock(g);const total=o.available||Math.max((o.amount||4)+2,Math.ceil((o.amount||4)*1.25)),who=o.people||[];
 for(let i=0;i<total;i++){const spec=who.length?{type:who[i%who.length]}:{role:o.unitRole||'worker'},u=spawnSquad(g,0,[{...spec,count:1}],source)[0];u.campaignCivilian=!o.unitRole;u.campaignEscort=true;u.campaignObjective=o.id;u.campaignName=o.groupName||'Evacuee';u.campaignSafe=false;o.evacIds.push(u.id);}
 reveal(g,source);reveal(g,destination);note(g,o.ready||total+' groups are ready to move. Bring troops to their marked position, then keep the road clear.',o.id+'-ready');
}
function updateEvacuation(g,o,dt){prepareEvacuation(g,o);const dest=targetFor(g,o);for(const id of o.evacIds){if(o.arrivedIds.includes(id))continue;const u=g.entity(id);if(!u)continue;if(distance(u,dest)<(o.radius||5)){o.arrivedIds.push(id);u.campaignSafe=true;u.hp=0;u.order=null;continue;}if(!u.campaignDeparted&&friendNear(g,u,9)){u.campaignDeparted=true;g.order([u.id],{kind:'move',x:dest.x,y:dest.y});}if(u.campaignDeparted&&!u.order)g.order([u.id],{kind:'move',x:dest.x,y:dest.y});}
 o.progress=o.arrivedIds.length;const moving=o.evacIds.filter(id=>g.entity(id)&&!o.arrivedIds.includes(id)).length,possible=o.progress+moving;if(possible<(o.amount||4)){finish(g,'defeat',o.lost||'Too few people survived to complete the evacuation. Retry the latest checkpoint.');return;}
 // "all" waits for everyone still on the road, so the recorded count is the true one.
 if(o.progress>=(o.amount||4)&&(!o.all||!moving)){if(o.records)g.campaign.flags[o.records]=o.progress;complete(g,o);}
}
function updateResearchCrew(g,o){const spec=o.researcherCrew;if(!spec)return true;const site=targetFor(g,o);if(!o.researcherIds){const crew=spawnSquad(g,0,[{role:'worker',count:spec.count||2}],{x:g.players[0].home.x+3,y:g.players[0].home.y+5});o.researcherIds=crew.map(u=>u.id);for(const u of crew){u.campaignResearcher=o.id;u.campaignName=spec.name||'Research specialist';}note(g,'The research team is travelling from the command post. Protect at least '+(spec.required||1)+' specialist until the work is complete.',o.id+'-research-team');}
 const alive=o.researcherIds.map(id=>g.entity(id)).filter(Boolean);o.researchersAlive=alive.length;if(alive.length<(spec.required||1)){finish(g,'defeat','The research team was lost before its work was complete. Retry the latest checkpoint.');return false;}
 for(const u of alive){const entity=g.entity(site.entityId),destination=entity?g.approach(u,entity,2):site;if(distance(u,destination)>1.8){if(!u.order||u.order.kind!=='move'||Math.hypot(u.order.x-destination.x,u.order.y-destination.y)>2)g.order([u.id],{kind:'move',x:destination.x,y:destination.y});}else if(u.order?.kind!=='hold')g.order([u.id],{kind:'hold'});}
 o.researchersOnSite=alive.filter(u=>distance(u,site)<(o.radius||site.radius||7)).length;return o.researchersOnSite>=(spec.required||1);
}
function updateProductionRate(g){const m=get(g.campaign.missionId),rule=m?.interference,finished=!rule||g.campaign.objectives.some(o=>o.id===rule.untilObjective&&o.complete);g.campaign.productionRate=finished?1:Math.max(.1,Math.min(1,rule.productionRate||.75));}
function evaluate(g,o,dt){const c=g.campaign,s=targetFor(g,o),e=g.entity(s.entityId),radius=o.radius||s.radius||7;
 if(o.researcherCrew&&!updateResearchCrew(g,o))return;
 switch(o.type){
 case 'protect':if(s.entityId&&!e){finish(g,'defeat',(s.name||o.label)+' was lost. Retry the latest checkpoint.');return;}o.progress=e?e.hp/e.maxHp:1;o.complete=true;break;
 case 'destroy':o.progress=s.entityId&&!e?1:0;if(o.progress)complete(g,o);break;
 case 'capture':case 'activate':case 'disable':o.contested=!!enemiesNear(g,s,radius).length;if(friendNear(g,s,radius)&&!o.contested)o.progress=(o.progress||0)+dt;if(o.progress>=(o.duration||12))complete(g,o);break;
 case 'reach':case 'explore':if(o.hero){const h=heroOf(g,o.hero);o.progress=h&&h.campaignDown===undefined&&distance(h,s)<radius?1:0;if(o.progress)complete(g,o);break;}o.progress=teamUnits(g).filter(u=>u.owner===0&&!g.def(u).air&&(!(o.amount>1)||!g.def(u).worker)&&distance(u,s)<radius).length;if(o.progress>=(o.amount||1))complete(g,o);break;
 case 'hold':case 'defend':if(s.entityId&&!e&&s.kind==='protect'){finish(g,'defeat',s.name+' was lost.');break;}if(friendNear(g,s,radius)||e?.owner===0){if(!enemiesNear(g,s,radius).length)o.progress=(o.progress||0)+dt;}if(o.progress>=(o.duration||90))complete(g,o);break;
 case 'gather':o.progress=Math.max(0,g.players[0].gathered[resourceIndex(o.resource)]-(o.baseline||0));if(o.progress>=(o.amount||60))complete(g,o);break;
 case 'produce':o.progress=Object.entries(c.production).reduce((n,[id,count])=>n+((o.entityType?id===o.entityType:o.role?D.units[id]?.role===o.role:o.worker?D.units[id]?.worker:!D.units[id]?.worker)?count:0),0);if(o.progress>=(o.amount||3))complete(g,o);break;
 case 'research':o.progress=g.players[0].tech.includes(o.researchId)?1:0;if(o.progress)complete(g,o);break;
 case 'build':o.progress=g.entities.filter(b=>b.kind==='building'&&b.owner===0&&b.progress>=1&&!c.initialBuildings.includes(b.id)&&(o.entityType?b.type===o.entityType:o.buildingKind?g.def(b).kind===o.buildingKind:true)).length;if(o.progress>=(o.amount||1))complete(g,o);break;
 case 'repair':o.progress=e?e.hp/e.maxHp:0;if(o.progress>=(o.amount||.95))complete(g,o);break;
 case 'escort':case 'evacuate':updateEvacuation(g,o,dt);break;
 // Stand down: every unit posted at the site has fallen, surrendered or withdrawn.
 case 'disarm':{const left=(s.guardIds||[]).filter(id=>{const u=g.entity(id);return u&&g.hostile(0,u.owner);}).length;o.progress=Math.max(0,(s.guardIds||[]).length-left);o.amount=(s.guardIds||[]).length;if(!left)complete(g,o);break;}
 case 'choice':o.progress=c.flags[o.flag]!==undefined?1:0;if(o.progress){complete(g,o);if(c.choice?.flag===o.flag)c.choice=null;}else if(!c.choice)c.choice={flag:o.flag};break;
 default:throw Error('Unsupported campaign objective: '+o.type);
 }
}
const heroOf=(g,id)=>g.entities.find(e=>e.campaignHero===id&&e.hp>0);
// Soldiers of a real army who stop fighting leave the field; they are never cut down on the road home.
function standDown(g,u,why='withdraws'){if(!u||u.campaignLeaving)return;u.owner=g.campaign.neutralOwner;u.campaignNpc=true;u.campaignImmune=true;u.windup=null;u.campaignLeaving=clock(g);const from=siteById(g,'home')||g.players[0].home,a=Math.atan2(u.y-from.y,u.x-from.x),p=openSpot(g,{x:Math.max(4,Math.min(g.n-5,u.x+Math.cos(a)*14)),y:Math.max(4,Math.min(g.n-5,u.y+Math.sin(a)*14))},.3);g.order([u.id],{kind:'move',...p});g.campaign.stoodDown=(g.campaign.stoodDown||0)+1;}
function updateLeaving(g){for(const u of g.entities)if(u.campaignLeaving!==undefined&&u.hp>0&&(!u.order||clock(g)-u.campaignLeaving>16)&&clock(g)-u.campaignLeaving>1)u.campaignGone=true;if(g.entities.some(u=>u.campaignGone))g.entities=g.entities.filter(u=>!u.campaignGone);}
// A named person who falls is down, not dead. Someone has to clear the ground and reach them in time.
const DOWN=50,LIFT=6;
function fall(g,u){u.hp=1;u.campaignDown=clock(g);u.campaignLift=0;u.campaignImmune=true;u.campaignPose='lie';u.order=null;u.path=[];u.windup=null;note(g,u.campaignName+' is down. Clear the attackers and stand beside them.','down-'+u.campaignHero);g.campaign.alerts.push({x:u.x,y:u.y,id:'down',expires:clock(g)+20});return true;}
function tendFallen(g,u,dt){u.order=null;u.path=[];u.hp=1;const near=teamUnits(g).some(e=>e!==u&&!e.campaignDown&&!g.def(e).air&&distance(e,u)<5),clear=!enemiesNear(g,u,4).length;if(near&&clear)u.campaignLift+=dt;if(u.campaignLift>=LIFT){u.hp=u.maxHp*.45;for(const k of ['campaignDown','campaignLift','campaignImmune'])delete u[k];u.campaignPose=null;note(g,u.campaignName+' is back up.','up-'+u.campaignHero);return true;}return clock(g)-u.campaignDown<DOWN;}
function sufferDamage(g,e,value){if(e.campaignHero)return e.hp-value<=0?fall(g,e):false;return false;}// Soldiers no longer surrender mid-fight: if they are killed they die, and every death counts. standDown is only for scripted withdrawals and the mission's closing moment.
function runEvent(g,e){const c=g.campaign,p=e.spawn?point(g,e.spawn):targetFor(g,{target:e.target});if(e.message)note(g,e.message,e.id);switch(e.action|| (e.units?'reinforce':'message')){
 case 'reinforce':{const owner=e.owner??0;const aim=e.attack&&siteById(g,e.attack);spawnSquad(g,owner,e.units||[{role:'rifle',count:3}],p,aim?{kind:'attackMove',x:aim.x,y:aim.y}:null);break;}
 case 'reveal':reveal(g,p,e.radius||12);break;
 case 'supplies':(e.resources||e.stock||[100,0,0,0]).forEach((v,i)=>g.players[0].stock[i]+=v);break;
 case 'message':break;
 case 'withdraw':for(const u of g.entities)if(u.kind==='unit'&&u.owner===e.force&&u.hp>0&&(!e.yieldsOnly||u.campaignYields))standDown(g,u);break;
 case 'power':for(const id of [].concat(e.power))grantPower(g,id,e.uses||1);break;
 case 'teams':for(const [id,team]of Object.entries(e.teams))g.players[id].team=team;g.updateVision();break;
 case 'march':for(const u of g.entities)if(u.kind==='unit'&&u.owner===e.force&&u.hp>0){const q=scriptDestination(g,u,p);g.order([u.id],{kind:'attackMove',x:q.x,y:q.y});}break;
 case 'hero':if(!heroOf(g,e.hero))spawnHero(g,e.hero,p);break;
 case 'flags':Object.assign(c.flags,copy(e.flags));break;
 default:throw Error('Unsupported campaign event: '+e.action);
 }}
function waveTime(g,w){return w.stage?clock(g)-(g.campaign.stageStarted[w.stage]??Infinity):clock(g);}
function processScripts(g){const c=g.campaign,m=get(c.missionId),now=clock(g);for(const w of m.waves||[]){if(w.stage&&w.stage!==c.stage||c.fired.includes('wave:'+w.id)||!holds(g,w.if)||w.until&&c.objectives.find(o=>o.id===w.until)?.complete)continue;const elapsed=waveTime(g,w),when=(w.at||0)*c.pressure.delay;if(elapsed>=when-18&&!c.warned.includes(w.id)){c.warned.push(w.id);const p=point(g,w.spawn||{x:.84,y:.23});reveal(g,p,5);note(g,w.warning||'Movement on the approaches. The entry point is marked on the map.','warning:'+w.id);c.alerts.push({...p,id:w.id,expires:now+35});}if(elapsed<when)continue;c.fired.push('wave:'+w.id);const p=point(g,w.spawn||{x:.84,y:.23}),target=siteById(g,w.target)||g.players[0].home,owner=w.owner??1,units=(w.units||[]).map(q=>({...q,count:w.fixed?(q.count||1):Math.max(1,Math.round((q.count||1)*c.pressure.count))}));spawnSquad(g,owner,units,p,{kind:'attackMove',x:target.x,y:target.y});note(g,w.message||'Attackers sighted near '+(siteById(g,w.target)?.name||'our position')+'.','wave:'+w.id);}
 for(const e of m.events||[]){if(c.fired.includes('event:'+e.id)||e.stage&&e.stage!==c.stage||!holds(g,e.if))continue;const elapsed=e.stage?now-(c.stageStarted[e.stage]??Infinity):now;if(e.at!==undefined&&elapsed<e.at)continue;if(e.after&&!c.objectives.find(o=>o.id===e.after)?.complete)continue;c.fired.push('event:'+e.id);runEvent(g,e);}
 c.alerts=c.alerts.filter(a=>a.expires>now);
}

function updateConvoys(g){for(const s of g.campaign.sites.filter(s=>s.kind==='convoy')){
 const goal=g.campaign.objectives.find(o=>o.target===s.id&&o.type==='destroy');if(!goal||goal.complete||!activeObjective(g,goal))continue;
 if(!s.convoyOrigin)s.convoyOrigin={x:s.x,y:s.y};const end=point(g,s.destination||{x:.85,y:.2});
 if(!s.entityId){const due=s.convoyNextAt??(g.campaign.stageStarted[goal.stage||1]+(s.departureDelay||0));if(clock(g)<due)continue;
  const squad=spawnSquad(g,s.owner??1,s.convoyUnits||[{role:'worker',count:1}],s.convoyOrigin,{kind:'move',...end});const lead=squad[0];s.entityId=lead.id;lead.campaignName=s.name;lead.campaignConvoy=true;s.convoyEscortIds=spawnSquad(g,s.owner??1,s.guards||[],{x:s.convoyOrigin.x+2,y:s.convoyOrigin.y+2},{kind:'attackMove',...end}).map(u=>u.id);note(g,s.name+' is moving along the marked supply road.','convoy-'+s.id+'-'+lead.id);
 }
 const lead=g.entity(s.entityId);if(!lead)continue;s.x=lead.x;s.y=lead.y;goal.x=s.x;goal.y=s.y;
 if(distance(lead,end)<4){lead.hp=0;for(const id of s.convoyEscortIds||[]){const guard=g.entity(id);if(guard&&distance(guard,end)<12)guard.hp=0;}s.entityId=null;s.x=s.convoyOrigin.x;s.y=s.convoyOrigin.y;s.convoyNextAt=clock(g)+60;goal.x=s.x;goal.y=s.y;note(g,s.name+' escaped. Another supply convoy follows in one minute; the objective remains possible.','convoy-repeat-'+s.id+'-'+Math.floor(clock(g)));}
 else if(!lead.order)g.order([lead.id],{kind:'move',...end});
 }}
// Patron authority is lent for one operation. It never changes the skirmish patron rule.
function patronOf(id){const [faction,index]=id.split(':'),f=D.factions[faction],hq=f?.buildings.find(b=>b.kind==='hq'),power=hq?.powers?.find(p=>p.key==='patron_'+index);return power?{faction,power,name:D.research[faction+'_patron_'+index].name.replace('Patron: ','')}:null;}
function grantPower(g,id,uses=1){const c=g.campaign,p=patronOf(id);if(!p)throw Error('Unknown patron power '+id);const old=c.powers.find(x=>x.id===id);if(old)old.uses+=uses;else c.powers.push({id,name:p.power.name,patron:p.name,description:p.power.description.replace(/ Costs .*$/,''),target:['tribute','harvest','forge'].includes(p.power.patron.type)?'none':'point',uses});note(g,p.name+' lends '+p.power.name+' for this operation.','power-'+id);}
function castPower(g,id,at){const c=g.campaign,slot=c?.powers.find(x=>x.id===id);if(!slot||slot.uses<1)return{ok:false,reason:'That authority has already been used.'};if(c.scene)return{ok:false,reason:'Wait until the scene ends.'};if(slot.target==='point'&&(!at||!g.visible(0,at)))return{ok:false,reason:'Target an area you can see.'};const p=patronOf(id),q=at&&Number.isFinite(at.x)?at:g.players[0].home;if(g.castPatronEffect(0,p.power,q)===false)return{ok:false,reason:'Nothing to affect there.'};slot.uses--;note(g,p.name+': '+p.power.name+'.','cast-'+id);return{ok:true};}
function choose(g,flag,value){const c=g.campaign,options=defs().choices[flag]?.options;if(!options?.some(o=>o.value===value))return{ok:false,reason:'Unknown decision.'};if(c.flags[flag]!==undefined&&c.choice?.flag!==flag)return{ok:false,reason:'That decision has been made.'};c.flags[flag]=value;c.decided.push(flag);if(c.choice?.flag===flag)c.choice=null;return{ok:true};}
function required(g){return g.campaign.objectives.filter(o=>!o.optional&&o.type!=='protect'&&holds(g,o.if));}
function update(g,dt){const c=g.campaign;if(!c||c.status!=='active'||c.scene)return;const m=get(c.missionId);if(!m)throw Error('Unknown campaign mission in save.');updateProductionRate(g);const S=stage();
 if(S.begin(g))return;
 if(c.replay){finish(g,'victory','Scene complete.');return;}
 for(const h of c.heroes){const u=heroOf(g,h);if(!u||u.campaignDown!==undefined&&!tendFallen(g,u,dt)){const who=people().get(h);finish(g,'defeat',who.name+' was lost. Retry the latest checkpoint.');return;}if(u.campaignDown===undefined&&g.time-(u.hitAt??-99)>6)u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.03*dt);}
 for(const o of c.objectives.filter(o=>o.type==='protect'&&holds(g,o.if))){const s=targetFor(g,o);if(s.entityId&&!g.entity(s.entityId)){finish(g,'defeat',(s.name||o.label)+' was destroyed. Retry the latest checkpoint.');return;}}
 if(!g.entities.some(e=>e.owner===0&&e.hp>0&&g.countsForElimination(e))){finish(g,'defeat','Your force was lost. Retry the latest checkpoint.');return;}
 updateConvoys(g);updateLeaving(g);for(const o of c.objectives){o.active=activeObjective(g,o);if(o.active)evaluate(g,o,dt);if(c.status!=='active')return;}
 processScripts(g);
 // A scene that an objective triggers plays before the orders change.
 if(S.collect(g)&&S.begin(g))return;
 const now=clock(g),need=required(g).filter(o=>(o.stage||1)===c.stage),done=need.every(o=>o.complete),wait=(m.stageMinimums?.[c.stage]||0)*c.pressure.delay-(now-(c.stageStarted[c.stage]||0));c.stageWait=done?Math.max(0,wait):0;
 if(done&&wait<=0){const next=Math.min(...required(g).filter(o=>!o.complete&&(o.stage||1)>c.stage).map(o=>o.stage));if(Number.isFinite(next)){c.stage=next;c.stageStarted[next]=now;c.stageTitle=m.stages?.find(s=>Number(s.id)===next)?.title||'New orders';c.checkpointRequested='stage-'+next;note(g,'New orders: '+c.stageTitle+'. '+c.objectives.filter(o=>!o.optional&&(o.stage||1)===next&&holds(g,o.if)).map(o=>o.label).join('. '),'stage-'+next);unlockTargets(g);if(S.collect(g)&&S.begin(g))return;}
  else if(!c.closing){c.closing=true;for(const u of g.entities)if(u.kind==='unit'&&u.campaignYields&&g.hostile(0,u.owner))standDown(g,u);if(S.collect(g)&&S.begin(g))return;}
  else if(!c.sceneQueue.length)finish(g,'victory',m.victoryText||'Mission complete.');}
 unlockTargets(g);for(const o of c.objectives)o.active=activeObjective(g,o);
}
// day N of the expedition ledger. It is worked out from the recorded choices, so a retry can never charge twice.
function rations(day,flags={}){if(day<8||day>26)return null;let n=12-(day-8);if(flags.rationGift==='give')n-=2;if(day>=14)n+=12;if(day>=18&&flags.hive==='rescue')n-=2;if(day>=24)n+=8;return n;}
function create(missionId,difficulty='standard',options={}){
 const m=get(missionId);if(!m)throw Error('Unknown mission '+missionId);// Campaign pressure has its own three levels; the skirmish opponent list does not apply here.
 const level=['easy','standard','challenging'].includes(difficulty)?difficulty:'standard';difficulty=level;
 const forces=m.forces,factions=[m.faction,...forces.map(f=>f.faction),m.faction],neutral=factions.length-1;
 const g=new (sim().Game)({size:m.size||100,seed:m.seed||7000+m.number,theme:m.theme||'Kareth',environment:m.environment,layout:m.layout||'natural',factions,teams:[0,...forces.map(f=>f.team),0],difficulty,startingResources:false,resourceAmount:.5,resourcePlacement:'balanced'});
 const decor=g.entities.filter(e=>e.kind==='tree');g.entities=[];g.projectiles=[];g.effects=[];g.nextId=1;g.players.forEach(p=>{p.ai=false;p.stock=[0,0,0,0];p.tech=[];p.special=0;p.gathered=[0,0,0,0];p.explored.fill(0);g.forgetExploredCount?.(p);p.visible.fill(0);p.knownNav.fill(0);p.knownTiles.fill(0);p.knowledge={};});
 const camp=m.camp||'base',home=point(g,m.start||{x:.15,y:.77}),flags=copy(options.flags||{}),sites=(m.sites||[]).filter(s=>!s.if||Object.entries(s.if).every(([k,v])=>flags[k]===v)).map(s=>({...copy(s),...point(g,s)}));g.players[0].home=home;g.starts[0]=home;forces.forEach((f,i)=>{const p=point(g,f.at||{x:.85,y:.2});g.players[i+1].home=p;g.starts[i+1]=p;});g.players[neutral].home=home;g.starts[neutral]=home;
 const start=m.stages?.[0]?.title||'Opening orders';
 g.campaign={version:2,revision:m.revision||1,missionId:m.id,number:m.number,title:m.title,day:m.day||'',epilogue:!!m.epilogue,status:'active',stage:1,stageTitle:start,stageStarted:{1:0},roads:[],guise:HOSTS[m.number]||null,objectives:(m.objectives||[]).map(o=>{const s=o.target&&sites.find(s=>s.id===o.target);return{...copy(o),label:o.text||o.label||o.id,...(o.type==='gather'?{resource:resourceIndex(o.resource)}:{}),complete:false,active:(o.stage||1)===1,progress:0,...(s?{x:s.x,y:s.y}:{x:home.x,y:home.y})};}),sites,events:[],fired:[],warned:[],alerts:[],production:{},initialBuildings:[],checkpointRequested:'start',difficulty,flags,entryFlags:copy(flags),decided:[],choice:null,heroes:[...(m.heroes||[])],powers:[],props:[],landmarks:[],barks:[],scene:null,sceneQueue:[],played:[],sceneTime:0,replay:options.replay||null,pressure:{easy:{count:1,delay:1.1},standard:{count:1.6,delay:.8},challenging:{count:1.9,delay:.72}}[level],neutralOwner:neutral};
 // The mission routes are authored from its sites. Clear broad paths and staging areas,
 // preserving the surrounding generated cliffs, forests, coast and material detail.
 flatten(g,home,17);forces.forEach((f,i)=>flatten(g,g.players[i+1].home,8));for(const s of sites){flatten(g,s,s.clear||9);if(s.kind==='convoy'){const end=point(g,s.destination);flatten(g,end,6);corridor(g,s,end,4);}}let previous=home;for(const s of sites){corridor(g,previous,s,4.2);previous=s;}
 // Roads join home and every place by their shortest links, so the network is a tree with no crossings: it looks like a road map, not a tangle.
 {const nodes=[home,...sites],inTree=[0],rest=nodes.map((_,i)=>i).slice(1);while(rest.length){let best=null;for(const i of inTree)for(const j of rest){const d=distance(nodes[i],nodes[j]);if(!best||d<best.d)best={i,j,d};}inTree.push(best.j);rest.splice(rest.indexOf(best.j),1);const A=nodes[best.i],B=nodes[best.j];corridor(g,A,B,4.2);g.campaign.roads.push([A.x,A.y,B.x,B.y]);}}
 {const BIOME={5:'sand',7:'sand',8:'sand',9:'sand',26:'sand',13:'basalt',14:'basalt',11:'mud',15:'mud',28:'mud',16:'aether',17:'aether',18:'aether',19:'starfall',22:'starfall',33:'starfall',20:'boards',21:'boards',23:'flag',25:'flag',24:'petal',2:'cobble',4:'cobble',27:'cobble',29:'street',30:'street',35:'street',36:'street'};g.options.roads={segs:g.campaign.roads,style:BIOME[m.number]||'dirt'};}
 for(const s of sites)corridor(g,home,s,3.5);for(const w of [...(m.waves||[]),...forces.map(f=>({spawn:f.at,target:sites[0]?.id})),...(m.events||[]).filter(e=>e.spawn)]){const p=point(g,w.spawn||{x:.84,y:.23});flatten(g,p,6);corridor(g,p,sites.find(s=>s.id===w.target)||home,3.5);}
 // Authored water stays clear of every road, site and camp.
 for(const w of m.water||[]){const p={x:w.x*g.n,y:w.y*g.n},r=w.r*g.n;for(let y=Math.floor(p.y-r);y<=p.y+r;y++)for(let x=Math.floor(p.x-r);x<=p.x+r;x++){const t=g.tile(x,y);if(!t||t.road||Math.hypot(x-p.x,y-p.y)>r||distance({x,y},home)<18||sites.some(s=>distance({x,y},s)<(s.clear||9)*.72))continue;t.water=true;t.height=0;}}
 const busy=[home,...forces.map((f,i)=>g.players[i+1].home)],keep=decor.filter(e=>distance(e,home)>(camp==='none'?10:18)&&busy.every(p=>distance(e,p)>10)&&sites.every(s=>distance(e,s)>(s.clear||9)+1)&&!g.tile(e.x,e.y)?.road);for(const e of keep){let close=false;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)if(g.tile(e.x+dx,e.y+dy)?.road)close=true;if(!close)g.add({...e});}g.rebuildNav();
 if(camp!=='none'){
  const offsets=[[0,0],[-7,0],[0,-7],[7,0],[-7,-7],[7,-7],[-7,7],[7,7],[0,12],[-12,0],[12,0],[0,-12]],kinds=[...new Set(['hq',...(m.startingBuildings||(camp==='field'?['house','inf']:['house','inf','lab'])),...(D.factions[m.faction].buildings.some(b=>b.kind==='house')?['house']:[])])];
  kinds.forEach((kind,i)=>{const off=offsets[i%offsets.length];addBuilding(g,0,kind,{x:home.x+off[0],y:home.y+off[1]},'base-'+kind);});
  // Resource deposits are separate clusters beside the base.
  const centers=[{x:home.x-10,y:home.y+7},{x:home.x+11,y:home.y+8},{x:home.x+9,y:home.y-11},{x:home.x-10,y:home.y-11}];for(let r=0;r<4;r++){const center=centers[r];flatten(g,center,5);corridor(g,home,center,3);for(let k=0;k<3;k++){const q=openSpot(g,{x:center.x+(k-1)*2.8,y:center.y+(k%2)*2.4},.6),amount=r===3?1500:4500;g.add({kind:'resource',resource:r,...q,hp:1,amount,maxAmount:amount,size:r===3?.65:.85});g.rebuildNav();}if(r<2){const well=D.factions[m.faction].buildings.find(b=>b.resource===D.resources[r]&&b.kind==='extractor'),node=g.entities.filter(e=>e.kind==='resource'&&e.resource===r)[0];if(well&&node){const b=g.spawnBuilding(well.id,0,node.x,node.y,true);b.campaignTag='starting-'+D.resources[r];g.rebuildNav();}}}
 }
 forces.forEach((f,i)=>{if(f.base){const p=g.players[i+1].home;addBuilding(g,i+1,'hq',p,'force-command');addBuilding(g,i+1,'inf',{x:p.x-6,y:p.y},'force-quarters');spawnSquad(g,i+1,f.guards||[{role:'rifle',count:3}],{x:p.x-3,y:p.y+5},{kind:'hold'});}});
 for(const s of sites){
  if(s.id==='home'&&s.kind==='protect'){const base=g.entities.find(e=>e.owner===0&&e.kind==='building'&&g.def(e).kind==='hq');s.entityId=base.id;s.x=base.x;s.y=base.y;base.campaignTag=s.id;base.campaignName=s.name;continue;}
  const who=s.force??1;if(s.kind==='disable'&&!s.building&&!s.props?.length)g.campaign.props.push({id:'site-'+s.id,kind:'node',x:s.x,y:s.y});if(s.building||['destroy','protect','rescue'].includes(s.kind)){let owner=s.owner;if(owner===undefined)owner=s.kind==='destroy'?who:s.kind==='protect'?0:neutral;const faction=s.faction||g.players[owner].faction,d=buildingDefinition(faction,s.building||(s.kind==='destroy'?'defense':'depot')),p=openSpot(g,s,d.size),b=g.spawnBuilding(d.id,owner,p.x,p.y,true);b.campaignTag=s.id;b.campaignName=s.name;b.campaignFaction=faction;s.entityId=b.id;b.campaignImmune=['capture','rescue','activate','disable','stage','reach'].includes(s.kind);if(s.hpFraction)b.hp=b.maxHp*s.hpFraction;g.rebuildNav();}
  if(s.guards?.length)s.guardIds=spawnSquad(g,who,s.guards,{x:s.x+4,y:s.y+3},{kind:'hold'}).map(u=>u.id);
  if(s.friends?.length)spawnSquad(g,0,s.friends,{x:s.x+3,y:s.y+3},{kind:'hold'});
  for(const q of s.props||[])g.campaign.props.push({...copy(q),id:q.id||s.id+'-'+q.kind+g.campaign.props.length,x:s.x+q.x,y:s.y+q.y});
 }
 for(const s of sites.filter(s=>s.resource!==undefined)){const r=resourceIndex(s.resource);for(let k=0;k<(s.resourceCount||3);k++){const q=openSpot(g,{x:s.x-4+(k%2)*2.7,y:s.y-4+Math.floor(k/2)*2.7},.6),amount=s.resourceAmount||3000;g.add({kind:'resource',resource:r,...q,hp:1,amount,maxAmount:amount,size:r===3?.65:.85,campaignTag:s.id+'-resource'});g.rebuildNav();}}
 if(camp!=='none'){g.players[0].stock=[...(m.startingResources||[900,240,240,100])];g.players[0].tech=[...(m.startingTech||[])];if(m.researchLevel)for(const r of D.factions[m.faction].research)if(['weapons','armor'].includes(r.kind)&&/[123]$/.test(r.id)&&Number(r.id.slice(-1))<=m.researchLevel)g.players[0].tech.push(r.id);}
 const deploy=point(g,m.deploy||m.start||{x:.15,y:.77}),specs=m.units||[];spawnSquad(g,0,specs.filter(s=>s.role==='worker'),{x:home.x-5,y:home.y+4});if(camp!=='none'&&!specs.some(s=>s.role==='worker'))spawnSquad(g,0,[{role:'worker',count:6}],{x:home.x-5,y:home.y+4});spawnSquad(g,0,specs.filter(s=>s.role!=='worker'),{x:deploy.x+2,y:deploy.y+5});for(const h of m.heroes||[])spawnHero(g,h,{x:deploy.x+3,y:deploy.y+3});
 // Surplus capacity avoids a trap when campaign starting squads are larger than a skirmish start.
 if(camp!=='none')for(let k=0;g.capacity(0)<g.population(0)+14&&k<8;k++)addBuilding(g,0,'house',{x:home.x-8+k*3,y:home.y+12});
 g.campaign.initialBuildings=g.entities.filter(e=>e.kind==='building').map(e=>e.id);for(const o of g.campaign.objectives)if(o.type==='gather')o.baseline=g.players[0].gathered[resourceIndex(o.resource)];
 const landmarks=root.FractureCampaignLandmarks||(typeof require!=='undefined'?require('./campaign-landmarks.js'):null);landmarks?.decorate?.(g,m);
 for(const id of m.powers||[])grantPower(g,id);
 updateProductionRate(g);g.rebuildNav();g.updateVision();reveal(g,deploy,18);unlockTargets(g);for(const o of g.campaign.objectives)if(o.type==='protect')o.complete=true;note(g,m.briefing||m.title,'briefing');stage().collect(g);return g;
}

function restriction(g,definition,kind){if(!g.campaign||!definition)return null;const m=get(g.campaign.missionId);if(kind==='building'&&(m.camp||'base')==='none')return 'There is no time to build here.';if(kind==='unit'&&(m.allowedRoles||m.roleLocks)&&!(m.allowedRoles||m.roleLocks).includes(definition.role)&&!(definition.worker&&(m.allowedRoles||m.roleLocks).includes('worker')))return 'This unit is not available in this mission.';if(kind==='building'&&(m.allowedBuildings||m.allowedBuildingKinds)&&!(m.allowedBuildings||m.allowedBuildingKinds).includes(definition.kind))return 'This building is not available in this mission.';return null;}
function recordProduction(g,type){if(g.campaign)g.campaign.production[type]=(g.campaign.production[type]||0)+1;}
const API={create,get,update,clock,holds,choose,required,rations,grantPower,castPower,patronOf,sufferDamage,standDown,heroOf,spawnHero,enlist,openSpot,point,reveal,note,finish,restriction,recordProduction,unitDefinition,siteById,tickScene:(g,dt)=>stage().tick(g,dt),checkpoint:g=>g.serialize(),restore:text=>sim().Game.restore(text)};Object.defineProperty(API,'missions',{get:()=>defs().missions});root.FractureCampaign=API;if(typeof module!=='undefined')module.exports=API;
})(globalThis);
