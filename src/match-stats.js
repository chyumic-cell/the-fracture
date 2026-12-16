'use strict';
(function(root){
// Battles are found from every hit between enemies, not only from deaths. A hit joins a battle still in
// progress when it lands within 7 tiles of a blow struck in it in the last 20 seconds, so a fight that moves is
// followed across the map but two fights in different places stay apart. A battle ends after a minute with no hit
// in it: a building under attack is hit every few seconds however long it takes to fall, so a siege is one
// battle, not a string of them. A fight counts as a battle only once something has died in it. (Tried on a
// recorded 25-minute four-AI match: 26 battles, 8 major; joining by "a unit that fought there before" or by the
// whole path of the fight chained the entire match into one battle.)
const QUIET=60,NEAR=7,RECENT=20;
function install(Game,D){const P=Game.prototype,base={tick:P.tick,damage:P.damage,tickBuilding:P.tickBuilding,tickUnit:P.tickUnit};
P.matchRecord=function(){return this.matchStats??={startedAt:this.time,history:[],battles:[],fights:[],nextSample:0};};
P.playerRecord=function(p){const s=p.matchStats??={battle:0,damage:0,buildingsDestroyed:0,trained:{},peakArmy:0};s.unitsKilled??=0;s.unitsLost??=0;s.buildingsLost??=0;s.valueLost??=0;return s;};
P.scoreRows=function(){return this.players.map(p=>{const s=this.playerRecord(p),resources=p.gathered.reduce((a,b)=>a+b,0);return{id:p.id,name:D.factions[p.faction].name,team:p.team,resources,battle:s.battle,total:Math.floor(resources+s.battle),status:p.surrendered?'Resigned':p.defeatedAt!=null?'Defeated':this.winner===p.team?'Winner':this.winner!==null?'Lost':'Active',...s};});};
P.resign=function(id=0){const p=this.players[id];if(!p||p.defeatedAt!=null)return;p.surrendered=true;p.defeatedAt=this.time;p.ai=false;for(const e of this.entities)if(e.owner===id){if(e.kind==='unit'){e.order=null;e.path=[];delete e.insideMine;}if(e.queue)e.queue=[];}this.matchRecord();};
const side=(b,id)=>b.sides[id]??={units:{},unitsLost:0,buildingsLost:0,valueLost:0,damage:0};
// Which fight in progress a hit belongs to; fights it links together are merged into one.
P.fightFor=function(e,source){const m=this.matchRecord(),fights=m.fights||=[],pts=[[e.x,e.y]];if(Number.isFinite(source?.x))pts.push([source.x,source.y]);
 const hit=fights.filter(f=>this.time-f.end<=QUIET&&f.trail.some(([x,y,t])=>this.time-t<=RECENT&&pts.some(p=>Math.hypot(p[0]-x,p[1]-y)<=NEAR)));
 let f=hit[0];if(!f){f={start:this.time,end:this.time,x:e.x,y:e.y,trail:[],ids:{},sides:{},hits:0,losses:0,value:0,players:[]};fights.push(f);}
 for(const g of hit.slice(1)){f.start=Math.min(f.start,g.start);f.end=Math.max(f.end,g.end);f.hits+=g.hits;f.losses+=g.losses;f.sx=(f.sx||0)+(g.sx||0);f.sy=(f.sy||0)+(g.sy||0);f.n=(f.n||0)+(g.n||0);f.value+=g.value;Object.assign(f.ids,g.ids);f.trail.push(...g.trail);
  for(const [id,s] of Object.entries(g.sides)){const t=side(f,id);for(const [k,n] of Object.entries(s.units))t.units[k]=(t.units[k]||0)+n;for(const k of ['unitsLost','buildingsLost','valueLost','damage'])t[k]+=s[k];}fights.splice(fights.indexOf(g),1);}
 for(const p of pts)f.trail.push([p[0],p[1],this.time]);f.trail=f.trail.filter(p=>this.time-p[2]<=RECENT);f.sx=(f.sx||0)+e.x;f.sy=(f.sy||0)+e.y;f.n=(f.n||0)+1;return f;};
// A fight is written to the battle list when it falls quiet, if anything died in it.
P.closeFights=function(all=false){const m=this.matchRecord();if(!m.fights?.length)return;m.fights=m.fights.filter(f=>{if(!all&&this.time-f.end<=QUIET)return true;if(f.losses>0){f.x=f.sx/(f.n||1);f.y=f.sy/(f.n||1);delete f.sx;delete f.sy;delete f.n;f.players=Object.keys(f.sides).map(Number).sort((a,b)=>a-b);delete f.trail;delete f.ids;m.battles.push(f);if(m.battles.length>500)m.battles.shift();}return false;});};
P.battleList=function(){const m=this.matchRecord(),live=(m.fights||[]).filter(f=>f.losses>0).map(f=>{return{...f,x:f.sx/(f.n||1),y:f.sy/(f.n||1),sx:undefined,sy:undefined,n:undefined,players:Object.keys(f.sides).map(Number).sort((a,b)=>a-b),trail:undefined,ids:undefined};});return[...m.battles,...live].sort((a,b)=>a.start-b.start);};
P.damage=function(e,value,source){const hp=e.hp;const result=base.damage.call(this,e,value,source);if(hp<=0||!this.players[source?.owner]||!this.players[e.owner]||!this.hostile(source.owner,e.owner)||!['unit','building'].includes(e.kind))return result;
 const dealt=Math.max(0,hp-Math.max(0,e.hp)),s=this.playerRecord(this.players[source.owner]);s.damage+=dealt;
 const f=this.fightFor(e,source);f.end=this.time;f.hits++;const sa=side(f,source.owner),sd=side(f,e.owner);sa.damage+=dealt;
 for(const [x,sx] of [[e,sd],[source,sa]])if(x?.id!=null&&x.type&&!f.ids[x.id]){f.ids[x.id]=1;sx.units[x.type]=(sx.units[x.type]||0)+1;}
 if(e.hp<=0){const points=(this.def(e)?.cost||[]).reduce((a,b)=>a+b,0),t=this.playerRecord(this.players[e.owner]);s.battle+=points;t.valueLost+=points;
  if(e.kind==='building'){s.buildingsDestroyed++;t.buildingsLost++;sd.buildingsLost++;}else{s.unitsKilled++;t.unitsLost++;sd.unitsLost++;}
  sd.valueLost+=points;f.losses++;f.value+=points;}
 return result;};
P.tickUnit=function(u,dt){if(this.players[u.owner]?.defeatedAt!=null&&!this.campaign)return;return base.tickUnit.call(this,u,dt);};
P.tickBuilding=function(b,dt){if(this.players[b.owner]?.defeatedAt!=null&&!this.campaign)return;const q=b.queue?.[0],result=base.tickBuilding.call(this,b,dt);if(q?.kind==='unit'&&!b.queue.includes(q)){const s=this.playerRecord(this.players[b.owner]);s.trained[q.type]=(s.trained[q.type]||0)+1;}return result;};
P.tick=function(dt){const before=this.time,result=base.tick.call(this,dt);if(this.time===before||this.campaign)return result;const m=this.matchRecord();if(this.time<(m.nextAudit||0)&&this.winner===null)return result;m.nextAudit=this.time+1;this.closeFights(this.winner!==null);
 const counts=this.players.map(()=>({workers:0,army:0}));for(const e of this.entities)if(e.kind==='unit'&&e.hp>0&&counts[e.owner]){if(this.def(e)?.worker)counts[e.owner].workers++;else counts[e.owner].army++;}
 for(const p of this.players){const s=this.playerRecord(p);if(this.time>3&&p.defeatedAt==null&&!this.entities.some(e=>e.owner===p.id&&this.countsForElimination(e))){p.defeatedAt=this.time;p.ai=false;const by=this.players[p.lastAttacker];this.say(D.factions[p.faction].name+(p.id===0?' (you)':'')+' has been defeated'+(by&&by!==p?' by '+D.factions[by.faction].name:'')+'.',0);}s.peakArmy=Math.max(s.peakArmy,counts[p.id].army);}
const teams=new Set(this.players.filter(p=>p.defeatedAt==null).map(p=>p.team));if(this.time>3&&teams.size<=1)this.winner=teams.size?[...teams][0]:-1;
// Sampled every 15 seconds for the summary graphs: score, workers, army and population per civilization.
if(this.time>=m.nextSample||this.winner!==null){m.history.push({at:this.time,scores:this.scoreRows().map(r=>r.total),workers:counts.map(c=>c.workers),army:counts.map(c=>c.army),population:this.players.map(p=>+(this.populationExact?.(p.id)??0).toFixed(2))});m.nextSample=this.time+15;if(m.history.length>1200)m.history=m.history.filter((_,i)=>i%2===0);}return result;};
}
root.FractureMatchStats={install};if(typeof module!=='undefined')module.exports=root.FractureMatchStats;
})(globalThis);
