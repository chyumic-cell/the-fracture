"use strict";
// Merge parallel ai-ladder-calibration.cjs part reports (e.g. split by AI_HIGHS) into one
// adjacent-pair summary. Refuses to mix source revisions or match settings.
// Usage: node tests/ai-ladder-merge.cjs out.json part-a.json part-b.json ...
const fs=require('fs'),S=require('./ai-ladder-stats.cjs'),A=require('../src/ai.js');
const [out,...parts]=process.argv.slice(2);if(!out||!parts.length)throw Error('Usage: node tests/ai-ladder-merge.cjs out.json part.json...');
const reports=parts.map(f=>({file:f,...JSON.parse(fs.readFileSync(f,'utf8'))}));
const same=(k)=>reports.every(r=>JSON.stringify(r[k])===JSON.stringify(reports[0][k]));
if(!same('sourceHashes'))throw Error('Part reports come from different source revisions');
const settings=({highs,...rest})=>rest;if(!reports.every(r=>JSON.stringify(settings(r.settings))===JSON.stringify(settings(reports[0].settings))))throw Error('Part reports use different match settings');
const cases=reports.flatMap(r=>r.cases),pairs=[...new Set(cases.map(c=>c.high+':'+c.low))].map(k=>k.split(':').map(Number)).sort((a,b)=>a[0]-b[0]);
const summary=pairs.map(([high,low])=>{const cs=cases.filter(c=>c.high===high&&c.low===low),layouts={};for(const c of cs){const l=layouts[c.layout]||(layouts[c.layout]={higher:0,lower:0,unresolved:0});l[c.winner==='higher'?'higher':c.winner==='lower'?'lower':'unresolved']++;}
 const keys=new Map();for(const c of cs){const {side,key,...rest}=c;const k=JSON.stringify([c.seed,c.layout,c.faction,c.resourceAmount,c.placement,c.startingResources]);(keys.get(k)||keys.set(k,[]).get(k)).push(c);}
 let sideDecided=0,splitPairs=0;for(const v of keys.values()){if(v.length!==2||v.some(c=>!['higher','lower'].includes(c.winner)))continue;splitPairs++;const sideWon=v.map(c=>c.winner==='higher'?c.side:1-c.side);if(sideWon[0]===sideWon[1])sideDecided++;}
 return{higher:A.levels[high-1].name,lower:A.levels[low-1].name,...S.summarize(cs,high-low),resolvedSidePairs:splitPairs,samePositionWonBoth:sideDecided,layouts};});
const merged={createdAt:new Date().toISOString(),parts:reports.map(r=>({file:r.file,highs:r.settings.highs,completed:r.completed,planned:r.planned,sourceUnchanged:r.sourceUnchanged})),settings:settings(reports[0].settings),sourceHashes:reports[0].sourceHashes,runnerHashes:reports[0].runnerHashes,band:S.BAND,
 scope:'Adjacent one-on-one side-swapped matches with private fog and equal rules. Draws, time limits and errors are unresolved, never wins. A per-pair sample is evidence for that sample only, not a guarantee across all matchups.',summary,cases};
fs.writeFileSync(out,JSON.stringify(merged,null,2));
for(const s of summary)console.log(`${s.higher} > ${s.lower}: n=${s.matches} higher=${s.higherWins} lower=${s.lowerWins} unresolved=${s.unresolved} lowerRate=${(s.lowerWinRate*100).toFixed(0)}% higherRate=${(s.higherWinRate*100).toFixed(0)}% ${s.batchStatus} higherInBand=${s.higherInBand} samePositionWonBoth=${s.samePositionWonBoth}/${s.resolvedSidePairs}`);
