'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require.resolve('../src/app.js'),'utf8');
const fn=source.slice(source.indexOf('function ringPath('),source.indexOf('// Wizards: magical.'));
const vertices=[],ctx={beginPath(){vertices.length=0;},moveTo(x,y){vertices.push([x,y]);},lineTo(x,y){vertices.push([x,y]);},closePath(){}};
const sandbox={ctx,point:(x,y)=>{assert(Number.isFinite(x)&&Number.isFinite(y));return{x,y};}};vm.createContext(sandbox);vm.runInContext(fn,sandbox);
const ring=Array.from({length:64},(_,i)=>[i,i]);
for(let head=0;head<64;head++){sandbox.ringPath(ring,head-6,head,false);assert.equal(vertices.length,7);sandbox.ringPath(ring,head,head+6,false);assert.equal(vertices.length,7);}
console.log('PASS all 64 Machine scan-beam phases wrap safely, including negative and overflow indices');
