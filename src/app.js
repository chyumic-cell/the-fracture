'use strict';

(()=>{

const $=id=>document.getElementById(id),D=FD,{Game,dist,hash}=FractureSim,{Art,poly,ellipse,unitScale}=FractureArt,art=new Art(),world=$('world'),ctx=world.getContext('2d'),mini=$('minimap'),mc=mini.getContext('2d');

const attackCursor='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g stroke="#101719" stroke-width="3" stroke-linejoin="round"><path fill="#f3c490" d="M5 3 L12 6 L26 24 L23 27 L8 9 Z"/><path fill="#d98776" d="M27 3 L20 6 L6 24 L9 27 L24 9 Z"/></g><path d="M18 23 L25 17 M7 17 L14 23" stroke="#f3dfac" stroke-width="2"/></svg>')+'") 16 16, crosshair';

let actionUsed=new Set();

// Solid, saturated team colours that read at a glance (no pastels): blue, red, green, gold, purple, orange, teal, magenta,
// lime, brown, indigo, white, slate.
const colors=['#2f6fd6','#cc2f2a','#2c9c46','#dca514','#8c43bd','#e2691a','#139f9f','#c8358a','#7fb01c','#8f5a2a','#4a4fd0','#e6e6e6','#5a6168'],symbols=["<svg viewBox='0 0 24 24'><path d='M3 18l3-7 5-2 3 4-2 6z' fill='#8d9296'/><path d='M11 9l5-3 5 5-2 8h-7l2-6z' fill='#b4b8ba'/><path d='M6 11l5-2 3 4-8 1z' fill='#d3d6d6'/><path d='M16 6l5 5-6 1z' fill='#e2e4e3'/></svg>","<svg viewBox='0 0 24 24'><path d='M12 2C9 7 5 11 5 15a7 7 0 0014 0c0-4-4-8-7-13z' fill='#c47a1c'/><path d='M12 5c-2 4-5 7-5 10a5 5 0 005 5' fill='#e9a13b'/><ellipse cx='9.5' cy='14' rx='1.3' ry='2.4' fill='#fbd98f'/></svg>","<svg viewBox='0 0 24 24'><path d='M12 1l4 7-4 15-4-15z' fill='#3fa3d8'/><path d='M12 1l-4 7 4 15z' fill='#7fd0f2'/><path d='M5 9l3-1 3 12-5-6z' fill='#2c7fb6'/><path d='M19 9l-3-1-3 12 5-6z' fill='#5ab9e6'/></svg>","<svg viewBox='0 0 24 24'><path d='M12 2l5 8-5 12-5-12z' fill='#8e4fd1'/><path d='M12 2l-5 8 5 12z' fill='#c391f2'/><path d='M4 12l3-2 2 9z' fill='#6b35a8'/><path d='M20 12l-3-2-2 9z' fill='#a768e6'/></svg>"],hudIcons={"pop":"<svg viewBox='0 0 24 24'><circle cx='8' cy='7' r='3' fill='#cfc7b4'/><circle cx='16' cy='7' r='3' fill='#cfc7b4'/><path d='M2 20c0-5 3-8 6-8s6 3 6 8z' fill='#a9a290'/><path d='M10 20c0-5 3-8 6-8s6 3 6 8z' fill='#cfc7b4'/></svg>","credits":"<svg viewBox='0 0 24 24'><ellipse cx='12' cy='17' rx='8' ry='3' fill='#9c7a2c'/><rect x='4' y='13' width='16' height='4' fill='#b8923a'/><ellipse cx='12' cy='13' rx='8' ry='3' fill='#e0bd62'/><ellipse cx='10' cy='8.5' rx='6' ry='2.5' fill='#c9a24a'/><rect x='4' y='6' width='12' height='2.5' fill='#b08a36'/><ellipse cx='10' cy='6' rx='6' ry='2.5' fill='#f0d483'/></svg>"},names=['ORE','LASTRIAN OIL','AETHERITE','RIFT CRYSTALS'];

let loading=false,pendingView=null,lastReadyView=null;

let game=new Game({seed:48122,size:48,factions:['humans','reptilians']}),terrain=art.terrain(game),playing=false,selection=[],tab='orders',formation='line',mode=null,buildType=null,fortificationDrag=null,cam={x:0,y:0},zoom=1,mouse={x:-1,y:-1},drag=null,rightDrag=null,middle=null,keys=new Set(),groups={},lastGroup=null,lastGroupTime=0,lastFrame=performance.now(),uiAt=0,toastUntil=0,resultShown=false,hover=null,fps=60,manualWasPaused=false;

// The command buttons float over the battlefield, so the view spans the whole window width.
function viewport(){if(playing&&game.campaign?.scene)return{w:innerWidth,h:innerHeight+21,top:0};/* a scene fills the window until the interface is back; the centre stays where it was */return{w:innerWidth,h:innerHeight-(playing?75:0),top:playing?48:0};}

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

function isVisible(e){if(e.embarkedBy||e.insideMine||e.insideAcademy)return false;if(e.pendingSite)return e.owner===0||game.options.spectate;return game.options.spectate||(game.visible(0,e)&&game.detectable(0,e));}function isKnown(e){return game.options.spectate||game.known(0,e);}

let visibleStaticCache=null;
// Aircraft in flight are drawn high above their ground point: sorting them with the ground made bombers pass
// behind buildings in front of them. Flying aircraft come after everything on the ground.
function depthKey(e){return e.x+e.y+(e.kind==='unit'&&D.units[e.type]?.air&&e.action!=='land'&&!e.embarkedBy?1e6:0);}
function visibleDrawList(){
 const c=visibleStaticCache;if(!c||c.game!==game||c.source!==game.entities||c.count!==game.entities.length||c.vision!==game.visionRevision||c.nav!==game.navVersion||c.spectate!==game.options.spectate){
  const objects=game.entities.filter(e=>e.kind!=='unit'&&e.hp>0&&isVisible(e)),memory=game.options.spectate?[]:Object.values(game.players[0].knowledge).filter(e=>!isVisible(e));
  // A deposit under its own collector or deep mine is drawn by the building, not on top of it.
  const all=[...objects,...memory],covers=all.filter(e=>e.kind==='building'&&['extractor','deepMine'].includes(D.buildings[e.type]?.kind));
  const shown=covers.length?all.filter(e=>e.kind!=='resource'||!covers.some(b=>D.buildings[b.type].resource===D.resources[e.resource]&&Math.max(Math.abs(b.x-e.x),Math.abs(b.y-e.y))<1.05)):all;
  visibleStaticCache={game,source:game.entities,count:game.entities.length,vision:game.visionRevision,nav:game.navVersion,spectate:game.options.spectate,objects:shown};
 }
 const v=viewport(),left=cam.x-v.w/(2*zoom)-180/zoom,right=cam.x+v.w/(2*zoom)+180/zoom,top=cam.y-v.h/(2*zoom)-200/zoom,bottom=cam.y+v.h/(2*zoom)+200/zoom+192;
 return [...visibleStaticCache.objects,...game.entitiesByKind('unit').filter(e=>e.hp>0&&isVisible(e))].filter(e=>{const x=(e.x-e.y)*24,y=(e.x+e.y)*12;return x>=left&&x<=right&&y>=top&&y<=bottom;}).sort((a,b)=>depthKey(a)-depthKey(b));
}

function selected(){return selection.map(id=>game.entity(id)).filter(Boolean);}function ownUnits(){if(game.options.spectate)return [];return selected().filter(e=>e.kind==='unit'&&e.owner===0&&!e.embarkedBy);}function workers(){return ownUnits().filter(e=>D.units[e.type].worker||D.units[e.type].builder);}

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

function cursor(){if(!playing)return;let text='Move \u00B7 right-drag to set facing',type='default';const u=ownUnits();if(buildType){type='crosshair';text='Place '+D.buildings[buildType].name+' \u00B7 right-click to cancel';}else if(mode){type='crosshair';text=mode==='ability'?'Use ability ' + '\u00B7 click a target':typeof mode==='string'&&mode.startsWith('power:')?'Cast ' + '\u00B7 click an area you can see':mode==='attackMove'?'Attack-move \u00B7 left-click destination':mode==='patrol'?'Patrol \u00B7 left-click destination':mode==='clearMines'?'Clear mines: click an area to inspect':mode==='unload'?'Unload at ground elevation '+game.height(unproject(mouse.x,mouse.y).x,unproject(mouse.x,mouse.y).y)+' - click the ramp or plateau surface':'Choose destination';}else if(hover){const campaignHint=window.FractureCampaignUI?.siteHint(hover);if(campaignHint&&u.length){text=campaignHint;type=hover.campaignLocked?'not-allowed':'cell';}else if(hover.kind==='resource'){text=workers().length?(hover.amount>0&&!game.collectorOn(hover,0)?names[hover.resource]+': build '+game.collectorName(hover.resource)+' on this deposit first':'Gather '+names[hover.resource].toLowerCase()):names[hover.resource]+' deposit';type=workers().length?'cell':'pointer';}else if(hover.owner!==undefined&&game.hostile(0,hover.owner)&&u.length){text='Attack '+(hover.campaignName||game.def(hover).name);type=attackCursor;}else if(hover.kind==='building'&&hover.owner===0&&workers().length&&hover.progress<1){text='Construct '+game.def(hover).name;type='progress';}else if(hover.kind==='building'&&hover.owner===0&&workers().length&&hover.hp<hover.maxHp){text='Repair '+game.def(hover).name;type='progress';}else if(hover.kind==='building'&&hover.owner===0&&game.def(hover).resource==='oil'&&hover.progress>=1&&workers().length){text='Collect oil at this extraction well';type='cell';}else{type='pointer';text=hover.campaignName||game.def(hover)?.name||(hover.kind==='tree'?FractureEnvironments.name(game.options,hover):'Scenery');}}else if(u.length)type='crosshair';world.style.cursor=type;$('message').textContent=text;}



function gatherOrder(node){game.order(workers().map(u=>u.id),{kind:'gather',target:node.id});if(!game.collectorOn(node,0))toast('Build '+game.collectorName(node.resource)+' on this deposit first. Workers start mining once it is complete.');}

function pick(x,y){let best=null,score=Infinity;const collectors=game.entities.filter(b=>b.kind==='building'&&b.hp>0&&isVisible(b)&&['extractor','deepMine'].includes(game.def(b)?.kind));for(const e of game.entities){if(e.kind==='tree'||e.hp<=0||!isVisible(e)||e.kind==='resource'&&e.amount<=0)continue;if(e.kind==='resource'&&collectors.some(b=>Math.max(Math.abs(b.x-e.x),Math.abs(b.y-e.y))<1.05))continue;const p=point(e.x,e.y),d=game.def(e);

 // Match ground pools and tall crystalline deposits to their different visible silhouettes.

 const vs=e.kind==='unit'?unitScale(d,e):1,airOffset=e.kind==='unit'&&d.air&&e.action!=='land'?23:0,oil=e.kind==='resource'&&e.resource===1,h=e.kind==='building'?d.size*32:e.kind==='unit'?22*vs:oil?10:32,w=e.kind==='building'?d.size*36:e.kind==='resource'?27:13*vs;

 const cy=e.kind==='building'?p.y-h*zoom*.65:e.kind==='unit'?p.y-(10*vs+airOffset)*zoom:oil?p.y-3*zoom:p.y-13*zoom;

 // Clicks on small units missed when zoomed out (about 8 pixels either side): every target keeps a hit area of at
 // least 17 by 21 screen pixels.
 const dd=Math.hypot((x-p.x)/Math.max(w*zoom,e.kind==='building'?0:17),(y-cy)/Math.max(h*zoom,e.kind==='building'?0:21));if(dd<1.12){const priority=dd+(e.kind==='building'?.3:0);if(priority<score){score=priority;best=e;}}}return best;}



function drawGround(){const n=game.n,v=viewport();if(terrain.draw){terrain.draw(ctx,cam,zoom,v);return;}ctx.drawImage(terrain,(-n*24-48-cam.x)*zoom+v.w/2,(-40-cam.y)*zoom+v.h/2+v.top,terrain.width*zoom,terrain.height*zoom);}

// Deaths (16 December 2026). A body topples about its feet (three drawn stages, gravity-style: slow then fast),
// lands with a small bounce and a puff of dust, and lies as it fell. Over ten minutes it decomposes very gradually:
// the body darkens and loses its colour while bones show through, then bleached bones slowly fade and sink into
// a dark patch of ground. Machines, vehicles and ships tip over as wrecks, rust and char, and settle into the ground.
const corpseTints=new WeakMap();
function corpseTint(img,level){if(!level)return img;let list=corpseTints.get(img);if(!list){list=[];corpseTints.set(img,list);}if(list[level])return list[level];const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d'),k=level/8;x.filter='brightness('+(1-k*.55)+') saturate('+(1-k*.8)+') sepia('+(k*.55)+')';x.drawImage(img,0,0);return list[level]=c;}
// a uniform's team colour fading and browning as it rots
const corpseFadeCache=new Map(),corpsePrefetched=new Set();
function corpseFaded(hex,stage){const key=hex+stage;if(corpseFadeCache.has(key))return corpseFadeCache.get(key);const c=hex.slice(1,7).match(/../g).map(x=>parseInt(x,16)),t=[46,36,27],k=[.72,.88,.96,1,1][stage-1]??1,out='#'+c.map((v,i)=>Math.round(v+(t[i]-v)*k).toString(16).padStart(2,'0')).join('');corpseFadeCache.set(key,out);return out;}
// A plume of smoke rising from (x,y): soft puffs that swell, drift and thin out; strength 0-1 fades it away.
function smokePlume(ctx,x,y,vs,age,strength,rise=46){if(strength<=0)return;for(let i=0;i<7;i++){const ph=(age*.32+i/7)%1,a=(1-ph)*(.25+.3*(1-ph))*strength;ctx.globalAlpha=a;ctx.fillStyle=i%3===0?'#2a2725':i%3===1?'#3e3a37':'#55504b';ctx.beginPath();ctx.ellipse(x+Math.sin(i*1.9+age*.7)*3*vs+ph*12*vs,y-ph*rise*vs,(3+ph*9)*vs,(2.4+ph*6.5)*vs,0,0,Math.PI*2);ctx.fill();}}
// Top and bottom of the drawn remains (in the corpse's local drawing units), read once from the picture's pixels.
function corpseExtent(img,vs){if(!img?.getContext||!img.width)return null;let data;try{data=img.getContext('2d').getImageData(0,0,img.width,img.height).data;}catch(err){return null;}
 let top=-1,bottom=-1;for(let y=0;y<img.height&&top<0;y++)for(let x=0;x<img.width;x++)if(data[(y*img.width+x)*4+3]>40){top=y;break;}
 for(let y=img.height-1;y>=0&&bottom<0;y--)for(let x=0;x<img.width;x++)if(data[(y*img.width+x)*4+3]>40){bottom=y;break;}
 if(top<0)return null;const k=89.6*vs/img.height;return{top:-69.6*vs+top*k,bottom:-69.6*vs+(bottom+1)*k};}
function corpseWreck(d){/* one rule for the mesh and the corpse effects */return FractureSpriteMesh.prototype.fallKind.call({unit:d})==='wreck';}
const lookOf=(e,d)=>e.campaignGuise&&D.units[e.campaignGuise]||d;
function drawCorpse(ctx,e,p){const d=lookOf(e,D.units[e.type]),f=D.factions[e.campaignFaction||game.players[e.owner].faction];if(!d||!f)return;// bodies lying straight toward or away from the viewer read as standing, so those turn an eighth aside
 const orig=e,fd=((Math.round((e.face||0)/(Math.PI/4))%8)+8)%8;if(fd%4===1)e=Object.assign(Object.create(e),{face:(fd+(((e.x*3+e.y*5)|0)%2?1:-1))*Math.PI/4});
 const vs=unitScale(d,e),life=e.max||600,rawAge=Math.max(0,life-e.time),colour=colors[e.owner]||'#a4b17d',wreck=corpseWreck(d),v=e.variant??(Math.floor(e.x*7.3+e.y*13.1)%2+2)%2,fly=e.fly||0,crash=d.air&&!d.naval?1.1:0,age=rawAge;
 // Only pictures already drawn are shown: a frame still being drawn in the background would otherwise be
 // replaced by the unit standing up. The body holds its previous stage until the next one is ready.
 const dirKey=((Math.round((e.face||0)/(Math.PI/4))%8)+8)%8,artId=d.modelOf&&D.units[d.modelOf]?d.modelOf:d.id,
  get=(a,fr,tint)=>{const raw=art.unit(d,f,e.face,a,fr);if(!art.cache.has(['u',artId,dirKey,a,fr,0].join()))return null;return FractureArt.paintOwner(raw,tint||colour);};
 const draw=(img,a)=>{if(!img||a<=0)return;ctx.globalAlpha=a;ctx.drawImage(img,-44.8*vs,-69.6*vs,89.6*vs,89.6*vs);};
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);
 // A ship founders: it lists and settles for a few seconds, then slides under, its outline sinking below the
 // waterline, cut off cleanly at the water and fading; after about a minute there is nothing left.
 // an aircraft shot down over water hits the sea (crash below) and sinks the same way
 if((d.naval||e.sinks)&&!(d.air&&age<1.1)){const sa=d.air?age-1.1:age,img=(d.air?get('dead',v):null)||FractureArt.paintOwner(art.unit(d,f,e.face,'idle',0),colour),list=Math.min(1,sa/6),down=Math.max(0,Math.min(1,(sa-6)/50)),H=60*vs;
  ctx.save();ctx.beginPath();ctx.rect(-80*vs,-120*vs,160*vs,120*vs+2*vs);ctx.clip();ctx.translate(0,down*down*H*.9);ctx.rotate((list*.32+down*.3)*(v?1:-1));ctx.globalAlpha=1-down;ctx.drawImage(img,-44.8*vs,-69.6*vs,89.6*vs,89.6*vs);ctx.restore();
  smokePlume(ctx,0,-14*vs+down*down*10*vs,vs,age,Math.min(1,sa/2)*(1-down),56);
  ctx.restore();return;}
 // An aircraft or flying creature falls out of the sky spinning, then bursts on the ground.
 const craft=wreck;
 if(d.air&&age<1.1){const k=age/1.1;ctx.translate(Math.sin(k*3)*4*vs,k*k*30*vs);ctx.rotate((v?1:-1)*k*k*1.4);let pic=null;for(let dd=0;dd<8&&!pic;dd++){const kk=['u',artId,(+dirKey+dd)%8,'idle',0,0].join();if(art.cache.has(kk))pic=art.cache.get(kk);}draw(FractureArt.paintOwner(pic||art.unit(d,f,e.face,'idle',0),colour),1);
  /* only a machine trails smoke; a creature just drops */
  ctx.restore();if(!craft)return;ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);ctx.translate(Math.sin(k*3)*4*vs,k*k*30*vs);for(let i=0;i<8;i++){const b=i/8,a=(1-b)*.5*Math.min(1,k*4);ctx.globalAlpha=a;ctx.fillStyle=i%2?'#2c2927':'#45413d';ctx.beginPath();ctx.ellipse(-4*vs-b*10*vs,-24*vs-b*(14+k*20)*vs,(3+b*6)*vs,(2.5+b*4)*vs,0,0,Math.PI*2);ctx.fill();}ctx.restore();return;}
 if(d.air&&age<2.6){const k=(age-1.1)/1.5;ctx.save();ctx.globalAlpha=(1-k)*(craft?.9:.45);ctx.fillStyle=!craft?'#8a7a62':k<.3?'#ffcf6a':'#e0622a';/* a creature raises dust where it lands, a machine bursts into flame */ctx.beginPath();ctx.ellipse(0,-6*vs,(10+k*14)*vs,(6+k*8)*vs,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 const spirit=/Ghost|Wraith|Spectre|Specter|Phantom|Banshee|Shade|Spirit/.test(d.name||'')&&d.biological!==false;
 /* a spirit has no flesh or bones to leave: it falls, then thins away to nothing within half a minute */
 const fade=spirit?Math.max(0,1-Math.max(0,age-3)/25):age>life-12?Math.max(0,(life-age)/12):1;/* the remains are buried, not faded: only the last sliver fades */if(fade<=0){ctx.restore();return;}
 // A dark stain where the body lies: grows over the first minutes, then fades as the remains are buried.
 if(age>20&&!wreck&&!spirit){ctx.globalAlpha=Math.min(.2,(age-20)/500)*fade*(1-Math.max(0,Math.min(1,(age-260)/(life-6-260))));/* the earth closes over it with the remains */ctx.fillStyle=wreck?'#1d1a17':'#2e2219';ctx.beginPath();ctx.ellipse(0,-1*vs,16*vs,7*vs,0,0,Math.PI*2);ctx.fill();}
 // A wreck throws pieces about (more and farther after a shell), smokes for half a minute; the pieces rust with it.
 if(wreck&&e.debris){const n=e.debris,rust=Math.min(1,age/450),mixc=(a,b,k)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join(',')+')';
  for(let i=0;i<n;i++){const h1=((e.x*977+e.y*613+i*131)%1+1)%1,h2=((e.x*373+e.y*811+i*719)%1+1)%1,ang=h1*Math.PI*2,dist=(.35+h2*.8)*(e.heavy?1.7:1),k=Math.min(1,age/.6),
   ox=Math.cos(ang)*dist*22*vs*k,oy=Math.sin(ang)*dist*11*vs*k-Math.sin(k*Math.PI)*dist*14*vs,sz=(1.6+h2*2.4)*vs;
   ctx.globalAlpha=fade;ctx.fillStyle=i%4===0?mixc([120,120,118],[96,84,66],rust*.8):mixc([70,72,76],[104,58,32],rust);ctx.save();ctx.translate(ox,oy);ctx.rotate(h1*6+(1-k)*8);ctx.beginPath();ctx.moveTo(-sz,-sz*.4);ctx.lineTo(sz*.7,-sz*.6);ctx.lineTo(sz,sz*.3);ctx.lineTo(-sz*.5,sz*.5);ctx.closePath();ctx.fill();ctx.restore();}}
 // a downed aircraft burns for a while and smokes longer
 if(d.air&&wreck&&!e.sinks){
  if(age<25){for(let i=0;i<5;i++){const fl=Math.sin(age*13+i*2.1)*.5+.5,a=Math.min(1,(25-age)/8)*(.55+fl*.35);ctx.globalAlpha=a;ctx.fillStyle=i%2?'#ff9a2e':'#ffd15a';ctx.beginPath();ctx.ellipse((i-2)*5*vs,-4*vs-fl*4*vs,(2.5+fl*1.5)*vs,(4+fl*5)*vs,0,0,Math.PI*2);ctx.fill();}}
  if(age<90)smokePlume(ctx,0,-10*vs,vs,age,Math.min(1,(90-age)/30),52);}
 // machinery smokes; an enchanted stone golem just crumbles
 if(wreck&&!d.air&&!/Golem/.test(d.name||'')&&age<40)smokePlume(ctx,0,-8*vs,vs,age,Math.min(1,(40-age)/15)*.85,38);
 // Thrown by a shell: the limp body arcs through the air, tumbling, from where it was hit to where it lands.
 if(fly&&age<fly){const k=age/fly,from=point(e.fromX,e.fromY),dist=Math.hypot(e.x-e.fromX,e.y-e.fromY);ctx.translate((from.x-p.x)*(1-k)/zoom,(from.y-p.y)*(1-k)/zoom-Math.sin(k*Math.PI)*(8+dist*7)*vs);/* no free spin: in the air it goes through the same fall it lands in */{const st=Math.min(9,Math.floor(k*10));let im=null,js=-1;for(let j=st;j>=0&&!im;j--){im=get('fall',v*10+j);js=j;}if(im&&js<(orig._ps??-1))im=null;if(im){orig._ps=js;orig._pic=im;}else im=orig._pic;
  /* never a standing unit sailing through the air: with no fall picture drawn yet it tumbles the standing picture */
  if(im)draw(im,1);else{ctx.save();ctx.rotate((v?1:-1)*(.4+k*.8));draw(FractureArt.paintOwner(art.unit(d,f,e.face,'idle',0),colour),1);ctx.restore();}}ctx.restore();return;}
 // The fall: three drawn stages, slow at first then fast as gravity takes it.
 get('dead',v);{const pk=e.type+','+e.x+','+e.y+','+v;if(!corpsePrefetched.has(pk)){corpsePrefetched.add(pk);if(corpsePrefetched.size>2000)corpsePrefetched.clear();for(let j=9;j>=0;j--)art.unit(d,f,e.face,'fall',v*10+j);/* first stage ends up first in the queue */}}
 // The fall starts the instant the unit dies and never waits for pictures: a stage not drawn yet is stood in for
 // by the nearest earlier drawn stage, or by tipping over the picture already on screen. Old bodies (after a load) skip it.
 let fallAge=age;if(!fly&&!(d.air&&!e.sinks)){const has=j=>{const k=['u',artId,dirKey,j<0?'dead':'fall',j<0?v:v*10+j,0].join();return art.cache.has(k)||art.unitArchive?.has(k);};
  if(orig._fp===undefined){orig._fp=age>3?1:0;orig._fa=age;if(age>3)orig._land=age-1;}
  if(orig._fp<1){orig._fp=Math.min(1,orig._fp+Math.max(0,age-orig._fa)/.75);if(orig._fp>=1)orig._land=age;}
  orig._fa=age;fallAge=orig._fp<1?orig._fp*.75:.75+(age-(orig._land??age));}
 if(!fly&&fallAge<.75){const t=fallAge/.75,stage=Math.min(9,Math.floor(t*t*10.99));/* gravity: slow at first, then fast */let im=null,js=-1;for(let j=stage;j>=0&&!im;j--){im=get('fall',v*10+j);js=j;}if(im&&js<(orig._ps??-1))im=null;/* never back up the fall */if(im){orig._ps=js;orig._pic=im;}else im=orig._pic;if(im)draw(im,1);else{/* nothing drawn for this facing yet: tip over a picture of the unit that is already drawn, never a blank */let alt=null;for(const a of ['idle','walk','attack'])for(let dd=0;dd<8&&!alt;dd++){const k=['u',artId,(+dirKey+dd)%8,a,0,0].join();if(art.cache.has(k))alt=art.cache.get(k);}if(!alt)alt=art.unit(d,f,e.face,'idle',0);ctx.save();ctx.rotate((v?1:-1)*t*t*1.2);draw(FractureArt.paintOwner(alt,colour),1);ctx.restore();}ctx.restore();return;}
 const land=fly?age-fly:fallAge-.75;if(land<.3)ctx.translate(0,-Math.sin(land/.3*Math.PI)*(fly?2.6:1.2)*vs);
 if(land<1.2){const k=land/1.2;ctx.globalAlpha=(1-k)*.4;ctx.fillStyle='#b9ab8c';for(let i=0;i<5;i++){const a=i*1.3+(e.face||0);ctx.beginPath();ctx.ellipse(Math.cos(a)*k*16*vs,-2*vs+Math.sin(a)*k*6*vs,(3+k*6)*vs,(1.5+k*3)*vs,0,0,Math.PI*2);ctx.fill();}}
 // Decomposition, very gradual: the body blends continuously through five decayed versions of itself.
 // Fresh for 40 s; bruised and browning by 2 min; flesh going and clothes tearing by 3.5 min; a skeleton in
 // sagging rags by 5 min; old bones and scraps by 7.5 min; then it sinks into the ground and is gone at 10.
 // Once only bones are left (about 4.3 minutes) the remains begin to settle into the ground, very slowly: they
 // lower a little at a time while the ground line at their near edge stays put and covers them, so by ten minutes
 // they are under the earth rather than vanishing.
 const buryFrom=260,bury=spirit?0:Math.max(0,Math.min(1,(age-buryFrom)/(life-6-buryFrom)));
 if(bury>0){if(orig._bl===undefined){const ex=corpseExtent(get('remains',v*5+2)||get('dead',v),vs);if(ex){orig._bl=ex.bottom;orig._bh=Math.max(4*vs,ex.bottom-ex.top);}}/* measured once from the real picture */
  const k=bury;/* a steady, very slow settling */ctx.beginPath();const bl=orig._bl??8*vs,bh=orig._bh??16*vs;ctx.rect(-220*vs,-320*vs,440*vs,320*vs+bl);ctx.clip();ctx.translate(0,k*(bh+1.5*vs));}
 const marks=spirit?[1e9,1e9,1e9,1e9,1e9,1e9]:[40,130,220,300,380,460],img=s=>{for(let j=s;j>=0;j--){const im=j===0?get('dead',v):get('remains',v*5+j-1,corpseFaded(colour,j));if(im)return im;}for(let j=9;j>=6;j--){const im=get('fall',v*10+j);if(im)return im;}return orig._pic||null;};
 /* nothing lying down drawn yet: keep the standing picture tipped over, as the fall left it, never upright again */
 const tipped=a=>{let alt=null;for(const x of ['idle','walk','attack'])for(let dd=0;dd<8&&!alt;dd++){const q=['u',artId,(+dirKey+dd)%8,x,0,0].join();if(art.cache.has(q))alt=art.cache.get(q);}if(!alt)alt=art.unit(d,f,e.face,'idle',0);ctx.save();ctx.rotate((v?1:-1)*1.2);draw(FractureArt.paintOwner(alt,colour),a);ctx.restore();};
 let from=0,to=0,k=0;if(age>=marks[0]){const n=marks.findIndex(m=>age<m);if(n<0){from=to=5;}else{from=n-1;to=n;k=(age-marks[n-1])/(marks[n]-marks[n-1]);}}
 if(to<5&&age>marks[0]-30)img(Math.min(5,to+1));/* ask for the next stage ahead of time */
 /* the picture drawn is kept with the body: when the picture store has to let it go in a big battle, the body
  keeps lying as it was until it is drawn again, instead of standing back up, sliding aside and falling again */
 if(k>0&&to!==from){const A=img(to),B=img(from);draw(A,fade);if(B!==A)draw(B,fade*(1-k));const keep=k>.5?A||B:B||A;if(keep)orig._pic=keep;}else{const A=img(from);if(A){orig._pic=A;draw(A,fade);}else tipped(fade);}
 ctx.restore();}
const cliffClipCache=new WeakMap();
function clipForegroundTerrain(e,wallMasks){
 const d=game.def(e);if(!['unit','resource','tree','building'].includes(e.kind)||d?.air||e.pendingSite)return;
 const scale=e.kind==='building'?d.size*.53:1,vs=e.kind==='unit'?unitScale(d,e):1;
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
 if(e.kind==='unit'){const f=D.factions[e.campaignFaction||game.players[e.owner].faction];ctx.drawImage(FractureArt.paintOwner(art.unit(lookOf(e,d),f,e.face,e.action,0),colors[e.owner]||'#a4b17d'),-44.8*vs,-69.6*vs,89.6*vs,89.6*vs);}
 else if(e.kind==='resource'){if(e.amount<=0){ctx.globalAlpha*=.5;ctx.drawImage(art.resource(e),-19.2,-20,38.4,30);}else ctx.drawImage(art.resource(e),-38.4,-55.2,76.8,72);}
 else if(e.kind==='building'){const f=D.factions[e.campaignFaction||game.players[e.owner].faction],team=colors[e.owner]||'#a4b17d';if(e.summoning){}else if(e.progress<1&&game.players[e.owner]?.faction==='insects'){if(hiveMorph(e,d))drawCocoon(e,d,d.size*.5);}else if(e.progress<1)ctx.drawImage(art.construction(d,f,e.progress,false),-120*scale,-181*scale,240*scale,220*scale);else if(!window.FractureCampaignLandmarks?.drawObject(ctx,game,e,d))ctx.drawImage(FractureArt.paintOwner(art.building(d,f,d.kind==='wall'?(wallMasks?.get(e.id)||0):null),team),-120*scale,-181*scale,240*scale,220*scale);const extension=f.extensions.find(x=>x.name===e.extension);if(extension){const ex=point(e.x+d.size+1.2,e.y);ctx.drawImage(art.extension(extension,f),(ex.x-p.x)/zoom-52,(ex.y-p.y)/zoom-72.8,104,91);}}
 ctx.restore();const view=viewport();for(const shape of shapes){const points=shape.points.map(q=>({x:(q.x-cam.x)*zoom+view.w/2,y:(q.y-cam.y)*zoom+view.h/2+view.top}));ctx.beginPath();ctx.rect(0,0,world.width,world.height);points.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.closePath();ctx.clip('evenodd');}
}
// ---------- projectiles ----------
// Projectiles are small lit sprite meshes (same renderer, materials, light and outline as the units), pre-rendered
// at 16 headings so the light stays fixed as they turn, sized against the units. Light-based shots (tracers,
// energy, spells, fire) add a soft additive glow.
const projCache=new Map();
function projSprite(kind,color,small,dir){const key=kind+color+(small?1:0)+':'+dir;let c=projCache.get(key);if(c)return c;c=document.createElement('canvas');c.width=c.height=72;
 const M=new FractureSpriteMesh(c.getContext('2d'),dir/16*Math.PI*2,false,{originX:18,originY:22,logicalWidth:36}),tint=FractureArt.tint,mat=m=>M.material(m);
 const shaft=(L,w,wood)=>{mat('wood');M.seg([-L*.55,0,3],[L*.45,0,3],wood,w);};
 switch(kind){
  case'arrow':shaft(13,.75,'#9a6a38');mat('metal');M.wedge([L(13)*.45,0,3],[L(13)*.45+2.6,0,3],1.2,.5,.1,.1,'#c9ced4');mat('cloth');for(const sd of [-1,1])M.wedge([-6.5,0,3],[-4,0,3],.2,.2,.2,.2,'#e8dcc0'),M.wedge([-7,sd*.2,3],[-4.4,sd*1.4,3+sd*.3],.15,.6,.15,.2,sd<0?'#e8dcc0':'#b84a3a');break;
  case'bolt':shaft(9,1,'#6e5236');mat('metal');M.wedge([4.1,0,3],[6.4,0,3],1.4,.7,.1,.1,'#c4c9cf');for(const sd of [-1,1])M.wedge([-4.6,0,3],[-3,sd*1.2,3],.15,.5,.15,.2,'#8fa8a2');break;
  case'javelin':shaft(19,.9,'#8a6034');mat('metal');M.wedge([8.6,0,3],[11.8,0,3],1.5,.5,.1,.1,'#cfd4da');mat('cloth');M.seg([-9.5,0,3],[-8.5,0,3],'#9a2f22',1.4);break;
  case'spine':mat('chitin');M.wedge([-4,0,3],[5.5,0,3],1.4,1,.1,.1,'#cfcf96');break;
  case'bullet':mat('metal');M.orb(0,0,3,1.5,.75,.75,'#d8bd72');break;
  case'shell':mat('metal');M.orb(0,0,3,3,1.3,1.3,'#b99a52');M.orb(2.2,0,3,1.2,1,1,'#d6be7c');mat('paint');M.seg([-1.2,0,1.7],[-1.2,0,4.3],'#8a4f22',.9);break;
  case'rocket':mat('metal');M.seg([-4,0,3],[3.5,0,3],'#c9cfbf',1.9);M.orb(3.8,0,3,1.5,1,1,'#b84a3a');for(const sd of [-1,1])M.wedge([-3.8,0,3],[-2,sd*2.2,3],.2,1,.2,.4,'#7f8f84');mat('glow');M.orb(-5,0,3,1.4,.9,.9,'#ffc060');break;
  case'bomb':mat('metal');M.orb(0,0,3,3.4,1.7,1.7,color);for(const sd of [-1,1])M.wedge([-3,0,3],[-4.6,sd*1.8,3],.2,1.2,.2,.6,tint(color,-15));break;
  case'rock':mat('stone');{const r=small?1.4:2.8;M.orb(0,0,3,r,r*.9,r*.85,'#8e9282');M.orb(r*.5,-r*.3,3+r*.4,r*.55,r*.5,r*.5,'#a7aa96');M.orb(-r*.4,r*.4,3-r*.2,r*.5,r*.45,r*.4,'#737868');}break;
  case'potion':case'firepot':mat(kind==='potion'?'glass':'stone');M.orb(0,0,3,2,2,2.2,kind==='potion'?color:'#9e7854');mat('wood');M.box(0,0,5,.6,.6,1.2,'#5a4430');if(kind==='firepot'){mat('glow');M.orb(0,0,7.4,.9,.9,1.3,'#ffc060');}break;
  case'acid':mat('glow');M.orb(0,0,3,2.2,1.6,1.6,'#a9d65a');M.orb(-2.4,0,3,1.1,.9,.9,'#8fbf48');break;
  case'spore':mat('mold');M.orb(0,0,3,2,2,1.8,color);mat('bio');for(let i=0;i<8;i++){const a2=i/8*Math.PI*2;M.seg([Math.cos(a2)*1.8,Math.sin(a2)*1.8,3],[Math.cos(a2)*3.4,Math.sin(a2)*3.4,3+(i%2)],'#c8d8a8',.4);}break;
  case'flame':mat('glow');M.orb(0,0,3,3,2.2,2.2,'#e0661e');M.orb(.8,0,3.2,2,1.5,1.5,'#f6a43a');M.orb(1.4,0,3.3,1.1,.9,.9,'#fff0b0');M.orb(-2.6,0,3.4,1.4,1,1,'#c2461e');break;
  case'pulse':mat('glow');M.seg([-4,0,3],[3,0,3],'#7fe6ff',1.4);M.orb(3,0,3,1.2,.8,.8,'#e8fdff');break;
  default:mat('glow');M.orb(0,0,3,2.3,2.3,2.3,color);M.orb(.4,-.4,3.6,1,1,1,'#ffffff');mat('glass');for(let i=0;i<6;i++){const a2=i/6*Math.PI*2;M.seg([Math.cos(a2)*3.4,Math.sin(a2)*3.4,3+Math.sin(a2)*.8],[Math.cos(a2+1.05)*3.4,Math.sin(a2+1.05)*3.4,3+Math.sin(a2+1.05)*.8],tint(color,25),.4);}
 }
 function L(n){return n;}
 M.finish();projCache.set(key,c);return c;}
const PROJ_GLOW={bullet:'#ffd890',pulse:'#8fe8ff',flame:'#ff9a40',firepot:'#ffb060',spell:null,acid:'#bfe870',rocket:'#ffb060'};
function drawProjectile(shot,x,y,a,elapsed){const k=shot.kind,dir=((Math.round(a/(Math.PI*2)*16)%16)+16)%16,sp=projSprite(k,shot.color||'#c8b8e8',!!shot.small,['rock','spore','spell','flame','acid','potion','firepot'].includes(k)?0:dir),w=28.8*zoom;
 const gc=k==='spell'?(shot.color||'#c8b8e8'):PROJ_GLOW[k];if(gc){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55;const r=(k==='bullet'?6:k==='flame'?13:9)*zoom,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,gc);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();}
 if(k==='bullet'||k==='pulse'){const c=Math.cos(a),s2=Math.sin(a),sx=(c-s2),sy=(c+s2)*.5,l=Math.hypot(sx,sy)||1;ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=k==='bullet'?'rgba(255,200,110,.55)':'rgba(120,220,255,.55)';ctx.lineWidth=1.6*zoom;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-sx/l*14*zoom,y-sy/l*14*zoom);ctx.stroke();ctx.restore();}
 ctx.drawImage(sp,x-18*.8*zoom,y-22*.8*zoom,w,w);}
// ---------- detailed effect particles ----------
// Powers and special attacks are built from shaded particle sprites drawn once and reused: smoke lit from above,
// flame tongues, rock debris, sparks, coins, crystal stars and soft glows. Particles live in world space, move
// with simple physics (drift, gravity, growth, fade) and are capped so big battles stay smooth.
const PFX={list:[],last:0,sprites:new Map(),max:900};
// Larger effect set pieces as lit sprite meshes: a summoning portal (standing stones, crystals, a dark vortex)
// and a protective dome (a shaded glass shell drawn translucent).
function meshFx(kind,color){const key='fx'+kind+color;let c=PFX.sprites.get(key);if(c)return c;c=document.createElement('canvas');c.width=c.height=192;
 const M=new FractureSpriteMesh(c.getContext('2d'),0,false,{originX:48,originY:58,logicalWidth:96}),tint=FractureArt.tint;
 if(kind==='portal'){M.material('stone');M.face(Array.from({length:20},(_,i)=>[Math.cos(i/20*Math.PI*2)*15,Math.sin(i/20*Math.PI*2)*15,.3]),'#1b0a2c');
  M.material('glow');for(let arm=0;arm<4;arm++){let prev=null;for(let i=0;i<=10;i++){const a=arm*Math.PI/2+i*.32,r=i*1.4,p=[Math.cos(a)*r,Math.sin(a)*r,.6];if(prev)M.seg(prev,p,i%2?color:tint(color,25),1.6-i*.08);prev=p;}}
  M.material('stone');for(let i=0;i<14;i++){const a=i/14*Math.PI*2,x=Math.cos(a)*17,y=Math.sin(a)*17;M.box(x,y,0,1.8,1.8,2.5+(i%3)*1.4,tint('#6a6070',(i%4)*4));if(i%2===0){M.material('glass');M.wedge([x,y,2.5+(i%3)*1.4],[x,y,7+(i%3)*1.4],1.4,1.4,.2,.2,color);M.material('stone');}}}
 else if(kind==='dome'){M.material('glass');M.loft(Array.from({length:9},(_,i)=>{const el=i/8*Math.PI/2;return[0,0,Math.sin(el)*20,Math.cos(el)*24+.4,Math.cos(el)*24+.4];}),color,24);
  M.material('glow');for(let i=0;i<24;i++){const a=i/24*Math.PI*2;M.seg([Math.cos(a)*24,Math.sin(a)*24,.5],[Math.cos(a)*24,Math.sin(a)*24,1.2],tint(color,30),1.2);}}
 M.finish();PFX.sprites.set(key,c);return c;}
function meshSprite(kind,color,v){const key='m'+kind+color+v;let c=PFX.sprites.get(key);if(c)return c;c=document.createElement('canvas');c.width=c.height=96;
 const M=new FractureSpriteMesh(c.getContext('2d'),v*.9,false,{originX:24,originY:34,logicalWidth:48}),tint=FractureArt.tint,R=i=>{const x=Math.sin((i+1)*91.7+v*13.3+kind.length)*43758.5;return x-Math.floor(x);};
 if(kind==='smoke'){M.material('cloth');for(let i=0;i<7;i++){const a=i/7*Math.PI*2+v,d=i?4.5+R(i)*2:0;M.orb(Math.cos(a)*d,Math.sin(a)*d,7+R(i+3)*6+(i?0:3),5.5+R(i+5)*2.5,5.5+R(i+5)*2.5,5+R(i+7)*2,i%2?color:tint(color,12));}}
 else if(kind==='fire'){M.material('glow');for(let i=0;i<6;i++){const a=i/6*Math.PI*2+v,d=i?4:0;M.orb(Math.cos(a)*d,Math.sin(a)*d,6+R(i)*5,4.5+R(i+2)*2,4.5+R(i+2)*2,5+R(i+4)*3,i?color:'#ffe9a0');}M.orb(0,0,13,3.2,3.2,5,'#fff6d0');}
 else if(kind==='debris'){M.material('rock');M.box(0,0,2,3+R(1)*2,2.5+R(2)*2,3+R(3)*3,color);M.material('stone');M.orb(1.5,-1,5,2.2,2,2,tint(color,10));}
 else if(kind==='coin'){M.material('metal');M.cylinder(0,0,4,5.5,1.6,'#d9a830',14);M.cylinder(0,0,5.6,4,.3,'#f7d56a',14);}
 else if(kind==='star'){M.material('glass');for(let i=0;i<4;i++){const a=i/4*Math.PI*2+v;M.wedge([0,0,6],[Math.cos(a)*7,Math.sin(a)*7,6+R(i)*4],3,3,.6,.6,i%2?color:tint(color,20));}M.wedge([0,0,4],[0,0,15],3,3,.5,.5,tint(color,25));}
 M.finish();PFX.sprites.set(key,c);return c;}
function pfxSprite(kind,color='#ffffff'){if(['smoke','flame','debris','coin','star'].includes(kind)){const k2=kind==='flame'?'fire':kind;return meshSprite(k2,color,(PFX.variant=(PFX.variant||0)+1)%3);}const key=kind+color;let c=PFX.sprites.get(key);if(c)return c;c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),C=32;
 const rgb=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255];},[r,g,b]=rgb(color),rgba=(a,k=1)=>`rgba(${Math.min(255,r*k)|0},${Math.min(255,g*k)|0},${Math.min(255,b*k)|0},${a})`;
 if(kind==='smoke'){for(let i=0;i<7;i++){const a=i/7*Math.PI*2,ox=C+Math.cos(a)*9,oy=C+Math.sin(a)*7,gr=x.createRadialGradient(ox-4,oy-5,1,ox,oy,16);gr.addColorStop(0,rgba(.95,1.25));gr.addColorStop(.55,rgba(.75,.95));gr.addColorStop(1,rgba(0,.6));x.fillStyle=gr;x.beginPath();x.arc(ox,oy,16,0,Math.PI*2);x.fill();}
  const sh=x.createLinearGradient(0,8,0,58);sh.addColorStop(0,'rgba(255,255,255,.18)');sh.addColorStop(1,'rgba(0,0,0,.35)');x.globalCompositeOperation='source-atop';x.fillStyle=sh;x.fillRect(0,0,64,64);}
 else if(kind==='flame'){const gr=x.createRadialGradient(C,C+10,2,C,C+4,26);gr.addColorStop(0,'rgba(255,255,235,1)');gr.addColorStop(.3,'rgba(255,225,120,.95)');gr.addColorStop(.6,rgba(.8));gr.addColorStop(1,rgba(0,.6));x.fillStyle=gr;x.beginPath();x.moveTo(C,4);x.bezierCurveTo(C+20,22,C+22,44,C,60);x.bezierCurveTo(C-22,44,C-20,22,C,4);x.fill();}
 else if(kind==='glow'){const gr=x.createRadialGradient(C,C,0,C,C,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,rgba(.85,1.1));gr.addColorStop(1,rgba(0));x.fillStyle=gr;x.fillRect(0,0,64,64);}
 else if(kind==='spark'){const gr=x.createLinearGradient(C,2,C,62);gr.addColorStop(0,rgba(0));gr.addColorStop(.5,'rgba(255,255,245,1)');gr.addColorStop(1,rgba(0));x.fillStyle=gr;x.fillRect(C-2,2,4,60);x.fillStyle=rgba(.5);x.fillRect(C-5,24,10,16);}
 else if(kind==='debris'){x.beginPath();const pts=[[14,30],[24,14],[44,12],[54,28],[46,50],[22,52]];pts.forEach(([a,b2],i)=>i?x.lineTo(a,b2):x.moveTo(a,b2));x.closePath();x.fillStyle=rgba(1,.75);x.fill();x.beginPath();x.moveTo(24,14);x.lineTo(44,12);x.lineTo(54,28);x.lineTo(34,30);x.closePath();x.fillStyle=rgba(1,1.15);x.fill();x.strokeStyle=rgba(1,.4);x.lineWidth=2;x.beginPath();pts.forEach(([a,b2],i)=>i?x.lineTo(a,b2):x.moveTo(a,b2));x.closePath();x.stroke();}
 else if(kind==='coin'){x.fillStyle='#7a5a12';x.beginPath();x.ellipse(C,C+2,24,24,0,0,Math.PI*2);x.fill();const gr=x.createRadialGradient(C-8,C-8,2,C,C,24);gr.addColorStop(0,'#fff4b8');gr.addColorStop(.5,'#f1c84a');gr.addColorStop(1,'#a87a18');x.fillStyle=gr;x.beginPath();x.ellipse(C,C,22,22,0,0,Math.PI*2);x.fill();x.strokeStyle='#8a6414';x.lineWidth=2;x.beginPath();x.ellipse(C,C,15,15,0,0,Math.PI*2);x.stroke();x.fillStyle='#fff6c8';x.fillRect(C-2,C-9,4,18);}
 else if(kind==='star'){const gr=x.createRadialGradient(C,C,0,C,C,30);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,rgba(.9,1.1));gr.addColorStop(1,rgba(0));x.fillStyle=gr;x.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2-Math.PI/2,rr=i%2?9:30;x.lineTo(C+Math.cos(a)*rr,C+Math.sin(a)*rr);}x.closePath();x.fill();}
 else if(kind==='scorch'){const gr=x.createRadialGradient(C,C,2,C,C,32);gr.addColorStop(0,'rgba(20,12,6,.8)');gr.addColorStop(.6,'rgba(40,25,12,.45)');gr.addColorStop(1,'rgba(40,25,12,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);}
 PFX.sprites.set(key,c);return c;}
const rand=(a,b)=>a+Math.random()*(b-a);
// p: x,y world tiles; z height px; v* per second (vx,vy tiles, vz px); g gravity px/s2; size px; grow per s
function emit(p){if(PFX.list.length>=PFX.max)PFX.list.shift();PFX.list.push({z:0,vx:0,vy:0,vz:0,g:0,size:16,grow:0,rot:0,vr:0,add:false,flat:false,fade:true,...p,t:0});}
function pfxBurst(kind,e){const x=e.x,y=e.y,c=e.color||'#ffd479',R=e.r||1.5,s=e.size||1;
 switch(kind){
  case'shockwave':{emit({x,y,z:10,life:.3,size:70*Math.max(1,R*.5),grow:120,sprite:pfxSprite('glow',c),add:true});emit({x,y,z:0,life:4,size:34*R,sprite:pfxSprite('scorch'),flat:true});
   for(let i=0;i<18;i++){const a=i/18*Math.PI*2+rand(-.1,.1),sp=R*rand(1.3,2);emit({x,y,z:4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rand(5,20),life:rand(.7,1.1),size:rand(14,22),grow:30,sprite:pfxSprite('smoke',i%3?'#a08a68':'#c8b08a'),rot:rand(0,6),vr:rand(-1,1)});}
   for(let i=0;i<10;i++){const a=rand(0,6.28),sp=rand(.6,1.6);emit({x,y,z:6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rand(140,240),g:520,life:rand(.8,1.2),size:rand(6,10),sprite:pfxSprite('debris','#7a6a58'),rot:rand(0,6),vr:rand(-8,8),fade:false});}
   for(let i=0;i<10;i++){const a=rand(0,6.28);emit({x,y,z:10,vx:Math.cos(a)*rand(1,3),vy:Math.sin(a)*rand(1,3),vz:rand(60,160),g:300,life:rand(.3,.6),size:12,sprite:pfxSprite('spark',c),add:true});}break;}
  case'explosion':case'bomb':{emit({x,y,z:14,life:.35,size:90,grow:80,sprite:pfxSprite('glow','#ffb040'),add:true});emit({x,y,life:5,size:46,sprite:pfxSprite('scorch'),flat:true});
   for(let i=0;i<14;i++){const a=rand(0,6.28),sp=rand(.3,1.2);emit({x,y,z:rand(6,20),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rand(30,90),life:rand(.4,.7),size:rand(20,34),grow:40,sprite:pfxSprite('flame','#ff7a20'),add:true,rot:rand(-.4,.4)});}
   for(let i=0;i<12;i++){const a=rand(0,6.28),sp=rand(.2,.8);emit({x,y,z:rand(10,30),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rand(20,50),life:rand(1.2,2),size:rand(20,30),grow:24,sprite:pfxSprite('smoke','#4a4440'),rot:rand(0,6),vr:rand(-.6,.6)});}
   for(let i=0;i<8;i++){const a=rand(0,6.28);emit({x,y,z:8,vx:Math.cos(a)*rand(.6,1.8),vy:Math.sin(a)*rand(.6,1.8),vz:rand(160,260),g:560,life:rand(.8,1.2),size:rand(6,10),sprite:pfxSprite('debris','#5a4a3a'),rot:rand(0,6),vr:rand(-9,9),fade:false});}break;}
  case'cloud':{for(let i=0;i<20;i++){const a=rand(0,6.28),d=Math.sqrt(Math.random())*R;emit({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,z:rand(2,16),vx:rand(-.15,.15),vy:rand(-.15,.15),vz:rand(4,14),life:rand(1.4,2.4),size:rand(18,30),grow:14,sprite:pfxSprite('smoke',c),rot:rand(0,6),vr:rand(-.5,.5)});}
   for(let i=0;i<8;i++){const a=rand(0,6.28),d=Math.random()*R;emit({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,z:rand(4,20),vz:rand(10,30),life:rand(.8,1.4),size:10,sprite:pfxSprite('glow',c),add:true});}break;}
  case'stars':{for(let i=0;i<7;i++)emit({x,y,z:34,orbit:{a:i/7*Math.PI*2,r:Math.max(.5,R*.5),w:4},life:1.2,size:13,sprite:pfxSprite('star',c),add:true});break;}
  case'speedlines':{for(let i=0;i<10;i++)emit({x:x+rand(-.4,.4),y:y+rand(-.4,.4),z:rand(4,30),vz:rand(60,120),life:rand(.3,.5),size:rand(10,16),sprite:pfxSprite('spark',c),add:true});break;}
  case'pillar':{emit({x,y,z:90,life:.9,size:60,stretch:3.2,sprite:pfxSprite('glow',c),add:true});for(let i=0;i<24;i++){const a=rand(0,6.28),d=Math.random()*Math.max(.6,R*.6);emit({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,z:rand(0,20),vz:rand(60,150),life:rand(.8,1.4),size:rand(6,10),sprite:pfxSprite('star',c),add:true,vr:rand(-3,3)});}break;}
  case'dome':{for(let i=0;i<22;i++){const a=rand(0,6.28),el=rand(.1,1.4),rr=R*Math.cos(el);emit({x:x+Math.cos(a)*rr,y:y+Math.sin(a)*rr,z:R*24*Math.sin(el),life:rand(.6,1.1),size:rand(8,14),sprite:pfxSprite('glow',c),add:true});}break;}
  case'portal':{for(let i=0;i<26;i++)emit({x,y,z:10,orbit:{a:rand(0,6.28),r:R*1.1,w:-3,shrink:1},life:rand(.7,1.2),size:rand(8,12),sprite:pfxSprite('glow',c),add:true});emit({x,y,z:8,life:1,size:50,sprite:pfxSprite('glow','#2a0c48')});break;}
  case'coins':{for(let i=0;i<14;i++)emit({x:x+rand(-.6,.6),y:y+rand(-.6,.6),z:rand(90,170),vz:rand(-20,10),g:420,bounce:.45,life:rand(1.1,1.6),size:rand(9,13),sprite:pfxSprite('coin'),spin:rand(6,12),fade:true});for(let i=0;i<6;i++)emit({x,y,z:20,vz:rand(30,70),life:.6,size:16,sprite:pfxSprite('star','#ffe08a'),add:true});break;}
  case'castburst':{emit({x,y,z:24*s,life:.3,size:60*s,grow:90,sprite:pfxSprite('glow',c),add:true});for(let i=0;i<12;i++){const a=i/12*Math.PI*2;emit({x,y,z:24*s,vx:Math.cos(a)*rand(1.4,2.4)*s,vy:Math.sin(a)*rand(1.4,2.4)*s,vz:rand(-20,40),life:rand(.3,.5),size:12*s,sprite:pfxSprite('spark',c),add:true});}for(let i=0;i<6;i++)emit({x:x+rand(-.3,.3),y:y+rand(-.3,.3),z:rand(10,30),vz:rand(30,70),life:rand(.6,1),size:rand(6,9),sprite:pfxSprite('star',c),add:true});break;}
  case'tracer':{const dx=e.dx||0,dy=e.dy||0,L=Math.hypot(dx,dy)||1,dur=.22+L*.03;emit({x,y,z:20,vx:dx/dur,vy:dy/dur,vz:e.arc?0:-10/dur,arcH:e.arc?110:0,arcT:dur,life:dur,size:14,sprite:pfxSprite('glow',c),add:true,trail:c,fade:false});
   (PFX.later||=[]).push({at:performance.now()/1000+dur,fn:()=>pfxBurst('castburst',{x:x+dx,y:y+dy,color:c,size:.6})});break;}
  case'bolt':{emit({x,y,z:6,life:.3,size:70,sprite:pfxSprite('glow',e.color||'#b48cff'),add:true});for(let i=0;i<10;i++){const a=rand(0,6.28);emit({x,y,z:6,vx:Math.cos(a)*rand(1,2.5),vy:Math.sin(a)*rand(1,2.5),vz:rand(80,180),g:400,life:rand(.3,.6),size:10,sprite:pfxSprite('spark','#e8e0ff'),add:true});}break;}
 }}
// Projectile hits: sparks for bullets and energy, dust for arrows and stones, fire for shells, rockets and
// firepots, a splash for acid and spores, a flash for spells.
function pfxImpact(e){const k=e.projectileKind,x=e.x,y=e.y,c=e.color||'#d8c8a0';
 if(['shell','rocket','bomb','firepot','flame'].includes(k)){emit({x,y,z:8,life:.25,size:44,sprite:pfxSprite('glow','#ffb040'),add:true});for(let i=0;i<6;i++){const a=rand(0,6.28);emit({x,y,z:rand(4,12),vx:Math.cos(a)*rand(.2,.7),vy:Math.sin(a)*rand(.2,.7),vz:rand(20,60),life:rand(.35,.55),size:rand(12,18),grow:20,sprite:pfxSprite('flame','#ff7a20'),add:true});}for(let i=0;i<4;i++)emit({x,y,z:10,vz:rand(15,35),vx:rand(-.2,.2),vy:rand(-.2,.2),life:rand(.9,1.4),size:rand(14,20),grow:14,sprite:pfxSprite('smoke','#4a4440')});emit({x,y,life:3,size:22,sprite:pfxSprite('scorch'),flat:true});}
 else if(['acid','spore','potion'].includes(k)){for(let i=0;i<7;i++){const a=rand(0,6.28);emit({x,y,z:6,vx:Math.cos(a)*rand(.3,.9),vy:Math.sin(a)*rand(.3,.9),vz:rand(40,90),g:300,life:rand(.4,.7),size:rand(6,9),sprite:pfxSprite('glow',c),add:true});}emit({x,y,z:4,life:.9,size:18,grow:10,sprite:pfxSprite('smoke',c)});}
 else if(['spell','pulse'].includes(k)){emit({x,y,z:10,life:.25,size:34,sprite:pfxSprite('glow',c),add:true});for(let i=0;i<6;i++){const a=rand(0,6.28);emit({x,y,z:10,vx:Math.cos(a)*rand(.6,1.4),vy:Math.sin(a)*rand(.6,1.4),vz:rand(20,60),life:rand(.25,.45),size:9,sprite:pfxSprite('spark',c),add:true});}}
 else if(k==='bullet'){for(let i=0;i<4;i++){const a=rand(0,6.28);emit({x,y,z:12,vx:Math.cos(a)*rand(.6,1.4),vy:Math.sin(a)*rand(.6,1.4),vz:rand(30,80),g:300,life:rand(.15,.3),size:7,sprite:pfxSprite('spark','#ffd890'),add:true});}}
 else if(k!=='melee'){for(let i=0;i<3;i++)emit({x:x+rand(-.15,.15),y:y+rand(-.15,.15),z:3,vz:rand(8,20),life:rand(.5,.8),size:rand(8,12),grow:10,sprite:pfxSprite('smoke','#9a8a70')});}}
function pfxFrame(){const now=performance.now()/1000,dt=Math.min(.05,now-(PFX.last||now));PFX.last=now;
 // new simulation effects start their particles once; fire breath streams for its whole duration
 for(const e of game.effects){if(!isVisible(e))continue;if(!e._pfx&&e.kind==='impact'){e._pfx=1;pfxImpact(e);}if(!e._pfx){e._pfx=1;if(['shockwave','explosion','cloud','stars','speedlines','pillar','dome','portal','coins','castburst','tracer','bolt'].includes(e.kind))pfxBurst(e.kind,e);}
  if(e.kind==='breath'&&e.time>e.max*.25){const L=e.len||3,a=e.face||0,n=Math.ceil(dt*90*(e.size||1));for(let i=0;i<n;i++){const sp=rand(-.5,.5),sv=L/rand(.45,.65);emit({x:e.x+Math.cos(a)*.4,y:e.y+Math.sin(a)*.4,z:e.air?44:18,vx:Math.cos(a+sp)*sv,vy:Math.sin(a+sp)*sv,vz:rand(-30,5),life:rand(.4,.6),size:rand(12,18)*(e.size>2?1.3:1),grow:46,sprite:pfxSprite('flame',e.color||'#ff8a20'),add:true,rot:a,smokeAt:.75});}
   if(Math.random()<dt*20)emit({x:e.x+Math.cos(a)*L*.7,y:e.y+Math.sin(a)*L*.7,z:10,vz:rand(20,50),vx:rand(-.3,.3),vy:rand(-.3,.3),life:rand(1,1.6),size:rand(18,26),grow:16,sprite:pfxSprite('smoke','#3e3a38')});}
  if(e.kind==='target'){const k=1-e.time/e.max;if(k>.7&&!e._missile){e._missile=1;emit({x:e.x,y:e.y,z:320,vz:-320/(e.time||.5),life:e.time||.5,size:22,sprite:pfxSprite('flame','#ff6a20'),add:true,trail:'#ffb060',fade:false,rot:Math.PI});}
   if(e.time<.12&&!e._boom){e._boom=1;pfxBurst('explosion',{x:e.x,y:e.y});pfxBurst('shockwave',{x:e.x,y:e.y,r:e.r||3,color:'#ff9a4a'});}}}
 if(PFX.later?.length){const due=PFX.later.filter(l=>l.at<=now);PFX.later=PFX.later.filter(l=>l.at>now);for(const l of due)l.fn();}
 if(!PFX.list.length)return;ctx.save();
 for(let i=PFX.list.length-1;i>=0;i--){const p=PFX.list[i];p.t+=dt;if(p.t>=p.life){PFX.list.splice(i,1);continue;}
  if(p.orbit){p.orbit.a+=p.orbit.w*dt;if(p.orbit.shrink)p.orbit.r*=1-dt*1.2;}else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vz-=p.g*dt;p.z+=p.vz*dt;if(p.z<0){if(p.bounce){p.z=0;p.vz=-p.vz*p.bounce;}else if(p.g)p.z=0;}}
  p.rot+=p.vr*dt;p.size+=p.grow*dt;
  const wx=p.orbit?p.x+Math.cos(p.orbit.a)*p.orbit.r:p.x,wy=p.orbit?p.y+Math.sin(p.orbit.a)*p.orbit.r:p.y,q=point(wx,wy),k=p.t/p.life;
  let z=p.z;if(p.arcH)z=20+p.arcH*4*k*(1-k);const sx=q.x,sy=q.y-z*zoom,sz=p.size*zoom;
  let sprite=p.sprite;if(p.smokeAt&&k>p.smokeAt)sprite=p.smk||(p.smk=pfxSprite('smoke','#5a4c44'));
  ctx.globalCompositeOperation=p.add&&!(p.smokeAt&&k>p.smokeAt)?'lighter':'source-over';ctx.globalAlpha=Math.max(0,p.fade?Math.min(1,(1-k)*1.6):1)*(p.flat?.7:1);
  if(p.trail){ctx.strokeStyle=p.trail;ctx.lineWidth=3*zoom;ctx.globalAlpha*=.6;ctx.beginPath();ctx.moveTo(sx,sy);const back=point(wx-p.vx*.06,wy-p.vy*.06);ctx.lineTo(back.x,back.y-(z-p.vz*.06)*zoom);ctx.stroke();ctx.globalAlpha/=.6;}
  if(p.flat){ctx.drawImage(sprite,sx-sz,sy-sz*.5,sz*2,sz);continue;}
  if(p.spin){const w=Math.abs(Math.cos(p.t*p.spin));ctx.drawImage(sprite,sx-sz*w/2,sy-sz/2,sz*w,sz);continue;}
  if(p.stretch){ctx.drawImage(sprite,sx-sz/2,sy-sz*p.stretch/2,sz,sz*p.stretch);continue;}
  if(p.rot){ctx.save();ctx.translate(sx,sy);ctx.rotate(p.rot);ctx.drawImage(sprite,-sz/2,-sz/2,sz,sz);ctx.restore();}else ctx.drawImage(sprite,sx-sz/2,sy-sz/2,sz,sz);}
 ctx.restore();}
// Special attacks and powers: deliberately exaggerated effects so a player cannot miss them. Drawn in the
// effect's local frame (origin on the ground, already scaled by zoom). k runs 0 -> 1 over the effect.
const ISO=(dx,dy)=>[(dx-dy)*24,(dx+dy)*12],rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const FX_DRAW={
 castburst(e,k){const s=e.size||1,c=e.color||'#ffd479';ctx.globalAlpha=Math.max(0,1-k)*.7;ctx.strokeStyle=c;ctx.lineWidth=2*s;ctx.beginPath();ctx.ellipse(0,-2,70*k*s,35*k*s,0,0,Math.PI*2);ctx.stroke()},
 shockwave(e,k){const R=(e.r||1.5)*34*1,c=e.color||'#ffd479';ctx.globalAlpha=Math.max(0,1-k)*.8;ctx.strokeStyle=c;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,-2,R*k+6,(R*k+6)*.5,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha*=.5;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-2,R*k*.7+4,(R*k*.7+4)*.5,0,0,Math.PI*2);ctx.stroke()},
 cloud(e,k){return},
 stars(e,k){return},
 speedlines(e,k){return},
 pillar(e,k){const R=(e.r||1.5)*34*0.8,c=e.color||'#ffd479';ctx.globalAlpha=Math.max(0,1-k)*.8;ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-2,R*k+6,(R*k+6)*.5,0,0,Math.PI*2);ctx.stroke();},
 dome(e,k){const R=(e.r||3)*34*1.05,grow=Math.min(1,k*4),sp=meshFx('dome',e.color||'#ffe08a');ctx.globalAlpha=Math.max(0,1-k)*.45;ctx.drawImage(sp,-R*grow,-R*1.05*grow,R*2*grow,R*2*grow);},
 portal(e,k){const R=(e.r||1.5)*34*1.25,sp=meshFx('portal',e.color||'#c8a8ff'),open=Math.min(1,k*5),t=performance.now()/1000;ctx.globalAlpha=Math.min(1,(1-k)*2);ctx.save();ctx.scale(open,open);ctx.drawImage(sp,-R,-R*1.05,R*2,R*2);ctx.restore();
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35*Math.min(1,(1-k)*2);const g=ctx.createRadialGradient(0,-3,0,0,-3,R*.45);g.addColorStop(0,e.color||'#c8a8ff');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,-3,R*.45*open,R*.22*open,Math.sin(t)*.1,0,Math.PI*2);ctx.fill();},
 coins(e,k){return},
 tracer(e,k){return},
 breath(e,k){const L=(e.len||3),a=e.face||0,s=e.size||1,lift=e.air?-46:-20,c=e.color||'#ffa23a',t=performance.now()/60,spread=.55;
  const tip=(ang,d)=>{const [x,y]=ISO(Math.cos(ang)*d,Math.sin(ang)*d);return[x,y+lift*(1-d/L*.7)];};const reach=L*Math.min(1,k*3.2);
  ctx.globalCompositeOperation='lighter';
  for(let layer=0;layer<2;layer++){const j=Math.sin(t+layer*2)*.08,w=spread*(1-layer*.25),[x1,y1]=tip(a-w+j,reach),[x2,y2]=tip(a+w+j,reach),[xm,ym]=tip(a+j,reach*1.08),[ex,ey]=ISO(Math.cos(a)*reach,Math.sin(a)*reach);
   const gr=ctx.createLinearGradient(0,lift,ex,ey+lift*.3);gr.addColorStop(0,layer===2?'#ffffff':'#fff2b0');gr.addColorStop(.35,layer===2?'#fff2b0':c);gr.addColorStop(1,'rgba(200,40,0,0)');
   ctx.globalAlpha=Math.max(0,1-k*k)*(.18+layer*.1);ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,lift);ctx.quadraticCurveTo(x1*.6,y1*.6+lift*.4,x1,y1);ctx.quadraticCurveTo(xm,ym,x2,y2);ctx.quadraticCurveTo(x2*.6,y2*.6+lift*.4,0,lift);ctx.fill();}
  for(let i=0;i<8+4*s;i++){const d=reach*rnd(i+k*7),ang=a+(rnd(i+3)-.5)*spread*1.8,[x,y]=tip(ang,d);ctx.globalAlpha=Math.max(0,1-k)*.9;ctx.fillStyle=i%3?c:'#fff5c0';ctx.beginPath();ctx.arc(x,y-rnd(i+5)*20*k,2+4*rnd(i+1)*(1-k),0,Math.PI*2);ctx.fill();}}
};
// Slowing fields: a tinted ground disc with a bright edge, and for Machine force fields a translucent dome,
// so everyone can see where a field starts and ends.
// shell=false: the ground disc and edge (under everything). shell=true: the dome itself, drawn translucent
// over the units and buildings it covers.
// Living hive: Worker Ants turn into production and defence structures. While building, the ant spins a
// cocoon around itself (no scaffolding) that hatches as the building; finished insect buildings breathe.
const HIVE_MORPH=['inf','armor','air','lab','elite','defense','counter','support','depot','market','dock'];
const hiveMorph=(e,d)=>game.players[e.owner]?.faction==='insects'&&HIVE_MORPH.includes(d?.kind);
const cocooned=u=>{const b=game.entity(u.morphBuilding);return !!b&&b.progress<1&&b.morphBuilder===u.id&&game.time-(b.morphStarted??game.time)>=2;};
// The cocoon is modelled with the same sprite-mesh renderer, materials, light and outline as the buildings,
// in four growth stages; the last shows cracks with light inside, just before it hatches.
const cocoonCache=new Map();
function cocoonArt(stage){const key='cocoon'+stage;if(cocoonCache.has(key))return cocoonCache.get(key);const c=document.createElement('canvas');c.width=480;c.height=440;
 const M=new FractureSpriteMesh(c.getContext('2d'),0,false,{originX:120,originY:181,logicalWidth:240}),tint=FractureArt.tint;
 const silk=tint('#e2d6b2',-stage*6),band='#f7f0d8',shade=tint('#b8a77c',-stage*5);
 // silk mat and the threads that pin the cocoon to the ground
 M.material('cloth');const mat=[];for(let i=0;i<14;i++){const a2=i/14*Math.PI*2,r=34+((i*37)%7);mat.push([Math.cos(a2)*r,Math.sin(a2)*r,.4]);}M.face(mat,'#cfc29c');
 for(let i=0;i<10;i++){const a2=i/10*Math.PI*2+.2;M.seg([Math.cos(a2)*40,Math.sin(a2)*40,.6],[Math.cos(a2)*17,Math.sin(a2)*17,16+(i%3)*6],'#efe5c4',.9);}
 // egg body: broad below, a blunt crown, lofted in rings
 M.material('chitin');M.loft([[0,0,1,17,17],[0,0,8,23,23],[0,0,18,25,25],[0,0,30,24,24],[0,0,41,20,20],[0,0,50,14,14],[0,0,56,7,7],[0,0,59,2,2]],silk,16);
 // wrapped silk bands, each tilted a little
 M.material('cloth');for(const [z,r,tl] of [[9,23.6,2],[17,25.4,-3],[25,25.2,3],[33,23.8,-2],[41,20.6,2.5],[48,15.4,-2]]){let prev=null;for(let i=0;i<=24;i++){const a2=i/24*Math.PI*2,p=[Math.cos(a2)*r,Math.sin(a2)*r,z+Math.sin(a2)*tl];if(prev)M.seg(prev,p,band,1.1);prev=p;}}
 for(let i=0;i<8;i++){const a2=i/8*Math.PI*2+.3;M.seg([Math.cos(a2)*22,Math.sin(a2)*22,6],[Math.cos(a2+.6)*13,Math.sin(a2+.6)*13,52],shade,.7);}
 M.seg([0,0,59],[1.5,-1,66],band,1.6);M.seg([1.5,-1,66],[-.5,1,71],band,1.2);
 if(stage>=3){M.material('glow');for(const [p,q] of [[[18,18,46],[21,15,36]],[[21,15,36],[23,19,26]],[[23,19,26],[22,14,17]],[[12,24,40],[15,22,30]]])M.seg(p,q,'#ffd77a',1.3);}
 M.finish();cocoonCache.set(key,c);return c;}
function drawCocoon(e,d,scale){if(e.morphStarted==null||!e.morphBuilder)return;const age=Math.max(0,game.time-e.morphStarted),wrap=Math.min(1,age/3),k=e.progress,stage=k<.35?0:k<.6?1:k<.85?2:3,sc=d.size*.53*(.2+.8*wrap),pulse=1+.025*Math.sin(game.time*2.2+e.id);
 const origin=e.morphOrigin||e,p0=point(origin.x,origin.y),p1=point(e.x,e.y);ctx.save();ctx.translate((p0.x-p1.x)/zoom*(1-wrap),(p0.y-p1.y)/zoom*(1-wrap));ctx.globalAlpha*=Math.min(1,age/2);ctx.scale(pulse,1/pulse);ctx.drawImage(cocoonArt(stage),-120*sc,-181*sc,240*sc,220*sc);ctx.restore();}
// Cached three-dimensional mechanical parts use the same projection and lighting as the building.
const machineryCache=new Map();
// Reptilian slaves drag a ball and chain. Purely visual: the state lives here (not in the simulation or saves) and never
// blocks movement. The iron ball is heavy: it only moves when the chain pulls taut, hops a little when yanked, and
// settles back with a short bounce. Game time drives it, so it rests while the game is paused.
const ballChains=new Map();
function ballChain(e){let b=ballChains.get(e.id);const L=.62;if(!b||Math.hypot(b.x-e.x,b.y-e.y)>3){b={x:e.x-Math.cos(e.face||0)*L,y:e.y-Math.sin(e.face||0)*L,z:0,vz:0,t:game.time,dragged:0,seen:0};ballChains.set(e.id,b);}
 const dt=Math.max(0,Math.min(.1,game.time-b.t));b.t=game.time;b.seen=game.time;
 const dx=b.x-e.x,dy=b.y-e.y,dist=Math.hypot(dx,dy);if(dist>L){const pull=dist-L;b.x=e.x+dx/dist*L;b.y=e.y+dy/dist*L;b.dragged+=pull;if(b.z===0&&b.dragged>.42){b.dragged=0;b.vz=26+Math.random()*12;}}
 b.vz-=260*dt;b.z+=b.vz*dt;if(b.z<=0){b.z=0;b.vz=Math.abs(b.vz)>18?-b.vz*.32:0;}
 if(ballChains.size>400)for(const [id,v] of ballChains)if(game.time-v.seen>5)ballChains.delete(id);
 const px=((b.x-e.x)-(b.y-e.y))*24,py=((b.x-e.x)+(b.y-e.y))*12;return {px,py,z:b.z,taut:Math.min(1,dist/L),behind:py<-1};}
function drawBallChain(c,vs){const ax=0,ay=-2.5*vs,bx=c.px,by=c.py-c.z-2.4;ctx.save();
 ctx.fillStyle='#0c101266';ctx.beginPath();ctx.ellipse(c.px,c.py+.6,3.2,1.4,0,0,6.28);ctx.fill();
 const sag=(1-c.taut)*3.5;for(let k=1;k<7;k++){const t=k/7,x=ax+(bx-ax)*t,y=ay+(by-ay)*t+Math.sin(t*Math.PI)*sag;ctx.fillStyle=k%2?'#2c3035':'#55595f';ctx.strokeStyle='#101214';ctx.lineWidth=.4;ctx.beginPath();ctx.ellipse(x,y,1.45,1,0,0,6.28);ctx.fill();ctx.stroke();}
 ctx.fillStyle='#26292d';ctx.strokeStyle='#0b0c0d';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(bx,by,2.9,0,6.28);ctx.fill();ctx.stroke();ctx.fillStyle='#8a9098';ctx.beginPath();ctx.arc(bx-.9,by-1,.9,0,6.28);ctx.fill();ctx.restore();}
function drawCollectorMachinery(e,d,scale){if(!d.autonomousRate||e.progress<1)return;const frame=Math.floor((e.extractionPhase||0)*12)%24,key=d.kind+':'+frame;let sprite=machineryCache.get(key);
 if(!sprite){sprite=document.createElement('canvas');sprite.width=480;sprite.height=440;const M=new FractureSpriteMesh(sprite.getContext('2d'),0,false,{originX:120,originY:181,logicalWidth:240}),a=frame*Math.PI/12,deep=d.kind==='deepMine';M.material('metal');
 for(const [x,y,z,r,sign]of (deep?[[-18,19,26,7,1],[-5,19,26,6,-1]]:[[-19,17,24,6,1],[-8,17,24,5,-1]])){M.cylinder(x,y,z,r,2,'#46585e',16,r);for(let k=0;k<10;k++){const t=k*Math.PI/5+a*sign;M.seg([x+Math.cos(t)*(r-1),y+Math.sin(t)*(r-1),z+2],[x+Math.cos(t)*(r+1.3),y+Math.sin(t)*(r+1.3),z+2],'#bdc9c8',2);}for(let k=0;k<4;k++){const t=a*sign+k*Math.PI/2;M.seg([x,y,z+2.3],[x+Math.cos(t)*(r-1),y+Math.sin(t)*(r-1),z+2.3],'#a9b6b7',1);}M.cylinder(x,y,z+2,1.5,2,'#d4ba7c',8,1.5);}
 const lift=Math.sin(a)*3;M.seg([24,16,6],[24,16,24+lift],'#b6c7c7',2);M.box(24,16,22+lift,4,4,3,'#728e96');M.finish();machineryCache.set(key,sprite);}
 ctx.drawImage(sprite,-120*scale,-181*scale,240*scale,220*scale);}

const livingTendrilCache=new Map();
function drawLivingTendrils(e,d,scale){if(game.players[e.owner]?.faction!=='symbiotes'||e.progress<1)return;const phase=Math.floor((game.time/(1+d.size*.35)+e.id*.17)*4)%16;let sprite=livingTendrilCache.get(phase);if(!sprite){sprite=document.createElement('canvas');sprite.width=480;sprite.height=440;const M=new FractureSpriteMesh(sprite.getContext('2d'),0,false,{originX:120,originY:181,logicalWidth:240}),t=phase*Math.PI/8;M.material('chitin');
 for(let j=0;j<7;j++){const a=.2+j*.44,x=Math.cos(a)*33,y=Math.sin(a)*25,wave=Math.sin(t+j*1.8),color=j%2?'#7b8470':'#91846f';let last=[x*.7,y*.7,3];for(let k=1;k<=7;k++){const f=k/7,next=[x+(Math.sin(f*3+j+t)*2.5)*f,y+f*10+Math.cos(t+j)*f*2,2+Math.sin(f*Math.PI)* (8+j%3*3)];M.seg(last,next,color,Math.max(.35,1.8*(1-f)));if(k===4)M.seg(next,[next[0]+3*wave,next[1]+4,next[2]+2],'#adb39a',.45);last=next;}}
 M.finish();livingTendrilCache.set(phase,sprite);}ctx.drawImage(sprite,-120*scale,-181*scale,240*scale,220*scale);}

let honeycomb=null;
function honeycombPattern(){if(honeycomb)return honeycomb;const W=36,Hh=21,c=document.createElement('canvas');c.width=W*2;c.height=Hh*2;const x=c.getContext('2d');
 // Iso-squashed hexagon cells: waxy rims, darker sunken centres, some cells deeper than others.
 const hex=(cx,cy,deep)=>{x.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i+Math.PI/6;x.lineTo(cx+Math.cos(a)*16,cy+Math.sin(a)*9.2);}x.closePath();x.fillStyle='rgba(170,140,60,0.55)';x.fill();x.lineWidth=2.2;x.strokeStyle='rgba(235,205,120,0.8)';x.stroke();
  x.beginPath();x.ellipse(cx,cy+1,deep?7.5:6,deep?4.2:3.4,0,0,Math.PI*2);x.fillStyle=deep?'rgba(40,24,8,0.85)':'rgba(70,45,15,0.7)';x.fill();};
 for(const [cx,cy,d] of [[0,0,1],[W,0,0],[W*2,0,1],[W/2,Hh,0],[W*1.5,Hh,1],[0,Hh*2,1],[W,Hh*2,0],[W*2,Hh*2,1],[-W/2,Hh,0],[W*2.5,Hh,1]])hex(cx,cy,d);
 honeycomb=ctx.createPattern(c,'repeat');return honeycomb;}
// Fields lie on the ground: each one is painted tile by tile at the terrain's own height, over every tile it
// really reaches (a dome or ward reaches less far onto higher or lower ground), with its border following the
// terrain. Pheromone ground is a honeycomb carpet. Machine force fields also show a translucent dome above.
const fieldTileCache=new Map();
function fieldTiles(f){const key=f.id+':'+f.r.toFixed(2)+':'+(game.navVersion||0)+':'+(f.temp?1:0);const hit=fieldTileCache.get(key);if(hit)return hit;
 const n=game.n,me=game.players[0],set=new Set(),r=f.r;for(let ty=Math.max(0,Math.floor(f.y-r));ty<=Math.min(n-1,Math.floor(f.y+r));ty++)for(let tx=Math.max(0,Math.floor(f.x-r));tx<=Math.min(n-1,Math.floor(f.x+r));tx++){const k=ty*n+tx;if(!me.explored[k]||game.tile(tx,ty)?.water)continue;if(game.fieldReaches?game.fieldReaches(f,{x:tx+.5,y:ty+.5,kind:'tile'}):Math.hypot(tx+.5-f.x,ty+.5-f.y)<=r)set.add(k);}
 if(fieldTileCache.size>400)fieldTileCache.clear();fieldTileCache.set(key,set);return set;}
function tilePath(set,edgesOnly){const n=game.n,P=(x,y)=>point(x,y);ctx.beginPath();for(const k of set){const tx=k%n,ty=(k/n)|0;
  if(!edgesOnly){const a=P(tx,ty),b=P(tx+1,ty),c=P(tx+1,ty+1),d=P(tx,ty+1);ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();continue;}
  for(const [dx,dy,x1,y1,x2,y2] of [[0,-1,0,0,1,0],[1,0,1,0,1,1],[0,1,1,1,0,1],[-1,0,0,1,0,0]])if(!set.has((ty+dy)*n+tx+dx)||tx+dx<0||tx+dx>=n){const a=P(tx+x1,ty+y1),b=P(tx+x2,ty+y2);ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);}}}
// A field's outline is a true circle lying on the ground: 64 points around it, each at the terrain's height
// there, pulled inward where a dome or ward reaches less far (higher or lower ground). Cached per field.
const ringCache=new Map();
function fieldRing(f,k=1){const key=f.id+':'+(f.r*k).toFixed(2)+':'+(game.navVersion||0);const hit=ringCache.get(key);if(hit)return hit;const pts=[],R=f.r*k;
 for(let i=0;i<64;i++){const a=i/64*Math.PI*2,c=Math.cos(a),s2=Math.sin(a);let r=R;if(game.fieldReaches&&!f.temp){const g2={...f,r:R};while(r>.5&&!game.fieldReaches(g2,{x:f.x+c*r,y:f.y+s2*r,kind:'tile'}))r-=.25;}pts.push([f.x+c*r,f.y+s2*r]);}
 if(ringCache.size>400)ringCache.clear();ringCache.set(key,pts);return pts;}
function ringPath(pts,start=0,end=pts.length,close=true){ctx.beginPath();for(let i=start;i<=end;i++){const q=pts[((i%pts.length)+pts.length)%pts.length],p=point(q[0],q[1]);i===start?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y);}if(close)ctx.closePath();}
// Wizards: magical. A pulsing glow, an inner ring turning against the outer one, runes lighting up in turn.
function wardEdge(f,ring,t){const inner=fieldRing(f,.8);ctx.globalAlpha=.07+.05*Math.sin(t*1.7+f.id);ctx.fillStyle=f.color;ringPath(ring);ctx.fill();
 ctx.strokeStyle=f.color;ctx.globalAlpha=.85;ctx.lineWidth=2;ctx.setLineDash([3,6]);ctx.lineDashOffset=-t*12;ringPath(ring);ctx.stroke();
 ctx.strokeStyle='#e2d0ff';ctx.lineWidth=2.4;ctx.globalAlpha=.8;ctx.setLineDash([10,8]);ctx.lineDashOffset=t*22;ringPath(inner);ctx.stroke();ctx.setLineDash([]);
 ctx.lineWidth=1.6;for(let i=0;i<64;i+=4){const q=ring[i],p=point(q[0],q[1]),glow=Math.max(0,Math.sin(t*2.6-i/64*Math.PI*6));ctx.globalAlpha=.3+.7*glow;ctx.strokeStyle=glow>.6?'#ffffff':'#d8c4ff';const r=(4+3*glow)*zoom;
  ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.55,0,0,Math.PI*2);ctx.moveTo(p.x-r*.6,p.y);ctx.lineTo(p.x+r*.6,p.y);ctx.moveTo(p.x,p.y-r*.45);ctx.lineTo(p.x+r*.3*Math.sin(i),p.y+r*.45);ctx.stroke();
  if(glow>.85){ctx.globalAlpha=(glow-.85)*4;ctx.fillStyle='#f4ecff';ctx.beginPath();ctx.arc(p.x,p.y-10*zoom*glow,1.6*zoom,0,Math.PI*2);ctx.fill();}}}
// Machines: robotic. A double ring, emitter nodes, and a bright scan beam sweeping round the edge.
function machineEdge(f,ring,t){const inner=fieldRing(f,.94);ctx.globalAlpha=.16;ctx.fillStyle=f.color;ringPath(ring);ctx.fill();
 ctx.strokeStyle=f.color;ctx.globalAlpha=.9;ctx.lineWidth=2.6;ringPath(ring);ctx.stroke();ctx.globalAlpha=.55;ctx.lineWidth=1.2;ctx.setLineDash([2,4]);ringPath(inner);ctx.stroke();ctx.setLineDash([]);
 const head=Math.floor((t*10+f.id)%64);ctx.strokeStyle='#e8fbff';ctx.lineWidth=3.4;ctx.globalAlpha=.9;ringPath(ring,head,head+6,false);ctx.stroke();ctx.globalAlpha=.4;ringPath(ring,head-6,head,false);ctx.stroke();
 for(let i=0;i<64;i+=8){const q=ring[i],p=point(q[0],q[1]),on=Math.abs(((i-head)%64+64)%64)<10;ctx.globalAlpha=on?1:.75;ctx.fillStyle=on?'#ffffff':'#1d3440';ctx.strokeStyle=f.color;ctx.lineWidth=1.4;const w=7*zoom;ctx.fillRect(p.x-w/2,p.y-w*.35,w,w*.7);ctx.strokeRect(p.x-w/2,p.y-w*.35,w,w*.7);}}
// Insects and other organic fields: a soft, slowly wobbling edge.
function organicEdge(f,ring,t){ctx.strokeStyle=f.color;ctx.globalAlpha=.7+.2*Math.sin(t*1.5+f.id);ctx.lineWidth=2;ctx.setLineDash([8,6]);ctx.lineDashOffset=-t*6;ctx.beginPath();for(let i=0;i<=64;i++){const q=ring[i%64],p=point(q[0],q[1]),w=Math.sin(i*.9+t*2)*1.6*zoom;i?ctx.lineTo(p.x,p.y+w):ctx.moveTo(p.x,p.y+w);}ctx.closePath();ctx.stroke();ctx.setLineDash([]);}
const connectedFieldCache=new Map();let connectedFieldGame=null;
function drawFields(shell){if(shell)return;const fields=game.slowFields?.();if(!fields?.length)return;
 if(connectedFieldGame!==game){connectedFieldCache.clear();connectedFieldGame=game;}
 const seen=f=>{if(f.temp)return f.owner===0||game.visible(0,f);const b=game.entity(f.id);return !!b&&(b.owner===0||isVisible(b));},groups=new Map(),t=performance.now()/1000;
 for(const f of fields){if(!seen(f))continue;if(f.texture==='honeycomb')continue;
  const id=(game.players[f.owner]?.team??f.owner)+':'+f.color+':'+(f.temp?f.id:'persistent');if(!groups.has(id))groups.set(id,[]);groups.get(id).push(f);}
 for(const [id,group] of groups){const key=id+':'+(game.navVersion||0)+':'+group.map(f=>[f.id,f.x,f.y,f.r.toFixed(2),f.h].join('/')).join('|');let loops=connectedFieldCache.get(key);if(!loops){loops=FractureFieldGeometry.contours(group,(f,p)=>game.fieldReaches(f,p),game.n);if(connectedFieldCache.size>=32)connectedFieldCache.delete(connectedFieldCache.keys().next().value);connectedFieldCache.set(key,loops);}
  ctx.save();ctx.globalAlpha=.10;ctx.fillStyle=group[0].color;ctx.beginPath();for(const loop of loops){for(let i=0;i<loop.points.length;i++){const q=loop.points[i],p=point(q[0],q[1]);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.closePath();}ctx.fill('evenodd');
  ctx.strokeStyle=group[0].color;ctx.globalAlpha=.65;ctx.lineWidth=1.3;ctx.stroke();ctx.lineJoin='round';ctx.lineCap='round';
  for(const loop of loops){const points=FractureFieldGeometry.arc(loop,t*2.5,Math.min(4,loop.length*.18));ctx.beginPath();points.forEach((q,i)=>{const p=point(q[0],q[1]);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);});ctx.strokeStyle=group[0].burn?'#e2d0ff':'#d8f4ff';ctx.globalAlpha=.85;ctx.lineWidth=2;ctx.stroke();}ctx.restore();}
}
function render(){if(playing&&terrain.ensure){const ready=terrain.ensure(cam,zoom,viewport());pendingView=null;lastReadyView={cam:{...cam},zoom};$('terrainBusy').hidden=ready;terrain.suspendPrefetch=false;}ctx.imageSmoothingEnabled=false;ctx.fillStyle='#0a1117';ctx.fillRect(0,0,world.width,world.height);const v=viewport();ctx.save();ctx.beginPath();ctx.rect(0,v.top,v.w,v.h);ctx.clip();drawGround();window.FractureCampaignLandmarks?.drawGround(ctx,game,point,zoom); if(!game.options.spectate){if(terrain.drawFog)terrain.drawFog(ctx,cam,zoom,v);else{const fog=art.fog(game),n=game.n;ctx.drawImage(fog,(-n*24-48-cam.x)*zoom+v.w/2,(-40-cam.y)*zoom+v.h/2+v.top,fog.width*zoom,fog.height*zoom);}}

 art.liveRendering=true;
 drawFields();
 // Bodies and wreckage are ground detail: living units draw above them.
 for(const e of game.effects){if(e.kind==='corpse'&&isVisible(e)){const p=point(e.x,e.y);drawCorpse(ctx,e,p);}}
 // Wreckage is ground detail: units and newly placed buildings draw above it.
 // Rubble of destroyed buildings stays until built over; it shows wherever the ground has been explored.
 for(const e of [...(game.ruins||[]).filter(r=>game.options.spectate||game.known(0,r)),...game.effects.filter(e=>e.kind==='ruin'&&isVisible(e))]){const d=D.buildings[e.type],f=D.factions[e.faction||e.campaignFaction||game.players[e.owner]?.faction];if(!d||!f)continue;const p=point(e.x,e.y);if(p.x<-200||p.y<-150||p.x>v.w+200||p.y>v.top+v.h+150)continue;const scale=d.size*.53;ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);ctx.globalAlpha=e.at!=null?Math.min(1,Math.max(0,(game.time-e.at)/2)):Math.min(1,e.time/2);const at=(im,al)=>{if(!im||im.width<2||al<=0)return false;const was=ctx.globalAlpha;ctx.globalAlpha=was*al;ctx.drawImage(im,-120*scale,-181*scale,240*scale,220*scale);ctx.globalAlpha=was;return true;};
  // Symbiote remains dry out: fresh until two minutes, drying, dried from about five, and by ten minutes only the
  // pale skeleton is left, for good. Each stage fades into the next (stages are variant + 64*stage, see ruins-art.js).
  if(f.style==='fungal'&&e.at!=null){const age=game.time-e.at,marks=[[120,180],[300,360],[480,600]];let from=0,k=0;for(let i=0;i<3;i++){if(age>=marks[i][1])from=i+1;else if(age>marks[i][0]){from=i;k=(age-marks[i][0])/(marks[i][1]-marks[i][0]);break;}else break;}
   const v=(e.variant||0)%64,A=art.ruin(d,f,v+64*from),B=from<3?art.ruin(d,f,v+64*Math.min(3,from+1)):null;if(from<3&&age>marks[from][0]-30)art.ruin(d,f,v+64*(from+1));/* ask for the next stage ahead of time */
   if(k>0&&B&&B.width>1){at(B,1);at(A,1-k);}else at(A,1);}
  else at(art.ruin(d,f,e.variant||0),1);ctx.restore();}
 art.liveRendering=true;const list=visibleDrawList();const wallMasks=window.FractureFortificationArt?.connectionProfiles(game,list)||new Map();

 for(const e of list){if(e.kind==='unit'&&game.players[e.owner]?.faction==='insects'&&cocooned(e))continue;const coarse=art.project(e.x,e.y,game.height(e.x,e.y)),sx=(coarse.x-cam.x)*zoom+v.w/2,sy=(coarse.y-cam.y)*zoom+v.h/2+v.top;if(sx<-150||sy<-200||sx>v.w+150||sy>v.top+v.h+200)continue;const p=point(e.x,e.y);ctx.save();clipForegroundTerrain(e,wallMasks);ctx.translate(Math.round(p.x),Math.round(p.y));ctx.scale(zoom,zoom);const d=game.def(e),s=selection.includes(e.id),team=colors[e.owner]||'#a4b17d';

 if(e.kind==='resource'){if(e.amount<=0){ctx.globalAlpha=.5;ctx.drawImage(art.resource(e),-19.2,-20,38.4,30);ctx.globalAlpha=1;if(s){ctx.fillStyle='#dbc995';ctx.font='11px Segoe UI';ctx.fillText('Exhausted deposit',-40,-25);}}else ctx.drawImage(art.resource(e),-38.4,-55.2,76.8,72);if(s){ctx.strokeStyle='#c5c795';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,25,12,0,0,6.28);ctx.stroke();}}

 else if(e.kind==='tree'){const covered=list.some(u=>u.kind==='unit'&&isVisible(u)&&Math.abs(u.x-e.x)<2&&Math.abs(u.y-e.y)<2&&u.x+u.y<e.x+e.y);ctx.globalAlpha=covered?.35:1;ctx.drawImage(art.tree(e,game.options),-48,-96);}

 else if(e.kind==='building'&&e.pendingSite){const w=d.size*22;ctx.setLineDash([5,4]);poly(ctx,[[-w*1.6,0],[0,-w*.8],[w*1.6,0],[0,w*.8]],'#89b3c41a',team);ctx.setLineDash([]);ctx.fillStyle='#c6d7d6';ctx.font='10px Segoe UI';ctx.textAlign='center';ctx.fillText('SITE CHECK PENDING',0,-12);}

 else if(e.kind==='building'){const f=D.factions[e.campaignFaction||game.players[e.owner].faction];ctx.globalAlpha=isVisible(e)?1:.5;const w=d.size*22;poly(ctx,[[-w*1.6,0],[0,-w*.8],[w*1.6,0],[0,w*.8]],'#797d5c20');for(let j=0;j<12;j++){ctx.fillStyle=j%2?'#79805a80':'#8e917469';const x=(hash(e.id,j,3)-.5)*w*2.8,y=(hash(e.id,j,5)-.5)*w*.9;ctx.fillRect(x,y,2,2);}

 if(s){poly(ctx,[[-w*1.6,0],[0,-w*.8],[w*1.6,0],[0,w*.8]],null,team);}if(e.progress<1)ctx.globalAlpha*=.35+e.progress*.65;

 const scale=d.size*.53,upgradeJob=e.progress>=1&&e.queue?.find(q=>q.kind==='extension'&&D.extensions[q.type]?.upgradeTo),upgrade=upgradeJob?Math.max(.06,Math.min(.99,1-upgradeJob.remaining/upgradeJob.total)):0;// A deep-mine upgrade shows the collector under scaffolding again, with no side structure.
 if(upgrade){ctx.globalAlpha=isVisible(e)?1:.5;ctx.drawImage(art.construction(d,f,upgrade,false),-120*scale,-181*scale,240*scale,220*scale);}const hive=game.players[e.owner]?.faction==='insects',morphing=e.progress<1&&!e.pendingSite&&hiveMorph(e,d);
 if(e.summoning){ctx.globalAlpha=isVisible(e)?1:.5;const R=d.size*30,sp=meshFx('portal','#ff6a3a');ctx.drawImage(sp,-R,-R*1.05,R*2,R*2);ctx.globalAlpha*=.25+e.progress*.75;}
 else if(e.progress<1&&!hive){ctx.globalAlpha=isVisible(e)?1:.5;ctx.drawImage(art.construction(d,f,e.progress,false),-120*scale,-181*scale,240*scale,220*scale);ctx.globalAlpha*=.35+e.progress*.65;}
 if(morphing){ctx.globalAlpha=isVisible(e)?1:.5;drawCocoon(e,d,d.size*.5);}
 const organic=f.id==='symbiotes',breathe=(hive||organic)&&e.progress>=1&&!morphing;if(breathe){const tt=game.time;ctx.save();const pace=organic?1/(1+d.size*.35):1;ctx.scale(1+(organic?.018:.012)*Math.sin(tt*1.3*pace+e.id),1+(organic?.032:.022)*Math.sin(tt*1.7*pace+e.id*.7));}collectorSpoil(ctx,e,d,false);if(!morphing&&!window.FractureCampaignLandmarks?.drawObject(ctx,game,e,d))ctx.drawImage(FractureArt.paintOwner(art.building(d,f,d.kind==='wall'?(wallMasks.get(e.id)||0):null),team),-120*scale,-181*scale,240*scale,220*scale);
 if(breathe)ctx.restore();drawCollectorMachinery(e,d,scale);drawLivingTendrils(e,d,scale);collectorSpoil(ctx,e,d,true);window.FractureCampaignLandmarks?.drawAdornment(ctx,game,e,d);if((e.progress<1&&!hive&&!e.summoning)||upgrade){ctx.globalAlpha=isVisible(e)?1:.5;ctx.drawImage(art.construction(d,f,e.progress<1?e.progress:upgrade,true),-120*scale,-181*scale,240*scale,220*scale);}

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



 if((s||e.hp<e.maxHp)&&!game.campaign?.scene){ctx.fillStyle='#111a1e';ctx.fillRect(-25,-d.size*37-14,50,4);ctx.fillStyle='#87a86c';ctx.fillRect(-25,-d.size*37-14,50*Math.max(0,e.hp/e.maxHp),4);}if(s&&e.rally&&!['wall','trap'].includes(d.kind)){const r=point(e.rally.x,e.rally.y);ctx.strokeStyle=team+'80';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo((r.x-p.x)/zoom,(r.y-p.y)/zoom);ctx.stroke();ctx.setLineDash([]);}}

 else if(e.kind==='unit'){const f=D.factions[e.campaignFaction||game.players[e.owner].faction],air=d.air&&e.action!=='land',alt=air?23:0,vs=unitScale(lookOf(e,d),e);ellipse(ctx,2,2,d.role==='giant'?17:vs>1?11*vs:6,d.role==='giant'?6:vs>1?4.5*vs:2.7,'#15201b40');if(s){ctx.strokeStyle=team;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,d.role==='giant'?18:vs>1?12*vs:9,d.role==='giant'?7:vs>1?5*vs:4,0,0,6.28);ctx.stroke();}const chain=d.id==='reptilians_u0'&&e.hp>0&&!e.insideMine?ballChain(e):null;if(chain?.behind)drawBallChain(chain,vs);const visual=FractureMotion.visual(e,d,game.time),frame=visual.frame;ctx.save();const hitAge=game.time-(e.hitAt??-10),recoil=hitAge<.24?Math.sin(hitAge/.24*Math.PI)*3:0,thrust=d.range<2&&e.windup?Math.sin((.65-e.windup.time)/.65*Math.PI)*2.5:0;const rx=Math.cos(e.hitFace||0)*recoil+Math.cos(e.face)*thrust,ry=Math.sin(e.hitFace||0)*recoil+Math.sin(e.face)*thrust;ctx.translate(rx-ry,(rx+ry)*.5);if((e.campaignActor||e.campaignEscort)&&window.FractureSceneUI)FractureSceneUI.drawActor(ctx,e,d,f,visual,team,vs,alt,art);else{ctx.drawImage(FractureArt.paintOwner(art.unit(lookOf(e,d),f,e.face,visual.action,frame,d.transport?game.transportLoad(e).length:0),team),-44.8*vs,-69.6*vs-alt,89.6*vs,89.6*vs);if(e.campaignGuise&&e.hp>0)window.FractureCampaignProps?.tell(ctx,e,vs,game.time);}ctx.restore();if(chain&&!chain.behind)drawBallChain(chain,vs);if((s||game.time-e.hitAt<3)&&!game.campaign?.scene){const y=-Math.max(34,30*vs)-alt;ctx.fillStyle='#10171b';ctx.fillRect(-12,y,24,3);ctx.fillStyle=e.hp/e.maxHp>.3?'#8fa77c':'#bc7962';ctx.fillRect(-12,y,24*e.hp/e.maxHp,3);}if(e.carry>0){ctx.fillStyle=['#ada17e','#606254','#87b7ac','#b9a0d1'][e.carryType];ctx.fillRect(4,-12,4,4);}if(e.action==='heal'){ctx.strokeStyle='#8abca47a';ctx.beginPath();ctx.arc(0,-12,9+Math.sin(game.time*4)*2,0,6.28);ctx.stroke();}}

 ctx.restore();}

 drawFields(true);
 for(const e of game.effects){if(e.kind==='ruin'||e.kind==='corpse'||!isVisible(e))continue;const p=point(e.x,e.y);ctx.save();ctx.translate(p.x,p.y);ctx.scale(zoom,zoom);ctx.globalAlpha=Math.min(1,e.time*2);if(e.kind==='impact'){FractureProjectiles.impact(ctx,e);}else if(e.kind==='corpse'){const d=lookOf(e,D.units[e.type]),f=D.factions[e.campaignFaction||game.players[e.owner].faction],vs=unitScale(d,e);ctx.drawImage(FractureArt.paintOwner(art.unit(d,f,e.face,'dead',0),colors[e.owner]||'#a4b17d'),-44.8*vs,-69.6*vs,89.6*vs,89.6*vs);}else if(e.kind==='text'){/* Floating civilization feedback: rises and fades. */const k=1-e.time/e.max,y=-46-k*26;ctx.globalAlpha=Math.min(1,e.time*1.6);ctx.font=(e.big?7:6)+'px Georgia,serif';ctx.textAlign='center';ctx.lineWidth=2;ctx.strokeStyle='#0b0a08';ctx.strokeText(e.text,0,y);ctx.fillStyle=e.color||'#f1dfa6';ctx.fillText(e.text,0,y);}else if(e.kind==='ring'){const k=1-e.time/e.max,r=(e.r||3)*24*(.4+k*.6);ctx.globalAlpha=Math.min(.8,e.time*1.4);ctx.strokeStyle=e.color||'#f1dfa6';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(0,-4,r,r*.5,0,0,Math.PI*2);ctx.stroke();}else if(FX_DRAW[e.kind]){ctx.save();FX_DRAW[e.kind](e,1-e.time/e.max);ctx.restore();}
  else if(e.kind==='target'){const k=1-e.time/e.max,r=(e.r||3)*24,pulse=.5+.5*Math.sin(performance.now()/90);ctx.globalAlpha=.55+.35*pulse;ctx.strokeStyle=e.color||'#ff5a4a';ctx.lineWidth=2.5;ctx.setLineDash([10,6]);ctx.beginPath();ctx.ellipse(0,-2,r,r*.5,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.ellipse(0,-2,r*(1-k),r*.5*(1-k),0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(-r*.3,-2);ctx.lineTo(r*.3,-2);ctx.moveTo(0,-2-r*.15);ctx.lineTo(0,-2+r*.15);ctx.stroke();
   ctx.globalAlpha=.9;ctx.fillStyle='#ffd0c0';ctx.beginPath();ctx.arc(0,-2-260*(1-k)*(1-k),3+4*k,0,Math.PI*2);ctx.fill();}
  else if(e.kind==='bolt'){const k=e.time/e.max;ctx.globalAlpha=Math.min(1,k*2.2);ctx.strokeStyle='#e8e0ff';ctx.lineWidth=3;ctx.beginPath();let x=0,y=-220;ctx.moveTo(x,y);for(let i=0;i<7;i++){x+=(((i*37+e.x*13)%17)-8)*1.6;y+=31;ctx.lineTo(x,y);}ctx.lineTo(0,-2);ctx.stroke();ctx.fillStyle='#d8c8ff';ctx.beginPath();ctx.ellipse(0,-2,26,13,0,0,Math.PI*2);ctx.globalAlpha=k*.6;ctx.fill();}
  else if(e.kind==='slash'){ctx.strokeStyle='#e8d2a2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-12,11,e.face,e.face+1.7);ctx.stroke();}else{const r=(1-e.time/e.max)*(e.kind==='explosion'?20:8)+2;ellipse(ctx,0,-5,r,r*.7,e.kind==='heal'?'#a6d1bc80':'#e6ae6080');ellipse(ctx,0,-7,r*.35,r*.4,'#efdaa1');}ctx.restore();}

 pfxFrame();
 for(const q of game.projectiles){if(!isVisible(q)||q.elapsed<0)continue;/* later rounds of a burst wait (negative elapsed) and are not drawn until fired: drawn early they showed behind and above the shooter */const src=game.entity(q.source),d=src?game.def(src):null,shot=q.shot||{...FractureProjectiles.categories[q.weapon||'spell'],kind:q.weapon||'spell',muzzle:{x:20,y:0,z:24}},a=q.face??Math.atan2(q.toY-q.fromY,q.toX-q.fromX),vs=unitScale(d,src),m=shot.kind==='bomb'?shot.muzzle:d&&!q.building?(art.releaseUnit(d,D.factions[d.faction],a).weaponMuzzle||shot.muzzle):shot.muzzle,facing=Math.round(a/(Math.PI/4))*Math.PI/4,ca=Math.cos(facing),sa=Math.sin(facing),ox=q.building?0:(m.x*ca-m.y*sa)*.0266667*vs,oy=q.building?0:(m.x*sa+m.y*ca)*.0266667*vs,start=point(q.fromX+ox,q.fromY+oy),end=point(q.toX,q.toY),t=Math.min(1,q.elapsed/q.flight),launch=(q.building?(d?.size||1)*35:m.z*.8*vs+(q.air?23:0))*zoom,arc=shot.arc*zoom;

 const ground=shot.kind==='bomb',drop=ground?t*t:t,impactY=end.y-(ground?0:12*zoom),x=start.x*(1-t)+end.x*t,y=start.y*(1-t)+impactY*t-launch*(1-drop)-Math.sin(t*Math.PI)*arc,dx=end.x-start.x,dy=impactY-start.y+launch*(ground?2*t:1)-Math.cos(t*Math.PI)*Math.PI*arc;drawProjectile(shot,x,y,a,q.elapsed);}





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
 // Attack markers: a flashing X where each 'under attack' alert came from, kept 8 s so there is time to hear the
 // warning, look and jump there (click the minimap). Red for the base, orange for units in the field.
 for(const m of game.attackMarks||[]){const age=game.time-m.time;if(age<0||age>=8)continue;const on=Math.floor(age*3)%2===0||age>5,x=ox+m.x*scale,y=10+m.y*scale,r=6+(age<1?(1-age)*6:0);mc.save();mc.globalAlpha=on?1:.35;mc.strokeStyle=m.base?'#ff3b2f':'#ffad33';mc.lineWidth=2.4;mc.beginPath();mc.moveTo(x-r*1.3,y);mc.lineTo(x+r*1.3,y);mc.moveTo(x,y-r*1.3);mc.lineTo(x,y+r*1.3);mc.stroke();/* drawn as + in map space: the minimap is turned 45 degrees, so it shows as an X */mc.strokeStyle='#000';mc.lineWidth=.8;mc.stroke();mc.restore();}
 {const m=game.defectorMark,t=m&&game.time<m.until&&game.entity(m.id);if(t&&t.hp>0){const x=ox+t.x*scale,y=10+t.y*scale,r=5+2*Math.sin(game.time*5);mc.save();mc.strokeStyle='#f4e36a';mc.lineWidth=2;mc.beginPath();mc.arc(x,y,r,0,Math.PI*2);mc.stroke();mc.restore();}}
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

function button(label,detail,callback,disabled=false,tip='',icon=null){const host=$('actions');let b=[...host.querySelectorAll('button.action')].find(x=>x.dataset.actionLabel===label&&x.dataset.faction===game.players[0].faction);const fresh=!b;if(fresh){b=document.createElement('button');b.dataset.actionLabel=label;b.dataset.faction=game.players[0].faction;b.className='action';}actionUsed.add(b);b.classList.remove('active');b.disabled=disabled;b.dataset.tip=tip||(label==='Cancel foundation'?'Remove this unfinished building and refund 75% of its construction cost.':label);b.setAttribute('aria-description',b.dataset.tip);const text=b.querySelector('div')||document.createElement('div');const markup=`<strong>${label}</strong><small>${detail}</small>`;if(text.innerHTML!==markup)text.innerHTML=markup;// Worker counts ("2 / 4", "3 assigned", "1 / 6 inside") sit in a small tag above the icon, since the label is hidden.
{const m=String(detail??'').match(/^\s*(\d+\s*\/\s*\d+|\d+)(?=\s*(?:$|assigned|inside|workers?|miners?))/i);let c=b.querySelector('.count');if(m){if(!c){c=document.createElement('span');c.className='count';b.appendChild(c);}const v=m[1].replace(/\s+/g,'');if(c.textContent!==v)c.textContent=v;}else if(c)c.remove();}// Every button carries a silhouette icon: its unit or building, else its order (see src/icons.js).
 if(fresh&&window.FractureIcons){const I=window.FractureIcons,item=icon?.kind==='research'?I.forResearch(icon.def,FD):icon?.kind==='extension'?I.forExtension(icon.def,FD):icon?.def?I.choose(icon.def):I.forOrder(label),fac=game.players[0].faction;
  // No two buttons on screen look alike: a clash with a button already shown gets a distinguishing badge.
  const others=[...host.querySelectorAll('button.action[data-sig]')].filter(x=>x!==b),shown=new Set(others.map(x=>x.dataset.sig)),same=icon?.def?.id&&others.some(x=>x.dataset.defid===icon.def.id);b.dataset.defid=icon?.def?.id||'';if(!same&&shown.has(I.signature(item)))for(const badge of ['upgrade','magic','fire','rune','elite','heavy','aa','siege','scout','support','blood','acid','naval','air','merchant','worker','em_'+fac]){if(!shown.has(item.glyph+'|'+badge)){item.badge=badge;break;}}
  b.dataset.sig=I.signature(item);const c=I.paint(item,fac,52);if(c){const k=c.cloneNode();k.getContext('2d').drawImage(c,0,0);k.className='icon';b.appendChild(k);}}
 b.dataset.title=label;b.dataset.cost=detail||'';if(!text.parentNode)b.appendChild(text);b.onclick=callback;if(fresh)host.appendChild(b);return b;}

// Powers panel: one place, always one click away (top bar or key P), listing the patron choice and every power
// this civilization has, with where each is researched, a button to research it, and a button to cast it.
const powersUI={open:false,at:0};
function setupPowersButton(){if($('powersButton'))return;const idle=$('idleWorkers');if(!idle)return;const b=document.createElement('button');b.id='powersButton';b.className=idle.className.replace(/\balert\b/,'');b.innerHTML='<b>✦</b> POWERS';b.title='Powers (P): choose your patron, research powers and cast them.';b.style.cssText='margin-left:8px;padding:0 10px;letter-spacing:.08em;font-size:11px';b.onclick=()=>togglePowers();idle.after(b);
 const tb=document.createElement('button');tb.id='treeButton';tb.className=b.className;tb.innerHTML='<b>☷</b> TREE';tb.title='Civilization tree (T): every building, unit, technology and power, and what each needs.';tb.style.cssText=b.style.cssText;tb.onclick=()=>window.FractureCivTree?.toggle(game.players[0].faction);b.after(tb);
 addEventListener('keydown',ev=>{if(!playing||ev.target.closest?.('input,textarea,select')||ev.ctrlKey||ev.metaKey||ev.altKey)return;if((ev.key==='t'||ev.key==='T')&&!selected().some(x=>x.kind==='unit'))window.FractureCivTree?.toggle(game.players[0].faction);});
 const st=document.createElement('style');st.textContent='#powersPanel{position:fixed;top:64px;right:330px;width:440px;max-height:72vh;overflow:auto;z-index:40;background:rgba(12,16,20,.97);border:1px solid #6b5a33;box-shadow:0 8px 30px rgba(0,0,0,.6);padding:12px 14px;color:#e8dcc0;font:12px Georgia,serif}#powersPanel h3{margin:10px 0 6px;font:600 11px Georgia,serif;letter-spacing:.14em;color:#d9b46a;text-transform:uppercase;border-bottom:1px solid #3a3222;padding-bottom:3px}#powersPanel .pw{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:7px 0;border-bottom:1px solid #222}#powersPanel .pw b{color:#f3e6c4}#powersPanel .pw small{grid-column:1;color:#b9ad92;line-height:1.35}#powersPanel .pw .st{grid-column:1;color:#8fd3ff;font-size:11px}#powersPanel button.pa{grid-row:1/span 3;grid-column:2;align-self:center;min-width:96px;padding:6px 8px;background:#2a2416;color:#f3e6c4;border:1px solid #9c8346;cursor:pointer;font:600 11px Georgia,serif}#powersPanel button.pa:disabled{background:#15171a;color:#5c5a55;border-color:#2c2c2c;cursor:not-allowed}#powersPanel .close{float:right;background:none;border:0;color:#d9b46a;font-size:16px;cursor:pointer}#powersPanel p.help{color:#b9ad92;margin:4px 0 8px;line-height:1.4}';document.head.appendChild(st);
 const pnl=document.createElement('div');pnl.id='powersPanel';pnl.hidden=true;document.body.appendChild(pnl);
 pnl.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;const t=ev.target.closest('button');if(t?.disabled)return;if(!t)return;if(t.classList.contains('close'))return togglePowers(false);const a=t.dataset.act;
  if(a==='research'){execute(game.queue(+t.dataset.b,t.dataset.id,'research'));}
  else if(a==='cast'){if(t.dataset.target==='point'){mode='power:'+t.dataset.b+':'+t.dataset.key;toast(t.dataset.name+': click an area you can see.');togglePowers(false);}else execute(game.usePower(+t.dataset.b,t.dataset.key,null,[]));}
  powersUI.at=0;renderPowers();});
 addEventListener('keydown',ev=>{if(!playing||ev.target.closest?.('input,textarea,select')||ev.ctrlKey||ev.metaKey||ev.altKey)return;if(ev.key==='p'||ev.key==='P'){if(selected().some(x=>x.kind==='unit'))return;togglePowers();}});}
function togglePowers(v){powersUI.open=v??!powersUI.open;const pnl=$('powersPanel');if(pnl)pnl.hidden=!powersUI.open;powersUI.at=0;if(powersUI.open)renderPowers();}
function renderPowers(){const pnl=$('powersPanel');if(!pnl||!powersUI.open)return;powersUI.at=performance.now();const p=game.players[0],f=FD.factions[p.faction],esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const own=type=>game.entities.filter(b=>b.owner===0&&b.kind==='building'&&b.type===type&&b.hp>0&&b.progress>=1);const queued=id=>game.entities.some(b=>b.owner===0&&b.queue?.some(q=>q.type===id));
 const favor=f.counter?esc(f.counter)+': '+Math.floor(p.special||0):'';const row=(name,desc,status,btn)=>`<div class="pw"><b>${esc(name)}</b>${btn}<small>${esc(desc)}</small><span class="st">${esc(status)}</span></div>`;
 const researchBtn=(r,label)=>{if(queued(r.id))return'<button class="pa" disabled>Researching…</button>';const host=own(r.building)[0];if(!host)return`<button class="pa" disabled>Build ${esc(FD.buildings[r.building]?.name)}</button>`;const miss=game.missing(0,r);return`<button class="pa" data-act="research" data-b="${host.id}" data-id="${r.id}" ${miss.length||!game.affordable(0,r.cost)?'disabled':''}>${esc(label)}<br><small>${esc(price(r.cost))}</small></button>`;};
 let html=`<button class="close" title="Close (P)">✕</button><b style="font-size:14px;letter-spacing:.12em">POWERS</b> <span style="color:#d9b46a;margin-left:8px">${favor}</span><p class="help">1. Choose a patron at your ${esc(f.buildings.find(b=>b.kind==='hq')?.name)}. 2. Research a power. 3. Cast it here or from its building's Orders tab. Patron powers cost ${esc(f.counter||'favor')}; signature and building powers cost resources.</p>`;
 // Patron
 const patrons=f.research.filter(r=>r.kind==='patron'),chosen=patrons.find(r=>p.tech.includes(r.id));html+='<h3>Patron</h3>';
 if(!chosen)for(const r of patrons)html+=row(r.name.replace('Patron: ',''),r.description,(r.role?r.role[0].toUpperCase()+r.role.slice(1)+' power':'')+(queued(r.id)?' · choosing…':''),researchBtn(r,'Choose'));
 else html+=row(chosen.name.replace('Patron: ',''),chosen.description,'Your patron','<span></span>');
 // Powers
 const groups=[['Patron power',pd=>pd.patron],['Signature power',pd=>pd.signature],['Building powers',pd=>!pd.patron&&!pd.signature]];
 for(const [title,test] of groups){let part='';for(const b of f.buildings)for(const pd of (b.powers||[]).filter(test)){const r=FD.research[pd.requires];
   if(pd.patron){const pat=r?.requires?.find(x=>FD.research[x]?.kind==='patron');if(chosen&&pat!==chosen.id)continue;if(!chosen){part+=row(pd.name,pd.description,'Needs '+(FD.research[pat]?.name||'its patron').replace('Patron: ',''),'<button class="pa" disabled>Choose patron</button>');continue;}}
   if(r&&!p.tech.includes(r.id)){part+=row(pd.name,pd.description,'Researched at the '+(FD.buildings[r.building]?.name||b.name),researchBtn(r,'Research'));continue;}
   const hosts=own(b.id);if(!hosts.length){part+=row(pd.name,pd.description,'Cast from the '+b.name,`<button class="pa" disabled>Build ${esc(b.name)}</button>`);continue;}
   const info=hosts.map(h=>({h,i:game.powerInfo(h).find(x=>x.key===pd.key)})).filter(x=>x.i).sort((a,c)=>a.i.wait-c.i.wait)[0];if(!info)continue;const i=info.i;
   const status=i.wait>0?'Recharging: '+Math.ceil(i.wait)+' s':i.needs?i.needs:'Ready';part+=row(pd.name,pd.description,status,`<button class="pa" data-act="cast" data-b="${info.h.id}" data-key="${esc(pd.key)}" data-target="${esc(i.target)}" data-name="${esc(pd.name)}" ${i.wait>0||i.needs||!game.affordable(0,i.cost)?'disabled':''}>${i.target==='point'?'Target':'Cast'}${i.cost.some(Boolean)?'<br><small>'+esc(price(i.cost))+'</small>':''}</button>`);}
  if(part)html+='<h3>'+title+'</h3>'+part;}
 if(pnl.dataset.html!==html){pnl.innerHTML=html;pnl.dataset.html=html;}}
function updateUI(){if(!playing)return;setupPowersButton();if(powersUI.open&&performance.now()-powersUI.at>500)renderPowers();$('scoreboard').innerHTML=FractureScoreUI.board(game);$('scoreboard').hidden=!!game.campaign;const p=game.players[0],f=D.factions[p.faction],list=selected(),e=list[0],d=e?game.def(e):null;$('resources').innerHTML=p.stock.map((n,i)=>`<div class="resource" title="${names[i]}"><i class="ico">${symbols[i]}</i><div><small>${names[i]}</small><b>${Math.floor(n)}</b></div></div>`).join('')+`<div class="resource" title="POPULATION"><i class="ico">${hudIcons.pop}</i><div><small>POPULATION</small><b>${Number(game.populationExact(0).toFixed(2))} / ${game.capacity(0)}</b></div></div>`+`<div class="resource" title="TRADE CREDITS"><i class="ico">${hudIcons.credits}</i><div><small>TRADE CREDITS</small><b>${Math.floor(p.tradeCredits||0)}</b></div></div>`+(f.counter?`<div class="resource favor" data-tip="${f.counter.toUpperCase()}${f.favorHow?'\n'+f.favorHow:''}"><div><small>${f.counter.toUpperCase()}</small><b>${Math.floor(p.special||0)}</b></div></div>`:'');{const n=idleWorkers().length,b=$('idleWorkers');b.querySelector('b').textContent=n;b.classList.toggle('alert',n>0);}$('clock').textContent=Math.floor(game.time/60).toString().padStart(2,'0')+':'+Math.floor(game.time%60).toString().padStart(2,'0');$('factionLabel').textContent=f.name;$('mapseed').textContent='SEED '+game.options.seed;$('pause').textContent=game.paused?'\u25B6':'\u2161';

 let title='No selection',details='Click a unit or drag to select a group.',stats='';if(e?.kind==='resource'){title=names[e.resource];details=e.amount<=0?'EXHAUSTED \u00B7 research Subsurface Extraction for a worker-operated deep facility':`${Math.ceil(e.amount)} remaining \u00B7 finite deposit`;stats=e.amount<=0?'':game.collectorOn(e,0)?'Collector ready \u00B7 right-click with workers.':'Build '+game.collectorName(e.resource)+' on this deposit before it can be mined.';}else if(e){title=list.length>1?list.length+' units selected':e.campaignName||lookOf(e,d).name;details=e.kind==='unit'?(d.bomber?'BOMBER':d.role.toUpperCase())+' \u00B7 '+D.factions[e.campaignFaction||game.players[e.owner].faction].name:e.progress<1?'UNDER CONSTRUCTION \u00B7 '+Math.floor(e.progress*100)+'%':d.kind.toUpperCase()+(e.extension?' \u00B7 '+e.extension:'');stats=e.kind==='unit'?`ATK ${d.damage} \u00B7 ARM ${d.armor||0} \u00B7 RANGE ${d.range}<br>${e.blockReason||e.order?.kind||'Standing by'}`:d.kind==='defense'?'ATK 23 \u00B7 RANGE 8 \u00B7 ground & air':e.kind==='building'&&e.queue.length?e.queue.length+' queued':'Right-click ground to set rally point';}

 if(e?.gateId){title='Gate';details='FRIENDLY PASSAGE';stats='Opens for friendly ground units. Enemy ground units remain blocked.';}
 if(e?.campaignName){const hint=window.FractureCampaignUI?.siteHint(e);if(hint)stats=hint;}
 if(e?.kind==='unit'&&d.worker&&e.owner===0&&f.favorHow&&f.buildings.some(x=>x.workerActivity)){const h=t=>String(t??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));stats+='<br><strong>'+h(f.counter)+':</strong> '+h(f.favorHow);}if(e?.kind==='unit'&&d.damage>0&&!d.worker){const counter=FractureHelp.unit(d).match(/Strong against: ([^.]+)/);if(counter)stats+='<br><strong>Strong against:</strong> '+counter[1];}
 // Special attacks and rules, spelled out on the unit itself so players know what they are.
 if(e?.kind==='unit'){const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]);if(d.abilityName)stats+='<br><strong>Special: '+esc(d.abilityName)+'</strong> (Q) — '+esc(d.abilityText||'');for(const t of d.traitText||[]){const m=/^([^:]{2,40}):\s*(.*)$/.exec(t);stats+='<br><strong>'+esc(m?m[1]:'Trait')+'</strong> — '+esc(m?m[2]:t);}}
 if(e?.kind==='building'&&['extractor','deepMine'].includes(d.kind)){const node=game.collectorDeposit(e),label=names[D.resources.indexOf(d.resource)];stats+='<br>'+ (d.kind==='deepMine'?label+': renewable deep extraction':node?label+': '+Math.ceil(Math.max(0,node.amount)).toLocaleString()+' remaining / '+Math.ceil(node.maxAmount??node.amount).toLocaleString()+(node.amount<=0?' - exhausted; upgrade to deep mining':''): 'No deposit beneath this collector');}
 if(e?.kind==='unit'&&d.air)stats+='<br>Endurance: '+Math.ceil(e.flight||0)+' / '+Math.ceil(game.flightEndurance(e))+' seconds'+(e.returning?' - returning to refuel':'');
 if(e?.kind==='resource')stats+='<br>'+ (game.options.layout==='narrows'?'Plateau level '+(1+Math.floor(game.height(e.x,e.y)/3)):'Ground elevation '+game.height(e.x,e.y));
 $('selection').innerHTML=`<canvas id="portrait" width="90" height="90"></canvas><div><h3>${title}</h3><p>${details}</p>${e&&e.kind!=='resource'?`<div class="hp"><div style="width:${Math.max(0,e.hp/e.maxHp*100)}%"></div></div><p>${Math.ceil(e.hp)} / ${e.maxHp} HP</p>`:''}<p>${stats}</p></div>`;

 if(e){const c=$('portrait').getContext('2d');c.imageSmoothingEnabled=false;const own=e.campaignActor&&window.FractureCastArt?.has(e.campaignActor)&&FractureCastArt.portrait(e.campaignActor,art);if(own){c.imageSmoothingEnabled=true;c.drawImage(own,0,0,90,90);}else if(e.kind==='unit')c.drawImage(FractureArt.paintOwner(art.unit(lookOf(e,d),D.factions[e.campaignFaction||game.players[e.owner].faction],0,'idle',0),colors[e.owner]||'#a4b17d'),54,51,228,228,0,0,90,85);else if(e.kind==='building')c.drawImage((e.gateId?art.gatePortrait(d,D.factions[e.campaignFaction||game.players[e.owner].faction],e.gateAngle,colors[e.owner]||'#a4b17d'):FractureArt.paintOwner(art.building(d,D.factions[e.campaignFaction||game.players[e.owner].faction]),colors[e.owner]||'#a4b17d')),10,80,450,350,0,10,90,68);else if(e.kind==='resource')c.drawImage(art.resource(e),0,0,90,85);}

 // Offer only the tabs the current selection can use: nothing selected means no commands at all.
 {const units=ownUnits(),own=e?.kind==='building'&&e.owner===0?e:null,avail=new Set();if(units.length||own)avail.add('orders');if(game.players[0].faction==='infernal'?!units.length&&!own:workers().length)avail.add('build');if(own&&f.units.some(u=>u.building===e.type))avail.add('train');if(own&&(f.research.some(r=>r.building===e.type)||f.extensions.some(x=>x.building===e.type)))avail.add('research');if(!avail.has(tab))tab=['train','research','build','orders'].find(t=>avail.has(t))||null;$('tabs').hidden=!avail.size;document.querySelectorAll('#tabs button').forEach(b=>b.hidden=!avail.has(b.dataset.tab));}
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));actionUsed=new Set();$('actions').querySelectorAll('.hint').forEach(h=>h.remove());if(tab!=='build')$('actions').querySelectorAll('.build-heading').forEach(h=>h.remove());$('queue').replaceChildren();

 if(e?.owner===0&&d?.kind==='wall'&&!e.gateId){const gate=game.gatePlan(e.id,0);button('Convert to gate','3 WALL SECTIONS',()=>{const r=game.convertWallToGate(e.id,0);execute(r);if(r.ok)toast('Gate ready. Friendly units can pass.');},!gate.ok,gate.ok?'Instantly convert this wall section and one neighbor on each side. No worker or extra cost. Existing damage is preserved.':gate.reason);}
 if(tab==='orders'){const units=ownUnits();for(const spell of game.collaborativeSpells(units.map(u=>u.id)))button(spell.name,'COMBINE SPELLS',()=>execute(game.castCollaborative(spell.ids,spell.key)),false,'Combines nearby casters and consumes every participant’s special ability cooldown.');
 for(const b of game.entitiesByKind('building').filter(b=>b.owner===0&&b.hp>0&&b.progress>=1&&D.buildings[b.type]?.workerActivity)){const a=D.buildings[b.type].workerActivity,assigned=game.activityWorkers(b);if(units.some(u=>game.def(u).worker))button(a.label+' at '+game.def(b).name,assigned.length+' / '+a.capacity,()=>execute(game.assignActivity(units.map(u=>u.id),b.id)),assigned.length>=a.capacity,a.label+' generates '+a.rate+' '+a.resource+' per second per assigned worker.',{def:game.def(b)});if(e===b&&!units.some(u=>game.def(u).worker))button(a.label+' here',assigned.length+' / '+a.capacity+' workers',()=>choose(assigned.map(u=>u.id)),!assigned.length,assigned.length+' of '+a.capacity+' places taken. Each '+a.label.toLowerCase()+'ing worker generates '+a.rate+' '+a.resource+' per second. Select workers and right-click this building to add more.',{def:game.def(b)});if(e===b)for(const u of assigned)button(game.def(u).name+' #'+u.id,a.label,()=>choose([u.id]),false,'Select this worker to reassign or stop.',{def:game.def(u)});}
if(e?.owner===0&&game.canUproot?.(e)){if(e.crawling)button('Take root','Root here',()=>execute(game.takeRoot(e.id)),false,'Stop and take root here (6 seconds). Right-click the ground to keep crawling.').classList.add('order-btn');else button('Uproot','Crawl',()=>execute(game.uproot(e.id)),false,'The building uproots: right-click the ground to crawl there, and it takes root where it stops. While crawling it cannot produce or research.').classList.add('order-btn');}
 if(e?.owner===0&&e.kind==='building'&&game.garrisonCapacity?.(e)){const g0=game.garrisonOf(e).length;button('Release garrison',g0+' / '+game.garrisonCapacity(e)+' inside',()=>execute(game.releaseGarrison(e.id)),!g0,'Infantry inside fire out of the building with +1 range. Right-click this building with infantry selected to garrison it.').classList.add('order-btn');}if(e?.owner===0&&e.kind==='building')for(const pw of game.powerInfo(e)){const pb=button(pw.name,pw.wait>0?Math.ceil(pw.wait)+' s':pw.cost.some(Boolean)?price(pw.cost):'POWER',()=>{if(pw.target==='point'){mode='power:'+e.id+':'+pw.key;toast(pw.name+': click an area you can see.');}else execute(game.usePower(e.id,pw.key,null,units.map(u=>u.id)));uiAt=0;},pw.wait>0||!game.affordable(0,pw.cost)||!!pw.needs,pw.name+'\n'+pw.description+(pw.cooldown?'\nRecharge: '+pw.cooldown+' s':'')+(pw.cost.some(Boolean)?'\nCost: '+price(pw.cost):'')+(pw.needs?'\n'+pw.needs:''));pb.classList.add('order-btn');}if(e?.owner===0&&d?.air)for(const field of game.eligibleAirfields(e))button('Refuel: '+game.def(field).name,Math.round(dist(e,field))+' tiles',()=>execute(game.selectRefuelField(e,field.id)),false,'Choose this eligible aviation facility. Return flight uses no endurance.');if(units.some(u=>game.def(u).disarmsMines))button('Clear mines','INSPECT AREA',()=>{mode='clearMines';toast('Choose a small area to inspect. Dismantling takes 12 seconds per mine.');},false,'Specialist infantry inspect nearby ground and dismantle concealed enemy mines. Each mine takes 12 uninterrupted seconds; these soldiers are vulnerable while working. A normal move order risks detonation.');if(units.some(u=>game.def(u).transport))button('Unload passengers','U',()=>{mode='unload';toast('Choose an open landing area beside the transport.');},false,'Move beside a shoreline or open ground, then choose where your actual passengers should disembark.');if(units.some(u=>game.def(u).role==='scout')){const scouts=units.filter(u=>game.def(u).role==='scout'),active=scouts.every(u=>u.autoExplore);const b=button(active?'Stop exploring':'Auto-explore',active?'ACTIVE':'SCOUTS',()=>{game.order(scouts.map(u=>u.id),{kind:active?'stop':'explore'});mode=null;uiAt=0;},false,'Scouts automatically explore reachable undiscovered terrain and avoid known enemy positions. Any new movement order, Hold or Stop cancels exploration.');b.classList.add('order-btn');if(active)b.classList.add('active');}if(units.length){for(const [label,key,order] of [['Move','M','move'],['Attack move','A','attackMove'],['Hold position','H','hold'],['Stop','S','stop'],['Patrol','P','patrol'],['Field ability','Q','ability']]){const info=order==='ability'?units.map(u=>game.abilityInfo(u)).find(Boolean):null;const b=button(info?info.name:label,info?(info.target==='toggle'?(info.on?'ON':'OFF'):info.ready?'Q':'RECHARGING'):key,()=>{if(order==='ability'){if(info&&['enemy','point'].includes(info.target)){mode='ability';toast(info.name+': click a '+(info.target==='enemy'?'target':'location')+'.');}else game.ability(units.map(u=>u.id));}else if(['hold','stop'].includes(order))game.order(units.map(u=>u.id),{kind:order});else mode=order;uiAt=0;},!units.length,FractureHelp.orders[order]);b.classList.add('order-btn');}

 for(const name of ['line','column','wedge','circle','open']){const b=button(name==='open'?'Scatter':name[0].toUpperCase()+name.slice(1),'FORMATION',()=>{formation=name;uiAt=0;},!units.length,FractureHelp.formations[name]);b.classList.add('order-btn');if(formation===name)b.classList.add('active');}$('actions').insertAdjacentHTML('beforeend','<div class="hint">Right-drag to face your formation.<br>Ctrl + number saves. Shift + number adds a saved group.</div>');}}

 const need=(d,host)=>{const l=game.requirementLabels(0,d,host);return l.length?'\nRequires:\n'+l.map(s=>'\u2022 '+s).join('\n'):'';};
 if(tab==='build'){const host=$('actions'),groups=[['Economy',['hq','house','extractor','depot','market','dock']],['Military',['inf','armor','air','counter','support']],['Research',['lab','elite']],['Defense',['defense','wall','trap']]],shown=f.buildings.filter(b=>b.kind!=='deepMine'&&(!game.campaign||!FractureCampaign.restriction(game,b,'building'))),placed=new Set();
 const want=[],section=(name,list)=>{if(!list.length)return;let h=host.querySelector('.build-heading[data-group="'+name+'"]');if(!h){h=document.createElement('div');h.className='build-heading';h.dataset.group=name;h.textContent=name;}want.push(h);for(const b of list){placed.add(b.id);const summon=game.players[0].faction==='infernal',missing=game.missing(0,b),disabled=(!workers().length&&!summon)||!game.affordable(0,b.cost)||missing.length;want.push(button(b.name,price(b.cost),()=>{buildType=b.id;mode=null;toast('Place '+b.name+'. Right-click cancels.');},disabled,b.name+'\n'+FractureHelp.building(b,f)+'\n\n'+price(b.cost)+'\n'+b.time+' seconds'+need(b)+(summon?'\nSummoned: place it within 9 tiles of any of your demons or buildings; no worker needed.':!workers().length?'\nSelect a worker.':''),{kind:'building',def:b}));}};
 const resourceOrder=b=>b.kind==='extractor'?D.resources.indexOf(b.resource):-1;
 for(const [name,kinds] of groups)section(name,shown.filter(b=>kinds.includes(b.kind)).sort((x,y)=>kinds.indexOf(x.kind)-kinds.indexOf(y.kind)||resourceOrder(x)-resourceOrder(y)));
 section('Other',shown.filter(b=>!placed.has(b.id)));
 for(const h of host.querySelectorAll('.build-heading'))if(!want.includes(h))h.remove();
 const current=[...host.children].filter(e=>want.includes(e));if(current.length!==want.length||current.some((e,i)=>e!==want[i]))for(const e of want)host.append(e);}

 if(['train','research'].includes(tab)){if(!e||e.kind!=='building'||e.owner!==0){$('actions').innerHTML='<div class="hint">Select one of your buildings to see its units and technologies. Each production branch has its own requirements.</div>';}else if(tab==='train'){const options=f.units.filter(u=>u.building===e.type&&(!game.campaign||!FractureCampaign.restriction(game,u,'unit')));for(const u of options){const miss=game.missing(0,u,e),disabled=game.isMerchant(u)&&game.merchantCount(0)>=game.merchantLimit||e.progress<1||miss.length||!game.affordable(0,u.cost)||p.special<(u.special||0)||game.populationExact(0)+u.pop*(u.brood||1)>game.capacity(0)+1e-6&&!game.lastBuilderExempt?.(0,u);button(u.name,price(u.cost)+(u.special?' \u00B7 '+u.special+' '+f.counter:''),ev=>batch(ev,()=>game.queue(e.id,u.id)),disabled,`${u.name}\n${FractureHelp.unit(u)}\n\nHP ${u.hp} \u00B7 damage ${u.damage} \u00B7 range ${u.range}\n${u.brood?u.brood+' hatch per order \u00B7 '+Math.round(u.pop*u.brood)+' population per order':Number(u.pop.toFixed(2))+' population'} \u00B7 ${u.time}s\n${price(u.cost)}${need(u,e)}`+(game.populationExact(0)+u.pop*(u.brood||1)>game.capacity(0)+1e-6?(game.lastBuilderExempt?.(0,u)?'\nYour last builder is gone: one may be trained beyond your housing.':'\nBuild more population housing.'):'')+(game.isMerchant(u)?'\nCombined merchants: '+game.merchantCount(0)+' / '+game.merchantLimit+' (land, ships and queues).':'')+'\nShift-click queues five.',{kind:'unit',def:u});}if(!options.length)$('actions').innerHTML='<div class="hint">This building does not train units. Open TECH to view available research.</div>';}

 else{// Technologies in rows by tier: each tier builds on the one above it.
  const host=$('actions'),want=[],list=f.research.filter(r=>r.building===e.type),tiers=[...new Set(list.map(r=>r.tier||1))].sort((a,b)=>a-b);
  for(const tier of tiers){let h=host.querySelector('.build-heading[data-group="tier'+tier+'"]');if(!h){h=document.createElement('div');h.className='build-heading';h.dataset.group='tier'+tier;h.textContent='Tier '+tier;}want.push(h);
  for(const r of list.filter(r=>(r.tier||1)===tier)){const done=p.tech.includes(r.id),queued=game.entities.some(b=>b.owner===0&&b.queue?.some(q=>q.type===r.id)),miss=game.missing(0,r);want.push(button(r.name,done?'COMPLETED':queued?'RESEARCHING':price(r.cost),()=>execute(game.queue(e.id,r.id,'research')),done||queued||miss.length||!game.affordable(0,r.cost)||e.progress<1,`${r.name}\n${r.description||(r.kind==='weapons'?'+12% damage per level':r.kind==='armor'?'+2 armor per level':r.kind==='logistics'?'+15% gathering rate for all workers':r.kind==='housing'?'Each house supports 16 population instead of 12':r.kind==='fortify'?'+20% range for this defensive building type':r.kind==='trade'?'+25% trade credits from every sale at the market or dock':r.kind==='vision'?'+2 sight for all your units and buildings':r.kind==='economy'?'+30% gathering rate':r.kind==='training'?'+20% training speed in this building':r.kind==='range'?'+15% range for units from this building':r.kind==='endurance'?'+15.75 seconds flight endurance after refueling':r.kind==='healing'?'+4 healing per second':r.kind==='doctrine'?'Trains here once researched: '+(Object.values(FD.units).filter(u=>u.requires.includes(r.id)).map(u=>u.name).join(', ')||'the next doctrine'):'Unlocks advanced branch units')}\n${r.time}s \u00B7 ${price(r.cost)}${need(r,e)}`,{kind:'research',def:r}));}}{const keep=new Set(want);for(const el of [...host.children])if(!keep.has(el)&&!el.dataset.ext)el.remove();const cur=[...host.children].filter(el=>keep.has(el));if(cur.length!==want.length||cur.some((el,i)=>el!==want[i]))for(const el of want)host.append(el);}

 // Extensions and building upgrades (such as deep mining) are their own section on the Tech tab, not a tier.
 if(tab==='research'&&e?.kind==='building'&&e.owner===0&&f.extensions.some(x=>x.building===e.type)&&!$('actions').querySelector('[data-group="extensions"]')){const h=document.createElement('div');h.className='build-heading';h.dataset.group='extensions';h.dataset.ext='1';h.textContent='Extensions and upgrades';$('actions').appendChild(h);}
 if(tab==='research'&&e?.kind==='building'&&e.owner===0)for(const x of f.extensions.filter(x=>x.building===e.type)){const miss=game.missing(0,x,e),pending=e.queue.some(q=>q.kind==='extension');
  // An upgrade converts the collector in place: no extension bay, no land beside it.
  if(x.upgradeTo){const to=FD.buildings[x.upgradeTo];button(x.name,price(x.cost),()=>execute(game.queue(e.id,x.id,'extension')),pending||miss.length>0||!game.affordable(0,x.cost)||e.progress<1,`${x.name}\nConverts this collector into ${to?.name||'a deep mine'} where it stands: no extra land needed. A deep mine holds up to ${game.mineWorkerCapacity(e.owner)} miners and keeps producing after the deposit runs dry.\n${x.time}s · ${price(x.cost)}${need(x,e)}`,{kind:'extension',def:x});continue;}
  button(x.name,e.extension===x.name?'ATTACHED':price(x.cost),()=>execute(game.queue(e.id,x.id,'extension')),!!e.extension||pending||miss.length||!game.extensionFits(e)||!game.affordable(0,x.cost)||e.progress<1,`${x.name}\nPhysical extension. One per building. Needs clear land to the east.\nUnlocks: ${f.units.filter(u=>u.building===e.type&&u.extension===x.name).map(u=>u.name).join(', ')}${need(x,e)}`,{kind:'extension',def:x});}if(!$('actions').children.length)$('actions').innerHTML='<div class="hint">No research in this building. Select a laboratory, academy or production building with an extension slot.</div>';}}

 if(tab==='research'&&e?.kind==='building')for(const x of f.extensions.filter(x=>x.building===e.type)){const el=[...$('actions').querySelectorAll('button.action')].find(b=>b.dataset.actionLabel===x.name);if(el)el.dataset.ext='1';}
 if(d?.kind==='neutral'){const info=game.settlementInfo(e),bid=game.settlementBidPrice(e),holder=info.allegiance===null?'Neutral':D.factions[game.players[info.allegiance].faction].name;
  {const cost=game.settlementBidCost(0,e),rn=['Ore','Oil','Aetherite','Rift'],goods=cost?cost.goods.map((v,r)=>v?v+' '+rn[r]:'').filter(Boolean):[],label=cost?(cost.credits?cost.credits+' Credits':'')+(cost.credits&&goods.length?' + ':'')+goods.join(' + '):'',near=game.canVisitSettlement(0,e);
   const why=info.allegiance===0?'This settlement already supports you.':!near?'Bring any of your units within six tiles of this settlement to bid.':!cost?.ok?'You need '+bid+' Trade Credits, or spare goods worth as much (60 of each resource is kept back). Sell at a Market or Dock, or trade, for Credits.':'Pays '+label+'. Credits are used first; the rest is paid in your largest spare stocks at the market sell rate. Afterwards it recruits for you and trades only with you, until someone outbids you. Bids are not refunded.';
   button('Acquire allegiance',info.allegiance===0?'Yours':label||bid+' Credits',()=>execute(game.bidSettlement(e.id)),info.allegiance===0||!near||!cost?.ok,why);}
  if(info.allegiance===0)for(const id of game.settlementRoster(e)){const u=D.units[id];const full=game.populationExact(0)+u.pop>game.capacity(0),pay=game.creditPayment(0,game.recruitCredits(0,u)),rn=['Ore','Oil','Aetherite','Rift'],label=pay?(pay.credits?pay.credits+' Cr':'')+(pay.credits&&pay.goods.some(Boolean)?' + ':'')+pay.goods.map((v,r)=>v?v+' '+rn[r]:'').filter(Boolean).join(' + '):'';button(u.name,label||pay?.price+' Cr',()=>execute(game.recruitNeutral(e.id,0,id)),!pay?.ok||full,(u.description||'Local auxiliary')+' · '+u.time+'s · '+u.pop+' population. Costs '+pay?.price+' Trade Credits; any shortfall is paid in spare goods. Needs no buildings or research; appears at the settlement.'+(full?' More population capacity needed.':!pay?.ok?' Not enough Credits or spare goods.':''),{kind:'unit',def:u});}const queued=(e.auxQueue||[]).filter(q=>q.owner===0);if(queued.length)button('Recruiting '+D.units[queued[0].type].name,Math.ceil(queued[0].remaining)+'s · '+queued.length+' queued',()=>{},true,'Paid recruitment reserves normal population.');
  $('selection').lastElementChild.lastElementChild.textContent=holder+' · Specialization: '+names[info.resource]+' · Next bid: '+bid+' Credits';}
 if(e?.owner===0&&game.isMerchant(d)){button('Trade for Credits',e.tradePreference==='resource'?'Select':'Selected',()=>{execute(game.setTradePreference(ownUnits().map(u=>u.id),'credits'));},false,'Receive Trade Credits from settlement deliveries.');button('Trade for resources',e.tradePreference==='resource'?'Selected':'Select',()=>{execute(game.setTradePreference(ownUnits().map(u=>u.id),'resource'));},false,'Receive the settlement specialization instead of Credits. Changing preference does not restart the route or create a delivery.');}

 if(e?.owner===0&&d?.transport){$('selection').lastElementChild.lastElementChild.textContent='Passengers '+game.transportLoad(e).length+' / '+d.transport+' \u00B7 U to unload'+(d.air?' | Endurance '+Math.ceil(e.flight||0)+' / '+Math.ceil(game.flightEndurance(e))+'s'+(e.returning?' - returning':''):'');}
 // The miner list is an order, so it lives on the Orders tab only.
 if(tab==='orders'&&e?.owner===0&&d?.kind==='deepMine'){
  const miners=()=>game.entities.filter(u=>u.hp>0&&u.owner===e.owner&&u.kind==='unit'&&game.def(u).worker&&u.order?.kind==='extract'&&u.order.target===e.id);
  const assigned=miners();
  button('Select all miners',assigned.length+' / '+game.mineWorkerCapacity(e.owner)+' assigned',()=>choose(miners().map(u=>u.id)),!assigned.length,'Select assigned workers, including underground miners, without interrupting their work. Give a new order to reassign them.');
  for(const u of assigned)button(game.def(u).name+' #'+u.id,u.insideMine?'Underground':u.carry>0?'Delivering resources':'Approaching mine',()=>{if(miners().some(w=>w.id===u.id))choose([u.id]);},false,'Select this miner without stopping extraction. Move or Stop brings them out of the mine.',{def:game.def(u)});
 }
 if(e?.owner===0&&d?.kind==='deepMine'){
  const autonomous=!!d.autonomousRate,assigned=game.entities.filter(u=>u.hp>0&&u.owner===e.owner&&u.order?.kind==='extract'&&u.order.target===e.id).length,capacity=game.mineWorkerCapacity(e.owner);
  $('selection').lastElementChild.lastElementChild.textContent+=autonomous?' | Autonomous extraction · '+(e.extractionActive?(e.extractionPower<1?'Reduced power':'Working'):'Stopped'):' | Loading area: '+Math.floor(e.stockpile||0)+' / 144 · '+assigned+' / '+capacity+' workers assigned';
  if(!autonomous)button('Assign workers','RIGHT-CLICK',()=>{const available=Math.max(0,capacity-game.entities.filter(u=>u.hp>0&&u.owner===e.owner&&u.order?.kind==='extract'&&u.order.target===e.id).length),idle=game.entities.filter(u=>u.owner===0&&u.kind==='unit'&&u.hp>0&&game.def(u).worker&&!u.order).slice(0,available);game.order(idle.map(u=>u.id),{kind:'extract',target:e.id});toast(idle.length?'Assigned '+idle.length+' idle workers.':available?'Select workers and right-click this mine.':'This mine is fully staffed.');},assigned>=capacity,'Up to '+capacity+' workers independently mine and deliver resources. Every additional worker increases output.');
 }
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

function setupPreview(){const f=D.factions[$('faction').value];$('universe').textContent=f.universe;$('factionName').textContent=f.name;$('factionDescription').textContent=f.description+(f.identity?' How it plays: '+f.identity:'');const c=$('factionArt').getContext('2d');c.clearRect(0,0,230,180);c.imageSmoothingEnabled=false;c.drawImage(art.building(f.buildings[0],f),0,-20,230,210);}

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

 
 function activate(g,preparedTerrain=null){pendingView=null;lastReadyView=null;terrain.dispose?.();game=g;playing=true;window.FractureAudio?.update(game);selection=[];mode=null;buildType=null;groups=game.controlGroups||{};resultShown=false;terrain=preparedTerrain||art.terrain(game);zoom=1.2;center(FractureStartup.opening(game)||game.starts[0]);$('setup').hidden=true;for(const id of ['hud','command','status','battlefieldOverview'])$(id).hidden=false;choose(game.entities.filter(e=>e.owner===0&&e.kind==='unit'&&(D.units[e.type].worker||D.units[e.type].builder)).map(e=>e.id));if(!game.campaign)toast(game.players[0].faction==='machines'?'Construction drones ready. Build collectors on deposits for automatic extraction.':game.players[0].faction==='reptilians'?'Eight Mindjack Slaves ready. Build collectors; Capture Pens need captives for more Slaves.':game.options.startingResources===false?'Workers ready. Scout for resource clusters and secure a deposit.':'Workers ready. Build an Ore collector on a nearby deposit, then right-click it to gather.');uiAt=0;window.dispatchEvent(new Event('fracture-ready'));}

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

async function exportMatchAnalysis(){const report=game.analysisExport(),events=report.events;delete report.events;const parts=[JSON.stringify(report).slice(0,-1)+',"events":['];for(let i=0;i<events.length;i+=500){parts.push((i?',':'')+events.slice(i,i+500).map(e=>JSON.stringify(e)).join(','));await new Promise(r=>setTimeout(r,0));}parts.push(']}');const url=URL.createObjectURL(new Blob(parts,{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='The-Fracture-AI-analysis-'+game.options.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('exportAnalysis').onclick=exportMatchAnalysis;
function showMatchReport(){
 const ended=game.winner!==null,defeated=game.players[0].defeatedAt!=null;
 if(ended||defeated){game.options.spectate=true;selection=[];mode=null;buildType=null;resultShown=ended?'final':'defeat';}
 game.paused=true;$('resultTitle').textContent=ended?(game.winner===-1?'Draw':game.winner===game.players[0].team&&!defeated?'Victory':'Team '+(game.winner+1)+' wins'):defeated?(game.players[0].surrendered?'You resigned':'Defeat'):'Match summary';
 $('resultStats').innerHTML=FractureScoreUI.report(game);const exportButton=document.createElement('button');exportButton.textContent='Export Match for AI Analysis';exportButton.onclick=exportMatchAnalysis;$('resultStats').append(exportButton);$('watchMatch').textContent=ended?'VIEW BATTLEFIELD':game.options.spectate?'CONTINUE WATCHING':'RETURN TO MATCH';if(!$('result').open)$('result').showModal();$('resultTitle').setAttribute('tabindex','-1');$('resultTitle').focus({preventScroll:true});$('result').scrollTop=0;uiAt=0;
}
function openMenu(){if(!playing)return;game.paused=true;$('pauseMenu').showModal();}function resume(){game.paused=false;$('pauseMenu').close();}function setup(){if(window.FractureCampaignUI)document.getElementById('campaignObjectives').hidden=true;playing=false;game.paused=true;window.FractureAudio?.update(game);$('setup').hidden=false;for(const id of ['hud','command','status','battlefieldOverview'])$(id).hidden=true;$('pauseMenu').close();$('result').close();}

$('menuButton').onclick=openMenu;$('resume').onclick=resume;$('quit').onclick=()=>{if(game.campaign){setup();return;}$('pauseMenu').close();if(game.options.spectate||game.winner!==null){game.paused=false;game.tick(.01);showMatchReport();return;}$('leaveMenu').showModal();};
$('leaveSave').onclick=()=>{$('leaveMenu').close();save();game.paused=false;setup();};
$('leaveNoSave').onclick=()=>{$('leaveMenu').close();game.paused=false;setup();};
$('leaveResign').onclick=()=>{$('leaveMenu').close();game.resign(0);game.paused=false;game.tick(.01);showMatchReport();};
$('leaveCancel').onclick=()=>{$('leaveMenu').close();$('pauseMenu').showModal();};
$('leaveMenu').addEventListener('cancel',()=>{$('pauseMenu').showModal();});$('matchReport').onclick=()=>{$('pauseMenu').close();showMatchReport();};$('result').addEventListener('cancel',()=>{game.paused=false;});$('watchMatch').onclick=()=>{$('result').close();game.paused=false;uiAt=0;};$('another').onclick=setup;$('pause').onclick=()=>{game.paused=!game.paused;uiAt=0;};$('idleWorkers').onclick=e=>selectIdle(e.shiftKey);$('pauseMenu').addEventListener('cancel',()=>game.paused=false);

function manual(){manualWasPaused=game.paused;game.paused=true;$('help').showModal();}$('helpButton').onclick=manual;$('manual').onclick=manual;$('closeHelp').onclick=()=>$('help').close();$('help').addEventListener('close',()=>{game.paused=manualWasPaused;});

 document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));

world.oncontextmenu=e=>e.preventDefault();world.addEventListener('pointerdown',e=>{if(!playing||loading||game.paused||e.clientX>viewport().w)return;mouse={x:e.clientX,y:e.clientY};world.setPointerCapture(e.pointerId);if(e.button===1){middle={x:e.clientX,y:e.clientY,cam:{...cam}};return;}if(e.button===2){if(buildType||mode){buildType=null;fortificationDrag=null;mode=null;return;}rightDrag={x:e.clientX,y:e.clientY};return;}if(e.button!==0)return;const w=unproject(e.clientX,e.clientY);if(buildType&&['wall','trap'].includes(D.buildings[buildType].kind)){fortificationDrag={...game.snapWallPoint(buildType,0,w),type:buildType};return;}if(buildType){w.x=Math.round(w.x*4)/4;w.y=Math.round(w.y*4)/4;const r=game.build(buildType,0,w.x,w.y,workers().map(u=>u.id));execute(r);if(r.ok&&r.pending)toast('Workers will check the site on arrival. Blocked sites receive a full refund.');if(r.ok&&!e.shiftKey)buildType=null;return;}if(mode==='ability'){game.ability(ownUnits().map(u=>u.id),{x:w.x,y:w.y,id:hover?.id});mode=null;return;}if(typeof mode==='string'&&mode.startsWith('power:campaign:')){execute(FractureCampaign.castPower(game,mode.slice(15),w));mode=null;return;}if(typeof mode==='string'&&mode.startsWith('power:')){const [,bid,key]=mode.split(':');execute(game.usePower(+bid,key,w,ownUnits().map(u=>u.id)));mode=null;return;}if(mode){if(mode==='unload')toast('Landing elevation '+game.height(w.x,w.y)+'. Passengers remain on this level.');game.order(ownUnits().map(u=>u.id),{kind:mode,...w,formation});mode=null;return;}drag={x:e.clientX,y:e.clientY,shift:e.shiftKey||e.ctrlKey};});

world.addEventListener('pointermove',e=>{mouse={x:e.clientX,y:e.clientY};if(middle){cam.x=middle.cam.x-(e.clientX-middle.x)/zoom;cam.y=middle.cam.y-(e.clientY-middle.y)/zoom;}if(drag){const box=$('dragbox');box.hidden=false;box.style.left=Math.min(drag.x,mouse.x)+'px';box.style.top=Math.min(drag.y,mouse.y)+'px';box.style.width=Math.abs(mouse.x-drag.x)+'px';box.style.height=Math.abs(mouse.y-drag.y)+'px';}hover=pick(mouse.x,mouse.y);cursor();});

world.addEventListener('pointerup',e=>{if(!playing)return;if(game.options.spectate&&e.button===2){rightDrag=null;return;}if(e.button===1){middle=null;return;}if(e.button===0&&fortificationDrag){const start=fortificationDrag,end=unproject(e.clientX,e.clientY);fortificationDrag=null;const result=game.buildFortification(start.type,0,start,end,workers().map(u=>u.id));execute(result);if(result.placed)toast('Placed '+result.placed+' defenses'+(result.reason?'. Stopped: '+result.reason:''));if(result.ok&&!e.shiftKey)buildType=null;uiAt=0;return;}if(e.button===2&&rightDrag){const w=unproject(rightDrag.x,rightDrag.y),dest=unproject(e.clientX,e.clientY),facing=dist(rightDrag,{x:e.clientX,y:e.clientY})>14,hit=pick(rightDrag.x,rightDrag.y),ids=ownUnits().map(u=>u.id);if(ids.length){if(facing)game.order(ids,{kind:'move',...w,face:Math.atan2(dest.y-w.y,dest.x-w.x),formation});else if(hit?.owner===0&&hit.kind==='building'&&workers().length&&(hit.progress<1||hit.hp<hit.maxHp))game.order(workers().map(u=>u.id),{kind:hit.progress<1?'build':'repair',target:hit.id});else if(hit?.owner===0&&hit.kind==='building'&&hit.progress>=1&&workers().length&&D.buildings[hit.type]?.workerActivity){const r=game.assignActivity(workers().map(u=>u.id),hit.id),act=D.buildings[hit.type].workerActivity;execute(r);if(r?.ok!==false)toast(act.label+': workers at '+game.def(hit).name+' generate '+act.resource+'.');}else if(hit?.kind==='building'&&hit.owner===0&&game.garrisonCapacity?.(hit)&&ownUnits().some(u=>game.def(u)&&!game.def(u).worker))execute(game.garrison(ids,hit.id,0));else if(hit?.owner===0&&game.def(hit)?.transport)execute(game.board(ids,hit.id,0));else if(hit?.kind==='building'&&hit.owner===0&&game.def(hit).kind==='deepMine'&&hit.progress>=1)game.order(workers().map(u=>u.id),{kind:'extract',target:hit.id});else if(hit?.kind==='building'&&['market','dock','neutral'].includes(game.def(hit).kind)&&ownUnits().some(u=>['merchant','navalMerchant'].includes(game.def(u).role))&&!game.hostile(0,hit.owner))game.order(ids,{kind:'trade',target:hit.id});else if(window.FractureCampaignUI?.commandSite(hit,ids)){}else if(hit?.kind==='resource'&&workers().length)gatherOrder(hit);else if(hit?.kind==='building'&&hit.owner===0&&game.def(hit).kind==='extractor'&&hit.progress>=1&&workers().length){const r=D.resources.indexOf(game.def(hit).resource),nodes=game.entities.filter(n=>n.kind==='resource'&&n.resource===r&&n.amount>0&&isVisible(n)&&dist(n,hit)<6&&game.collectorOn(n,0)).sort((a,b)=>dist(a,hit)-dist(b,hit)),node=nodes.find(n=>game.nodeLoad({owner:0},n)<game.resourceWorkerCapacity(0))||nodes[0];if(node)gatherOrder(node);else toast('This deposit is spent. Upgrade the collector into a deep mine to keep mining.');}else if(hit?.owner!==undefined&&game.hostile(0,hit.owner))game.order(ids,{kind:'attack',target:hit.id});else game.order(ids,{kind:'move',...w,formation});}else{for(const b of selected().filter(b=>b.kind==='building'&&b.owner===0)){if(b.crawling)execute(game.crawlTo(b.id,w.x,w.y));else b.rally={...w};}}rightDrag=null;uiAt=0;return;}

 if(e.button===0&&drag){$('dragbox').hidden=true;let ids=[];// A click that drifts a few pixels is still a click: a drag box needs 8 pixels, and a box that catches none of your
 // units falls back to the click at the press point (a shaky click on a building used to clear the selection).
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){ids=game.entities.filter(u=>{if(u.kind!=='unit'||u.owner!==0||!isVisible(u))return false;const p=point(u.x,u.y);return p.x>=Math.min(drag.x,e.clientX)&&p.x<=Math.max(drag.x,e.clientX)&&p.y-12>=Math.min(drag.y,e.clientY)&&p.y-12<=Math.max(drag.y,e.clientY);}).map(u=>u.id);if(!ids.length){const hit=pick(drag.x,drag.y)||pick(e.clientX,e.clientY);if(hit)ids=[hit.id];}}else{const hit=pick(e.clientX,e.clientY)||pick(drag.x,drag.y);if(hit)ids=[hit.id];}choose(drag.shift?[...new Set([...selection,...ids])]:ids);drag=null;}});

// Double-click selects every unit of that type currently on screen (not ones off screen or underground).
const onScreen=u=>{const p=point(u.x,u.y),v=viewport();return p.x>=0&&p.x<=v.w&&p.y>=v.top&&p.y<=v.top+v.h;};
world.addEventListener('dblclick',e=>{const hit=pick(e.clientX,e.clientY);if(hit?.kind==='unit'&&hit.owner===0)choose(game.entities.filter(u=>u.kind==='unit'&&u.type===hit.type&&u.owner===0&&u.hp>0&&!u.embarkedBy&&!u.insideMine&&isVisible(u)&&onScreen(u)).map(u=>u.id));});world.addEventListener('wheel',e=>{if(!playing||loading)return;e.preventDefault();if(pendingView)zoom=pendingView.zoom;zoom=Math.max(.65,Math.min(2,zoom*(e.deltaY>0?.9:1.1)));if(pendingView)pendingView.zoom=zoom;},{passive:false});world.addEventListener('pointerleave',()=>{if(!drag&&!rightDrag&&!middle)mouse={x:-1,y:-1};});

mini.addEventListener('pointerdown',e=>{if(!playing)return;const r=mini.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*270-135,py=(e.clientY-r.top)/r.height*190,k=135/game.n,j=95/game.n,x=(px/k+py/j)/2,y=(py/j-px/k)/2;if(x>=0&&y>=0&&x<=game.n&&y<=game.n)center({x,y});});

window.addEventListener('keydown',e=>{if(!playing||loading||document.querySelector('#result[open],#campaignMenu[open],#campaignBriefing[open],#campaignResult[open],#campaignTravel:not([hidden])')||game.campaign?.scene||document.activeElement?.matches('input,select'))return;const k=e.key.toLowerCase();if(k==='.'||k==='>'){selectIdle(e.shiftKey);e.preventDefault();return;}if(['f5','f9',' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(k==='f5'){save();return;}if(k==='f9'){load();return;}if(k==='escape'){if(buildType||mode){buildType=null;mode=null;}else if(!$('help').open&&!$('pauseMenu').open&&!$('result').open)openMenu();return;}if($('pauseMenu').open||$('help').open)return;keys.add(k);if(e.repeat)return;

 const digit=/^Digit([1-9])$/.exec(e.code)?.[1]||(/^[1-9]$/.test(k)?k:null);if(digit){const k=digit;e.preventDefault();if(e.ctrlKey){groups[k]=selection.filter(id=>game.entity(id)?.owner===0);game.controlGroups=groups;}else if(groups[k]){const saved=groups[k].filter(id=>game.entity(id));choose(e.shiftKey?[...new Set([...selection,...saved])]:saved);if(!e.shiftKey&&lastGroup===k&&performance.now()-lastGroupTime<700&&selected()[0])center(selected()[0]);lastGroup=e.shiftKey?null:k;lastGroupTime=performance.now();}return;}

 if(k===' '){const targets=selected().filter(e=>e.owner===0||isVisible(e));if(targets.length)center({x:targets.reduce((n,e)=>n+e.x,0)/targets.length,y:targets.reduce((n,e)=>n+e.y,0)/targets.length});return;}

 if(game.options.spectate)return;
 if(k==='u'){mode='unload';return;}if(k==='delete'){e.preventDefault();execute(game.demolish(selected().map(u=>u.id),0));choose([]);return;}if(k==='a'){mode='attackMove';}if(k==='m')mode='move';if(k==='p')mode='patrol';if(k==='h'||k==='s')game.order(ownUnits().map(u=>u.id),{kind:k==='h'?'hold':'stop'});if(k==='q'){const info=ownUnits().map(u=>game.abilityInfo(u)).find(Boolean);if(info&&['enemy','point'].includes(info.target)){mode='ability';toast(info.name+': click a '+(info.target==='enemy'?'target':'location')+'.');}else game.ability(ownUnits().map(u=>u.id));}if(k==='pause')game.paused=!game.paused;uiAt=0;});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();mouse={x:-1,y:-1};});

// Shared explanations work in setup, the command panel and modal menus, including disabled controls.

for(const [id,tip] of Object.entries(FractureHelp.buttons)){const b=$(id);if(b){b.dataset.tip=tip;b.setAttribute('aria-description',tip);if(!b.textContent.trim()||['pause','randomFaction','closeHelp'].includes(id))b.setAttribute('aria-label',tip.split('.')[0]);}}

document.querySelectorAll('[data-tab]').forEach(b=>{b.dataset.tip=FractureHelp.tabs[b.dataset.tab];b.setAttribute('aria-description',b.dataset.tip);});

const inputHelp={faction:'Your civilization determines your buildings, army and technology branches.',opponent:'Choose the first opposing civilization.',difficulty:'Sandbox is a deliberately weak opponent for free play. Standard is the full-strength AI; easier and harder levels will be added later.',theme:'Choose Kareth, Elyndra or Morvane. Each world has its own environment choices.',environment:'Elyndra offers Aetherland (plum water, chestnut soil and pines), Osland (ochre water and emerald earth), Starfall (turquoise water, lavender ground and silver-blue forests), and Duskbloom (indigo ground, glowing teal water and giant luminous mushrooms). Kareth offers temperate countryside, desert, arctic snow, Jungle (humid green floor, tea-brown rivers and vine-hung canopy trees), or varied climates. Morvane offers red Hell with stalagmites, a gray Moon with rock pillars, Dreadhollow with blood-dark water, ash-gray earth and haunted leafless forests, or Rotmire, a plague bog of bile-green water, jaundiced moss and bruise-violet mud under gallows trees hung with silk cocoons. These decorative obstacles follow tree rules and are cleared when you build on them. Environment does not change resources, water navigation or unit bonuses.',layout:'Natural: broad flat countryside, lakes and occasional flat plateaus with marked ramps. Mountain Passes: broad valleys linked by narrow cliff crossings. Steppes: different plateau heights connected by ramps. Labyrinth: winding corridors, chambers and dead ends. Mediterranean: warm shores around an inland sea. Continental: large landmasses across navigable sea. Coastal: mainland along a winding shoreline. Small and Large Islands require naval or air transport for distant land. Each world also has three map types of its own. Kareth: Highland Lochs (long lakes crossed by fords), Canyonlands (winding canyons below mesas reached by ramps), Fjords (sea inlets cutting into the highlands). Elyndra: Wildwood (dense forest crossed by clear trails), Ley Terraces (stepped hills climbed by ramps), Starfall Lakes (crater lakes behind rims with breaches). Morvane: Brimstone Rifts (chasms crossed only at bridges), Crater Field (walled craters entered through breaches), Spire Wastes (stone spire fields and broken ash ridges).',size:'Tiny: 100 \u00D7 100. Small: 200 \u00D7 200. Medium: 300 \u00D7 300. Large: 400 \u00D7 400. Huge: 500 \u00D7 500. Massive: 600 \u00D7 600. Colossal: 700 \u00D7 700. Larger battlefields take longer to scout and cross.',players:'Choose a duel, a free-for-all, or two teams of two.',resourceAmount:'Choose how many resource clusters appear across the map. Scarce has about half the standard districts; Rich has twice as many; Abundant has four times as many. Starting deposits are controlled separately.',resourcePlacement:'Random clusters can favor any part of the map. Balanced territories plan comparable expansion deposits around each player. Contested frontiers favor areas between neighboring players. All resources stay clustered by type.',startingResources:'Place the usual opening deposits beside every headquarters. Turn this off to scout for all resources.',seed:'Enter a number to recreate the same map layout. Leave blank for a random map.',neutralSettlements:'Add a few neutral refuges with limited paid recruitment. No new civilizations are introduced.',spectate:'Let the AI control every civilization and reveal the battlefield so you can observe.',import:'Load an exported JSON save file. This replaces the current match.',minimap:'Click a location to move the battlefield camera there.'};

for(const [id,tip] of Object.entries(inputHelp)){const e=$(id);if(e){e.dataset.tip=tip;e.setAttribute('aria-description',tip);if(id==='import')e.parentElement.dataset.tip=tip;}}

// Command-button tips: always the name and cost, plus anything blocking it. The explanation is opt-in (Details) and
// cut to its first sentence, the stats line and requirements, so a hover never turns into a paragraph.
const tipDetailed=()=>localStorage.getItem('fractureTipDetail')==='1';
function shortTip(b){const lines=String(b.dataset.tip||'').split('\n').map(l=>l.trim()).filter(Boolean),title=b.dataset.title,cost=String(b.dataset.cost||'').replace(/\s*·\s*/g,' · '),block=/needs|not enough|build more|capacity|locked|missing|unavailable|already/i;
 const clip=(t,n=110)=>t.length<=n?t:t.slice(0,t.lastIndexOf(' ',n))+'…',first=t=>clip(t.split(/(?<=[.!?])\s/)[0]);
 const out=[title+(cost.trim()?'  ·  '+cost:'')],rest=lines[0]===title?lines.slice(1):lines,req=rest.indexOf('Requires:');
 if(tipDetailed()){const sentences=t=>t.split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean),seen={};for(const o of document.querySelectorAll('#actions button.action'))for(const x of sentences(String(o.dataset.tip||'').split('\n')[1]||''))seen[x]=(seen[x]||0)+1;
  const pool=rest.filter(l=>!block.test(l)&&!/^(HP |Trains:|Research:|Enables|Requires:|•|Shift-click)|seconds$|^[0-9].*(ore|oil|aether|rift)/i.test(l)).flatMap(sentences).filter(x=>(seen[x]||0)<3&&!/^(This institution develops|Trains this)/i.test(x));
  if(pool.length){let d=pool[0];const num=!/\d/.test(d)&&pool.slice(1,4).find(x=>/\d/.test(x));if(num&&d.length+num.length<130)d+=' '+num;out.push(clip(d,130));}const trains=rest.find(l=>/^Trains:/.test(l));if(trains)out.push(clip(trains));const stats=rest.find(l=>/^HP /.test(l));if(stats)out.push(stats);}
 if(req>=0&&(b.disabled||tipDetailed()))out.push('Requires: '+rest.slice(req+1).filter(l=>l.startsWith('•')).map(l=>l.replace(/^•\s*(Building: |Research: |Technology: )?/,'').replace(/\s*\((?:research|train(?:ed)?|built?) at ([^)]*)\)/i,' (at $1)').replace(/\s*\((?!at )[^)]*\)/,'')).join(', '));
 for(const l of rest)if(block.test(l)&&!out.includes(l))out.push(first(l));
 return out.join('\n');}
function showTip(b,x,y){const tip=$('tooltip');if(!b?.dataset.tip&&!b?.dataset.title){tip.hidden=true;return;}const parent=b.closest('dialog[open]')||document.body;if(tip.parentElement!==parent)parent.appendChild(tip);tip.textContent=b.dataset.title&&b.closest('#actions')?shortTip(b):b.dataset.tip;tip.classList.toggle('command-tip',!!(b.dataset.title&&b.closest('#actions')));tip.hidden=false;tip.style.whiteSpace='pre-line';const width=tip.offsetWidth,height=tip.offsetHeight;tip.style.left=Math.max(8,Math.min(innerWidth-width-8,x>innerWidth/2?x-width-14:x+14))+'px';tip.style.top=(b.dataset.title&&b.closest('#actions')?Math.max(8,$('actions').getBoundingClientRect().top-height-8):Math.max(8,Math.min(innerHeight-height-8,y+18)))+'px';}

document.addEventListener('pointermove',e=>showTip(e.target.closest('[data-tip]'),e.clientX,e.clientY));
{const t=$('tipDetail');if(t){const sync=()=>{const on=tipDetailed();t.classList.toggle('active',on);t.setAttribute('aria-pressed',on);};sync();t.onclick=()=>{localStorage.setItem('fractureTipDetail',tipDetailed()?'0':'1');sync();};}}

document.addEventListener('focusin',e=>{const b=e.target.closest('[data-tip]');if(b){const r=b.getBoundingClientRect();showTip(b,r.left,r.bottom);}});

document.addEventListener('focusout',()=>$('tooltip').hidden=true);document.addEventListener('pointerdown',()=>$('tooltip').hidden=true);document.addEventListener('keydown',e=>{if(e.key==='Escape')$('tooltip').hidden=true;});document.documentElement.addEventListener('pointerleave',()=>$('tooltip').hidden=true);



function frame(now){const dt=Math.max(0,Math.min(.1,(now-lastFrame)/1000));lastFrame=now;fps=fps*.95+(1/Math.max(.001,dt))*.05;if(playing&&!loading){if(pendingView){cam={...pendingView.cam};zoom=pendingView.zoom;}game.tick(dt);window.FractureAudio?.update(game);window.FractureCampaignUI?.update(game,now);const v=viewport(),speed=420*dt/zoom;if(keys.has('arrowleft')||mouse.x>=0&&mouse.x<10)cam.x-=speed;if(keys.has('arrowright')||mouse.x>v.w-10&&mouse.x<v.w)cam.x+=speed;if(keys.has('arrowup')||mouse.y>=48&&mouse.y<58)cam.y-=speed;if(keys.has('arrowdown')||mouse.y>v.h+38&&mouse.y<v.h+48)cam.y+=speed;if(now>uiAt){updateUI();uiAt=now+350;$('fps').textContent=Math.round(fps)+' FPS \u00B7 '+game.entities.filter(e=>e.kind==='unit').length+' UNITS';}if(!game.campaign){if(game.winner!==null&&resultShown!=='final')showMatchReport();else if(game.players[0].defeatedAt!=null&&!resultShown)showMatchReport();}}

 if(now>toastUntil)$('toast').hidden=true;if(!loading&&playing){window.FractureSceneUI?.frame(game,now,dt);render();window.FractureCampaignUI?.markers(ctx,point,game);window.FractureSceneUI?.overlay(ctx,point,game,zoom);}requestAnimationFrame(frame);}

window.fracture={loadText:async text=>{await launchMatch(()=>playableSave(Game.restore(text)));},get game(){return game;},get selection(){return selection;},get terrain(){return terrain;},activate,launchMatch,setup,center,toast,point,unproject,choose,art,get playing(){return playing;},get loading(){return loading;},get view(){return{x:cam.x,y:cam.y,zoom};},set view(v){pendingView=null;cam={x:v.x,y:v.y};if(v.zoom)zoom=v.zoom;},project:(x,y)=>art.project(x,y,game.surfaceHeight(x,y)),get mode(){return mode;},set mode(v){mode=v;}};requestAnimationFrame(frame);

})();


