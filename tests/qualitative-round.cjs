'use strict';
// Quick qualitative round: six 1v1 games that pair all twelve civilizations once, each on a random map
// layout, map size, resource amount, deposit and settlement setting. Every game saves its match analysis
// record and a short play-by-play digest so the games can be read like replays, not just counted.
//
//   node tests/qualitative-round.cjs --round 1 [--workers 4] [--seconds 3000] [--difficulty challenging] [--out <dir>]
const fs=require('fs'),path=require('path'),{execFile}=require('child_process');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>=0?process.argv[i+1]:fallback;};
const D=require('../src/data.js');
const round=Number(arg('round',1)),workers=Number(arg('workers',4)),seconds=Number(arg('seconds',3000)),difficulty=arg('difficulty','challenging');
const out=path.resolve(arg('out',path.join('docs','qualitative',`round-${String(round).padStart(2,'0')}`)));fs.mkdirSync(out,{recursive:true});
let x=(round*2654435761>>>0)||1;const rnd=k=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x%k;};
const LAYOUTS=['natural','mountain-passes','steppes','labyrinth','rivers','narrows','mediterranean','continental','coastal','small-islands','large-islands','kareth-lochs','kareth-canyons','kareth-fjords','elyndra-wildwood','elyndra-terraces','elyndra-lakes','morvane-rifts','morvane-craters','morvane-spires'];
const civs=Object.keys(D.factions);for(let i=civs.length-1;i>0;i--){const j=rnd(i+1);[civs[i],civs[j]]=[civs[j],civs[i]];}
// Any map size from 100 to 700 tiles. Every game stops at 50 minutes of game time: the review reads what
// happened up to then, so a long map does not hold the round up.
const specs=[];for(let k=0;k<6;k++){const layout=LAYOUTS[rnd(LAYOUTS.length)],size=[100,150,200,300,400,500,700][rnd(7)];
 specs.push({id:k,factions:[civs[2*k],civs[2*k+1]],layout,theme:layout.startsWith('elyndra')?'Elyndra':layout.startsWith('morvane')?'Morvane':'Kareth',size,seed:round*1000+k*37+11,
  seconds,difficulty,earlyStop:true,resourceAmount:[.5,1,2,4][rnd(4)],startingResources:rnd(3)!==0,settlements:rnd(2)===0,
  resourcePlacement:['random','balanced','contested'][rnd(3)],analysisOut:path.join(out,`game-${k+1}.analysis.json`)});}
const results=[];let next=0,running=0;const started=Date.now();
const name=f=>D.factions[f]?.name||f;
function launch(){if(next>=specs.length){if(!running)finish();return;}const spec=specs[next++];running++;
 execFile(process.execPath,[path.join(__dirname,'civ-balance.cjs'),'--game',JSON.stringify(spec)],{maxBuffer:64<<20},(err,stdout)=>{running--;let r;try{r=JSON.parse(stdout.trim().split('\n').pop());}catch(e){r={...spec,error:String(err||e)};}
  results.push(r);fs.writeFileSync(path.join(out,`game-${spec.id+1}.result.json`),JSON.stringify(r,null,1));
  console.log(`[${results.length}/6] ${spec.factions.map(name).join(' v ')} | ${spec.layout} ${spec.size} res x${spec.resourceAmount} deposits ${spec.startingResources?'on':'off'} settlements ${spec.settlements?'on':'off'} -> ${r.winner==null?'time limit':name(r.factions[r.winner])} at ${Math.round((r.seconds||0)/60)} min (${Math.round((r.wallMs||0)/1000)} s wall)${r.error?' ERROR '+String(r.error).slice(0,120):''}`);launch();});}
function finish(){fs.writeFileSync(path.join(out,'round.json'),JSON.stringify({round,difficulty,specs,results:results.sort((a,b)=>a.id-b.id)},null,1));console.log(`round ${round} done in ${Math.round((Date.now()-started)/60000)} min -> ${out}`);}
for(let i=0;i<Math.min(workers,specs.length);i++)launch();
