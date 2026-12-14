'use strict';
// Pools the balance-campaign rounds (docs/balance-campaign/round-NN.json): decisive win rate per
// civilization overall, over the last few rounds (the current levers), and per map; plus timeouts.
//   node tests/civ-campaign-report.cjs [--last 3]
const fs=require('fs'),path=require('path');const dir=path.join(__dirname,'..','docs','balance-campaign');
const arg=(n,f)=>{const i=process.argv.indexOf('--'+n);return i>=0?process.argv[i+1]:f;};const lastN=Number(arg('last',3));
const files=fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>/^round-\d+\.json$/.test(f)).sort():[];if(!files.length){console.log('No campaign rounds yet.');process.exit(0);}
const rounds=files.map(f=>({file:f,...JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))}));
function tally(rs){const civ={};for(const r of rs){const [a,b]=r.factions;for(const c of [a,b])civ[c]??={w:0,l:0,t:0,v:0,n:0};civ[a].n++;civ[b].n++;
 if(r.winner===0||r.winner===1){civ[r.factions[r.winner]].w++;civ[r.factions[1-r.winner]].l++;}else{civ[a].t++;civ[b].t++;}
 const tot=(r.values?.[0]||0)+(r.values?.[1]||0)||1;civ[a].v+=(r.values?.[0]||0)/tot;civ[b].v+=(r.values?.[1]||0)/tot;}return civ;}
const fmt=c=>c?(c.w+c.l?Math.round(c.w/(c.w+c.l)*100)+'%':'-').padStart(5)+` (${c.w}-${c.l}, ${c.t} t/o)`.padEnd(15):''.padEnd(20);
// Each round is reported on its own: levers change between rounds, so pooling rounds would mix old rules
// with new ones. Columns are rounds (map), each cell that round's decisive win rate and record.
const per=rounds.map(r=>tally(r.results)),rate=c=>c&&c.w+c.l?c.w/(c.w+c.l):-1,civs=[...new Set(per.flatMap(t=>Object.keys(t)))].sort((x,y)=>{const L=per.at(-1);return rate(L[y])-rate(L[x]);});
const cell=c=>c?((c.w+c.l?Math.round(c.w/(c.w+c.l)*100)+'%':'-')+' '+c.w+'-'+c.l+(c.t?' ('+c.t+'t)':'')).padEnd(16):''.padEnd(16);
console.log('Rounds are reported separately (levers change between rounds).');
console.log('Civilization'.padEnd(14)+rounds.map(r=>('R'+r.file.replace(/\D/g,'')+' '+r.settings.layouts.join('/')+' ('+r.results.length+')').slice(0,15).padEnd(16)).join(''));
for(const c of civs)console.log(c.padEnd(14)+per.map(t=>cell(t[c])).join(''));
const L=per.at(-1),rates=civs.map(c=>rate(L[c])).filter(x=>x>=0);console.log('\nLatest round: '+rounds.at(-1).results.length+' games, '+rounds.at(-1).results.filter(r=>r.error).length+' errors, '+Math.round(rounds.at(-1).results.filter(r=>r.winner!==0&&r.winner!==1).length/rounds.at(-1).results.length*100)+'% time limits, '+rounds.at(-1).results.filter(r=>r.early).length+' decided early; spread '+Math.round(Math.min(...rates)*100)+'% to '+Math.round(Math.max(...rates)*100)+'%');

// Is the AI really playing? Per civilization in the latest round: average powers cast, research, army, and stalls.
{const R=rounds.at(-1).results.filter(x=>x.play);if(R.length){const agg={};for(const x of R)x.factions.forEach((c,i)=>{const p=x.play[i],a=agg[c]??={n:0,powers:0,patronCasts:0,sig:0,upg:0,ptech:0,patron:0,civ:0,army:0,stalls:0,worst:0};a.n++;a.powers+=p.powers;a.patronCasts+=p.casts.patron||0;a.sig+=p.casts.signature||0;a.upg+=p.upgrades;a.ptech+=p.powerTech;a.patron+=p.patron;a.civ+=p.civTech;a.army+=p.peakArmy;if(p.stall>=240)a.stalls++;a.worst=Math.max(a.worst,p.stall);});
 console.log('\nAI play in the latest round (averages per game):');console.log('Civilization  powers (patron/signature)  upgrades  power tech  patron%  civ tech  peak army  stalls>=4min  longest idle');
 const warn=[];for(const [c,a] of Object.entries(agg).sort()){const f=v=>(v/a.n).toFixed(1);console.log(c.padEnd(14)+(f(a.powers)+' ('+f(a.patronCasts)+'/'+f(a.sig)+')').padEnd(26)+f(a.upg).padEnd(10)+f(a.ptech).padEnd(12)+(Math.round(a.patron/a.n*100)+'%').padEnd(9)+f(a.civ).padEnd(10)+f(a.army).padEnd(11)+String(a.stalls).padEnd(14)+a.worst+'s');
  if(a.powers/a.n<.5)warn.push(c+' rarely casts powers');if(a.patron/a.n<.8)warn.push(c+' often has no patron');if(a.stalls)warn.push(c+' stalled in '+a.stalls+' game(s)');if(a.upg/a.n<1)warn.push(c+' rarely researches upgrades');}
 console.log(warn.length?'Warnings: '+warn.join('; '):'No warnings: every civilization cast powers, chose a patron, researched upgrades and kept playing.');
 // Idleness and economy pace (rounds from 6 on): share of unit time spent idle (no order) or stuck (ordered to move but
 // not moving), share of its lifetime spent in stalls of a minute or more, and when it reached a deep mine and three
 // working Ore collectors (median of the games where it did; "never" counts games where it did not).
 const I=R.filter(x=>x.play[0].workerIdlePct!==undefined);if(I.length){const b={};const med=v=>{if(!v.length)return'-';v.sort((a,c)=>a-c);return Math.round(v[Math.floor(v.length/2)])+'s';};
  for(const x of I)x.factions.forEach((c,i)=>{const p=x.play[i],a=b[c]??={n:0,wi:[],ai:[],as:[],st:0,lived:0,n4:0,deep:[],ore3:[],noDeep:0,noOre3:0};a.n++;if(p.workerIdlePct!==null)a.wi.push(p.workerIdlePct);if(p.armyIdlePct!==null)a.ai.push(p.armyIdlePct);if(p.armyStuckPct!==null)a.as.push(p.armyStuckPct);a.st+=p.stallTime;a.lived+=p.lived;a.n4+=p.stalls;if(p.deepMineAt!=null)a.deep.push(p.deepMineAt);else a.noDeep++;if(p.ore3At!=null)a.ore3.push(p.ore3At);else a.noOre3++;});
  const avg=v=>v.length?Math.round(v.reduce((a,c)=>a+c,0)/v.length)+'%':'-';
  console.log('\nIdleness and economy pace in the latest round:');console.log('Civilization  workers idle  army idle  army stuck  time stalled  4-min stalls  first deep mine     3 Ore collectors');
  for(const [c,a] of Object.entries(b).sort((p,q)=>q[1].st/q[1].lived-p[1].st/p[1].lived))console.log(c.padEnd(14)+avg(a.wi).padEnd(14)+avg(a.ai).padEnd(11)+avg(a.as).padEnd(12)+(Math.round(100*a.st/Math.max(1,a.lived))+'%').padEnd(14)+String(a.n4).padEnd(14)+(med(a.deep)+(a.noDeep?' ('+a.noDeep+' never)':'')).padEnd(19)+med(a.ore3)+(a.noOre3?' ('+a.noOre3+' never)':''));}
 // Resource starvation (rounds from 7 on): episodes of 2+ minutes with no income of a resource while short of it,
 // with the cause measured in the game and the remedy that cause points to.
 const S=R.filter(x=>x.play[0].starvation);if(S.length){const REMEDY={'no workers':'protect or rebuild workers; keep a worker reserve','workers not sent to its collectors':'AI assignment: send idle workers to collectors that still have deposits','deposits spent, no deep extraction research':'start the deep-mine path earlier (it needs about 700 Ore)','deposits spent, deep mine not built':'build the deep mine as soon as the research completes','deposits spent, new collector not built':'plan the next collector before the deposit runs out','deep mine without miners':'assign miners to the deep mine','no known deposit':'scout for deposits earlier; check the map has enough','only enemy-held deposits known':'scout further, or attack/raid to take a deposit back','cannot afford a collector':'hold the collector price before the last deposit runs out (or trade at a market)','no collector built':'build the first collector for this resource'};
  const by={},causes={};for(const x of S)x.factions.forEach((c,i)=>{const a=by[c]??={n:0,lived:0,time:[0,0,0,0],ep:0};a.n++;a.lived+=x.play[i].lived||x.seconds;for(const e of x.play[i].starvation){const r=['ore','oil','aether','rift'].indexOf(e.resource);a.time[r]+=e.length;a.ep++;const k=causes[e.cause]??={time:0,ep:0,civs:{}};k.time+=e.length;k.ep++;k.civs[c]=(k.civs[c]||0)+e.length;}});
  console.log('\nResource starvation in the latest round (share of lifetime with no income of that resource while short of it):');console.log('Civilization  Ore     Oil     Aether  Rift    episodes');
  for(const [c,a] of Object.entries(by).sort((p,q)=>q[1].time[0]/q[1].lived-p[1].time[0]/p[1].lived))console.log(c.padEnd(14)+a.time.map(t=>(Math.round(100*t/Math.max(1,a.lived))+'%').padEnd(8)).join('')+a.ep);
  console.log('Causes (all civilizations, by total starved time) and what can be done:');for(const [k,v] of Object.entries(causes).sort((a,b)=>b[1].time-a[1].time))console.log('  '+(Math.round(v.time/60)+' min').padEnd(9)+(v.ep+' ep').padEnd(7)+k+' -> '+(REMEDY[k]||'?')+' [most: '+Object.entries(v.civs).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([c,t])=>c+' '+Math.round(t/60)+'m').join(', ')+']');}}}

// Play-by-play (rounds from 7 on), read the way a human replay was read. Each civilization's median times against a
// strong human benchmark (3 Ore collectors 52 s, all four resources 106 s, deep extraction 242 s, deep mine 320 s),
// workforce recovery, supply blocks, idle factories with 200+ Ore banked, bank size, where soldiers die, attack size
// and outcome, and the share of advanced units; then the biggest time sinks, each with its remedy.
{const R=rounds.at(-1).results.filter(x=>x.play?.[0]?.book);if(R.length){const B={ore3:52,all4:106,deepTech:242,deep:320};const by={};
 const med=v=>{v=v.filter(x=>x!=null).sort((a,c)=>a-c);return v.length?v[Math.floor(v.length/2)]:null;};
 for(const x of R)x.factions.forEach((c,i)=>{const p=x.play[i],b=p.book,a=by[c]??={n:0,lived:0,ore3:[],all4:[],econ:[],deepTech:[],deep:[],soldier:[],attack:[],never:{deep:0},drops:0,rebuilt:0,capped:0,idleF:0,bank:[],bankHigh:0,deaths:{home:0,enemyBase:0,field:0},kills:0,att:[],small:0,adv:[]};
  a.n++;a.lived+=p.lived||x.seconds;const m=b.milestones;a.ore3.push(m.oreCollector3);a.all4.push(m.allFour);a.econ.push(m.economyTech);a.deepTech.push(m.deepTech);a.deep.push(p.deepMineAt);if(p.deepMineAt==null)a.never.deep++;a.soldier.push(m.firstSoldier);a.attack.push(m.firstAttack);
  if(b.rebuilt!==null){a.drops++;if(b.rebuilt)a.rebuilt++;}a.capped+=b.cappedTime;a.idleF+=b.idleFactoryTime;a.bank.push(b.bankAvg);a.bankHigh+=b.bankHighTime;for(const k in a.deaths)a.deaths[k]+=b.deaths[k];a.kills+=b.kills;
  for(const t of b.attacks){a.att.push(t.sent);if(t.sent<6)a.small++;}if(b.advancedShare!=null)a.adv.push(b.advancedShare);});
 const t=v=>v==null?'-':v+'s',pct=(x,y)=>y?Math.round(100*x/y)+'%':'-';
 console.log('\nPlay-by-play in the latest round (medians; benchmark: 3 Ore collectors 52s, all four 106s, deep research 242s, deep mine 320s):');
 console.log('Civilization  3 Ore  all 4  econ   deep res  deep mine (never)  1st soldier  1st attack  attack size (<6)  advanced');
 for(const [c,a] of Object.entries(by).sort())console.log(c.padEnd(14)+t(med(a.ore3)).padEnd(7)+t(med(a.all4)).padEnd(7)+t(med(a.econ)).padEnd(7)+t(med(a.deepTech)).padEnd(10)+(t(med(a.deep))+' ('+a.never.deep+')').padEnd(19)+t(med(a.soldier)).padEnd(13)+t(med(a.attack)).padEnd(12)+((med(a.att)??'-')+' ('+pct(a.small,a.att.length)+')').padEnd(18)+((med(a.adv)??'-')+'%'));
 console.log('Civilization  worker wipes rebuilt  supply-capped  idle factory  avg bank  bank>1500  deaths home/enemy base/field  kills:deaths');
 for(const [c,a] of Object.entries(by).sort()){const d=a.deaths,dt=d.home+d.enemyBase+d.field;console.log(c.padEnd(14)+(a.rebuilt+'/'+a.drops).padEnd(21)+pct(a.capped,a.lived).padEnd(15)+(Math.round(a.idleF/a.n/60)+' min').padEnd(14)+String(med(a.bank)).padEnd(10)+pct(a.bankHigh,a.lived).padEnd(11)+(pct(d.home,dt)+'/'+pct(d.enemyBase,dt)+'/'+pct(d.field,dt)).padEnd(30)+(dt?(a.kills/dt).toFixed(2):'-'));}
 // Time sinks: where the AIs lose the most time compared with the benchmark, all civilizations together.
 const all=Object.values(by),sum=k=>all.reduce((n,a)=>n+a[k],0),lived=sum('lived'),late=(k,b)=>{let n=0,c=0;for(const a of all)for(const v of a[k]){c++;n+=v==null?600:Math.max(0,v-b);}return c?Math.round(n/c):0;};
 const sinks=[['deep mine later than the benchmark',late('deep',B.deep),'research deep extraction as soon as its building stands; hold its Ore from optional spending'],
  ['three Ore collectors later than the benchmark',late('ore3',B.ore3),'place the first collectors before anything else; scout the nearest deposits first'],
  ['all four resources later than the benchmark',late('all4',B.all4),'open Oil, Aetherite and Rift collectors right after the third Ore collector'],
  ['supply-capped with Ore banked',Math.round(sum('capped')/Math.max(1,R.length*2)),'build housing ahead of the cap, two at a time late in the game'],
  ['idle factory with 200+ Ore banked (per game, all factories)',Math.round(sum('idleF')/Math.max(1,R.length*2)),'queue units in every idle factory when the bank allows; add factories only when they stay busy'],
  ['bank above 1,500 (per game)',Math.round(sum('bankHigh')/Math.max(1,R.length*2)),'spend surplus on advanced units, upgrades and expansion']].sort((x,y)=>y[1]-x[1]);
 console.log('Biggest time sinks (average seconds per player per game) and remedies:');for(const [k,v,r] of sinks)console.log('  '+(v+'s').padEnd(7)+k+' -> '+r);
 const small=all.reduce((n,a)=>n+a.small,0),attacks=all.reduce((n,a)=>n+a.att.length,0),wipes=all.reduce((n,a)=>n+a.drops,0),reb=all.reduce((n,a)=>n+a.rebuilt,0);
 console.log('  attacks under 6 units: '+pct(small,attacks)+' of '+attacks+'; worker wipes rebuilt: '+reb+'/'+wipes+'; soldiers dying at the enemy base: '+pct(all.reduce((n,a)=>n+a.deaths.enemyBase,0),all.reduce((n,a)=>n+a.deaths.home+a.deaths.enemyBase+a.deaths.field,0)));}}
// Fortification spending and long-term income (from the human-save comparison: AIs built 20-30 walls and 10-20 traps
// while capped at 32 population, and their Oil, Aetherite and Rift stopped at the home deposits, 900/900/220).
{const R=rounds.at(-1).results.filter(x=>x.play?.[0]?.book?.walls!==undefined);if(R.length){const by={};for(const x of R)x.factions.forEach((c,i)=>{const b=x.play[i].book,a=by[c]??={n:0,walls:0,traps:0,towers:0,markets:0,houses:0,deep2:0,stuck2:0};a.n++;a.walls+=b.walls;a.traps+=b.traps;a.towers+=b.towers;a.markets+=b.markets;a.houses+=b.houses;a.deep2+=b.deepSecondary.length;if((x.play[i].lived||0)>=1200&&b.secondaryGathered[0]<=950&&b.secondaryGathered[1]<=950)a.stuck2++;});
 console.log('\nBuildings per game and secondary income (games of 20+ minutes whose Oil and Aetherite stopped at the home deposits):');console.log('Civilization  walls  traps  towers  houses  markets  secondary deep mines  Oil+Aetherite stuck');
 for(const [c,a] of Object.entries(by).sort()){const f=v=>(v/a.n).toFixed(1).padEnd(7);console.log(c.padEnd(14)+f(a.walls)+f(a.traps)+f(a.towers)+f(a.houses)+f(a.markets).padEnd(9)+f(a.deep2).padEnd(22)+a.stuck2+'/'+a.n);}}}
// Wall holes (from round 7 on): for players that started a wall line, how long the lines stayed open to enemies, how
// many cells were open at the end, and when every line was first sealed. Holes matter, not wall counts.
{const R=rounds.at(-1).results.filter(x=>x.play?.[0]?.book?.wallLines);if(R.length){const by={};for(const x of R)x.factions.forEach((c,i)=>{const w=x.play[i].book.wallLines,a=by[c]??={n:0,walled:0,holeTime:0,openEnd:0,sealed:0,sealAt:[],lived:0,checks:0,breached:0,trapped:0,breachEnd:0,trappedEnd:0};a.n++;if(w.started==null)return;a.walled++;a.checks+=w.townChecks||0;a.breached+=w.breached||0;a.trapped+=w.trapped||0;if(w.breachEnd)a.breachEnd++;if(w.trappedEnd)a.trappedEnd++;a.lived+=(x.play[i].lived||x.seconds)-w.started+60;a.holeTime+=w.holeTime;if(w.holesEnd)a.openEnd++;if(w.sealedAt!=null){a.sealed++;a.sealAt.push(w.sealedAt-w.started);}});
 const med=v=>{v=v.sort((a,c)=>a-c);return v.length?v[Math.floor(v.length/2)]+'s':'-';};
 console.log('\nWalled towns: can an enemy walk from its base to the headquarters, and can our units get out through the gates? (Every minute; the goal is 0% for both.)');console.log('Civilization  walled games  enemy can reach HQ (checks / at end)  own units trapped (checks / at end)  time with holes  sealed  median time to seal');
 for(const [c,a] of Object.entries(by).sort())console.log(c.padEnd(14)+(a.walled+'/'+a.n).padEnd(14)+((a.checks?Math.round(100*a.breached/a.checks)+'%':'-')+' / '+a.breachEnd).padEnd(38)+((a.checks?Math.round(100*a.trapped/a.checks)+'%':'-')+' / '+a.trappedEnd).padEnd(37)+(a.lived?Math.round(100*a.holeTime/a.lived)+'%':'-').padEnd(17)+String(a.sealed).padEnd(8)+med(a.sealAt));}}
