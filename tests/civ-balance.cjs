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
 const g=new Game({size:spec.size,seed:spec.seed,layout:spec.layout,factions:spec.factions,difficulty:spec.difficulty,resourceAmount:2,spectate:true});
 g.players.forEach(p=>{p.ai=true;p.aiDifficulty=spec.difficulty;});
 const start=Date.now();let error=null;
 // Is the AI really playing? Count powers cast, and watch for stalls: 4+ minutes alive with no gathering and no training.
 const casts=[{},{}],up=g.usePower.bind(g);g.usePower=(...a)=>{const r=up(...a);if(r?.ok){const b=g.entity(a[0]);if(b&&casts[b.owner]){const pd=D.buildings[b.type]?.powers?.find(p=>p.key===a[1]);const k=pd?.patron?'patron':pd?.signature?'signature':'building';casts[b.owner][k]=(casts[b.owner][k]||0)+1;}}return r;};
 const marks=[{t:0,v:0},{t:0,v:0}],stall=[0,0],peak=[0,0],trained=o=>Object.values(g.players[o].matchStats?.trained||{}).reduce((a,b)=>a+b,0),activity=o=>g.players[o].gathered.reduce((a,b)=>a+b,0)+trained(o)*50;
 // A game is decided when one side has been overwhelmingly ahead (5x the value, the other down to a token army)
 // for two minutes: it is scored as that side's win instead of playing out the hunt for the last buildings.
 let leadSince=null,leader=null,early=false;const quickValue=o=>{let v=0,army=0;for(const e of g.entities){if(e.owner!==o||e.hp<=0)continue;const d=g.def(e);if(!d?.cost)continue;v+=d.cost[0]+d.cost[1]*1.5+d.cost[2]*1.5+d.cost[3]*3;if(e.kind==='unit'&&!d.worker)army++;}return{v,army};};
 try{while(g.time<spec.seconds&&g.winner===null){g.tick(.15);
  if(Math.floor(g.time/30)!==Math.floor((g.time-.15)/30))for(const o of [0,1]){if(g.players[o].defeatedAt!=null)continue;const v=activity(o);if(v>marks[o].v+1){marks[o]={t:g.time,v};}else stall[o]=Math.max(stall[o],g.time-marks[o].t);peak[o]=Math.max(peak[o],g.entities.filter(e=>e.owner===o&&e.kind==='unit'&&e.hp>0&&!g.def(e)?.worker).length);}
  if(spec.earlyStop&&Math.floor(g.time/10)!==Math.floor((g.time-.15)/10)&&g.time>600){const a=quickValue(0),b=quickValue(1),lead=a.v>b.v*5&&b.army<=3?0:b.v>a.v*5&&a.army<=3?1:null;
   if(lead===null||lead!==leader){leader=lead;leadSince=lead===null?null:g.time;}else if(g.time-leadSince>=120){g.winner=g.players[lead].team??lead;early=true;break;}}}}catch(e){error=String(e&&e.stack||e).slice(0,400);}
 // Surviving value: what each side still has on the field and in the bank.
 const value=owner=>{let v=0;for(const e of g.entities){if(e.owner!==owner||e.hp<=0)continue;const d=g.def(e);if(!d?.cost)continue;v+=d.cost.reduce((a,b,i)=>a+b*[1,1.5,1.5,3][i],0)/(e.kind==='unit'&&d.brood||1)*(e.kind==='building'?Math.min(1,e.progress??1):1)*(e.hp/(e.maxHp||e.hp||1));}const p=g.players[owner];return v+p.stock.reduce((a,b,i)=>a+b*[1,1.5,1.5,3][i],0)*.5;};
 const values=[value(0),value(1)],techs=g.players.map(p=>p.tech.length),army=[0,1].map(o=>g.entities.filter(e=>e.owner===o&&e.kind==='unit'&&e.hp>0&&!g.def(e)?.worker).length);
 const civTech=g.players.map(p=>p.tech.filter(id=>D.research[id]?.kind==='trait').length);
 return{...spec,winner:g.winner,seconds:Math.round(g.time),values:values.map(Math.round),techs,army,civTech,abilities:g.players.map(p=>p.aiState?.metrics?.abilities||null),wallMs:Date.now()-start,error,early,
  play:[0,1].map(o=>{const p=g.players[o],k=kind=>p.tech.filter(id=>D.research[id]?.kind===kind).length;return{casts:casts[o],powers:Object.values(casts[o]).reduce((a,b)=>a+b,0),upgrades:k('upgrade'),powerTech:k('power'),patron:k('patron'),civTech:k('trait'),research:p.tech.length,trained:trained(o),peakArmy:peak[o],stall:Math.round(stall[o])};})};
}

if(process.argv.includes('--game')){process.stdout.write(JSON.stringify(playGame(JSON.parse(arg('game'))))+'\n');process.exit(0);}
if(process.send&&process.argv.includes('--worker')){process.on('message',spec=>{let r;try{r=playGame(spec);}catch(e){r={...spec,error:String(e)};}process.send(r);});return;}

const D=require('../src/data.js');
const civs=(arg('only')?arg('only').split(','):Object.keys(D.factions)),layouts=arg('layouts','natural,rivers,steppes').split(','),seeds=Number(arg('seeds',1));
const seconds=Number(arg('seconds',1500)),size=Number(arg('size',100)),difficulty=arg('difficulty','standard'),workers=Number(arg('workers',4)),out=arg('out','docs/civ-balance.json');
const specs=[];let n=0;
const sides=Number(arg('sides',2)),flip=Number(arg('flip',0)),earlyStop=process.argv.includes('--early-stop');
for(let i=0;i<civs.length;i++)for(let j=i+1;j<civs.length;j++)for(const layout of layouts)for(let s=0;s<seeds;s++)for(const side of (sides===1?[((i+j+flip)%2)]:[0,1])){const a=civs[i],b=civs[j];specs.push({id:n++,factions:side?[b,a]:[a,b],layout,seed:Number(arg('seedbase',1000))+s*97+layouts.indexOf(layout)*13+i*7+j,size,seconds,difficulty,earlyStop});}
const results=[],started=Date.now();let next=0;
const save=()=>{const summary=summarize(results);fs.writeFileSync(out,JSON.stringify({settings:{civs,layouts,seeds,seconds,size,difficulty},summary,results},null,1));};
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
