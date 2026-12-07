'use strict';

(()=>{

const $=id=>document.getElementById(id),D=FD,{Game,dist,hash}=FractureSim,{Art,poly,ellipse,unitScale}=FractureArt,art=new Art(),world=$('world'),ctx=world.getContext('2d'),mini=$('minimap'),mc=mini.getContext('2d');

const attackCursor='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g stroke="#101719" stroke-width="3" stroke-linejoin="round"><path fill="#f3c490" d="M5 3 L12 6 L26 24 L23 27 L8 9 Z"/><path fill="#d98776" d="M27 3 L20 6 L6 24 L9 27 L24 9 Z"/></g><path d="M18 23 L25 17 M7 17 L14 23" stroke="#f3dfac" stroke-width="2"/></svg>')+'") 16 16, crosshair';

let actionUsed=new Set();

const colors=['#6eb8c6','#cb756a','#b6a16e','#ad8ec4','#8fbb75','#ddae66','#77a7d0','#cd8fae','#a9c29b','#bf9c77','#9d9bd2','#c5cbd0','#8d9692'],symbols=["<svg viewBox='0 0 24 24'><path d='M3 18l3-7 5-2 3 4-2 6z' fill='#8d9296'/><path d='M11 9l5-3 5 5-2 8h-7l2-6z' fill='#b4b8ba'/><path d='M6 11l5-2 3 4-8 1z' fill='#d3d6d6'/><path d='M16 6l5 5-6 1z' fill='#e2e4e3'/></svg>","<svg viewBox='0 0 24 24'><path d='M12 2C9 7 5 11 5 15a7 7 0 0014 0c0-4-4-8-7-13z' fill='#c47a1c'/><path d='M12 5c-2 4-5 7-5 10a5 5 0 005 5' fill='#e9a13b'/><ellipse cx='9.5' cy='14' rx='1.3' ry='2.4' fill='#fbd98f'/></svg>","<svg viewBox='0 0 24 24'><path d='M12 1l4 7-4 15-4-15z' fill='#3fa3d8'/><path d='M12 1l-4 7 4 15z' fill='#7fd0f2'/><path d='M5 9l3-1 3 12-5-6z' fill='#2c7fb6'/><path d='M19 9l-3-1-3 12 5-6z' fill='#5ab9e6'/></svg>","<svg viewBox='0 0 24 24'><path d='M12 2l5 8-5 12-5-12z' fill='#8e4fd1'/><path d='M12 2l-5 8 5 12z' fill='#c391f2'/><path d='M4 12l3-2 2 9z' fill='#6b35a8'/><path d='M20 12l-3-2-2 9z' fill='#a768e6'/></svg>"],hudIcons={"pop":"<svg viewBox='0 0 24 24'><circle cx='8' cy='7' r='3' fill='#cfc7b4'/><circle cx='16' cy='7' r='3' fill='#cfc7b4'/><path d='M2 20c0-5 3-8 6-8s6 3 6 8z' fill='#a9a290'/><path d='M10 20c0-5 3-8 6-8s6 3 6 8z' fill='#cfc7b4'/></svg>","credits":"<svg viewBox='0 0 24 24'><ellipse cx='12' cy='17' rx='8' ry='3' fill='#9c7a2c'/><rect x='4' y='13' width='16' height='4' fill='#b8923a'/><ellipse cx='12' cy='13' rx='8' ry='3' fill='#e0bd62'/><ellipse cx='10' cy='8.5' rx='6' ry='2.5' fill='#c9a24a'/><rect x='4' y='6' width='12' height='2.5' fill='#b08a36'/><ellipse cx='10' cy='6' rx='6' ry='2.5' fill='#f0d483'/></svg>"},names=['ORE','LASTRIAN OIL','AETHERITE','RIFT CRYSTALS'];

let loading=false,pendingView=null,lastReadyView=null;

let game=new Game({seed:48122,size:48,factions:['humans','reptilians']}),terrain=art.terrain(game),playing=false,selection=[],tab='orders',formation='line',mode=null,buildType=null,fortificationDrag=null,cam={x:0,y:0},zoom=1,mouse={x:-1,y:-1},drag=null,rightDrag=null,middle=null,keys=new Set(),groups={},lastGroup=null,lastGroupTime=0,lastFrame=performance.now(),uiAt=0,toastUntil=0,resultShown=false,hover=null,fps=60,manualWasPaused=false;

function viewport(){return{w:innerWidth-(playing?300:0),h:innerHeight-(playing?75:0),top:playing?48:0};}

function resize(){world.width=innerWidth;world.height=innerHeight;}window.addEventListener('resize',resize);resize();

function point(x,y,z){const v=viewport(),p=art.project(x,y,z===undefined?game.surfaceHeight(x,y):z);return{x:(p.x-cam.x)*zoom+v.w/2,y:(p.y-cam.y)*zoom+v.h/2+v.top};}
// A collector stands on its deposit: the deposit's own material stays exposed against the building's walls,
// where workers dig. The back walls are drawn behind the building, the front walls in front; the heaps shrink as it is spent.
function collectorSpoil(ctx,e,d,front){if(d?.kind!=='extractor'||e.progress<1)return;const r=D.resources.indexOf(d.resource),node=game.entitiesByKind('resource').find(n=>n.resource===r&&n.amount>0&&Math.max(Math.abs(n.x-e.x),Math.abs(n.y-e.y))<1.05);if(!node)return;const p=point(e.x,e.y),im=art.resource(node),k=.5+Math.min(1,node.amount/(node.maxAmount||900))*.5;for(const [dx,dy] of front?[[1.3,.2],[-.2,1.3]]:[[-1.3,-.2],[.2,-1.3]]){const q=point(e.x+dx,e.y+dy),x=(q.x-p.x)/zoom,y=(q.y-p.y)/zoom,w=32*k,h=30*k;ctx.drawImage(im,x-w/2,y-h*.77,w,h);}}

function unproject(sx,sy){const v=viewport(),px=(sx-v.w/2)/zoom+cam.x,py=(sy-v.top-v.h/2)/zoom+cam.y;let x=px/48+py/24,y=py/24-px/48;for(let k=0;k<3;k++){const h=game.surfaceHeight(x,y);x=px/48+py/24+h*8/24;y=py/24-px/48+h*8/24;}return{x:Math.round(x*1e6)/1e6,y:Math.round(y*1e6)/1e6};}

function idleWorkers(){return game?game.entities.filter(u=>u.kind==='unit'&&u.owner===0&&u.hp>0&&game.def(u)?.worker&&!u.order&&!u.embarkedBy&&!u.insideMine):[];}
let idleCursor=0;
function selectIdle(all=false){const list=idleWorkers();if(!list.length){toast('No idle workers.');return;}if(all){choose(list.map(u=>u.id));center(list[0]);toast(list.length+' idle workers selected.');return;}idleCursor=(idleCursor+1)%list.length;const u=list[idleCursor];choose([u.id]);center(u);uiAt=0;}
function center(e){pendingView=null;cam=art.project(e.x,e.y,game.surfaceHeight(e.x,e.y));}

center(game.starts[0]);

function isVisible(e){if(e.embarkedBy||e.insideMine)return false;if(e.pendingSite)return e.owner===0||game.options.spectate;return game.options.spectate||(game.visible(0,e)&&game.detectable(0,e));}function isKnown(e){return game.options.spectate||game.known(0,e);}

let visibleStaticCache=null;
function visibleDrawList(){
 const c=visibleStaticCache;if(!c||c.game!==game||c.source!==game.entities||c.count!==game.entities.length||c.vision!==game.visionRevision||c.nav!==game.navVersion||c.spectate!==game.options.spectate){
  const objects=game.entities.filter(e=>e.kind!=='unit'&&e.hp>0&&isVisible(e)),memory=game.options.spectate?[]:Object.values(game.players[0].knowledge).filter(e=>!isVisible(e));
  // A deposit under its own collector or deep mine is drawn by the building, not on top of it.
  const all=[...objects,...memory],covers=all.filter(e=>e.kind==='building'&&['extractor','deepMine'].includes(D.buildings[e.type]?.kind));
  const shown=covers.length?all.filter(e=>e.kind!=='resource'||!covers.some(b=>D.buildings[b.type].resource===D.resources[e.resource]&&Math.max(Math.abs(b.x-e.x),Math.abs(b.y-e.y))<1.05)):all;
  visibleStaticCache={game,source:game.entities,count:game.entities.length,vision:game.visionRevision,nav:game.navVersion,spectate:game.options.spectate,objects:shown};
 }
 const v=viewport(),left=cam.x-v.w/(2*zoom)-180/zoom,right=cam.x+v.w/(2*zoom)+180/zoom,top=cam.y-v.h/(2*zoom)-200/zoom,bottom=cam.y+v.h/(2*zoom)+200/zoom+192;
 return [...visibleStaticCache.objects,...game.entitiesByKind('unit').filter(e=>e.hp>0&&isVisible(e))].filter(e=>{const x=(e.x-e.y)*24,y=(e.x+e.y)*12;return x>=left&&x<=right&&y>=top&&y<=bottom;}).sort((a,b)=>a.x+a.y-b.x-b.y);
}

function selected(){return selection.map(id=>game.entity(id)).filter(Boolean);}function ownUnits(){if(game.options.spectate)return [];return selected().filter(e=>e.kind==='unit'&&e.owner===0&&!e.embarkedBy);}function workers(){return ownUnits().filter(e=>D.units[e.type].worker);}

function toast(text){$('toast').textContent=text;$('toast').hidden=false;toastUntil=performance.now()+3300;}

function execute(result){if(result&&!result.ok)toast(result.reason);uiAt=0;}
const BATCH=5;
// Shift-click repeats a queue or purchase up to five times and stops at the first refusal,
// so a partly affordable batch still places everything it can.
function batch(ev,act){
 const times=ev&&ev.shiftKey?BATCH:1;let placed=0,last=null;
 for(let i=0;i<times;i++){last=act();if(last&&last.ok===false)break;placed++;}
 if(placed&&last&&last.ok===false){toast(placed+' added, then: '+last.reason);uiAt=0;return;}
 if(placed>1){toast(placed+' added');uiAt=0;return;}
 execute(last);
}

function price(cost){return cost.map((v,i)=>v?`${v} ${['ore','oil','aether','rift'][i]}`:'').filter(Boolean).join('\u00B7');}

function setTab(value){tab=value;uiAt=0;}

function choose(ids){selection=ids;window.FractureAudio?.selected(ids);const s=selected()[0];if(s?.kind==='building'&&s.owner===0)tab=game.def(s).kind==='wall'?'orders':'train';else if(s?.kind==='unit'&&D.units[s.type].worker)tab='build';else tab='orders';uiAt=0;}

function cursor(){if(!playing)return;let text='Move \u00B7 right-drag to set facing',type='default';const u=ownUnits();if(buildType){type='crosshair';text='Place '+D.buildings[buildType].name+' \u00B7 right-click to cancel';}else if(mode){type='crosshair';text=mode==='attackMove'?'Attack-move \u00B7 left-click destination':mode==='patrol'?'Patrol \u00B7 left-click destination':mode==='clearMines'?'Clear mines: click an area to inspect':mode==='unload'?'Unload at ground elevation '+game.height(unproject(mouse.x,mouse.y).x,unproject(mouse.x,mouse.y).y)+' - click the ramp or plateau surface':'Choose destination';}else if(hover){const campaignHint=window.FractureCampaignUI?.siteHint(hover);if(campaignHint&&u.length){text=campaignHint;type=hover.campaignLocked?'not-allowed':'cell';}else if(hover.kind==='resource'){text=workers().length?(hover.amount>0&&!game.collectorOn(hover,0)?names[hover.resource]+': build '+game.collectorName(hover.resource)+' on this deposit first':'Gather '+names[hover.resource].toLowerCase()):names[hover.resource]+' deposit';type=workers().length?'cell':'pointer';}else if(hover.owner!==undefined&&game.hostile(0,hover.owner)&&u.length){text='Attack '+(hover.campaignName||game.def(hover).name);type=attackCursor;}else if(hover.kind==='building'&&hover.owner===0&&workers().length&&hover.progress<1){text='Construct '+game.def(hover).name;type='progress';}else if(hover.kind==='building'&&hover.owner===0&&workers().length&&hover.hp<hover.maxHp){text='Repair '+game.def(hover).name;type='progress';}else if(hover.kind==='building'&&hover.owner===0&&game.def(hover).resource==='oil'&&hover.progress>=1&&workers().length){text='Collect oil at this extraction well';type='cell';}else{type='pointer';text=hover.campaignName||game.def(hover)?.name||(hover.kind==='tree'?FractureEnvironments.name(game.options,hover):'Scenery');}}else if(u.length)type='crosshair';world.style.cursor=type;$('message').textContent=text;}



function gatherOrder(node){game.order(workers().map(u=>u.id),{kind:'gather',target:node.id});if(!game.collectorOn(node,0))toast('Build '+game.collectorName(node.resource)+' on this deposit first. Workers start mining once it is complete.');}

function pick(x,y){let best=null,score=Infinity;const collectors=game.entities.filter(b=>b.kind==='building'&&b.hp>0&&isVisible(b)&&['extractor','deepMine'].includes(game.def(b)?.kind));for(const e of game.entities){if(e.kind==='tree'||e.hp<=0||!isVisible(e)||e.kind==='resource'&&e.amount<=0)continue;if(e.kind==='resource'&&collectors.some(b=>Math.max(Math.abs(b.x-e.x),Math.abs(b.y-e.y))<1.05))continue;const p=point(e.x,e.y),d=game.def(e);

 // Match ground pools and tall crystalline deposits to their different visible silhouettes.

 const vs=e.kind==='unit'?unitScale(d):1,airOffset=e.kind==='unit'&&d.air&&e.action!=='land'?23:0,oil=e.kind==='resource'&&e.resource===1,h=e.kind==='building'?d.size*32:e.kind==='unit'?22*vs:oil?10:32,w=e.kind==='building'?d.size*36:e.kind==='resource'?27:13*vs;

 const cy=e.kind==='building'?p.y-h*zoom*.65:e.kind==='unit'?p.y-(10*vs+airOffset)*zoom:oil?p.y-3*zoom:p.y-13*zoom;

 const dd=Math.hypot((x-p.x)/(w*zoom),(y-cy)/(h*zoom));if(dd<1.12){const priority=dd+(e.kind==='building'?.3:0);if(priority<score){score=priority;best=e;}}}return best;}



function drawGround(){const n=game.n,v=viewport();if(terrain.draw){terrain.draw(ctx,cam,zoom,v);return;}ctx.drawImage(terrain,(-n*24-48-cam.x)*zoom+v.w/2,(-40-cam.y)*zoom+v.h/2+v.top,terrain.width*zoom,terrain.height*zoom);}

function drawCorpse(ctx,e,p){const d=D.units[e.type],f=D.factions[e.campaignFaction||game.players[e.owner].faction],vs=unitScale(d),age=Math.max(0,(e.max||10)-e.time),fall=Math.min(1,age/.7);ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);ctx.globalAlpha=Math.min(1,e.time/2);if(fall<1){const recoil=Math.min(1,fall/.2),buckle=Math.max(0,Math.min(1,(fall-.15)/.3)),slam=Math.max(0,Math.min(1,(fall-.45)/.55)),sr=recoil*recoil,sb=buckle*buckle*(3-2*buckle),ss=slam*slam;const tipDir=e.face>=2&&e.face<=5?-1:1;ctx.translate(tipDir*sr*2.5,-sr*3+sb*6+ss*4);ctx.rotate((sr*.12+sb*.35+ss*.55)*tipDir);ctx.scale(1+sr*.06-ss*.28,1-sb*.18-ss*.42);ctx.drawImage(FractureArt.paintOwner(art.unit(d,f,e.face,'idle',0),colors[e.owner]||'#a4b17d'),-44.8*vs,-69.6*vs,89.6*vs,89.6*vs);}else{ctx.drawImage(FractureArt.paintOwner(art.unit(d,f,e.face,'dead',0),colors[e.owner]||'#a4b17d'),-44.8*vs,-69.6*vs,89.6*vs,89.6*vs);}ctx.restore();}
const cliffClipCache=new WeakMap();
function clipForegroundTerrain(e,wallMasks){
 const d=game.def(e);if(!['unit','resource','tree','building'].includes(e.kind)||d?.air||e.pendingSite)return;
 const scale=e.kind==='building'?d.size*.53:1,vs=e.kind==='unit'?unitScale(d):1;
 // World-pixel bounds, independent of zoom. Large foundations and their add-ons
 // need a wider mask than a soldier; otherwise their sides draw over cliffs.
 const bounds=e.kind==='building'?{left:120*scale,right:Math.max(120*scale,e.extension||e.queue?.some(q=>q.kind==='extension'&&!D.extensions[q.type]?.upgradeTo)?(d.size+1.2)*24+78:0),top:181*scale,bottom:39*scale}:e.kind==='unit'?{left:44.8*vs,right:44.8*vs,top:69.6*vs,bottom:20*vs}:e.kind==='tree'?{left:48,right:48,top:96,bottom:32}:{left:38.4,right:38.4,top:55.2,bottom:16.8};
 const ex=Math.floor(e.x),ey=Math.floor(e.y),h=game.height(e.x,e.y),back=Math.ceil(Math.max(bounds.left,bounds.right)/24)+1,key=(ey*game.n+ex)+':'+back;let cache=cliffClipCache.get(game);if(!cache){cache=new Map();cliffClipCache.set(game,cache);}let shapes=cache.get(key);
 if(!shapes){shapes=[];for(let y=Math.max(0,ey-back);y<=Math.min(game.n-1,ey+back+12);y++)for(let x=Math.max(0,ex-back);x<=Math.min(game.n-1,ex+back+12);x++){
  const t=game.tile(x,y);if(x+y<=ex+ey||t.height<h+2)continue;const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],top=corners.map(([a,b])=>[a,b,game.cornerHeight(a,b,t.height)]);shapes.push(top);
  for(const [dx,dy,a,b]of [[1,0,1,2],[0,1,2,3]]){const low=game.tile(x+dx,y+dy);if(low&&t.height-low.height>=2)shapes.push([top[a],top[b],[...corners[b],game.cornerHeight(...corners[b],low.height)],[...corners[a],game.cornerHeight(...corners[a],low.height)]]);}
 }shapes=shapes.map(shape=>{const points=shape.map(q=>art.project(...q));return{points,minX:Math.min(...points.map(q=>q.x)),maxX:Math.max(...points.map(q=>q.x)),minY:Math.min(...points.map(q=>q.y)),maxY:Math.max(...points.map(q=>q.y))};});cache.set(key,shapes);if(cache.size>1024)cache.delete(cache.keys().next().value);}
 const basePoint=art.project(e.x,e.y,game.surfaceHeight(e.x,e.y));shapes=shapes.filter(shape=>shape.maxX>=basePoint.x-bounds.left&&shape.minX<=basePoint.x+bounds.right&&shape.maxY>=basePoint.y-bounds.top&&shape.minY<=basePoint.y+bounds.bottom);if(!shapes.length)return;
 // Only objects already admitted by the visibility/memory draw list reach this
 // pass. Their covered pixels stay translucent; normal pixels draw above them.
 const p=point(e.x,e.y);ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.scale(zoom,zoom);ctx.globalAlpha=(e.kind==='resource'?.4:.28)*(isVisible(e)?1:.5);
 if(e.kind==='unit'){const f=D.factions[e.campaignFaction||game.players[e.owner].faction];ctx.drawImage(FractureArt.paintOwner(art.unit(d,f,e.face,e.action,0),colors[e.owner]||'#a4b17d'),-44.8*vs,-69.6*vs,89.6*vs,89.6*vs);}
 else if(e.kind==='resource'){if(e.amount<=0){ctx.globalAlpha*=.5;ctx.drawImage(art.resource(e),-19.2,-20,38.4,30);}else ctx.drawImage(art.resource(e),-38.4,-55.2,76.8,72);}
 else if(e.kind==='building'){const f=D.factions[e.campaignFaction||game.players[e.owner].faction],team=colors[e.owner]||'#a4b17d';if(e.progress<1)ctx.drawImage(art.construction(d,f,e.progress,false),-120*scale,-181*scale,240*scale,220*scale);else if(!window.FractureCampaignLandmarks?.drawObject(ctx,game,e,d))ctx.drawImage(FractureArt.paintOwner(art.building(d,f,d.kind==='wall'?(wallMasks?.get(e.id)||0):null),team),-120*scale,-181*scale,240*scale,220*scale);const extension=f.extensions.find(x=>x.name===e.extension);if(extension){const ex=point(e.x+d.size+1.2,e.y);ctx.drawImage(art.extension(extension,f),(ex.x-p.x)/zoom-52,(ex.y-p.y)/zoom-72.8,104,91);}}
 ctx.restore();const view=viewport();for(const shape of shapes){const points=shape.points.map(q=>({x:(q.x-cam.x)*zoom+view.w/2,y:(q.y-cam.y)*zoom+view.h/2+view.top}));ctx.beginPath();ctx.rect(0,0,world.width,world.height);points.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.closePath();ctx.clip('evenodd');}
}
function render(){if(playing&&terrain.ensure){const ready=terrain.ensure(cam,zoom,viewport());pendingView=null;lastReadyView={cam:{...cam},zoom};$('terrainBusy').hidden=ready;terrain.suspendPrefetch=false;}ctx.imageSmoothingEnabled=false;ctx.fillStyle='#0a1117';ctx.fillRect(0,0,world.width,world.height);const v=viewport();ctx.save();ctx.beginPath();ctx.rect(0,v.top,v.w,v.h);ctx.clip();drawGround();window.FractureCampaignLandmarks?.drawGround(ctx,game,point,zoom); if(!game.options.spectate){if(terrain.drawFog)terrain.drawFog(ctx,cam,zoom,v);else{const fog=art.fog(game),n=game.n;ctx.drawImage(fog,(-n*24-48-cam.x)*zoom+v.w/2,(-40-cam.y)*zoom+v.h/2+v.top,fog.width*zoom,fog.height*zoom);}}

 art.liveRendering=true;
 // Bodies and wreckage are ground detail: living units draw above them.
 for(const e of game.effects){if(e.kind==='corpse'&&isVisible(e)){const p=point(e.x,e.y);drawCorpse(ctx,e,p);}}
 // Wreckage is ground detail: units and newly placed buildings draw above it.
 for(const e of game.effects){if(e.kind!=='ruin'||!isVisible(e))continue;const d=D.buildings[e.type],f=D.factions[e.campaignFaction||game.players[e.owner]?.faction];if(!d||!f)continue;const p=point(e.x,e.y);if(p.x<-200||p.y<-150||p.x>v.w+200||p.y>v.top+v.h+150)continue;const scale=d.size*.53;ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);ctx.globalAlpha=Math.min(1,e.time/2);ctx.drawImage(art.ruin(d,f,e.variant||0),-120*scale,-181*scale,240*scale,220*scale);ctx.restore();}
 art.liveRendering=true;const list=visibleDrawList();const wallMasks=window.FractureFortificationArt?.connectionProfiles(game,list)||new Map();

 for(const e of list){const coarse=art.project(e.x,e.y,game.height(e.x,e.y)),sx=(coarse.x-cam.x)*zoom+v.w/2,sy=(coarse.y-cam.y)*zoom+v.h/2+v.top;if(sx<-150||sy<-200||sx>v.w+150||sy>v.top+v.h+200)continue;const p=point(e.x,e.y);ctx.save();clipForegroundTerrain(e,wallMasks);ctx.translate(Math.round(p.x),Math.round(p.y));ctx.scale(zoom,zoom);const d=game.def(e),s=selection.includes(e.id),team=colors[e.owner]||'#a4b17d';

 if(e.kind==='resource'){if(e.amount<=0){ctx.globalAlpha=.5;ctx.drawImage(art.resource(e),-19.2,-20,38.4,30);ctx.globalAlpha=1;if(s){ctx.fillStyle='#dbc995';ctx.font='11px Segoe UI';ctx.fillText('Exhausted deposit',-40,-25);}}else ctx.drawImage(art.resource(e),-38.4,-55.2,76.8,72);if(s){ctx.strokeStyle='#c5c795';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,25,12,0,0,6.28);ctx.stroke();}}

 else if(e.kind==='tree'){const covered=list.some(u=>u.kind==='unit'&&isVisible(u)&&Math.abs(u.x-e.x)<2&&Math.abs(u.y-e.y)<2&&u.x+u.y<e.x+e.y);ctx.globalAlpha=covered?.35:1;ctx.drawImage(art.tree(e,game.options),-48,-96);}

 else if(e.kind==='building'&&e.pendingSite){const w=d.size*22;ctx.setLineDash([5,4]);poly(ctx,[[-w*1.6,0],[0,-w*.8],[w*1.6,0],[0,w*.8]],'#89b3c41a',team);ctx.setLineDash([]);ctx.fillStyle='#c6d7d6';ctx.font='10px Segoe UI';ctx.textAlign='center';ctx.fillText('SITE CHECK PENDING',0,-12);}

 else if(e.kind==='building'){const f=D.factions[e.campaignFaction||game.players[e.owner].faction];ctx.globalAlpha=isVisible(e)?1:.5;const w=d.size*22;poly(ctx,[[-w*1.6,0],[0,-w*.8],[w*1.6,0],[0,w*.8]],'#797d5c20');for(let j=0;j<12;j++){ctx.fillStyle=j%2?'#79805a80':'#8e917469';const x=(hash(e.id,j,3)-.5)*w*2.8,y=(hash(e.id,j,5)-.5)*w*.9;ctx.fillRect(x,y,2,2);}

 if(s){poly(ctx,[[-w*1.6,0],[0,-w*.8],[w*1.6,0],[0,w*.8]],null,team);}if(e.progress<1)ctx.globalAlpha*=.35+e.progress*.65;

 const scale=d.size*.53,upgradeJob=e.progress>=1&&e.queue?.find(q=>q.kind==='extension'&&D.extensions[q.type]?.upgradeTo),upgrade=upgradeJob?Math.max(.06,Math.min(.99,1-upgradeJob.remaining/upgradeJob.total)):0;// A deep-mine upgrade shows the collector under scaffolding again, with no side structure.
 if(upgrade){ctx.globalAlpha=isVisible(e)?1:.5;ctx.drawImage(art.construction(d,f,upgrade,false),-120*scale,-181*scale,240*scale,220*scale);}if(e.progress<1){ctx.globalAlpha=isVisible(e)?1:.5;ctx.drawImage(art.construction(d,f,e.progress,false),-120*scale,-181*scale,240*scale,220*scale);ctx.globalAlpha*=.35+e.progress*.65;}collectorSpoil(ctx,e,d,false);if(!window.FractureCampaignLandmarks?.drawObject(ctx,game,e,d))ctx.drawImage(FractureArt.paintOwner(art.building(d,f,d.kind==='wall'?(wallMasks.get(e.id)||0):null),team),-120*scale,-181*scale,240*scale,220*scale);collectorSpoil(ctx,e,d,true);window.FractureCampaignLandmarks?.drawAdornment(ctx,game,e,d);if(e.progress<1||upgrade){ctx.globalAlpha=isVisible(e)?1:.5;ctx.drawImage(art.construction(d,f,e.progress<1?e.progress:upgrade,true),-120*scale,-181*scale,240*scale,220*scale);}

 ctx.globalAlpha=isVisible(e)?1:.5;

 const extensionJob=e.queue?.find(q=>q.kind==='extension'&&!D.extensions[q.type]?.upgradeTo),extensionDef=f.extensions.find(x=>x.name===e.extension||x.id===extensionJob?.type);

 if(extensionDef){

  const ex=point(e.x+d.size+1.2,e.y),ox=(ex.x-p.x)/zoom,oy=(ex.y-p.y)/zoom,progress=e.extension?1:Math.max(.06,Math.min(1,1-extensionJob.remaining/extensionJob.total));

  const start=point(e.x+d.size*.64,e.y),sx=(start.x-p.x)/zoom,sy=(start.y-p.y)/zoom,dx=ox-sx,dy=oy-sy,len=Math.hypot(dx,dy)||1,nx=-dy/len*6,ny=dx/len*6;
  // Low foundation apron joins both bases; no raised pipe between buildings.
  const paving=f.id==='reptilians'?'#8a8e70':f.id==='machines'?'#465c64':'#75878a',edge=f.id==='reptilians'?'#b5ad86':'#a4b3ad';
  poly(ctx,[[sx-nx,sy-ny],[ox-nx,oy-ny],[ox+nx,oy+ny],[sx+nx,sy+ny]],paving,'#35464a');
  ctx.strokeStyle=edge;ctx.lineWidth=.65;for(let t=.15;t<1;t+=.18){ctx.beginPath();ctx.moveTo(sx+dx*t-nx,sy+dy*t-ny);ctx.lineTo(sx+dx*t+nx,sy+dy*t+ny);ctx.stroke();}

  if(progress<1)ctx.drawImage(art.construction(extensionDef,f,progress,false),ox-78,oy-117.65,156,143);ctx.globalAlpha*=.35+progress*.65;ctx.drawImage(art.extension(extensionDef,f),ox-52,oy-72.8,104,91);ctx.globalAlpha=isVisible(e)?1:.5;

  if(progress<1){ctx.drawImage(art.construction(extensionDef,f,progress,true),ox-78,oy-117.65,156,143);ctx.fillStyle='#25383c';ctx.fillRect(ox-17,oy-38,34,3);ctx.fillStyle='#c9b67b';ctx.fillRect(ox-17,oy-38,34*progress,3);}

 }



 if(d.kind==='deepMine'&&e.progress>=1&&isVisible(e)){const pile=Math.min(6,Math.ceil((e.stockpile||0)/24));for(let i=0;i<pile;i++){ctx.fillStyle=['#b7aa83','#626d75','#87b7ac','#b9a0d1'][D.resources.indexOf(d.resource)];ctx.fillRect(9+(i%3)*4,4-Math.floor(i/3)*4,3,3);}if(game.time-(e.lastExtraction||-100)<1.2){ctx.fillStyle='#d2bf7c';ctx.fillRect(9,0,3,3);}}
 if(e.progress<1||upgrade){ctx.fillStyle='#111a20';ctx.fillRect(-25,17,50,4);ctx.fillStyle='#b8b17a';ctx.fillRect(-25,17,50*(e.progress<1?e.progress:upgrade),4);}

 if(!['wall','trap'].includes(d.kind)){ctx.fillStyle=team;ctx.fillRect(3,-d.size*36-10,9,5);ctx.strokeStyle='#84928a';ctx.beginPath();ctx.moveTo(3,-d.size*36-11);ctx.lineTo(3,-d.size*36+5);ctx.stroke();}

 if(s||e.hp<e.maxHp){ctx.fillStyle='#111a1e';ctx.fillRect(-25,-d.size*37-14,50,4);ctx.fillStyle='#87a86c';ctx.fillRect(-25,-d.size*37-14,50*Math.max(0,e.hp/e.maxHp),4);}if(s&&e.rally&&!['wall','trap'].includes(d.kind)){const r=point(e.rally.x,e.rally.y);ctx.strokeStyle=team+'80';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo((r.x-p.x)/zoom,(r.y-p.y)/zoom);ctx.stroke();ctx.setLineDash([]);}}

 else if(e.kind==='unit'){const f=D.factions[e.campaignFaction||game.players[e.owner].faction],air=d.air&&e.action!=='land',alt=air?23:0,vs=unitScale(d);ellipse(ctx,2,2,d.role==='giant'?17:vs>1?11*vs:6,d.role==='giant'?6:vs>1?4.5*vs:2.7,'#15201b40');if(s){ctx.strokeStyle=team;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,d.role==='giant'?18:vs>1?12*vs:9,d.role==='giant'?7:vs>1?5*vs:4,0,0,6.28);ctx.stroke();}const visual=FractureMotion.visual(e,d,game.time),frame=visual.frame;ctx.save();const hitAge=game.time-(e.hitAt??-10),recoil=hitAge<.24?Math.sin(hitAge/.24*Math.PI)*3:0,thrust=d.range<2&&e.windup?Math.sin((.65-e.windup.time)/.65*Math.PI)*2.5:0;const rx=Math.cos(e.hitFace||0)*recoil+Math.cos(e.face)*thrust,ry=Math.sin(e.hitFace||0)*recoil+Math.sin(e.face)*thrust;ctx.translate(rx-ry,(rx+ry)*.5);ctx.drawImage(FractureArt.paintOwner(art.unit(e.campaignEmperor?{...d,id:d.id+'-emperor-'+(e.campaignTailShed?'shed':'whole'),campaignEmperor:true,campaignTailShed:!!e.campaignTailShed}:d,f,e.face,visual.action,frame,d.transport?game.transportLoad(e).length:0),team),-44.8*vs,-69.6*vs-alt,89.6*vs,89.6*vs);ctx.restore();if(s||game.time-e.hitAt<3){const y=-Math.max(34,30*vs)-alt;ctx.fillStyle='#10171b';ctx.fillRect(-12,y,24,3);ctx.fillStyle=e.hp/e.maxHp>.3?'#8fa77c':'#bc7962';ctx.fillRect(-12,y,24*e.hp/e.maxHp,3);}if(e.carry>0){ctx.fillStyle=['#ada17e','#606254','#87b7ac','#b9a0d1'][e.carryType];ctx.fillRect(4,-12,4,4);}if(e.action==='heal'){ctx.strokeStyle='#8abca47a';ctx.beginPath();ctx.arc(0,-12,9+Math.sin(game.time*4)*2,0,6.28);ctx.stroke();}}

 ctx.restore();}

 for(const e of game.effects){if(e.kind==='ruin'||e.kind==='corpse'||!isVisible(e))continue;const p=point(e.x,e.y);ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);ctx.globalAlpha=Math.min(1,e.time*2);if(e.kind==='impact'){FractureProjectiles.impact(ctx,e);}else if(e.kind==='corpse'){const d=D.units[e.type],f=D.factions[e.campaignFaction||game.players[e.owner].faction],vs=unitScale(d);ctx.drawImage(FractureArt.paintOwner(art.unit(d,f,e.face,'dead',0),colors[e.owner]||'#a4b17d'),-44.8*vs,-69.6*vs,89.6*vs,89.6*vs);}else if(e.kind==='slash'){ctx.strokeStyle='#e8d2a2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-12,11,e.face,e.face+1.7);ctx.stroke();}else{const r=(1-e.time/e.max)*(e.kind==='explosion'?20:8)+2;ellipse(ctx,0,-5,r,r*.7,e.kind==='heal'?'#a6d1bc80':'#e6ae6080');ellipse(ctx,0,-7,r*.35,r*.4,'#efdaa1');}ctx.restore();}

 for(const q of game.projectiles){if(!isVisible(q))continue;const src=game.entity(q.source),d=src?game.def(src):null,shot=q.shot||{...FractureProjectiles.categories[q.weapon||'spell'],kind:q.weapon||'spell',muzzle:{x:20,y:0,z:24}},a=q.face??Math.atan2(q.toY-q.fromY,q.toX-q.fromX),vs=unitScale(d),m=shot.kind==='bomb'?shot.muzzle:d&&!q.building?(art.releaseUnit(d,D.factions[d.faction],a).weaponMuzzle||shot.muzzle):shot.muzzle,facing=Math.round(a/(Math.PI/4))*Math.PI/4,ca=Math.cos(facing),sa=Math.sin(facing),ox=q.building?0:(m.x*ca-m.y*sa)*.0266667*vs,oy=q.building?0:(m.x*sa+m.y*ca)*.0266667*vs,start=point(q.fromX+ox,q.fromY+oy),end=point(q.toX,q.toY),t=Math.min(1,q.elapsed/q.flight),launch=(q.building?(d?.size||1)*35:m.z*.8*vs+(q.air?23:0))*zoom,arc=shot.arc*zoom;

 const ground=shot.kind==='bomb',drop=ground?t*t:t,impactY=end.y-(ground?0:12*zoom),x=start.x*(1-t)+end.x*t,y=start.y*(1-t)+impactY*t-launch*(1-drop)-Math.sin(t*Math.PI)*arc,dx=end.x-start.x,dy=impactY-start.y+launch*(ground?2*t:1)-Math.cos(t*Math.PI)*Math.PI*arc;ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));ctx.scale(zoom,zoom);FractureProjectiles.draw(ctx,shot,t,q.elapsed*9);ctx.restore();}





 if(buildType&&mouse.x>=0){

 const raw=unproject(mouse.x,mouse.y),site=game.collectorSite(buildType,0,raw.x,raw.y),w=site?{x:site.x,y:site.y}:game.snapWallPoint(buildType,0,{x:Math.round(raw.x*4)/4,y:Math.round(raw.y*4)/4}),d=D.buildings[buildType],err=w.snapId?null:game.placement(buildType,0,w.x,w.y),p=point(w.x,w.y);

 // Preview the full surveyed foundation, not a smaller decorative diamond.

 const footprint=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{const radius=d.kind==='wall'?.5:d.size,q=point((d.kind==='wall'?Math.floor(w.x)+.5:w.x)+x*radius,(d.kind==='wall'?Math.floor(w.y)+.5:w.y)+y*radius);return[q.x,q.y];});

 poly(ctx,footprint,err?'#be615433':'#a5c39433',err?'#d18779':'#cad8aa');
 if(Object.values(D.extensions).some(ex=>ex.building===d.id&&!ex.upgradeTo)){const ex=w.x+d.size+1.2,ey=w.y;ctx.setLineDash([5,3]);poly(ctx,[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>{const q=point(ex+x,ey+y);return[q.x,q.y];}),err?'#c65b3c33':'#c7a85d44','#ead08a');ctx.setLineDash([]);const ep=point(ex,ey);ctx.font='11px Segoe UI';ctx.fillStyle='#ead08a';ctx.fillText('Reserved extension',ep.x+12,ep.y);}

 for(const obstacle of game.placementBlockers(buildType,0,w.x,w.y)){const q=point(obstacle.x,obstacle.y),r=obstacle.size+.4;ctx.strokeStyle='#ef8e76';ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.beginPath();ctx.ellipse(q.x,q.y,r*34*zoom,r*17*zoom,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.lineWidth=1;}

 const trees=game.entities.filter(e=>e.kind==='tree'&&e.hp>0&&isVisible(e)&&dist(e,w)<(e.size||.4)+d.size+.4);

 const label=err||(w.snapId?'Snapped to existing wall - drag to extend':d.name)+(!(d.kind==='wall'?game.constructionSiteVisible(0,Math.floor(w.x)+.5,Math.floor(w.y)+.5,.49):game.constructionSiteVisible(0,w.x,w.y,d.size))?' \u00B7 site check on arrival; full refund if blocked':trees.length?' \u00B7 clears decorative trees':'');ctx.font='11px Segoe UI';ctx.fillStyle='#101b20e8';ctx.fillRect(p.x+9,p.y-27,ctx.measureText(label).width+10,21);ctx.fillStyle=err?'#f1baaa':'#e0e3d4';ctx.fillText(label,p.x+14,p.y-12);

 }

 if(fortificationDrag){const end=unproject(mouse.x,mouse.y);for(const c of game.fortificationPlan(fortificationDrag.type,fortificationDrag,end)){const p=point(c.x,c.y),err=game.snapWallPoint(fortificationDrag.type,0,c).snapId?null:game.placement(fortificationDrag.type,0,c.x,c.y);poly(ctx,[[p.x,p.y-12*zoom],[p.x+24*zoom,p.y],[p.x,p.y+12*zoom],[p.x-24*zoom,p.y]],err?'#b85c5344':'#9abf7855',err?'#dc8777':'#c4d7a0');}}
 if(rightDrag&&dist({x:rightDrag.x,y:rightDrag.y},mouse)>10){const dest=unproject(rightDrag.x,rightDrag.y),aim=unproject(mouse.x,mouse.y),face=Math.atan2(aim.y-dest.y,aim.x-dest.x);for(const slot of game.formationLayout(ownUnits(),formation,dest,face)){const q=point(slot.x,slot.y),ok=!game.blocked(slot.x,slot.y,game.def(slot.unit).air,0);ctx.strokeStyle=ok?'#d5cd98':'#e18065';ctx.beginPath();ctx.ellipse(q.x,q.y,7*zoom,3.5*zoom,0,0,Math.PI*2);ctx.stroke();const tip=point(slot.x+Math.cos(slot.face)*.5,slot.y+Math.sin(slot.face)*.5);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(tip.x,tip.y);ctx.stroke();}ctx.strokeStyle='#d5cd98';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(rightDrag.x,rightDrag.y);ctx.lineTo(mouse.x,mouse.y);ctx.stroke();const a=Math.atan2(mouse.y-rightDrag.y,mouse.x-rightDrag.x);poly(ctx,[[mouse.x,mouse.y],[mouse.x-Math.cos(a-.4)*12,mouse.y-Math.sin(a-.4)*12],[mouse.x-Math.cos(a+.4)*12,mouse.y-Math.sin(a+.4)*12]],'#d5cd98');}

 ctx.restore();art.liveRendering=false;

 }

let miniColors=null,miniTerrain=null,miniGame=null,miniRevision=-1,miniSpectate=null,miniImage=null,miniCells=[],miniFull=true,miniFullAt=0;

function drawMini(){

 mc.clearRect(0,0,270,190);const scale=170/game.n,ox=50;

 if(miniGame!==game){miniTerrain=document.createElement('canvas');miniTerrain.width=miniTerrain.height=game.n;miniGame=game;miniColors=FractureEnvironments.miniColors(game);miniRevision=-1;miniImage=null;miniCells=[];miniFull=true;miniFullAt=0;}

 // The fog layer is repainted only where sight changed: the cells seen last pass and this pass. A full
 // repaint walks every cell (490,000 on Colossal), so it runs only for a new game, a spectate toggle,
 // and every few seconds to pick up exploration that happens outside the vision pass.
 if(miniRevision!==game.visionRevision||miniSpectate!==game.options.spectate){const c=miniTerrain.getContext('2d'),p=game.players[0],n=game.n,spectate=game.options.spectate,d=(miniImage??=c.createImageData(n,n)).data;
  const paint=i=>{const j=i*4,k=i*3;if(!spectate&&!p.explored[i]){d[j+3]=0;return;}d[j]=miniColors[k];d[j+1]=miniColors[k+1];d[j+2]=miniColors[k+2];d[j+3]=spectate||p.visible[i]?255:115;};
  if(miniFull||miniSpectate!==spectate||spectate&&miniRevision<0||game.time-miniFullAt>3||game.time<miniFullAt){for(let i=0;i<game.map.length;i++)paint(i);c.putImageData(miniImage,0,0);miniFullAt=game.time;miniFull=false;}
  else{let x0=n,y0=n,x1=-1,y1=-1;const mark=i=>{paint(i);const x=i%n,y=(i/n)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;};for(const i of miniCells)mark(i);for(const i of p.visibleCells)mark(i);if(x1>=0)c.putImageData(miniImage,0,0,x0,y0,x1-x0+1,y1-y0+1);}
  miniCells=p.visibleCells.slice();miniRevision=game.visionRevision;miniSpectate=spectate;}

 // Rotate the grid into a full-pane diamond without perspective foreshortening.
 poly(mc,[[135,0],[270,95],[135,190],[0,95]],'#000','#b7a46e');
 mc.save();const k=135/170,j=95/170;mc.transform(k,j,-k,j,135-40*k,-60*j);mc.beginPath();mc.rect(ox,10,170,170);mc.clip();
 mc.imageSmoothingEnabled=false;mc.drawImage(miniTerrain,ox,10,170,170);for(const e of game.entities){if(e.hp<=0||!isVisible(e)||e.kind==='tree')continue;mc.fillStyle=e.kind==='resource'?['#c2b27a','#52646c','#8fcab2','#ba9bda'][e.resource]:colors[e.owner];const sz=e.kind==='building'?4:2;mc.fillRect(ox+e.x*scale-sz/2,10+e.y*scale-sz/2,sz,sz);}// Hollow, muted markers are last-seen enemy buildings, never live fog intelligence.
 if(!game.options.spectate){mc.save();mc.globalAlpha=.65;mc.lineWidth=1;for(const e of Object.values(game.players[0].knowledge||{})){if(e.kind!=='building'||!game.hostile(0,e.owner)||game.visible(0,e))continue;mc.strokeStyle=colors[e.owner]||'#bd8b79';mc.strokeRect(ox+e.x*scale-2.5,10+e.y*scale-2.5,5,5);}mc.restore();}
 window.FractureCampaignUI?.miniMarkers(mc,game,scale,ox);const v=viewport(),corners=[[0,48],[v.w,48],[v.w,v.h+48],[0,v.h+48]].map(([x,y])=>unproject(x,y)).map(p=>[ox+p.x*scale,10+p.y*scale]);poly(mc,corners,null,'#dfdcc0');mc.restore();}



// Market panel: one row per resource with its live buy and sell price and how far it sits from the
// base price. The board persists between refreshes so a click is never lost to a rebuild.
function marketBoard(p,names){const host=$('actions');let board=host.querySelector('.market-board');
 if(!board){board=document.createElement('div');board.className='market-board';board.innerHTML='<div class="mk-head"><span>Resource</span><span>Buy 10</span><span>Sell 10</span></div>'+names.map((n,ri)=>'<div class="mk-row" data-r="'+ri+'"><div class="mk-name"><i>'+symbols[ri]+'</i><b>'+n+'</b><em></em></div><button class="mk-buy"></button><button class="mk-sell"></button></div>').join('')+'<div class="mk-note">Shared market: purchases by any player raise a price and sales by any player lower it. Shift-click trades five lots.</div>';host.append(board);
  board.querySelectorAll('.mk-row').forEach(row=>{const ri=Number(row.dataset.r);row.querySelector('.mk-buy').onclick=ev=>batch(ev,()=>game.exchange(0,ri));row.querySelector('.mk-sell').onclick=ev=>batch(ev,()=>game.sellResource(0,ri));});}
 actionUsed.add(board);
 for(const row of board.querySelectorAll('.mk-row')){const ri=Number(row.dataset.r),buy=game.buyPrice(ri),sell=game.sellPrice(ri,0),base=game.basePrice?.(ri)||buy,change=Math.round((game.marketPrices()[ri]/base-1)*100),em=row.querySelector('em'),b=row.querySelector('.mk-buy'),s=row.querySelector('.mk-sell');
  const trend=change>2?'▲ '+change+'%':change<-2?'▼ '+(-change)+'%':'base';if(em.textContent!==trend){em.textContent=trend;em.className=change>2?'up':change<-2?'down':'';}
  const bt=buy+' cr',st=sell+' cr';if(b.textContent!==bt)b.textContent=bt;if(s.textContent!==st)s.textContent=st;b.disabled=(p.tradeCredits||0)<buy;s.disabled=p.stock[ri]<10;
  b.dataset.tip='Buy ten '+names[ri]+' for '+buy+' trade credits. Every lot anyone buys raises the price; prices drift back to '+base+' over a few minutes. Credits cannot pay directly for military production.';s.dataset.tip='Sell ten '+names[ri]+' for '+sell+' trade credits. Every lot anyone sells lowers the price. Selling pays less than buying costs.';}
}

function button(label,detail,callback,disabled=false,tip='',icon=null){const host=$('actions');let b=[...host.querySelectorAll('button.action')].find(x=>x.dataset.actionLabel===label&&x.dataset.faction===game.players[0].faction);const fresh=!b;if(fresh){b=document.createElement('button');b.dataset.actionLabel=label;b.dataset.faction=game.players[0].faction;b.className='action';}actionUsed.add(b);b.classList.remove('active');b.disabled=disabled;b.dataset.tip=tip||(label==='Cancel foundation'?'Remove this unfinished building and refund 75% of its construction cost.':label);b.setAttribute('aria-description',b.dataset.tip);const text=b.querySelector('div')||document.createElement('div');const markup=`<strong>${label}</strong><small>${detail}</small>`;if(text.innerHTML!==markup)text.innerHTML=markup;if(icon&&fresh){const c=document.createElement('canvas');c.width=50;c.height=50;const cc=c.getContext('2d');cc.imageSmoothingEnabled=false;if(icon.kind==='unit'){const d=icon.def,im=FractureArt.paintOwner(art.unit(d,D.factions[game.players[0].faction],0,'idle',0),colors[0]);cc.drawImage(im,54,51,228,228,0,0,50,50);}else if(icon.kind==='extension'){const im=art.extension(icon.def,D.factions[game.players[0].faction]);cc.drawImage(im,60,70,210,190,0,0,50,46);}else{const d=icon.def,im=FractureArt.paintOwner(art.building(d,D.factions[game.players[0].faction]),colors[0]);cc.drawImage(im,40,130,400,300,0,2,50,40);}b.appendChild(c);}if(!text.parentNode)b.appendChild(text);b.onclick=callback;if(fresh)host.appendChild(b);return b;}

function updateUI(){if(!playing)return;$('scoreboard').innerHTML=FractureScoreUI.board(game);$('scoreboard').hidden=!!game.campaign;const p=game.players[0],f=D.factions[p.faction],list=selected(),e=list[0],d=e?game.def(e):null;$('resources').innerHTML=p.stock.map((n,i)=>`<div class="resource" title="${names[i]}"><i class="ico">${symbols[i]}</i><div><small>${names[i]}</small><b>${Math.floor(n)}</b></div></div>`).join('')+`<div class="resource" title="POPULATION"><i class="ico">${hudIcons.pop}</i><div><small>POPULATION</small><b>${game.population(0)} / ${game.capacity(0)}</b></div></div>`+`<div class="resource" title="TRADE CREDITS"><i class="ico">${hudIcons.credits}</i><div><small>TRADE CREDITS</small><b>${Math.floor(p.tradeCredits||0)}</b></div></div>`+(f.counter?`<div class="resource"><div><small>${f.counter.toUpperCase()}</small><b>${p.special}</b></div></div>`:'');{const n=idleWorkers().length,b=$('idleWorkers');b.querySelector('b').textContent=n;b.classList.toggle('alert',n>0);}$('clock').textContent=Math.floor(game.time/60).toString().padStart(2,'0')+':'+Math.floor(game.time%60).toString().padStart(2,'0');$('factionLabel').textContent=f.name;$('mapseed').textContent='SEED '+game.options.seed;$('pause').textContent=game.paused?'\u25B6':'\u2161';

 let title='No selection',details='Click a unit or drag to select a group.',stats='';if(e?.kind==='resource'){title=names[e.resource];details=e.amount<=0?'EXHAUSTED \u00B7 research Subsurface Extraction for a worker-operated deep facility':`${Math.ceil(e.amount)} remaining \u00B7 finite deposit`;stats=e.amount<=0?'':game.collectorOn(e,0)?'Collector ready \u00B7 right-click with workers.':'Build '+game.collectorName(e.resource)+' on this deposit before it can be mined.';}else if(e){title=list.length>1?list.length+' units selected':e.campaignName||d.name;details=e.kind==='unit'?(d.bomber?'BOMBER':d.role.toUpperCase())+' \u00B7 '+D.factions[e.campaignFaction||game.players[e.owner].faction].name:e.progress<1?'UNDER CONSTRUCTION \u00B7 '+Math.floor(e.progress*100)+'%':d.kind.toUpperCase()+(e.extension?' \u00B7 '+e.extension:'');stats=e.kind==='unit'?`ATK ${d.damage} \u00B7 ARM ${d.armor||0} \u00B7 RANGE ${d.range}<br>${e.blockReason||e.order?.kind||'Standing by'}`:d.kind==='defense'?'ATK 23 \u00B7 RANGE 8 \u00B7 ground & air':e.kind==='building'&&e.queue.length?e.queue.length+' queued':'Right-click ground to set rally point';}

 if(e?.gateId){title='Gate';details='FRIENDLY PASSAGE';stats='Opens for friendly ground units. Enemy ground units remain blocked.';}
 if(e?.campaignName){const hint=window.FractureCampaignUI?.siteHint(e);if(hint)stats=hint;}
 if(e?.kind==='unit'&&d.damage>0&&!d.worker){const counter=FractureHelp.unit(d).match(/Strong against: ([^.]+)/);if(counter)stats+='<br><strong>Strong against:</strong> '+counter[1];}
 if(e?.kind==='building'&&['extractor','deepMine'].includes(d.kind)){const node=game.collectorDeposit(e),label=names[D.resources.indexOf(d.resource)];stats+='<br>'+ (d.kind==='deepMine'?label+': renewable deep extraction':node?label+': '+Math.ceil(Math.max(0,node.amount)).toLocaleString()+' remaining / '+Math.ceil(node.maxAmount??node.amount).toLocaleString()+(node.amount<=0?' - exhausted; upgrade to deep mining':''): 'No deposit beneath this collector');}
 if(e?.kind==='unit'&&d.air)stats+='<br>Endurance: '+Math.ceil(e.flight||0)+' / '+Math.ceil(game.flightEndurance(e))+' seconds'+(e.returning?' - returning to refuel':'');
 if(e?.kind==='resource')stats+='<br>'+ (game.options.layout==='narrows'?'Plateau level '+(1+Math.floor(game.height(e.x,e.y)/3)):'Ground elevation '+game.height(e.x,e.y));
 $('selection').innerHTML=`<canvas id="portrait" width="90" height="90"></canvas><div><h3>${title}</h3><p>${details}</p>${e&&e.kind!=='resource'?`<div class="hp"><div style="width:${Math.max(0,e.hp/e.maxHp*100)}%"></div></div><p>${Math.ceil(e.hp)} / ${e.maxHp} HP</p>`:''}<p>${stats}</p></div>`;

 if(e){const c=$('portrait').getContext('2d');c.imageSmoothingEnabled=false;if(e.kind==='unit')c.drawImage(FractureArt.paintOwner(art.unit(d,D.factions[e.campaignFaction||game.players[e.owner].faction],0,'idle',0),colors[e.owner]||'#a4b17d'),54,51,228,228,0,0,90,85);else if(e.kind==='building')c.drawImage((e.gateId?art.gatePortrait(d,D.factions[e.campaignFaction||game.players[e.owner].faction],e.gateAngle,colors[e.owner]||'#a4b17d'):FractureArt.paintOwner(art.building(d,D.factions[e.campaignFaction||game.players[e.owner].faction]),colors[e.owner]||'#a4b17d')),10,80,450,350,0,10,90,68);else if(e.kind==='resource')c.drawImage(art.resource(e),0,0,90,85);}

 // Offer only the tabs the current selection can use: nothing selected means no commands at all.
 {const units=ownUnits(),own=e?.kind==='building'&&e.owner===0?e:null,avail=new Set();if(units.length||own)avail.add('orders');if(workers().length)avail.add('build');if(own&&f.units.some(u=>u.building===e.type))avail.add('train');if(own&&(f.research.some(r=>r.building===e.type)||f.extensions.some(x=>x.building===e.type)))avail.add('research');if(!avail.has(tab))tab=['train','research','build','orders'].find(t=>avail.has(t))||null;$('tabs').hidden=!avail.size;document.querySelectorAll('#tabs button').forEach(b=>b.hidden=!avail.has(b.dataset.tab));}
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));actionUsed=new Set();$('actions').querySelectorAll('.hint').forEach(h=>h.remove());if(tab!=='build')$('actions').querySelectorAll('.build-heading').forEach(h=>h.remove());$('queue').replaceChildren();

 if(e?.owner===0&&d?.kind==='wall'&&!e.gateId){const gate=game.gatePlan(e.id,0);button('Convert to gate','3 WALL SECTIONS',()=>{const r=game.convertWallToGate(e.id,0);execute(r);if(r.ok)toast('Gate ready. Friendly units can pass.');},!gate.ok,gate.ok?'Instantly convert this wall section and one neighbor on each side. No worker or extra cost. Existing damage is preserved.':gate.reason);}
 if(tab==='orders'){const units=ownUnits();if(e?.owner===0&&d?.air)for(const field of game.eligibleAirfields(e))button('Refuel: '+game.def(field).name,Math.round(dist(e,field))+' tiles',()=>execute(game.selectRefuelField(e,field.id)),false,'Choose this eligible aviation facility. Return flight uses no endurance.');if(units.some(u=>game.def(u).disarmsMines))button('Clear mines','INSPECT AREA',()=>{mode='clearMines';toast('Choose a small area to inspect. Dismantling takes 12 seconds per mine.');},false,'Specialist infantry inspect nearby ground and dismantle concealed enemy mines. Each mine takes 12 uninterrupted seconds; these soldiers are vulnerable while working. A normal move order risks detonation.');if(units.some(u=>game.def(u).transport))button('Unload passengers','U',()=>{mode='unload';toast('Choose an open landing area beside the transport.');},false,'Move beside a shoreline or open ground, then choose where your actual passengers should disembark.');if(units.some(u=>game.def(u).role==='scout')){const scouts=units.filter(u=>game.def(u).role==='scout'),active=scouts.every(u=>u.autoExplore);const b=button(active?'Stop exploring':'Auto-explore',active?'ACTIVE':'SCOUTS',()=>{game.order(scouts.map(u=>u.id),{kind:active?'stop':'explore'});mode=null;uiAt=0;},false,'Scouts automatically explore reachable undiscovered terrain and avoid known enemy positions. Any new movement order, Hold or Stop cancels exploration.');b.classList.add('order-btn');if(active)b.classList.add('active');}if(units.length){for(const [label,key,order] of [['Move','M','move'],['Attack move','A','attackMove'],['Hold position','H','hold'],['Stop','S','stop'],['Patrol','P','patrol'],['Field ability','Q','ability']]){const b=button(label,key,()=>{if(order==='ability')game.ability(units.map(u=>u.id));else if(['hold','stop'].includes(order))game.order(units.map(u=>u.id),{kind:order});else mode=order;uiAt=0;},!units.length,FractureHelp.orders[order]);b.classList.add('order-btn');}

 for(const name of ['line','column','wedge','circle']){const b=button(name[0].toUpperCase()+name.slice(1),'FORMATION',()=>{formation=name;uiAt=0;},!units.length,FractureHelp.formations[name]);b.classList.add('order-btn');if(formation===name)b.classList.add('active');}$('actions').insertAdjacentHTML('beforeend','<div class="hint">Right-drag to face your formation.<br>Ctrl + number saves. Shift + number adds a saved group.</div>');}}

 if(tab==='build'){const host=$('actions'),groups=[['Economy',['hq','house','extractor','market','dock']],['Military',['inf','armor','air','counter','support']],['Research',['lab','elite']],['Defense',['defense','wall','trap']]],shown=f.buildings.filter(b=>!['depot','deepMine'].includes(b.kind)&&(!game.campaign||!FractureCampaign.restriction(game,b,'building'))),placed=new Set();
 const want=[],section=(name,list)=>{if(!list.length)return;let h=host.querySelector('.build-heading[data-group="'+name+'"]');if(!h){h=document.createElement('div');h.className='build-heading';h.dataset.group=name;h.textContent=name;}want.push(h);for(const b of list){placed.add(b.id);const missing=game.missing(0,b),disabled=!workers().length||!game.affordable(0,b.cost)||missing.length;want.push(button(b.name,price(b.cost),()=>{buildType=b.id;mode=null;toast('Place '+b.name+'. Right-click cancels.');},disabled,b.name+'\n'+FractureHelp.building(b,f)+'\n\n'+price(b.cost)+'\n'+b.time+' seconds'+(missing.length?'\nRequires '+missing.join(', '):'')+(!workers().length?'\nSelect a worker.':''),{kind:'building',def:b}));}};
 const resourceOrder=b=>b.kind==='extractor'?D.resources.indexOf(b.resource):-1;
 for(const [name,kinds] of groups)section(name,shown.filter(b=>kinds.includes(b.kind)).sort((x,y)=>kinds.indexOf(x.kind)-kinds.indexOf(y.kind)||resourceOrder(x)-resourceOrder(y)));
 section('Other',shown.filter(b=>!placed.has(b.id)));
 for(const h of host.querySelectorAll('.build-heading'))if(!want.includes(h))h.remove();
 const current=[...host.children].filter(e=>want.includes(e));if(current.length!==want.length||current.some((e,i)=>e!==want[i]))for(const e of want)host.append(e);}

 if(['train','research'].includes(tab)){if(!e||e.kind!=='building'||e.owner!==0){$('actions').innerHTML='<div class="hint">Select one of your buildings to see its units and technologies. Each production branch has its own requirements.</div>';}else if(tab==='train'){const options=f.units.filter(u=>u.building===e.type&&(!game.campaign||!FractureCampaign.restriction(game,u,'unit')));for(const u of options){const miss=game.missing(0,u,e),disabled=e.progress<1||miss.length||!game.affordable(0,u.cost)||p.special<(u.special||0)||game.population(0)+u.pop>game.capacity(0);button(u.name,price(u.cost)+(u.special?' \u00B7 '+u.special+' '+f.counter:''),ev=>batch(ev,()=>game.queue(e.id,u.id)),disabled,`${u.name}\n${FractureHelp.unit(u)}\n\nHP ${u.hp} \u00B7 damage ${u.damage} \u00B7 range ${u.range}\n${u.pop} population \u00B7 ${u.time}s\n${price(u.cost)}${miss.length?'\nRequires '+miss.join(', '):''}`+(game.population(0)+u.pop>game.capacity(0)?'\nBuild more population housing.':'')+'\nShift-click queues five.',{kind:'unit',def:u});}if(!options.length)$('actions').innerHTML='<div class="hint">This building does not train units. Open TECH to view available research.</div>';}

 else{for(const r of f.research.filter(r=>r.building===e.type)){const done=p.tech.includes(r.id),queued=game.entities.some(b=>b.owner===0&&b.queue?.some(q=>q.type===r.id)),miss=game.missing(0,r);button(r.name,done?'COMPLETED':queued?'RESEARCHING':price(r.cost),()=>execute(game.queue(e.id,r.id,'research')),done||queued||miss.length||!game.affordable(0,r.cost)||e.progress<1,`${r.name}\n${r.kind==='weapons'?'+12% damage per level':r.kind==='armor'?'+2 armor per level':r.kind==='logistics'?'+15% gathering rate for all workers':r.kind==='housing'?'Each house supports 16 population instead of 12':r.kind==='fortify'?'+20% range for this defensive building type':r.kind==='trade'?'+25% trade credits from every sale at the market or dock':r.kind==='vision'?'+2 sight for all your units and buildings':r.kind==='economy'?'+30% gathering rate':r.kind==='training'?'+20% training speed in this building':r.kind==='range'?'+15% range for units from this building':r.kind==='endurance'?'+15.75 seconds flight endurance after refueling':r.kind==='healing'?'+4 healing per second':r.kind==='doctrine'?'Trains here once researched: '+(Object.values(FD.units).filter(u=>u.requires.includes(r.id)).map(u=>u.name).join(', ')||'the next doctrine'):'Unlocks advanced branch units'}\n${r.time}s \u00B7 ${price(r.cost)}${miss.length?'\nRequires '+miss.join(', '):''}`);}

 for(const x of f.extensions.filter(x=>x.building===e.type)){const miss=game.missing(0,x,e),pending=e.queue.some(q=>q.kind==='extension');
  // An upgrade converts the collector in place: no extension bay, no land beside it.
  if(x.upgradeTo){const to=FD.buildings[x.upgradeTo];button(x.name,price(x.cost),()=>execute(game.queue(e.id,x.id,'extension')),pending||miss.length>0||!game.affordable(0,x.cost)||e.progress<1,`${x.name}\nConverts this collector into ${to?.name||'a deep mine'} where it stands: no extra land needed. A deep mine holds up to ${game.constructor.MINE_WORKERS||6} miners and keeps producing after the deposit runs dry.\n${x.time}s · ${price(x.cost)}${miss.length?'\nRequires '+miss.join(', '):''}`,{kind:'extension',def:x});continue;}
  button(x.name,e.extension===x.name?'ATTACHED':price(x.cost),()=>execute(game.queue(e.id,x.id,'extension')),!!e.extension||pending||miss.length||!game.extensionFits(e)||!game.affordable(0,x.cost)||e.progress<1,`${x.name}\nPhysical extension. One per building. Needs clear land to the east.\nUnlocks: ${f.units.filter(u=>u.building===e.type&&u.extension===x.name).map(u=>u.name).join(', ')}${miss.length?'\nRequires '+miss.join(', '):''}`,{kind:'extension',def:x});}if(!$('actions').children.length)$('actions').innerHTML='<div class="hint">No research in this building. Select a laboratory, academy or production building with an extension slot.</div>';}}

 if(d?.kind==='neutral'){button('Recruit volunteer','120 Ore · 30 Aetherite',()=>execute(game.recruitNeutral(e.id)),(e.recruits?.[0]||0)>=2,'Bring a unit within six tiles. Recruit up to two local volunteers per settlement; normal population limits apply.');$('selection').lastElementChild.lastElementChild.textContent='Neutral refuge · '+(2-(e.recruits?.[0]||0))+' volunteers available. Bring a unit nearby to recruit.';}
 if(e?.owner===0&&d?.transport){$('selection').lastElementChild.lastElementChild.textContent='Passengers '+game.transportLoad(e).length+' / '+d.transport+' \u00B7 U to unload'+(d.air?' | Endurance '+Math.ceil(e.flight||0)+' / '+Math.ceil(game.flightEndurance(e))+'s'+(e.returning?' - returning':''):'');}
 if(e?.owner===0&&d?.kind==='deepMine'){
  const miners=()=>game.entities.filter(u=>u.hp>0&&u.owner===e.owner&&u.kind==='unit'&&game.def(u).worker&&u.order?.kind==='extract'&&u.order.target===e.id);
  const assigned=miners();
  button('Select all miners',assigned.length+' assigned',()=>choose(miners().map(u=>u.id)),!assigned.length,'Select assigned workers, including underground miners, without interrupting their work. Give a new order to reassign them.');
  for(const u of assigned)button(game.def(u).name+' #'+u.id,u.insideMine?'Underground':u.carry>0?'Delivering resources':'Approaching mine',()=>{if(miners().some(w=>w.id===u.id))choose([u.id]);},false,'Select this miner without stopping extraction. Move or Stop brings them out of the mine.');
 }
 if(e?.owner===0&&d?.kind==='deepMine'){$('selection').lastElementChild.lastElementChild.textContent+=' | Loading area: '+Math.floor(e.stockpile||0)+' / 144 · '+game.entities.filter(u=>u.order?.kind==='extract'&&u.order.target===e.id).length+' workers assigned';}if(e?.owner===0&&d?.kind==='deepMine')button('Assign workers','RIGHT-CLICK',()=>{const idle=game.entities.filter(u=>u.owner===0&&u.kind==='unit'&&game.def(u).worker&&!u.order).slice(0,game.constructor.MINE_WORKERS||6);game.order(idle.map(u=>u.id),{kind:'extract',target:e.id});toast(idle.length?'Assigned '+idle.length+' idle workers.':'Select workers and right-click this mine.');},false,'Workers enter the mine, bring six resources to the loading area, and haul them to a collection building. Each worker independently mines and delivers a load; every additional worker increases output.');
 if(e?.owner===0&&['market','dock'].includes(d?.kind))marketBoard(p,names);
 // Destructive actions live behind a separate disclosure, only in Orders.
 let management=$('selectionManagement');
 if(tab==='orders'&&list.some(v=>v.owner===0&&['unit','building'].includes(v.kind))){
  if(!management){management=document.createElement('details');management.id='selectionManagement';management.innerHTML='<summary>Manage selection</summary><p>Removing completed units or buildings is permanent.</p>';$('actions').appendChild(management);}
  const selectionKey=selection.join(',');if(management.dataset.selection!==selectionKey){management.open=false;management.dataset.selection=selectionKey;}
  const remove=button('Delete / demolish','DELETE',()=>{execute(game.demolish(selected().map(v=>v.id),0));choose([]);},false,'Remove selected owned units or buildings. Completed items are not refunded. Unfinished construction and queued work return their unused cost. No kills, Captives or Biomass are awarded.');remove.classList.add('destructive-action');management.appendChild(remove);$('actions').appendChild(management);
 }else management?.remove();
 if(e?.queue&&e.owner===0)for(const [qi,q] of e.queue.entries()){const def=(q.kind==='unit'?D.units:q.kind==='research'?D.research:D.extensions)[q.type];$('queue').insertAdjacentHTML('beforeend',`<div class="queue-item"><i style="width:${100*(1-q.remaining/q.total)}%"></i><span>${def.name} \u00B7 ${Math.ceil(q.remaining)}s</span><button data-cancel-queue="${qi}" data-tip="Cancel this queued item and refund its unused production cost. Already completed work is not refunded." aria-label="Cancel queued production">\u00D7</button></div>`);}document.querySelectorAll('[data-cancel-queue]').forEach(b=>b.onclick=()=>{game.cancelQueue(e.id,Number(b.dataset.cancelQueue));uiAt=0;});if(e?.kind==='building'&&e.owner===0&&e.progress<1)button(e.pendingSite?'Cancel planned building':'Cancel foundation',e.pendingSite?'Full refund':'75% refund',()=>{game.cancelConstruction(e.id);choose([]);},false,e.pendingSite?'Cancel this planned building and return its full reserved cost.':'Remove this unfinished foundation and refund 75% of its cost.');$('actions').querySelectorAll('button.action,.market-board').forEach(b=>{if(!actionUsed.has(b))b.remove();});if(game.options.spectate){$('actions').replaceChildren();$('queue').replaceChildren();}drawMini();cursor();

}

function setupPreview(){const f=D.factions[$('faction').value];$('universe').textContent=f.universe;$('factionName').textContent=f.name;$('factionDescription').textContent=f.description;const c=$('factionArt').getContext('2d');c.clearRect(0,0,230,180);c.imageSmoothingEnabled=false;c.drawImage(art.building(f.buildings[0],f),0,-20,230,210);}

for(const f of Object.values(D.factions)){for(const id of ['faction','opponent']){const o=document.createElement('option');o.value=f.id;o.textContent = f.name + ' \u2014 ' + f.universe;$(id).appendChild(o);}}$('opponent').value='reptilians';$('faction').onchange=setupPreview;setupPreview();$('randomFaction').onclick=()=>{const ids=Object.keys(D.factions);$('faction').value=ids[Math.floor(Math.random()*ids.length)];setupPreview();};


 
/* Civilization selectors for additional AI players */
const extraOpponents = document.createElement('div');
extraOpponents.id = 'extraOpponents';

$('opponent').closest('label').after(extraOpponents);

for (let i = 2; i <= 3; i++) {
  const label = document.createElement('label');
  label.textContent = 'AI OPPONENT ' + i + ' CIVILIZATION';

  const select = document.createElement('select');
  select.id = 'opponent' + i;

  for (const faction of Object.values(D.factions)) {
    select.add(new Option(
      faction.name + ' — ' + faction.universe,
      faction.id
    ));
  }

  select.value = i === 2 ? 'machines' : 'symbiotes';
  label.appendChild(select);
  extraOpponents.appendChild(label);
}

function updateOpponentSelectors() {
  if(window.FractureRoster)return;
  const teams = $('players').value === 'team';
  const total = teams ? 4 : Number($('players').value);

  extraOpponents.hidden = total <= 2;
  $('opponent').closest('label').firstChild.textContent =
    teams ? 'ENEMY AI 1' : 'OPPONENT';

  for (let i = 2; i <= 3; i++) {
    const label = $('opponent' + i).parentElement;
    label.hidden = i >= total;
    label.firstChild.textContent = teams
      ? (i === 2 ? 'ALLIED AI' : 'ENEMY AI 2')
      : 'AI OPPONENT ' + i;
  }
}

$('players').addEventListener('change', updateOpponentSelectors);
updateOpponentSelectors();

 
 function activate(g,preparedTerrain=null){pendingView=null;lastReadyView=null;terrain.dispose?.();game=g;playing=true;window.FractureAudio?.update(game);selection=[];mode=null;buildType=null;groups=game.controlGroups||{};resultShown=false;terrain=preparedTerrain||art.terrain(game);zoom=1.2;center(game.starts[0]);$('setup').hidden=true;for(const id of ['hud','command','status','battlefieldOverview'])$(id).hidden=false;choose(game.entities.filter(e=>e.owner===0&&e.kind==='unit'&&D.units[e.type].worker).map(e=>e.id));toast(game.campaign?'Mission ready. Your objectives are at the upper left.':game.options.startingResources===false?'Five workers ready. Scout for resource clusters and secure a deposit.':'Five workers ready. Build an Ore collector on a nearby Ore deposit, then right-click it to gather.');uiAt=0;window.dispatchEvent(new Event('fracture-ready'));}

async function launchMatch(create){if(loading)return;loading=true;$('loading').hidden=false;$('loadingProgress').value=0;$('loadingText').textContent='Preparing the battlefield';const report=(value,text)=>{$('loadingProgress').value=value;$('loadingText').textContent=text;};

 try{await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));const g=create();report(.15,'Drawing terrain');const prepared=await FractureStartup.prepare(art,g,report);activate(g,prepared);updateUI();render();report(1,'Ready');}

 catch(error){toast('Could not prepare this match: '+error.message);console.error(error);}

 finally{loading=false;lastFrame=performance.now();$('loading').hidden=true;}

}

const rememberedEnvironments={Kareth:'varied',Elyndra:'aetherland',Morvane:'hell'};
// Each world lists its own map types first, above the shared layouts. A world-specific choice that does
// not belong to the newly chosen world falls back to Natural.
function refreshLayouts(theme){const select=$('layout'),current=select.value;select.querySelector('optgroup[data-world]')?.remove();const group=document.createElement('optgroup');group.label=theme+' map types';group.dataset.world=theme;for(const l of FractureMapLayouts.forWorld(theme))group.append(new Option(l.name+' · '+l.hint,l.id));select.prepend(group);select.value=[...select.options].some(o=>o.value===current)?current:'natural';}
refreshLayouts($('theme').value);
$('theme').onchange=()=>{const theme=$('theme').value;$('environment').replaceChildren(...FractureEnvironments.choices(theme).map(e=>new Option(e.name,e.id)));$('environment').value=rememberedEnvironments[theme];refreshLayouts(theme);};
$('environment').onchange=()=>{rememberedEnvironments[$('theme').value]=$('environment').value;};
// The strategist is opt-in and online. The browser field is cleared immediately
// after it reaches the local server, and is intentionally never part of match data.
if(![...$('difficulty').options].some(option=>option.value==='openrouter'))$('difficulty').add(new Option('OpenRouter Strategist · online','openrouter'));
const routerKeyLabel=document.createElement('label'),routerKey=document.createElement('input');
routerKeyLabel.textContent='OPENROUTER KEY · SESSION ONLY';routerKey.id='openrouterKey';routerKey.type='password';routerKey.autocomplete='off';routerKey.placeholder='Paste key for online strategist';routerKeyLabel.append(routerKey);$('startingResources').parentElement.parentElement.insertBefore(routerKeyLabel,$('startingResources').parentElement.nextSibling);
$('start').onclick=async()=>{const roster=window.FractureRoster?.read();if(roster&&new Set(roster.teams).size<2){toast('Choose at least two different teams.');return;}if(roster?roster.difficulties.some((d,i)=>(i>0||$('spectate').checked)&&d==='openrouter'):$('difficulty').value==='openrouter'){
 const key=$('openrouterKey').value.trim();
 if(!key){toast('Paste an OpenRouter key to use the online strategist.');return;}
 try{const response=await fetch('/api/openrouter/key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})});if(!response.ok)throw Error('key rejected');$('openrouterKey').value='';}
 catch{toast('The local server could not accept that OpenRouter key.');return;}
 }
 const ids=Object.keys(D.factions),n=$('players').value==='team'?4:Number($('players').value),fs=[$('faction').value,$('opponent').value];
for (let i = 2; i < n; i++) {
  fs.push($('opponent' + i).value);
}
launchMatch(()=>new Game({factions:fs,size:Number($('size').value),theme:$('theme').value,environment:$('environment').value,layout:$('layout').value,resourceAmount:Number($('resourceAmount').value),resourcePlacement:$('resourcePlacement').value,startingResources:$('startingResources').checked,neutralSettlements:$('neutralSettlements').checked,seed:$('seed').value.trim()?Number($('seed').value):window.FractureSkirmishRandom.seed(),difficulty:$('difficulty').value,teams:roster?.teams||($('players').value==='team'?[0,1,0,1]:fs.map((_,i)=>i)),difficulties:roster?.difficulties,spectate:$('spectate').checked}));};

function save(){if(game.campaign)return window.FractureCampaignUI?.save();try{localStorage.setItem('the-fracture-save-v1',game.serialize());toast('Match saved on this computer.');}catch(e){toast('Local save failed. Use Export Save File instead.');}}

// Older saves may name a retired opponent tier; they now play at the strongest offered level.
function playableSave(g){const cap=window.FractureAI?.playable;if(cap){g.options.difficulty=cap(g.options.difficulty);for(const p of g.players)if(p.aiDifficulty)p.aiDifficulty=cap(p.aiDifficulty);}return g;}
function load(){if(playing&&game.campaign)return window.FractureCampaignUI?.load();try{const text=localStorage.getItem('the-fracture-save-v1');if(!text){toast('No saved match yet.');return;}launchMatch(()=>playableSave(Game.restore(text)));}catch(e){toast('Could not load this save: '+e.message);}}

$('load').onclick=load;$('save').onclick=save;$('export').onclick=()=>{if(game.campaign)return window.FractureCampaignUI?.export();const url=URL.createObjectURL(new Blob([game.serialize()],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='The-Fracture-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};$('import').onchange=async e=>{try{const file=e.target.files[0];if(file){const text=await file.text();$('pauseMenu').close();await launchMatch(()=>playableSave(Game.restore(text)));}}catch(err){toast('Invalid save: '+err.message);}};

function showMatchReport(){
 const ended=game.winner!==null,defeated=game.players[0].defeatedAt!=null;
 if(ended||defeated){game.options.spectate=true;selection=[];mode=null;buildType=null;resultShown=ended?'final':'defeat';}
 game.paused=true;$('resultTitle').textContent=ended?(game.winner===-1?'Draw':game.winner===game.players[0].team&&!defeated?'Victory':'Team '+(game.winner+1)+' wins'):defeated?(game.players[0].surrendered?'You resigned':'Defeat'):'Match summary';
 $('resultStats').innerHTML=FractureScoreUI.report(game);$('watchMatch').textContent=ended?'VIEW BATTLEFIELD':game.options.spectate?'CONTINUE WATCHING':'RETURN TO MATCH';if(!$('result').open)$('result').showModal();$('resultTitle').setAttribute('tabindex','-1');$('resultTitle').focus({preventScroll:true});$('result').scrollTop=0;uiAt=0;
}
function openMenu(){if(!playing)return;game.paused=true;$('pauseMenu').showModal();}function resume(){game.paused=false;$('pauseMenu').close();}function setup(){if(window.FractureCampaignUI)document.getElementById('campaignObjectives').hidden=true;playing=false;game.paused=true;window.FractureAudio?.update(game);$('setup').hidden=false;for(const id of ['hud','command','status','battlefieldOverview'])$(id).hidden=true;$('pauseMenu').close();$('result').close();}

$('menuButton').onclick=openMenu;$('resume').onclick=resume;$('quit').onclick=()=>{if(game.campaign){setup();return;}$('pauseMenu').close();if(!game.options.spectate)game.resign(0);game.paused=false;game.tick(.01);showMatchReport();};$('matchReport').onclick=()=>{$('pauseMenu').close();showMatchReport();};$('result').addEventListener('cancel',()=>{game.paused=false;});$('watchMatch').onclick=()=>{$('result').close();game.paused=false;uiAt=0;};$('another').onclick=setup;$('pause').onclick=()=>{game.paused=!game.paused;uiAt=0;};$('idleWorkers').onclick=e=>selectIdle(e.shiftKey);$('pauseMenu').addEventListener('cancel',()=>game.paused=false);

function manual(){manualWasPaused=game.paused;game.paused=true;$('help').showModal();}$('helpButton').onclick=manual;$('manual').onclick=manual;$('closeHelp').onclick=()=>$('help').close();$('help').addEventListener('close',()=>{game.paused=manualWasPaused;});

 document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));

world.oncontextmenu=e=>e.preventDefault();world.addEventListener('pointerdown',e=>{if(!playing||loading||game.paused||e.clientX>viewport().w)return;mouse={x:e.clientX,y:e.clientY};world.setPointerCapture(e.pointerId);if(e.button===1){middle={x:e.clientX,y:e.clientY,cam:{...cam}};return;}if(e.button===2){if(buildType||mode){buildType=null;fortificationDrag=null;mode=null;return;}rightDrag={x:e.clientX,y:e.clientY};return;}if(e.button!==0)return;const w=unproject(e.clientX,e.clientY);if(buildType&&['wall','trap'].includes(D.buildings[buildType].kind)){fortificationDrag={...game.snapWallPoint(buildType,0,w),type:buildType};return;}if(buildType){w.x=Math.round(w.x*4)/4;w.y=Math.round(w.y*4)/4;const r=game.build(buildType,0,w.x,w.y,workers().map(u=>u.id));execute(r);if(r.ok&&r.pending)toast('Workers will check the site on arrival. Blocked sites receive a full refund.');if(r.ok&&!e.shiftKey)buildType=null;return;}if(mode){if(mode==='unload')toast('Landing elevation '+game.height(w.x,w.y)+'. Passengers remain on this level.');game.order(ownUnits().map(u=>u.id),{kind:mode,...w,formation});mode=null;return;}drag={x:e.clientX,y:e.clientY,shift:e.shiftKey||e.ctrlKey};});

world.addEventListener('pointermove',e=>{mouse={x:e.clientX,y:e.clientY};if(middle){cam.x=middle.cam.x-(e.clientX-middle.x)/zoom;cam.y=middle.cam.y-(e.clientY-middle.y)/zoom;}if(drag){const box=$('dragbox');box.hidden=false;box.style.left=Math.min(drag.x,mouse.x)+'px';box.style.top=Math.min(drag.y,mouse.y)+'px';box.style.width=Math.abs(mouse.x-drag.x)+'px';box.style.height=Math.abs(mouse.y-drag.y)+'px';}hover=pick(mouse.x,mouse.y);cursor();});

world.addEventListener('pointerup',e=>{if(!playing)return;if(game.options.spectate&&e.button===2){rightDrag=null;return;}if(e.button===1){middle=null;return;}if(e.button===0&&fortificationDrag){const start=fortificationDrag,end=unproject(e.clientX,e.clientY);fortificationDrag=null;const result=game.buildFortification(start.type,0,start,end,workers().map(u=>u.id));execute(result);if(result.placed)toast('Placed '+result.placed+' defenses'+(result.reason?'. Stopped: '+result.reason:''));if(result.ok&&!e.shiftKey)buildType=null;uiAt=0;return;}if(e.button===2&&rightDrag){const w=unproject(rightDrag.x,rightDrag.y),dest=unproject(e.clientX,e.clientY),facing=dist(rightDrag,{x:e.clientX,y:e.clientY})>14,hit=pick(rightDrag.x,rightDrag.y),ids=ownUnits().map(u=>u.id);if(ids.length){if(facing)game.order(ids,{kind:'move',...w,face:Math.atan2(dest.y-w.y,dest.x-w.x),formation});else if(hit?.owner===0&&hit.kind==='building'&&workers().length&&(hit.progress<1||hit.hp<hit.maxHp))game.order(workers().map(u=>u.id),{kind:hit.progress<1?'build':'repair',target:hit.id});else if(hit?.owner===0&&game.def(hit)?.transport)execute(game.board(ids,hit.id,0));else if(hit?.kind==='building'&&hit.owner===0&&game.def(hit).kind==='deepMine'&&hit.progress>=1)game.order(workers().map(u=>u.id),{kind:'extract',target:hit.id});else if(hit?.kind==='building'&&['market','dock','neutral'].includes(game.def(hit).kind)&&ownUnits().some(u=>['merchant','navalMerchant'].includes(game.def(u).role))&&!game.hostile(0,hit.owner))game.order(ids,{kind:'trade',target:hit.id});else if(window.FractureCampaignUI?.commandSite(hit,ids)){}else if(hit?.kind==='resource'&&workers().length)gatherOrder(hit);else if(hit?.kind==='building'&&hit.owner===0&&game.def(hit).kind==='extractor'&&hit.progress>=1&&workers().length){const r=D.resources.indexOf(game.def(hit).resource),nodes=game.entities.filter(n=>n.kind==='resource'&&n.resource===r&&n.amount>0&&isVisible(n)&&dist(n,hit)<6&&game.collectorOn(n,0)).sort((a,b)=>dist(a,hit)-dist(b,hit)),node=nodes.find(n=>game.nodeLoad({},n)<game.constructor.NODE_WORKERS)||nodes[0];if(node)gatherOrder(node);else toast('This deposit is spent. Upgrade the collector into a deep mine to keep mining.');}else if(hit?.owner!==undefined&&game.hostile(0,hit.owner))game.order(ids,{kind:'attack',target:hit.id});else game.order(ids,{kind:'move',...w,formation});}else{for(const b of selected().filter(b=>b.kind==='building'&&b.owner===0))b.rally={...w};}rightDrag=null;uiAt=0;return;}

 if(e.button===0&&drag){$('dragbox').hidden=true;let ids=[];if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){ids=game.entities.filter(u=>{if(u.kind!=='unit'||u.owner!==0||!isVisible(u))return false;const p=point(u.x,u.y);return p.x>=Math.min(drag.x,e.clientX)&&p.x<=Math.max(drag.x,e.clientX)&&p.y-12>=Math.min(drag.y,e.clientY)&&p.y-12<=Math.max(drag.y,e.clientY);}).map(u=>u.id);}else{const hit=pick(e.clientX,e.clientY);if(hit)ids=[hit.id];}choose(drag.shift?[...new Set([...selection,...ids])]:ids);drag=null;}});

world.addEventListener('dblclick',e=>{const hit=pick(e.clientX,e.clientY);if(hit?.kind==='unit'&&hit.owner===0)choose(game.entities.filter(u=>u.kind==='unit'&&u.type===hit.type&&u.owner===0&&isVisible(u)).map(u=>u.id));});world.addEventListener('wheel',e=>{if(!playing||loading)return;e.preventDefault();if(pendingView)zoom=pendingView.zoom;zoom=Math.max(.65,Math.min(2,zoom*(e.deltaY>0?.9:1.1)));if(pendingView)pendingView.zoom=zoom;},{passive:false});world.addEventListener('pointerleave',()=>{if(!drag&&!rightDrag&&!middle)mouse={x:-1,y:-1};});

mini.addEventListener('pointerdown',e=>{if(!playing)return;const r=mini.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*270-135,py=(e.clientY-r.top)/r.height*190,k=135/game.n,j=95/game.n,x=(px/k+py/j)/2,y=(py/j-px/k)/2;if(x>=0&&y>=0&&x<=game.n&&y<=game.n)center({x,y});});

window.addEventListener('keydown',e=>{if(!playing||loading||document.querySelector('#result[open],#campaignMenu[open],#campaignBriefing[open],#campaignResult[open],#cinematic[open]')||document.activeElement?.matches('input,select'))return;const k=e.key.toLowerCase();if(k==='.'||k==='>'){selectIdle(e.shiftKey);e.preventDefault();return;}if(['f5','f9',' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(k==='f5'){save();return;}if(k==='f9'){load();return;}if(k==='escape'){if(buildType||mode){buildType=null;mode=null;}else if(!$('help').open&&!$('pauseMenu').open&&!$('result').open)openMenu();return;}if($('pauseMenu').open||$('help').open)return;keys.add(k);if(e.repeat)return;

 const digit=/^Digit([1-9])$/.exec(e.code)?.[1]||(/^[1-9]$/.test(k)?k:null);if(digit){const k=digit;e.preventDefault();if(e.ctrlKey){groups[k]=selection.filter(id=>game.entity(id)?.owner===0);game.controlGroups=groups;}else if(groups[k]){const saved=groups[k].filter(id=>game.entity(id));choose(e.shiftKey?[...new Set([...selection,...saved])]:saved);if(!e.shiftKey&&lastGroup===k&&performance.now()-lastGroupTime<700&&selected()[0])center(selected()[0]);lastGroup=e.shiftKey?null:k;lastGroupTime=performance.now();}return;}

 if(k===' '){const targets=selected().filter(e=>e.owner===0||isVisible(e));if(targets.length)center({x:targets.reduce((n,e)=>n+e.x,0)/targets.length,y:targets.reduce((n,e)=>n+e.y,0)/targets.length});return;}

 if(game.options.spectate)return;
 if(k==='u'){mode='unload';return;}if(k==='delete'){e.preventDefault();execute(game.demolish(selected().map(u=>u.id),0));choose([]);return;}if(k==='a'){mode='attackMove';}if(k==='m')mode='move';if(k==='p')mode='patrol';if(k==='h'||k==='s')game.order(ownUnits().map(u=>u.id),{kind:k==='h'?'hold':'stop'});if(k==='q')game.ability(ownUnits().map(u=>u.id));if(k==='pause')game.paused=!game.paused;uiAt=0;});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();mouse={x:-1,y:-1};});

// Shared explanations work in setup, the command panel and modal menus, including disabled controls.

for(const [id,tip] of Object.entries(FractureHelp.buttons)){const b=$(id);if(b){b.dataset.tip=tip;b.setAttribute('aria-description',tip);if(!b.textContent.trim()||['pause','randomFaction','closeHelp'].includes(id))b.setAttribute('aria-label',tip.split('.')[0]);}}

document.querySelectorAll('[data-tab]').forEach(b=>{b.dataset.tip=FractureHelp.tabs[b.dataset.tab];b.setAttribute('aria-description',b.dataset.tip);});

const inputHelp={faction:'Your civilization determines your buildings, army and technology branches.',opponent:'Choose the first opposing civilization.',difficulty:'Sandbox through Hard: five increasingly demanding opponents. Sandbox is a calm practice opponent. Higher difficulties plan faster, build larger economies, research sooner, reinforce more often and use flanks, target priorities and ranged spacing. Hard is the strongest setting. All levels use the same gathering, carrying, construction, training and research rates as the player. Stronger opponents manage more workers, keep production busy and make better tactical decisions. Everyone pays full costs, consumes deposits and scouts through private fog.',theme:'Choose Kareth, Elyndra or Morvane. Each world has its own environment choices.',environment:'Elyndra offers Aetherland (plum water, chestnut soil and pines), Osland (ochre water and emerald earth), Starfall (turquoise water, lavender ground and silver-blue forests), and Duskbloom (indigo ground, glowing teal water and giant luminous mushrooms). Kareth offers temperate countryside, desert, arctic snow, Jungle (humid green floor, tea-brown rivers and vine-hung canopy trees), or varied climates. Morvane offers red Hell with stalagmites, a gray Moon with rock pillars, Dreadhollow with blood-dark water, ash-gray earth and haunted leafless forests, or Rotmire, a plague bog of bile-green water, jaundiced moss and bruise-violet mud under gallows trees hung with silk cocoons. These decorative obstacles follow tree rules and are cleared when you build on them. Environment does not change resources, water navigation or unit bonuses.',layout:'Natural: broad flat countryside, lakes and occasional flat plateaus with marked ramps. Mountain Passes: broad valleys linked by narrow cliff crossings. Steppes: different plateau heights connected by ramps. Labyrinth: winding corridors, chambers and dead ends. Mediterranean: warm shores around an inland sea. Continental: large landmasses across navigable sea. Coastal: mainland along a winding shoreline. Small and Large Islands require naval or air transport for distant land. Each world also has three map types of its own. Kareth: Highland Lochs (long lakes crossed by fords), Canyonlands (winding canyons below mesas reached by ramps), Fjords (sea inlets cutting into the highlands). Elyndra: Wildwood (dense forest crossed by clear trails), Ley Terraces (stepped hills climbed by ramps), Starfall Lakes (crater lakes behind rims with breaches). Morvane: Brimstone Rifts (chasms crossed only at bridges), Crater Field (walled craters entered through breaches), Spire Wastes (stone spire fields and broken ash ridges).',size:'Tiny: 100 \u00D7 100. Small: 200 \u00D7 200. Medium: 300 \u00D7 300. Large: 400 \u00D7 400. Huge: 500 \u00D7 500. Massive: 600 \u00D7 600. Colossal: 700 \u00D7 700. Larger battlefields take longer to scout and cross.',players:'Choose a duel, a free-for-all, or two teams of two.',resourceAmount:'Choose how many resource clusters appear across the map. Scarce has about half the standard districts; Rich has twice as many; Abundant has four times as many. Starting deposits are controlled separately.',resourcePlacement:'Random clusters can favor any part of the map. Balanced territories plan comparable expansion deposits around each player. Contested frontiers favor areas between neighboring players. All resources stay clustered by type.',startingResources:'Place the usual opening deposits beside every headquarters. Turn this off to scout for all resources.',seed:'Enter a number to recreate the same map layout. Leave blank for a random map.',neutralSettlements:'Add a few neutral refuges with limited paid recruitment. No new civilizations are introduced.',spectate:'Let the AI control every civilization and reveal the battlefield so you can observe.',import:'Load an exported JSON save file. This replaces the current match.',minimap:'Click a location to move the battlefield camera there.'};

for(const [id,tip] of Object.entries(inputHelp)){const e=$(id);if(e){e.dataset.tip=tip;e.setAttribute('aria-description',tip);if(id==='import')e.parentElement.dataset.tip=tip;}}

function showTip(b,x,y){const tip=$('tooltip');if(!b?.dataset.tip){tip.hidden=true;return;}const parent=b.closest('dialog[open]')||document.body;if(tip.parentElement!==parent)parent.appendChild(tip);tip.textContent=b.dataset.tip;tip.hidden=false;tip.style.whiteSpace='pre-line';const width=tip.offsetWidth,height=tip.offsetHeight;tip.style.left=Math.max(8,Math.min(innerWidth-width-8,x>innerWidth/2?x-width-14:x+14))+'px';tip.style.top=Math.max(8,Math.min(innerHeight-height-8,y+18))+'px';}

document.addEventListener('pointermove',e=>showTip(e.target.closest('[data-tip]'),e.clientX,e.clientY));

document.addEventListener('focusin',e=>{const b=e.target.closest('[data-tip]');if(b){const r=b.getBoundingClientRect();showTip(b,r.left,r.bottom);}});

document.addEventListener('focusout',()=>$('tooltip').hidden=true);document.addEventListener('pointerdown',()=>$('tooltip').hidden=true);document.addEventListener('keydown',e=>{if(e.key==='Escape')$('tooltip').hidden=true;});document.documentElement.addEventListener('pointerleave',()=>$('tooltip').hidden=true);



function frame(now){const dt=Math.max(0,Math.min(.1,(now-lastFrame)/1000));lastFrame=now;fps=fps*.95+(1/Math.max(.001,dt))*.05;if(playing&&!loading){if(pendingView){cam={...pendingView.cam};zoom=pendingView.zoom;}game.tick(dt);window.FractureAudio?.update(game);window.FractureCampaignUI?.update(game,now);const v=viewport(),speed=420*dt/zoom;if(keys.has('arrowleft')||mouse.x>=0&&mouse.x<10)cam.x-=speed;if(keys.has('arrowright')||mouse.x>v.w-10&&mouse.x<v.w)cam.x+=speed;if(keys.has('arrowup')||mouse.y>=48&&mouse.y<58)cam.y-=speed;if(keys.has('arrowdown')||mouse.y>v.h+38&&mouse.y<v.h+48)cam.y+=speed;if(now>uiAt){updateUI();uiAt=now+350;$('fps').textContent=Math.round(fps)+' FPS \u00B7 '+game.entities.filter(e=>e.kind==='unit').length+' UNITS';}if(!game.campaign){if(game.winner!==null&&resultShown!=='final')showMatchReport();else if(game.players[0].defeatedAt!=null&&!resultShown)showMatchReport();}}

 if(now>toastUntil)$('toast').hidden=true;if(!loading&&playing){render();window.FractureCampaignUI?.markers(ctx,point,game);}requestAnimationFrame(frame);}

window.fracture={get game(){return game;},get selection(){return selection;},get terrain(){return terrain;},activate,launchMatch,setup,center,toast,point,unproject,choose,art,get playing(){return playing;},get loading(){return loading;}};requestAnimationFrame(frame);

})();


