'use strict';
(function(root){
const yieldToUI=()=>new Promise(resolve=>setTimeout(resolve,0));
// A mission begins where its first scene is staged, so that is the ground to have ready.
function opening(game){const c=game.campaign,id=c?.scene?.id||c?.sceneQueue?.[0],s=id&&root.FractureScenes?.scenes.find(x=>x.id===id);if(!s)return null;if(c.scene)return c.scene.anchor;return c.sites.find(q=>q.id===s.at)||null;}
/* A match opens as soon as everything on the first screen has its picture. Whatever the player can only meet later (the other
   armies, more poses, buildings not built yet) is ordered in the background, nearest need first, and arrives during play. */
async function prepare(art,game,report){
 const began=performance.now(),D=root.FD,order=art.order,own=D.factions[game.players[0].faction],start=opening(game)||game.starts[0],cam=art.project(start.x,start.y,game.surfaceHeight(start.x,start.y)),view={w:innerWidth-300,h:innerHeight-75,top:48},zoom=1.2,layer=art.terrain(game),jobs=[],keys=[],seen=new Set(),stats={assets:0,maxAssetMs:0},A=root.FractureCastArt,all=[0,1,2,3,4,5,6,7];
 order.forget();
 const add=(key,job)=>{if(!seen.has(key)){seen.add(key);jobs.push(job);}},need=k=>{if(k)keys.push(k);},face=d=>d*Math.PI/4,facing=e=>((Math.round((e.face||0)/(Math.PI/4))%8)+8)%8;
 const building=(m,d,f)=>d.kind==='wall'?null:order.object(m,'building',d,f,'architecture7_'+d.id),extension=(m,d,f)=>order.object(m,'extension',d,f,'extension4_'+d.id);
 const near=[];for(const e of game.entities){if(e.hp<=0)continue;const still=e.kind!=='unit',margin=still?700:180;if(!still&&!(game.options.spectate||e.owner===0||game.visible(0,e)))continue;const p=art.project(e.x,e.y,game.surfaceHeight(e.x,e.y));if(Math.abs(p.x-cam.x)>view.w/(2*zoom)+margin||Math.abs(p.y-cam.y)>view.h/(2*zoom)+margin)continue;near.push([e,game.def(e),e.campaignFaction?D.factions[e.campaignFaction]:e.owner===undefined?null:D.factions[game.players[e.owner].faction]]);}
 const types=new Map();
 for(const [e,d,f] of near){
  if(e.kind==='building'){if(d.kind==='wall')add('b'+d.id,()=>art.building(d,f));else need(building('now',d,f));const x=f.extensions.find(x=>x.name===e.extension||e.queue?.some(q=>q.kind==='extension'&&q.type===x.id));if(x)need(extension('now',x,f));if(e.progress<1)for(const front of [false,true])add('scaf'+d.id+front,()=>art.construction(d,f,e.progress,front));}
  if(e.kind==='tree')add('t'+root.FractureEnvironments.scenery(game.options,e.x,e.y)+e.variant,()=>art.tree(e,game.options));
  if(e.kind==='resource')add('r'+e.resource+'_'+e.id%4,()=>art.resource(e));
  if(e.kind==='unit'){if(e.campaignActor&&A?.has(e.campaignActor)){need(A.order('now',e.campaignActor,art,facing(e),e.campaignPose,'idle',0));continue;}const dl=e.campaignGuise&&D.units[e.campaignGuise]||d;types.set(dl.id,[dl,f]);need(order.unit('now',dl,f,e.face,'idle',0));if(e.action!=='idle')need(order.unit('now',dl,f,e.face,e.action,Math.floor(e.phase||0)%6));}
 }
 // Buildings already standing elsewhere on the map, before anything else that can wait.
 for(const e of game.entities)if(e.kind==='building'&&e.hp>0&&e.owner!==undefined)building('later',game.def(e),e.campaignFaction?D.factions[e.campaignFaction]:D.factions[game.players[e.owner].faction]);
 // The people of the first scene, from every side, and the face that speaks first.
 const cast=new Set(),extras=new Set();
 if(game.campaign&&root.FractureCast){const here=root.FractureScenes.scenes.filter(x=>x.mission===game.campaign.number),first=here.find(x=>x.id===(game.campaign.scene?.id||game.campaign.sceneQueue?.[0]));
  const list=x=>[...(x.cast||[]).map(c=>c[0]),...x.beats.filter(b=>b[0]==='enter').map(b=>b[1])],plain=id=>{const t=root.FractureCast.cast[id]?.type;return t&&[D.units[t],D.factions[D.units[t].faction]];};
  if(first)for(const id of new Set((first.cast||[]).map(c=>c[0])))for(const dir of all)if(A?.has(id))need(A.order('now',id,art,dir,null,'idle',0));else if(plain(id))need(order.unit('now',...plain(id),face(dir),'idle',0));
  const lines=(first?.beats||[]).filter(b=>b[0]==='say').map(b=>b[1]);if(A&&lines[0])for(const talk of [0,1])need(A.orderFace('now',lines[0],art,talk));
  for(const x of here)for(const id of list(x))(A?.has(id)?cast:extras).add(id);
  if(A){for(const id of new Set(lines))for(const talk of [0,1])A.orderFace('later',id,art,talk);for(const id of cast)for(const dir of all)A.order('later',id,art,dir,null,'idle',0);for(const id of new Set([...here].flatMap(x=>x.beats.filter(b=>b[0]==='say').map(b=>b[1]))))for(const talk of [0,1])A.orderFace('later',id,art,talk);}
  for(const id of extras)if(plain(id))for(const dir of all)order.unit('later',...plain(id),face(dir),'idle',0);
 }
 // In the order they are likely to be wanted: turning and walking, work, what can be built and trained, then everyone else.
 const mine=[...types.values()];
 for(const [d,f] of mine)for(const dir of all)order.unit('later',d,f,face(dir),'idle',0);
 for(const [d,f] of mine)for(const dir of all)for(let i=0;i<6;i++)order.unit('later',d,f,face(dir),'walk',i);
 for(const stage of [.1,.5,.9])for(const front of [false,true])for(const d of [own.buildings[0],own.buildings.find(d=>['defense','extractor'].includes(d.kind)),own.extensions[0]].filter(Boolean)){const kind=d.building?'extension':['defense','extractor'].includes(d.kind)?'small':'large';order.object('later','construction',d,own,['construction4',own.id,kind,Math.min(2,Math.floor(stage*3)),front].join(),{progress:stage,front});}
 for(const [d,f] of mine)if(d.worker)for(const action of ['build','gather'])for(const dir of all)for(let i=0;i<4;i++)order.unit('later',d,f,face(dir),action,i);
 for(const d of own.buildings)building('later',d,own);
 for(const id of new Set(game.players.map(p=>p.faction)))for(const d of D.factions[id].units)for(const dir of all)order.unit('later',d,D.factions[id],face(dir),'idle',0);
 for(const d of own.extensions)extension('later',d,own);
 let ground=0,completed=0;const total=()=>jobs.length+keys.length||1,update=()=>report(.15+.85*(ground*.45+completed/total()*.55),ground<1?'Drawing terrain and preparing units':'Preparing buildings and units'),tally=()=>{completed++;stats.assets++;update();};
 const terrainReady=layer.prepare?layer.prepare(cam,zoom,view,p=>{ground=p;update();}):Promise.resolve();
 // Attach rejection handling immediately, even while asset work is still running.
 let trouble;const waits=Promise.all([terrainReady,order.wait(keys,tally)]).catch(e=>{trouble=e;});
 try{let breath=performance.now();for(const job of jobs){if(performance.now()-breath>24){await yieldToUI();breath=performance.now();}const t=performance.now();job();stats.maxAssetMs=Math.max(stats.maxAssetMs,performance.now()-t);tally();}
  await waits;if(trouble)throw trouble;
  // Prepare starting fog too; no hidden-world simulation advances during preparation.
  if(layer.drawFog){const c=document.createElement('canvas');c.width=view.w;c.height=view.h;layer.drawFog(c.getContext('2d'),cam,zoom,view);}
  stats.ms=Math.round(performance.now()-began);layer.startupStats=stats;return layer;
 }catch(error){layer.dispose?.();throw error;}
}
root.FractureStartup={prepare,opening};
})(globalThis);
