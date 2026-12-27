'use strict';
(function(root){
const workerURL=new URL('sprite-worker.js',document.currentScript.src).href;
function attach(art){
 const pending=new Map(),queue=[],later=[],workers=[],waiting=new Map();let disabled=false,local=false,mode=null,slices=0;
 // later holds work nobody is looking at yet. It is only touched when queue is empty.
 // A page opened as a plain file may not start workers; there the same queues are worked through in slices on this thread.
 const settle=(key,error)=>{const w=waiting.get(key);if(w){waiting.delete(key);w(error);}};
 function next(){let q;while((q=queue.shift()||later.shift())){if(pending.get(q.key)===q&&!q.busy){q.busy=true;return q;}}return null;}
 function draw(q){const live=art.liveRendering,m=mode;art.liveRendering=false;mode=null;try{if(q.kind==='ruin')art.ruin(q.d,q.f,q.variant);else if(q.kind==='person')root.FractureCastArt.receive(q.key,root.FractureCastArt.make(q.person,art));else if(q.kind==='object')object(q.d,q.f,q.what,q.extra);else art.unit(q.d,q.f,q.angle,q.action,q.frame,q.occupancy);}finally{art.liveRendering=live;mode=m;}}
 function object(d,f,what,extra){return what==='building'?art.building(d,f):what==='extension'?art.extension(d,f):art.construction(d,f,extra.progress,extra.front);}
 function slice(){slices=0;const busyScreen=root.fracture?.playing&&!root.fracture.loading,until=performance.now()+(busyScreen?4:28);do{const q=next();if(!q)return;pending.delete(q.key);let failed=null;try{draw(q);}catch(e){failed=e;console.warn('Picture skipped:',e.message);}settle(q.key,failed);}while(performance.now()<until);if(queue.length||later.length)schedule(queue.length?0:busyScreen?90:0);}
 function schedule(ms=0){if(!slices)slices=setTimeout(slice,ms);}
 function goLocal(){if(local)return;disabled=true;local=true;for(const s of workers)s.worker.terminate();for(const q of pending.values())if(q.busy){q.busy=false;queue.unshift(q);}schedule();}
 function start(){if(disabled){goLocal();return;}if(workers.length)return;try{if(!root.Worker||!root.OffscreenCanvas||location.protocol==='file:'){goLocal();return;}const cores=navigator.hardwareConcurrency||4;for(let i=0;i<Math.max(2,Math.min(5,cores-2));i++){const slot={worker:new Worker(workerURL),busy:false};slot.worker.onmessage=({data:r})=>{slot.busy=false;const q=pending.get(r.key);pending.delete(r.key);if(!r.error&&q?.kind==='person')root.FractureCastArt.receive(r.key,{c:r.bitmap,x:r.x,y:r.y,size:r.size});else if(!r.error&&q?.quiet&&r.archive&&!r.bitmap){archive(r);}else if(!r.error&&q){const c=document.createElement('canvas');c.width=r.bitmap.width;c.height=r.bitmap.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(r.bitmap,0,0);r.bitmap.close();if(r.owner)c.ownerPaint=r.owner;if(r.archive)archive(r);if(r.weaponMuzzle)c.weaponMuzzle=r.weaponMuzzle;if(q.kind==='ruin'){art.ruinCache??=new Map();art.ruinCache.set(q.cacheKey,c);while(art.ruinCache.size>64)art.ruinCache.delete(art.ruinCache.keys().next().value);}else if(q.kind==='object'){if(!art.cache.has(q.cacheKey))art.cache.set(q.cacheKey,c);}else art.keepUnit(r.key,c);}else if(r.error){console.warn('Background sprite rendering unavailable:',r.error);if(q?.quiet||q?.kind==='person'){settle(r.key,null);pump();return;}/* one picture that will not draw is left to be drawn when it is needed */if(q){q.busy=false;pending.set(q.key,q);queue.unshift(q);}goLocal();return;}settle(r.key,null);pump();};slot.worker.onerror=()=>goLocal();workers.push(slot);}}catch{goLocal();}}
 function archive(r){art.unitArchive??=new Map();if(!art.unitArchive.has(r.key)){art.unitArchive.set(r.key,r.archive);art.unitArchiveBytes=(art.unitArchiveBytes||0)+r.archive.pixels.data.byteLength;}}
 // Post ids rather than whole objects. The worker imports the same data, so cloning a faction (with
 // every unit, building, research and extension definition) for each sprite job was a long synchronous
 // main-thread task and the largest single source of frame freezes.
 const slim=q=>{const D=root.FD,base=q.kind==='ruin'?D?.buildings?.[q.d?.id]:D?.units?.[q.d?.id];
  if(q.kind==='person')return{key:q.key,kind:q.kind,person:q.person};
  if(q.kind==='object')return{key:q.key,kind:q.kind,what:q.what,id:q.d.id,faction:q.f.id,extra:q.extra};
  const job={key:q.key,kind:q.kind,quiet:!!q.quiet,angle:q.angle,action:q.action,frame:q.frame,occupancy:q.occupancy,variant:q.variant};
  if(base&&D.factions?.[q.f?.id]){job.unit=q.d.id;job.faction=q.f.id;
   let extra=null;for(const k of Object.keys(q.d)){const v=q.d[k];if(v!==base[k]&&(v===null||typeof v!=='object'))(extra??={})[k]=v;}
   if(extra)job.extra=extra;
  }else{job.d=q.d;job.f=q.f;}
  return job;};
 function pump(){if(local)return schedule();if(disabled)return;for(const slot of workers){if(slot.busy)continue;const q=next();if(!q)break;slot.busy=true;slot.worker.postMessage(slim(q));}}
 art.deferUnit=function(key,d,f,angle,action,frame,occupancy){start();if(disabled&&!local)return null;
  if(mode){if(!pending.has(key)){const q={key,d,f,angle,action,frame,occupancy,quiet:mode==='later'};pending.set(key,q);(mode==='now'?queue:later).push(q);}else if(mode==='now')hurry(key);lastKey=key;return blank;}
  if(pending.has(key))hurry(key);else{const q={key,d,f,angle,action,frame,occupancy};pending.set(key,q);if(action==='dead'||action==='fall')queue.unshift(q);else queue.push(q);}
  // Prefer a frame in the same facing and action; otherwise retain a real idle pose.
  const prefix=key.split(',').slice(0,4).join(',')+',',unitPrefix=key.split(',').slice(0,3).join(',')+',';let fallback=null;
  for(const [k,c]of art.cache)if(k.startsWith(prefix)){fallback=c;break;}
  // A living unit never borrows a picture of a fallen comrade of its type: that drew live soldiers (Symbiotes most,
  // with six breathing poses to wait for) lying down as if dead while they walked, then standing up.
  const deathly=a=>a==='dead'||a==='fall'||a==='remains',alive=!deathly(action),fits=k=>!alive||!deathly(k.split(',')[3]);
  if(!fallback)for(const [k,c]of art.cache)if(k.startsWith(unitPrefix)&&fits(k)){fallback=c;break;}
  // Iterate the archive keys directly; spreading them into an array ran once per deferred unit per frame.
  if(!fallback&&art.unitArchive){let hit=null;for(const k of art.unitArchive.keys())if(k.startsWith(unitPrefix)&&fits(k)){hit=k;break;}if(hit)fallback=art.restoreUnit(hit);}
  if(action==='attack'&&frame<2){const parts=key.split(',');parts[4]='2';const release=parts.join(',');if(!art.cache.has(release)&&!art.unitArchive?.has(release)&&!pending.has(release)){const q={key:release,d,f,angle,action,frame:2,occupancy};pending.set(release,q);queue.unshift(q);}}if(action==='dead'&&fallback){const corpseKey='fallen:'+unitPrefix;if(!art.fallenCache)art.fallenCache=new Map();if(!art.fallenCache.has(corpseKey)){const c=document.createElement('canvas');c.width=fallback.width;c.height=fallback.height;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.translate(c.width*.5,c.height*87/112);ctx.scale(.62,.38);ctx.rotate(Math.PI/2);ctx.drawImage(fallback,-c.width*.5,-c.height*87/112);art.fallenCache.set(corpseKey,c);while(art.fallenCache.size>48)art.fallenCache.delete(art.fallenCache.keys().next().value);}fallback=art.fallenCache.get(corpseKey);}pump();return fallback;
 };
 art.deferRuin=function(cacheKey,d,f,variant){start();if(disabled&&!local)return false;const key='ruin:'+cacheKey;if(!pending.has(key)){const q={kind:'ruin',key,cacheKey,d,f,variant};pending.set(key,q);queue.unshift(q);}pump();return true;};
 // Something wanted now that was only going to be drawn some time later.
 function hurry(key){const q=pending.get(key);if(q&&!q.busy&&q.quiet){q.quiet=false;queue.push(q);}}
 const blank=document.createElement('canvas');blank.width=blank.height=1;let lastKey=null;
 const put=(q,m)=>{if(pending.has(q.key)){if(m==='now')hurry(q.key);}else{q.quiet=m==='later';pending.set(q.key,q);(m==='now'?queue:later).push(q);}return q.key;};
 /* order(): have a picture drawn without waiting for it. m is 'now' for what the player is about to see and 'later' for
    the rest. Each returns the key to wait for, or null when the picture already exists. */
 art.order={unit(m,d,f,angle,action,frame=0){start();const live=art.liveRendering;art.liveRendering=true;mode=m;lastKey=null;try{art.unit(d,f,angle,action,frame);}finally{mode=null;art.liveRendering=live;}pump();return lastKey;},
  object(m,what,d,f,cacheKey,extra){if(art.cache.has(cacheKey))return null;start();const k=put({kind:'object',key:'object:'+cacheKey,cacheKey,what,d,f,extra},m);pump();return k;},
  person(m,key,person){start();put({kind:'person',key,person},m);pump();return key;},
  wait(keys,done=()=>{}){return Promise.all(keys.filter(k=>k&&pending.has(k)).map(k=>new Promise((ok,no)=>{const old=waiting.get(k);waiting.set(k,e=>{old?.(e);done();e?no(e):ok();});})));},
  forget(){for(const q of later.splice(0))if(pending.get(q.key)===q&&!q.busy&&q.quiet)pending.delete(q.key);},start};
 art.backgroundSprites={get pending(){return pending.size;},get available(){return !disabled;},get local(){return local;},get workers(){return workers.length;}};
}
root.FractureAsyncArt={attach};
})(globalThis);
