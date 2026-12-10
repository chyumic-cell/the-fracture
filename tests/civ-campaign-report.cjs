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
 console.log(warn.length?'Warnings: '+warn.join('; '):'No warnings: every civilization cast powers, chose a patron, researched upgrades and kept playing.');}}
