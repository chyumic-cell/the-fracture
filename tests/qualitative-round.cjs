'use strict';
// Quick qualitative round: six 1v1 games that pair all twelve civilizations once, each on a random map
// layout, map size, resource amount, deposit and settlement setting. Every game saves its match analysis
// record and a short play-by-play digest so the games can be read like replays, not just counted.
//
// --players 4 makes three four-player free-for-all games instead (every civilization still plays once).
// Games alternate (by round and game number) between stopping when the 30,000-event analysis log fills, for a complete
// record of the opening and middle, and playing to the time limit, for the ending.
//   node tests/qualitative-round.cjs --round 1 [--players 2|4] [--workers 4] [--seconds 3000] [--difficulty challenging] [--out <dir>]
const fs=require('fs'),path=require('path'),{execFile}=require('child_process');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>=0?process.argv[i+1]:fallback;};
const D=require('../src/data.js');
const players=Number(arg('players',2)),games=12/players,round=Number(arg('round',1)),workers=Number(arg('workers',4)),seconds=Number(arg('seconds',3000)),difficulty=arg('difficulty','challenging');
const out=path.resolve(arg('out',path.join('docs','qualitative',`round-${String(round).padStart(2,'0')}`)));fs.mkdirSync(out,{recursive:true});
let x=(round*2654435761>>>0)||1;const rnd=k=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x%k;};
const LAYOUTS=['natural','mountain-passes','steppes','labyrinth','rivers','narrows','mediterranean','continental','coastal','small-islands','large-islands','kareth-lochs','kareth-canyons','kareth-fjords','elyndra-wildwood','elyndra-terraces','elyndra-lakes','morvane-rifts','morvane-craters','morvane-spires'];
// Opponents rotate: every earlier round in docs/qualitative is read, and of 4,000 random pairings the one with the
// fewest rematches wins (a rematch from the last round costs most, older ones less), so each civilization keeps
// meeting new opponents instead of the same few.
const met={},key=(a,b)=>[a,b].sort().join('|');
{const base=path.join('docs','qualitative');if(fs.existsSync(base))for(const dir of fs.readdirSync(base)){const r=Number((dir.match(/^round-(\d+)$/)||[])[1]);if(!r||r>=round)continue;
 try{const j=JSON.parse(fs.readFileSync(path.join(base,dir,'round.json'),'utf8'));for(const sp of j.specs||[])for(let a=0;a<sp.factions.length;a++)for(let b=a+1;b<sp.factions.length;b++){const k=key(sp.factions[a],sp.factions[b]);met[k]=(met[k]||0)+Math.pow(.6,round-1-r)*10+1;}}catch{}}}
const all=Object.keys(D.factions);let civs=null,best=Infinity;
for(let t=0;t<4000;t++){const c=[...all];for(let i=c.length-1;i>0;i--){const j=rnd(i+1);[c[i],c[j]]=[c[j],c[i]];}let cost=0;for(let k=0;k<games;k++)for(let a=0;a<players;a++)for(let b=a+1;b<players;b++)cost+=met[key(c[players*k+a],c[players*k+b])]||0;if(cost<best){best=cost;civs=c;if(!cost)break;}}
// Any map size from 100 to 700 tiles. Every game stops at 50 minutes of game time: the review reads what
// happened up to then, so a long map does not hold the round up.
// Four-player games skip the 100 and 700 maps: four bases do not fit on 100, and 700 takes hours of wall time.
const SIZES=players>2?[150,200,300,400,500]:[100,150,200,300,400,500,700];
const specs=[];for(let k=0;k<games;k++){const layout=LAYOUTS[rnd(LAYOUTS.length)],size=SIZES[rnd(SIZES.length)];
 specs.push({id:k,factions:civs.slice(players*k,players*k+players),layout,theme:layout.startsWith('elyndra')?'Elyndra':layout.startsWith('morvane')?'Morvane':'Kareth',size,seed:round*1000+k*37+11,
  seconds,difficulty,earlyStop:true,resourceAmount:[.5,1,2,4][rnd(4)],startingResources:rnd(3)!==0,settlements:rnd(2)===0,
  resourcePlacement:['random','balanced','contested'][rnd(3)],logStop:(k+round)%2?30000:0,analysisOut:path.join(out,`game-${k+1}.analysis.json`)});}
const results=[];let next=0,running=0;const started=Date.now();
const name=f=>D.factions[f]?.name||f;
function launch(){if(next>=specs.length){if(!running)finish();return;}const spec=specs[next++];running++;
 execFile(process.execPath,[path.join(__dirname,'civ-balance.cjs'),'--game',JSON.stringify(spec)],{maxBuffer:64<<20},(err,stdout)=>{running--;let r;try{r=JSON.parse(stdout.trim().split('\n').pop());}catch(e){r={...spec,error:String(err||e)};}
  results.push(r);fs.writeFileSync(path.join(out,`game-${spec.id+1}.result.json`),JSON.stringify(r,null,1));
  console.log(`[${results.length}/${specs.length}] ${spec.factions.map(name).join(' v ')} | ${spec.layout} ${spec.size} res x${spec.resourceAmount} deposits ${spec.startingResources?'on':'off'} settlements ${spec.settlements?'on':'off'} -> ${r.logFull?'log full at '+Math.round(r.seconds/60)+' min':r.winner==null?'time limit':name(r.factions[r.winner])}${r.droppedEvents?' ('+r.droppedEvents+' routine events compacted)':''} at ${Math.round((r.seconds||0)/60)} min (${Math.round((r.wallMs||0)/1000)} s wall)${r.error?' ERROR '+String(r.error).slice(0,120):''}`);launch();});}
function finish(){fs.writeFileSync(path.join(out,'round.json'),JSON.stringify({round,difficulty,specs,results:results.sort((a,b)=>a.id-b.id)},null,1));console.log(`round ${round} done in ${Math.round((Date.now()-started)/60000)} min -> ${out}`);}
for(let i=0;i<Math.min(workers,specs.length);i++)launch();
