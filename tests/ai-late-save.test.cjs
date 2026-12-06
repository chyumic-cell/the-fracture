'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),AI=require('../src/ai');
for(const difficulty of AI.playableIds){
 let g=new Game({size:100,seed:53,factions:['humans','machines'],difficulty});g.time=14400;g.players[0].ai=true;g.players[1].ai=false;
 g=Game.restore(g.serialize());const p=g.players[0];
 for(let i=0;i<400;i++)g.tick(.15);
 assert((p.aiState?.metrics?.decisions||0)>0,difficulty+' resumes decisions from a four-hour save');
 assert(p.stock.every(Number.isFinite));assert(g.time>14459);
 console.log('PASS '+difficulty+' resumes four-hour save and completes another minute');
}
