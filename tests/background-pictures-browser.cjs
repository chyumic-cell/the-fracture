'use strict';
// Buildings, extensions, scaffolds and campaign people drawn by the background worker must match the page's own drawing.
// Usage: GAME_URL=http://127.0.0.1:4088 node tests/background-pictures-browser.cjs
let pw;for(const m of ['playwright','/opt/node22/lib/node_modules/playwright','C:/Users/pc1/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'])try{pw=require(m);break;}catch{}
const assert=require('node:assert/strict');
(async()=>{const browser=await pw.chromium.launch();try{const page=await browser.newPage();await page.goto(process.env.GAME_URL||'http://127.0.0.1:4088');await page.waitForFunction(()=>window.fracture&&window.FractureCastArt);
 const r=await page.evaluate(async()=>{const worker=new Worker('src/sprite-worker.js'),wait=new Map();worker.onmessage=({data})=>{wait.get(data.key)(data);};
  const ask=q=>new Promise(ok=>{wait.set(q.key,ok);worker.postMessage(q);}),px=s=>{const c=document.createElement('canvas');c.width=s.width;c.height=s.height;const x=c.getContext('2d');x.drawImage(s,0,0);return x.getImageData(0,0,c.width,c.height).data;};
  let n=0;const bad=[],check=async(name,main,job)=>{n++;const q=await ask({key:name,...job});if(q.error)return bad.push([name,q.error]);const a=px(main),b=px(q.bitmap);let d=0,most=0;if(a.length!==b.length)return bad.push([name,'size']);for(let i=0;i<a.length;i++)if(a[i]!==b[i]){d++;most=Math.max(most,Math.abs(a[i]-b[i]));}
   if(!!main.ownerPaint!==!!q.owner)bad.push([name,'owner colours']);if(d)bad.push([name,d,most]);};
  const art=new FractureArt.Art();
  for(const f of Object.values(FD.factions)){for(const d of f.buildings)if(d.kind!=='wall')await check(d.id,art.building(d,f),{kind:'object',what:'building',id:d.id,faction:f.id});for(const d of f.extensions)await check('x'+d.id,art.extension(d,f),{kind:'object',what:'extension',id:d.id,faction:f.id});
   for(const front of [false,true])await check('s'+f.id+front,art.construction(f.buildings[0],f,.5,front),{kind:'object',what:'construction',id:f.buildings[0].id,faction:f.id,extra:{progress:.5,front}});}
  for(const id of Object.keys(FractureCast.cast)){if(FractureCastArt.has(id))for(const [dir,action,frame] of [[1,'idle',0],[4,'walk',2]]){const p=[id,dir,null,action,frame];await check('p'+p,FractureCastArt.make(p,art).c,{kind:'person',person:p});}
   const c=FractureCastArt.portrait(id,art,0);if(c)await check('face'+id,c,{kind:'person',person:[id,0,null,'idle',0,0]});}
  return{n,bad};});
 assert.deepEqual(r.bad,[],JSON.stringify(r.bad.slice(0,20)));console.log('PASS '+r.n+' background pictures of buildings, extensions, scaffolds and campaign people match the page');
}finally{await browser.close();}})().catch(e=>{console.error(e.message.slice(0,1500));process.exitCode=1;});
