'use strict';
// Original orthographic sprite renderer: authored geometry, surface materials and baked self-shadow.
(function(root){
// The stretch of one row a triangle can touch, a pixel generous at each end; the exact test still decides.
const span={a:0,b:0},reach=(u1,u2,v1,v2,det,cx,Y,lo,hi)=>{let a=lo,b=hi;const ku=u1/det,mu=u2*Y/det,kv=v1/det,mv=v2*Y/det;for(let e=0;e<3;e++){const k=e===0?ku:e===1?kv:-ku-kv,m=e===0?mu:e===1?mv:1-mu-mv;if(k>1e-7){const x=(-.001-m)/k+cx-1.5;if(x>a)a=Math.ceil(x);}else if(k<-1e-7){const x=(-.001-m)/k+cx+.5;if(x<b)b=Math.floor(x);}}span.a=a;span.b=b;};
const norm=v=>{if(v.length===3){const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l];}const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.length===3?[a[0]-b[0],a[1]-b[1],a[2]-b[2]]:a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const mod=(a,b)=>(a%b+b)%b;
const mats={rock:[.04,9,3.1],slate:[.06,11,2.3],paint:[.2,26,1.6],metal:[.85,55,2.5],cloth:[.02,7,2],skin:[.12,16,1],fur:[.03,7,3.2],stone:[.03,8,4.1],chitin:[.55,37,2],wood:[.06,13,3],bone:[.12,22,1.3],glow:[0,1,0],glass:[1,76,.5]};
mats.leaf=[.08,12,.35];
mats.mold=[.045,9,2.6];mats.scales=[.38,34,.8];mats.brick=[.035,9,1.8];mats.cinderblock=[.025,8,2.1];mats.concrete=[.03,10,1.6];mats.bio=[.06,11,1.5];mats.mail=[.6,34,.6];mats.leather=[.13,19,1.2];
const materialIds=Object.fromEntries(Object.keys(mats).map((m,i)=>[m,i+1]));
class SpriteMesh{
 constructor(ctx,angle=0,dead=false,options={}){this.ctx=ctx;this.w=ctx.canvas.width;this.h=ctx.canvas.height;this.scale=this.w/(options.logicalWidth||112);this.ox=options.originX??56;this.oy=options.originY??87;this.ca=Math.cos(angle);this.sa=Math.sin(angle);this.dead=dead;this.image=ctx.createImageData(this.w,this.h);const count=this.w*this.h;this.depth=new Float32Array(count).fill(-Infinity);this.xyz=new Float32Array(count*3);this.lit=new Uint8Array(count);this.surfaceMaterial=new Uint8Array(count);this.surfaceColor=new Uint16Array(count);this.colorIds=new Map();this.colorStats=new Map();this.normalZ=new Float32Array(count);this.colors=new Map();this.light=norm([-.9,.65,1.55]);this.eye=norm([1,1,.8]);this.half=norm(this.light.map((x,i)=>x+this.eye[i]));this.su=norm([this.light[1],-this.light[0],0]);this.sv=cross(this.light,this.su);this.sw=options.logicalWidth?384:256;this.ss=options.logicalWidth?1.65:2;this.shadow=new Float32Array(this.sw*this.sw).fill(-Infinity);this.mat='paint';this.detail=options.detail!==false;}
 pose(d,action,frame){if(action==='fall'||action==='dead'||action==='remains'){this.heldCentres={};// 'fall' has ten drawn stages per direction (frames 0-9 backward, 10-19 forward), evenly through the fall
   const k=((frame||0)%20+20)%20;this.fallVariant=action==='dead'?k%2:action==='remains'?(k%10>=5?1:0):(k>=10?1:0);this.dead=action==='fall'?(k%10+1)/11:true;if(action==='remains')this.decay=k%5+1;this.unit=this.unit||d;action='idle';frame=0;}
  this.unit=d;this.modelScale=d.naval?(d.faction==='symbiotes'&&d.navalRole==='siege'?.79:.82):d.bomber?.9:['Infernal Guard','Satyr Javelin Thrower'].includes(d.name)?.9:1;this.action=action;this.frame=frame;
  const moving=action==='walk'||action==='walkReady',air=!!d.air,heavy=['tank','siege','giant'].includes(d.role),phase=frame%4,t=frame*Math.PI/3;
  this.motion={bob:moving?(air?Math.sin(t)*.7:-Math.cos(t*2)*(heavy?.35:.65)):air&&action==='idle'?Math.sin(t)*.6:0,
   shift:action==='attack'&&!d.air&&!d.naval?[-3.2,-5.8,1.2,2.4][phase]:action==='gather'&&d.worker?[1.2,-2.5,4.2,.8][phase]:action==='gatherOil'&&d.worker?[.4,.8,-.6,.2][phase]:['gather','gatherOil','build'].includes(action)?[.3,-.8,1.5,.5][phase]:moving&&!air?.5:0,
   lean:moving&&!air?.018:action==='attack'&&!d.air&&!d.naval?[.04,-.11,.015,.06][phase]:action==='gather'&&d.worker?[.02,-.06,.09,.03][phase]:action==='gatherOil'&&d.worker?[.01,.02,-.02,.01][phase]:['gather','gatherOil','build'].includes(action)?[.01,-.025,.05,.02][phase]:0,
   sway:moving&&!air&&!heavy?Math.sin(t)*.45:0};return this;
 }
 ownership(zones,materials=null){this.ownerZones=zones;this.ownerMaterials=materials?.map(m=>materialIds[m]);return this;}
 // Team colour by source colour: every surface drawn in one of these colours (a whole tunic, banner, armour plate or
 // body segment) takes the owner's colour. band limits it to a height range of the model (fractions of its height).
 ownerParts(colors,band=null){this.ownerColors=colors;this.ownerBand=band;return this;}
 colorId(hex){let id=this.colorIds.get(hex);if(!id){id=this.colorIds.size+1;this.colorIds.set(hex,id);}return id;}
 // Pick a unit's team part: the largest garment, armour, hide or body-surface colour covering 6-50% of the model.
 // A colour that covers more (a single-coloured body) is limited to the middle band, one section of the body.
 autoOwnerParts(){const stats=[...this.colorStats.values()].filter(v=>!v.hex.endsWith('!')),total=stats.reduce((a,v)=>a+v.area,0)||1,top=Math.max(1,...stats.map(v=>v.top||0)),bad=['skin','glass','glow','bone','rock','leaf'];
  const all=stats.map(v=>({v,f:v.area/total,h:v.z/v.area/top,main:Object.entries(v.mats).sort((a,b)=>b[1]-a[1])[0]?.[0]}));
  // One garment, armour, hull or carapace part, 8-60% of the model, at body height (not boots, not hats).
  const fit=all.filter(u=>!bad.includes(u.main)&&u.f>=.08&&u.f<=.6&&u.h>=.22&&u.h<=.88).sort((a,b)=>b.f*(1-Math.abs(b.h-.55)*.8)-a.f*(1-Math.abs(a.h-.55)*.8));
  // Clothes and armour first: a centaur's tunic, not its horse body. Bodies (fur, scales, hide, chitin) only when the unit wears nothing.
  const body=['fur','scales','skin','leather','hide','chitin','mold','bio'],bodyShare=u=>{const m=u.v.mats,t=Object.values(m).reduce((a,b)=>a+b,0)||1;return body.reduce((a,k)=>a+(m[k]||0),0)/t;},worn=all.filter(u=>!bad.includes(u.main)&&!body.includes(u.main)&&bodyShare(u)<.12&&u.f>=.04&&u.f<=.6&&u.h>=.22&&u.h<=.92).sort((a,b)=>b.f-a.f);
  if(worn.length&&!['insects','symbiotes'].includes(this.unit?.faction)){this.ownerAlts=[...worn.slice(1,3),...fit.slice(0,1)].map(u=>u.v.hex);return{colors:[worn[0].v.hex]};}
  if(fit.length){const best=fit[0];this.ownerAlts=fit.slice(1,3).map(u=>u.v.hex);
   // A hide, fur or scale body is not repainted whole: a long, four-legged body gets a saddle section across its middle,
   // an upright one a chest band. Insect carapace segments and Symbiote veins are already sections.
   if(['fur','scales','skin','leather'].includes(best.main)&&best.f>.28&&!['insects','symbiotes'].includes(this.unit?.faction)){const x0=Math.min(...stats.map(v=>v.x0??0)),x1=Math.max(...stats.map(v=>v.x1??0)),len=x1-x0;
    if(len>top*1.1)return{colors:[best.v.hex],xband:[x0+len*.36,x0+len*.62]};return{colors:[best.v.hex],band:[.42,.7]};}
   return{colors:[best.v.hex]};}
  // No such garment (a furred, scaled or single-coloured body): the middle band of the main body surface.
  const big=all.filter(u=>!['glass','glow'].includes(u.main)).sort((a,b)=>b.f-a.f)[0];return big?{colors:[big.v.hex],band:[.38,.66]}:null;}
 autoBuildingParts(o={}){const stats=[...this.colorStats.values()].filter(v=>!v.hex.endsWith('!')),total=stats.reduce((a,v)=>a+v.area,0)||1,top=Math.max(1,...stats.map(v=>v.top||0)),bad=['glass','glow','leaf'];
  const c=stats.map(v=>({v,f:v.area/total,h:v.z/v.area/top,main:Object.entries(v.mats).sort((a,b)=>b[1]-a[1])[0]?.[0]})).filter(u=>!bad.includes(u.main)&&u.f>=(o.minF??.07)&&u.f<=(o.maxF??.35)&&u.h>=(o.minH??.3)&&(!o.mats||o.mats.includes(u.main))).sort((a,b)=>b.f*(.4+b.h)-a.f*(.4+a.h));
  const pick=c[o.rank||0]||c[0];return pick?{colors:[pick.v.hex,...(o.also?c.slice(1,1+o.also).map(u=>u.v.hex):[])],band:o.band}:null;}
 noteColor(id,hex,a,b,c){const p0=b[0]-a[0],p1=b[1]-a[1],p2=b[2]-a[2],q0=c[0]-a[0],q1=c[1]-a[1],q2=c[2]-a[2],area=Math.hypot(p1*q2-p2*q1,p2*q0-p0*q2,p0*q1-p1*q0)/2;if(!area)return;let s=this.colorStats.get(id);if(!s){s={hex,area:0,z:0,mat:this.mat,mats:{}};this.colorStats.set(id,s);}s.area+=area;s.z+=area*(a[2]+b[2]+c[2])/3;s.top=Math.max(s.top||0,a[2],b[2],c[2]);s.x0=Math.min(s.x0??Infinity,a[0],b[0],c[0]);s.x1=Math.max(s.x1??-Infinity,a[0],b[0],c[0]);s.mats[this.mat]=(s.mats[this.mat]||0)+area;}
 posed(v){if(this.modelScale&&this.modelScale!==1)v=v.map(x=>x*this.modelScale);if(!this.dead&&this.unit&&this.action==='idle'){const B=SpriteMesh.bounds[this.unit.id]||={x0:0,x1:0,y:0};if(!['glow','glass'].includes(this.mat)){if(v[0]<B.x0)B.x0=v[0];if(v[0]>B.x1)B.x1=v[0];if(Math.abs(v[1])>B.y)B.y=Math.abs(v[1]);}if(v[2]>(SpriteMesh.heightsAll[this.unit.id]||0))SpriteMesh.heightsAll[this.unit.id]=v[2];if(['skin','scales','fur'].includes(this.mat)){const F=SpriteMesh.flesh[this.unit.id]||={x0:1e9,x1:-1e9,z1:0};if(v[0]<F.x0)F.x0=v[0];if(v[0]>F.x1)F.x1=v[0];if(v[2]>F.z1)F.z1=v[2];}if(this.unit.air&&v[2]<(SpriteMesh.lowest[this.unit.id]??1e9))SpriteMesh.lowest[this.unit.id]=v[2];}if(!this.dead&&this.unit&&this.action==='idle'&&!['metal','wood','glow','glass'].includes(this.mat)&&v[2]>(root.FractureSpriteMesh.heights[this.unit.id]||0))root.FractureSpriteMesh.heights[this.unit.id]=v[2];if(this.part){const {origin,scale}=this.part;v=v.map((x,i)=>origin[i]+(x-origin[i])*scale);}if(this.action==='worship'){const z=v[2],bow=[.08,.22,.38,.22][this.frame%4],bend=Math.max(0,z-12);v=[v[0]+(z<10?-6+z*.9:3)+bend*bow,v[1],z<10?z*.25:z-7.5-bend*bow*.25];}if(!this.motion)return v;const m=this.motion,w=Math.max(0,Math.min(1,v[2]/16));return[v[0]+(m.shift+v[2]*m.lean)*w,v[1]+m.sway*w,v[2]+m.bob*w];}
 material(kind){if(this.buildingFaction==='symbiotes'&&['skin','fur','chitin'].includes(kind))kind='bio';this.mat=mats[kind]?kind:'paint';return this;}
 // Deaths. A body is not rotated like a plank: it collapses at its joints. dead is true (lying) or the part of the
 // fall shown (0-1). this.fallVariant 0 falls backward (knees buckle forward, sits, flops onto its back), 1 forward
 // (drops to its knees and face-plants). Heights are fractions of the standing unit's own height (measured from its
 // idle drawing). Arms, weapons and shields outside the body's width flop to the ground; nothing sinks below it.
 // Four-legged animals and bugs drop their front legs first, legs splay, and mammals roll onto their side.
 // Machines, vehicles, ships and aircraft tip over and stay as stiff wrecks.
 fallKind(){const d=this.unit||{},n=d.name||'';if(d.faction==='machines'||d.naval||d.id==='humans_merchant'||n==='Spell Artillery')return 'wreck';
  // a trader walking beside a cart: the trader falls as a body, the cart tips over as one solid thing
  if(/^(dragons|wizards|elders|myth|night|infernal)_merchant$/.test(d.id||''))return 'cart';
  // In the air: great birds fall like beasts, dragons like dragons, flying bugs like bugs, riders, harpies and spirits
  // like bodies; only carriers built as craft (balloons, skyships, carriages) break apart as wrecks.
  if(d.air){if(/Roc|Condor/.test(n))return 'beast';if(d.biological!==true||d.role==='transport'||/Bomber|Carrier|Skyship|Carriage/.test(n))return 'wreck';if(d.faction==='insects')return 'bug';if(/Dragon|Drake|Wyvern|Whelp/.test(n))return 'beast';return 'body';}
  if(['tank','siege'].includes(d.role)&&d.biological===false||SpriteMesh.wreckName.test(n)&&d.biological!==true)return 'wreck';if(d.faction==='insects'||/Ant|Termite|Spider|Beetle|Scarab/.test(n))return 'bug';if(!/Sage|Priest|Knight|Rider$/.test(n)&&/Dragon|Drake|Wyvern|Beast|Hound|Hellhound|Chimera|Hydra|Familiar|Wolf|Bear|Boar|Raptor|Lizard|Carapace|Horse|Rider|Cavalry|Wolfrider/.test(n))return 'beast';return 'body';}
 // Decomposition of a fallen body, drawn from its own model so remains keep its size and limp pose.
 // decay 1: flesh greys and bruises, cloth fades. 2: bone shows through rags, ribs and all. 3: bleached bones in brown-grey rags.
 decayPass(){const L=this.decay,wreck=this.fallKind()==='wreck',data=this.image.data,H=Math.max(14,SpriteMesh.heights[this.unit?.id]||40),ms=this.modelScale||1,mix=(c,t,k)=>c+(t-c)*k;
  for(let i=0;i<this.w*this.h;i++){if(!data[i*4+3])continue;const m=this.surfaceMaterial[i],r=data[i*4],gg=data[i*4+1],b=data[i*4+2],lum=(r*.3+gg*.59+b*.11)/255,px=i%this.w,py=(i/this.w)|0,h=(((px*73856093)^(py*19349663))>>>0)%1000/1000;
   const x=(this.xyz[i*3]*this.ca+this.xyz[i*3+1]*this.sa)/ms,y=(-this.xyz[i*3]*this.sa+this.xyz[i*3+1]*this.ca)/ms,z=this.xyz[i*3+2]/ms;let t=null,k=0;
   const bone=()=>{const shade=.55+lum*.7,rib=this.fallKind()!=='body'&&z>H*.5&&z<H*.78&&Math.abs(y)<H*.17&&Math.floor(z/(H*.05))%2===0&&L>=2;const st=[0,.55,.32,.14,0][L-1],c=L>=4?[160*shade,150*shade,130*shade]:[176*shade,160*shade,132*shade];/* fresh bones are stained dark and bleach slowly */return rib?[40,33,27]:[mix(c[0],70,st),mix(c[1],54,st),mix(c[2],42,st)];};
   if(wreck&&/Golem/.test(this.unit?.name||'')){t=h<.05+.04*L?[44,42,40]:[58+lum*70,56+lum*66,52+lum*60];k=[.25,.38,.5,.6,.7][L-1];}/* enchanted stone weathers grey, never rusts */
   else if(wreck&&m!==12){t=h<.06+.04*L?[38,33,29]:[70+lum*100,40+lum*55,25+lum*30];k=[.3,.45,.6,.72,.85][L-1];}
   else if(m===11){t=bone();k=1;}
   else if((m===6||m===7)&&this.fallKind()!=='bug'){if(L===1){t=[70+lum*50,58+lum*38,46+lum*26];k=.6;}else if(h<[0,.15,.35,.6,.8][L-1]){t=bone();k=1;}else{t=[70,54,42];k=.9;}}
   else if(m===3||m===5||m===10){t=[30+lum*72,25+lum*58,19+lum*42];k=[.5,.68,.8,.9,.95][L-1];}
   else if(m===4){t=[60+lum*110,34+lum*62,22+lum*38];k=[.25,.38,.5,.6,.7][L-1];}
   else if(m===9||this.fallKind()==='bug'&&m!==12){t=[40+lum*66,34+lum*54,27+lum*40];k=[.25,.38,.5,.62,.72][L-1];}
   else if(m===12){t=[40,38,36];k=1;}
   else{t=[34+lum*70,30+lum*60,25+lum*48];k=.19*L;}
   data[i*4]=mix(r,t[0],k);data[i*4+1]=mix(gg,t[1],k);data[i*4+2]=mix(b,t[2],k);}}
 // A humanoid's flesh rots away and its clothes tear: whole triangles go, more at each stage, so bones show
 // through growing holes. Armour and weapons stay (rusting in decayPass).
 rotted(a,b,c){const kind=this.fallKind();if(kind==='wreck')return false;const m=this.mat,L=this.decay,h=Math.abs(Math.sin((a[0]+b[0]+c[0])*12.9898+(a[1]+b[1]+c[1])*78.233+(a[2]+b[2]+c[2])*37.719)*43758.5453)%1;
  if(kind==='bug'){if(m==='glow')return true;const Hb=Math.max(14,SpriteMesh.heights[this.unit?.id]||30);if(this.unit?.air&&((a[2]+b[2]+c[2])/3>Hb*.57||Math.abs((a[1]+b[1]+c[1])/3)>Hb*.35))return h<[0,.2,.45,.7,.9][L-1];/* thin wings tear away first */const low=(a[2]+b[2]+c[2])/3<Math.max(14,SpriteMesh.heights[this.unit?.id]||30)*.3;return h<[0,.1,.2,.33,.48][L-1]+(low?[0,.12,.25,.35,.42][L-1]:0);}
  if(kind==='beast'){if(m==='metal'||m==='glow'||m==='glass'||m==='bone')return false;return h<[0,.3,.6,.85,.95][L-1];}
  if(m==='skin'||m==='fur'||m==='chitin'||m==='scales')return h<[0,.35,.75,.95,1][L-1];if(m==='cloth'||m==='paint')return h<[0,.1,.24,.4,.55][L-1];return false;}
 // The skeleton, modelled in the standing body's own proportions and then laid in the same limp pose.
 bonePrism(a,b,R,col='#d6ccb2'){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,n=d.map(v=>v/l);let u=[n[1],-n[0],0];if(Math.hypot(...u)<.2)u=[1,0,0];const ul=Math.hypot(...u);u=u.map(v=>v/ul);const w=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];
  const ring=p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>p.map((v,k)=>v+(u[k]*i+w[k]*j)*R)),A=ring(a),B=ring(b);
  for(let i=0;i<4;i++){const j=(i+1)%4;this.triangle(A[i],A[j],B[j],col);this.triangle(A[i],B[j],B[i],col);}this.triangle(A[0],A[1],A[2],col);this.triangle(A[0],A[2],A[3],col);this.triangle(B[0],B[1],B[2],col);this.triangle(B[0],B[2],B[3],col);}
 // A rounded bone: an ellipsoid of small facets (skulls, joints).
 boneBall(c,rx,ry,rz,col='#d6ccb2'){const N=7,M=10,pt=(i,j)=>{const t=Math.PI*i/N,p=Math.PI*2*j/M;return[c[0]+rx*Math.sin(t)*Math.cos(p),c[1]+ry*Math.sin(t)*Math.sin(p),c[2]+rz*Math.cos(t)];};
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=pt(i,j),b=pt(i+1,j),cc=pt(i+1,j+1),d=pt(i,j+1);this.triangle(a,b,cc,col);this.triangle(a,cc,d,col);}}
 // A skull: domed cranium, narrower jaw below it at the front, dark eye sockets and nose hole.
 skull(c,r,fwd=0){const ms=this.modelScale||1,dark='#3a3027';this.boneBall(c,r*1.05,r*.92,r*.98);this.boneBall([c[0]+r*.55+fwd,c[1],c[2]-r*.7],r*.55+fwd*.35,r*.6,r*.42);
  this.material('stone');for(const s of [-1,1])this.boneBall([c[0]+r*.86,c[1]+s*r*.36,c[2]-r*.08],r*.2,r*.2,r*.22,dark);this.boneBall([c[0]+r*.98+fwd*.6,c[1],c[2]-r*.4],r*.1,r*.1,r*.14,dark);this.material('bone');}
 // An animal's or dragon's skeleton, fitted to its own standing body: skull, spine, ribs, four legs, tail, wing bones.
 drawBeastBones(){const id=this.unit?.id,H=Math.max(14,SpriteMesh.heights[id]||40),B=SpriteMesh.bounds[id]||{x0:-H*.6,x1:H*.6,y:H*.4},ms=this.modelScale||1;let P;
  const keepPart=this.part,keepMotion=this.motion;this.part=null;this.motion=null;this.drawingBones=true;this.material('bone');
  const winged=!!this.unit?.air||/Wyvern|Gargoyle|Harpy/.test(this.unit?.name||''),L=Math.min(B.x1-B.x0,H*2.2),fx=B.x0+(B.x1-B.x0)*.5+L*.5,rx=fx-L,mid=(fx+rx)/2,W=Math.min(B.y,winged?H*.28:H*.45),span=Math.min(B.y*.85,H*1.1),back=H*.58,t=H*.026;
  // bones sit inside the flesh: the whole frame is drawn a little smaller than the standing body's outline
  P=(x,y,z)=>[(mid+(x-mid)*.86)/ms,y*.86/ms,z*.9/ms];
  const bone=(a,b,r)=>this.bonePrism(P(...a),P(...b),r/ms);
  bone([rx+L*.2,0,back],[fx-L*.2,0,back+H*.04],t*1.1);bone([fx-L*.2,0,back+H*.04],[fx-L*.05,0,back+H*.14],t);
  this.skull(P(fx-L*.06,0,back+H*.1),Math.max(t*3,H*.07)/ms,L*.05/ms);
  bone([rx+L*.2,0,back],[rx+L*.08,0,back-H*.22],t*.8);bone([rx+L*.08,0,back-H*.22],[rx,0,H*.05],t*.6);
  for(let i=0;i<6;i++){const x=mid-L*.15+i*L*.07;for(const s of [-1,1])bone([x,0,back],[x,s*W*.7,back-H*.25],t*.55),bone([x,s*W*.7,back-H*.25],[x,s*W*.3,back-H*.42],t*.5);}
  bone([rx+L*.18,-W*.5,back],[rx+L*.18,W*.5,back],t*1.4);
  for(const s of [-1,1])for(const lx of [fx-L*.22,rx+L*.2]){bone([lx,s*W*.5,back],[lx+L*.04,s*W*.55,H*.28],t*.9);bone([lx+L*.04,s*W*.55,H*.27],[lx,s*W*.55,H*.02],t*.75);}
  if(winged&&span>W)for(const s of [-1,1]){const e=W+(span-W)*.45;/* the wings lie flat on the ground, so their bones do too */const wr=back*.45,we=H*.1,wt=H*.06;bone([fx-L*.25,s*W*.6,wr],[fx-L*.32,s*e,we],t*.8);bone([fx-L*.32,s*e,we],[fx-L*.5,s*span,wt],t*.55);bone([fx-L*.32,s*e,we],[mid-L*.05,s*span*.85,wt],t*.45);bone([fx-L*.32,s*e,we],[rx+L*.25,s*span*.7,wt],t*.45);}
  this.drawingBones=false;this.part=keepPart;this.motion=keepMotion;}
 drawBones(){const Fc=this.fallKind()==='cart'?SpriteMesh.flesh[this.unit?.id]:null,H=Math.max(14,Fc?Fc.z1*1.06:SpriteMesh.heights[this.unit?.id]||40)*.86,ms=this.modelScale||1,ox=Fc?(Fc.x0+Fc.x1)/2:0,P=(x,y,z)=>[(x*H+ox)/ms,y*H/ms,z*H/ms];/* a trader's skeleton lies where the trader fell, not in the cart */
  const keepPart=this.part,keepMotion=this.motion;this.part=null;this.motion=null;this.drawingBones=true;this.material('bone');const col='#d6ccb2';
  const prism=(a,b,r)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,n=d.map(v=>v/l);let u=[n[1],-n[0],0];if(Math.hypot(...u)<.2)u=[1,0,0];const ul=Math.hypot(...u);u=u.map(v=>v/ul);const w=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]],R=r*H/ms;
   const ring=p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>p.map((v,k)=>v+(u[k]*i+w[k]*j)*R)),A=ring(a),B=ring(b);
   for(let i=0;i<4;i++){const j=(i+1)%4;this.triangle(A[i],A[j],B[j],col);this.triangle(A[i],B[j],B[i],col);}this.triangle(A[0],A[1],A[2],col);this.triangle(A[0],A[2],A[3],col);this.triangle(B[0],B[1],B[2],col);this.triangle(B[0],B[2],B[3],col);};
  this.skull(P(.02,0,.925),.075*H/ms);
  prism(P(0,0,.48),P(0,0,.85),.018);
  for(let i=0;i<5;i++){const z=.6+i*.045;for(const s of [-1,1]){prism(P(-.03,s*.03,z),P(-.01,s*.11,z-.01),.012);prism(P(-.01,s*.11,z-.01),P(.06,s*.06,z-.025),.012);}}
  prism(P(0,-.09,.49),P(0,.09,.49),.03);
  for(const s of [-1,1]){prism(P(0,s*.04,.82),P(0,s*.17,.8),.014);prism(P(0,s*.17,.8),P(.01,s*.18,.6),.02);prism(P(.01,s*.18,.59),P(.04,s*.18,.43),.016);prism(P(.04,s*.18,.42),P(.06,s*.18,.37),.022);
   prism(P(0,s*.07,.48),P(.01,s*.07,.28),.024);prism(P(.01,s*.07,.27),P(0,s*.07,.04),.019);prism(P(0,s*.07,.03),P(.07,s*.07,.015),.02);}
  this.drawingBones=false;this.part=keepPart;this.motion=keepMotion;}
 airPieceOf(a,b,c){const p=[a,b,c].map(v=>this.posed(v)),x=(p[0][0]+p[1][0]+p[2][0])/3,y=(p[0][1]+p[1][1]+p[2][1])/3,B=SpriteMesh.bounds[this.unit?.id]||{x0:-20,x1:20,y:20};
  if(Math.abs(y)>B.y*.3)return{kind:'wing',s:Math.sign(y),root:[x,Math.sign(y)*B.y*.3]};if(x<B.x0*.45)return{kind:'tail',root:B.x0*.45};return{kind:'body'};}
 pieceOf(a,b,c){const p=[a,b,c].map(v=>this.posed(v)),x=(p[0][0]+p[1][0]+p[2][0])/3,y=(p[0][1]+p[1][1]+p[2][1])/3,z=(p[0][2]+p[1][2]+p[2][2])/3,Hv=Math.max(14,SpriteMesh.heightsAll[this.unit?.id]||40);
  if(z>Hv*.48)return{kind:'top'};if(Math.abs(y)>Hv*.95*.24&&z<Hv*.48)return{kind:'side',s:Math.sign(y)};return{kind:'hull'};}
 // A weapon or shield in the hands: hard material away from the trunk, above the knees. It is dropped as one
 // solid piece (see collapse), never bent with the arm.
 heldOf(a,b,c){const p=[a,b,c].map(v=>this.posed(v)),cx=(p[0][0]+p[1][0]+p[2][0])/3,cy=(p[0][1]+p[1][1]+p[2][1])/3,cz=(p[0][2]+p[1][2]+p[2][2])/3,H=Math.max(14,SpriteMesh.heights[this.unit?.id]||40);
  if(!(['metal','wood','glass'].includes(this.mat)||this.mat==='paint'&&!this.unit?.air&&Math.abs(cy)>H*.22))return null;/* a flier's painted wings are wings, not a shield */if(cz<H*.3||cz>H*.95&&Math.abs(cy)<H*.12)return null;if(Math.abs(cy)<H*.16&&cx<H*.1)return null;const key=(cy>=0?1:-1)+':'+(cx>H*.1&&Math.abs(cy)<H*.16?1:0);this.heldCentres||={};const k=this.heldCentres[key]||=[cx,cy,cz];return{kind:'held',c:k,s:cy>=0?1:-1};}
 fallT(){return this.dead===true?1:+this.dead||0;}
 collapse(v){if(!this.dead)return v;const t=this.fallT();if(!t)return v;const kind=this.fallKind();let H=Math.max(14,root.FractureSpriteMesh.heights[this.unit?.id]||40),addX=0;const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),g=(a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(1.6-.6*k);};
  let [x,y,z]=v;const back=this.fallVariant!==1;
  if(kind==='wreck'){// a destroyed vehicle or machine: tracks and skirts snap outward, the turret or top is knocked
   // askew and tilted, the hull sags. Ships list to one side instead.
   if(this.unit?.air){const low=SpriteMesh.lowest[this.unit.id]||0,B=SpriteMesh.bounds[this.unit.id]||{x0:-20,x1:20,y:20},k=g(0,.6),pc=this.piece||{kind:'body'},sv=this.fallVariant?1:-1;
    // A craft that stands taller than it is long or wide (a hover drone, a floating sentinel) does not stay upright
    // when it hits the ground: it tips over rigidly about its bottom edge, the way the blow pushed it.
    const tall=(SpriteMesh.heightsAll[this.unit.id]||0)-low,span=Math.max(B.x1-B.x0,B.y*2),tipA=tall>span*.85?g(.1,.9)*1.5:0,tip=p=>{if(!tipA)return p;const e=sv>0?B.x1:B.x0,c=Math.cos(tipA),sn=Math.sin(tipA),rx=p[0]-e;return[e+rx*c+p[2]*sn*sv-sv*tall*.5*sn,p[1],Math.max(0,p[2]*c-rx*sn*sv)];};z=Math.max(0,z-low)*(1-k*.35);
    if(pc.kind==='wing'){const s0=pc.s,ry=y-pc.root[1],a=k*(.8+.3*(s0===sv?1:0))*s0,c=Math.cos(a),sn=Math.sin(a),yaw=k*(.5+.25*(s0===sv?0:1))*s0,cy=Math.cos(yaw),sy=Math.sin(yaw),rx=x-pc.root[0];
     let nx=pc.root[0]+rx*cy-ry*sy,ny=pc.root[1]+rx*sy+ry*cy;ny+=s0*k*B.y*.36;nx-=k*(B.x1-B.x0)*.08*s0*sv;const nz=z*c-Math.abs(ry)*sn*.25;return tip([nx,ny,Math.max(0,nz)]);}
    if(pc.kind==='tail'){const rx=x-pc.root,yaw=k*.95*sv,cy=Math.cos(yaw),sy=Math.sin(yaw);return tip([pc.root-k*(B.x1-B.x0)*.12+rx*cy-y*sy,rx*sy+y*cy+sv*k*B.y*.15,Math.max(0,z*(1-k*.3))]);}
    if(x>B.x1*.45)x=B.x1*.45+(x-B.x1*.45)*(1-k*.45);const th=k*.22*sv,c=Math.cos(th),sn=Math.sin(th);return tip([x,y*c+z*sn,Math.max(0,-y*sn+z*c)]);}
   if(this.unit?.naval){const th=g(0,1)*.32,c=Math.cos(th),s=Math.sin(th);return[x,y*c+z*s,Math.max(0,-y*s+z*c+3*s)];}
   // Solid pieces, never stretched: each triangle belongs to one piece (see pieceOf) and moves rigidly.
   const k=g(0,.7),Hv=Math.max(14,SpriteMesh.heightsAll[this.unit?.id]||H),W=Hv*.95,pc=this.piece||{kind:'hull',s:1},sv=this.fallVariant?1:-1;
   if(pc.kind==='top'){// the turret or top breaks off and lands on its side beside the hull
    const r=.7*k*sv,c=Math.cos(r),sn=Math.sin(r);[x,y]=[x*c-y*sn,x*sn+y*c];const z0=Hv*.45,a=k*1.35*sv,ry=y,rz=z-z0;y=ry*Math.cos(a)+rz*Math.sin(a);z=z0+rz*Math.cos(a)-ry*Math.sin(a);
    y+=sv*k*W*.42;x+=k*Hv*.1;z-=k*Hv*.38;}
   else if(pc.kind==='side'){// a track or skirt swings open about its outer bottom edge and falls flat
    const s0=pc.s,y0=s0*W*.5,a=k*1.45,ry=y-y0,rz=z;y=y0+ry*Math.cos(a)+s0*rz*Math.sin(a)+s0*k*W*.04;z=rz*Math.cos(a)-s0*ry*Math.sin(a);}
   else{z-=k*Hv*.06;}
   return[x,y,Math.max(z<0?z*.1:z,0)];}
  // A ground insect dies like a dead spider: the legs buckle and the body drops, then it rolls over onto its
  // back (not quite square) while the legs draw in toward the belly and curl up over it.
  if(kind==='bug'&&!this.unit?.air){const legH=H*.42,buckle=g(0,.18),roll=g(.08,.6),curl=g(.1,.7),drop=legH*.7*buckle;/* all of it within the fall: legs give way at once, on its back by mid-fall */
   if(z<legH){const t=(legH-z)/legH;/* 0 at the hip, 1 at the foot */y=y*(1-.7*t*curl);x=x*(1-.35*t*curl);z=z+(legH-z)*.6*curl;}
   z-=drop;const r=roll*Math.PI*.88*(this.fallVariant?1:-1),zc=(H-drop)*.5,c=Math.cos(r),sn=Math.sin(r),ry=y,rz=z-zc;
   y=ry*c-rz*sn;z=zc+ry*sn+rz*c;return[x,y,Math.max(0,z)];}
  if(kind==='bug'||kind==='beast'){const front=x>0?g(0,.55):g(.2,.9),legH=H*(kind==='bug'?.42:.36),drop=Math.min(z,legH)*front*.92;
   if(z<legH){const sp=front*(kind==='bug'?.4:.45);y=y*(1+sp)+Math.sign(y||1)*sp*(legH-z)*.3;x+=x*front*.25;z=z*(1-front*.8);}else z-=drop;
   const winged=/Dragon|Drake|Wyvern|Gargoyle|Harpy|Roc|Condor|Chimera|Whelp/.test(this.unit?.name||'');
   // a flying insect's wings fold down about their roots and lie flat on either side of the body
   if(kind==='bug'&&this.unit?.air){const ay=Math.abs(v[1]),z0=H*.5,y0=H*.12;if(v[2]>H*.57||ay>H*.35){const k2=g(.1,.8),rr=Math.hypot(Math.max(0,ay-y0),Math.max(0,v[2]-z0));y=Math.sign(v[1]||1)*(ay+(y0+rr-ay)*k2);z=z+(H*.06-z)*k2;return[x,y,Math.max(0,z)];}}
   // wings spread out flat on the ground; a winged body does not roll onto them
   if(winged&&Math.abs(y)>H*.3&&z>legH){const k2=g(.2,1);z=z+(H*.06+Math.max(0,z-legH)*.08-z)*k2;y=y*(1+k2*.25);}
   if(kind==='beast'&&!winged){const r=g(.45,1)*1.25*(this.fallVariant?1:-1),c=Math.cos(r),s=Math.sin(r),z0=z;z=Math.max(0,-y*s+z0*c+Math.abs(s)*H*.18);y=y*c+z0*s;}
   else{const cz=Math.max(0,z);z=cz*(1-g(.6,1)*.35);}
   return[x,y,Math.max(z<0?z*.12:z,0)];}
  if(kind==='cart'){const F=SpriteMesh.flesh[this.unit?.id],B=SpriteMesh.bounds[this.unit?.id]||{x0:-H,x1:H,y:H*.6};
   if(F&&F.x1>F.x0){const Hp=Math.max(14,F.z1*1.06),pc=(F.x0+F.x1)/2,half=Math.max((F.x1-F.x0)/2,Hp*.12)+Hp*.14;
    if(Math.abs(x-pc)<=half){x-=pc;addX=pc;H=Hp;}
    else{// the cart rolls over onto its side about its bottom edge, rigidly, and settles a little
     const side=this.fallVariant?1:-1,W=Math.min(B.y,H*.9)*.85,k=g(.05,.75),a=k*1.4,c=Math.cos(a),sn=Math.sin(a),ry=y-side*W;
     return[x,side*W+ry*c+side*z*sn,Math.max(0,-side*ry*sn+z*c)];}}}
  // Humanoid joint chain in the body's own forward (x) / up (z) plane.
  const knee=H*.27,hip=H*.5,neck=H*.8,dirS=back?-1:1;
  // knees buckle first, then the legs go flat so the body lies on the ground rather than kneeling
  const A=back?[g(0,.4)*.65-g(.45,1)*2.05,-g(.05,.7)*1.25-g(.6,1)*.3,-g(.15,.9)*1.62,-g(.3,1)*1.8]:[g(0,.45)*1.5,g(0,.4)*.35+g(.45,1)*1.2,g(.25,.95)*1.6,g(.35,1)*1.75];
  // sway the final angles a little so bodies are not identical
  const lim=[[0,knee,A[0]],[knee,hip,A[1]],[hip,neck,A[2]],[neck,1e9,A[3]]];
  let px=0,pz=0,ang=0,lx=x;for(const [z0,z1,a] of lim){ang=a;const len=Math.min(z,z1)-z0;if(z<z1){px+=Math.sin(a)*(z-z0);pz+=Math.cos(a)*(z-z0);lx=x;break;}px+=Math.sin(a)*(z1-z0);pz+=Math.cos(a)*(z1-z0);}
  // the vertex's forward offset turns with its segment
  const cx=Math.cos(ang),sx=Math.sin(ang);let nx=px+lx*cx,nz=pz-lx*sx;
  // a tail lies flat along the ground behind the hips instead of turning with the torso and sticking up
  if(lx<-H*.1&&z<neck){const hx=Math.sin(A[0])*knee+Math.sin(A[1])*(hip-knee),hz=Math.cos(A[0])*knee+Math.cos(A[1])*(hip-knee),dirx=back?1:-1;nx=hx+dirx*Math.abs(lx)*.95;nz=Math.min(hz,H*.12)*.5+Math.max(0,z-hip)*.06;}
  // weapons and shields slip from the hands as the body goes down and land flat beside it as solid objects
  let dropped=false;if(this.piece?.kind==='held'){const [cx,cy,cz]=this.piece.c,sd=this.piece.s,dx=v[0]-cx,dy=v[1]-cy,dz=v[2]-cz,k=g(.05,.6),
    gx=(back?-1:1)*H*(.25+((Math.abs(cy)*7)%1)*.35)+dz*(back?-.9:.9),gy=sd*H*(.2+Math.min(.25,Math.abs(cy)/H*.6))+dy*.9,gz=H*.03+Math.abs(dx)*.25;
   nx=nx+(gx+dx*.3-nx)*k;nz=nz+(gz-nz)*k;y=y+(gy-y)*k;dropped=true;}
  // arms, weapons and shields outside the trunk flop down to the ground
  const w=H*.15,ay=Math.abs(y);let ny=y;const wingy=this.unit?.air&&z>knee&&!dropped&&(ay>H*.2||z>H*.86||v[0]<-H*.15&&z>hip);
  // a winged body's wings settle flat on the ground on either side, a little spread, instead of swinging down like arms
  if(wingy){const k2=g(.15,.9);nz=nz+(H*.05+(ay-H*.2)*.03-nz)*k2;ny=Math.sign(y)*ay*(1+k2*.15);}
  else if(!dropped&&ay>w&&z>knee){const fl=g(.35,1)*1.35,o=ay-w,c=Math.cos(fl),s=Math.sin(fl);ny=Math.sign(y)*(w+o*c+o*.35*fl);nz-=o*s;}
  // a slight roll onto one side and limp settling onto the ground
  const roll=g(.5,1)*.32*(this.fallVariant===1?1:-1),rc=Math.cos(roll),rs=Math.sin(roll),y2=wingy?ny:ny*rc-nz*rs*.4,z2=wingy?nz:nz*rc+ny*rs;/* a wing lying flat stays flat */
  let fz=z2+g(.2,1)*H*.05,fy=y2;if(fz<0)fz*=.1;
  if(this.decay>=2&&!this.drawingBones&&this.mat!=='metal'){const sag=(this.decay-1)/4;fz*=1-sag*.5;fy*=1-sag*.12;}
  return[nx+addX,fy,Math.max(fz,0)];}
 // Neighbouring triangles share corners. Within one surface a corner's place on the picture, in the world and in the
 // shadow map is worked out once; corners is emptied whenever a new surface starts, so nothing outlives a pose.
 corner(v){let q=this.corners?.get(v);if(q)return q;const t=this.posed(v),x=t[0]*this.ca-t[1]*this.sa,y=t[0]*this.sa+t[1]*this.ca,z=t[2],w=[x,y,z];q={w,p:[(this.ox+(x-y)*.8)*this.scale,(this.oy+(x+y)*.4-z)*this.scale,x+y+z*.8],s:this.shadowPoint(w)};this.corners?.set(v,q);return q;}
 project(v){v=this.collapse(this.posed(v));const x=v[0]*this.ca-v[1]*this.sa,y=v[0]*this.sa+v[1]*this.ca,z=v[2];return[(this.ox+(x-y)*.8)*this.scale,(this.oy+(x+y)*.4-z)*this.scale,x+y+z*.8];}
 rotate(n){return[n[0]*this.ca-n[1]*this.sa,n[0]*this.sa+n[1]*this.ca,n[2]];}
 world(v){return this.rotate(this.collapse(this.posed(v)));}
 rest(v){return this.rotate(this.posed(v));}
 shadowPoint(v){return[this.sw*.5+dot(v,this.su)*this.ss,this.sw*.65-dot(v,this.sv)*this.ss,dot(v,this.light)];}
 color(hex){if(!this.colors.has(hex))this.colors.set(hex,hex.slice(1,7).match(/../g).map(x=>parseInt(x,16)));return this.colors.get(hex);}
 triangle(a,b,c,color,normals){if(!color)return;this.piece=this.dead&&!this.drawingBones&&this.unit?.air&&this.fallKind()==='wreck'?this.airPieceOf(a,b,c):this.dead&&!this.drawingBones&&!this.unit?.naval&&!this.unit?.air&&this.fallKind()==='wreck'?this.pieceOf(a,b,c):this.dead&&!this.drawingBones&&this.fallKind()==='body'?this.heldOf(a,b,c):null;if(this.decay>=2&&!this.drawingBones&&this.rotted(a,b,c))return;const V=this.dead?null:this.corner(a),Vb=V&&this.corner(b),Vc=V&&this.corner(c),pa=V?V.p:this.project(a),pb=V?Vb.p:this.project(b),pc=V?Vc.p:this.project(c),det=(pb[1]-pc[1])*(pa[0]-pc[0])+(pc[0]-pb[0])*(pa[1]-pc[1]);const wa=V?V.w:this.world(a),wb=V?Vb.w:this.world(b),wc=V?Vc.w:this.world(c),ra=this.dead?this.rest(a):wa,rb=this.dead?this.rest(b):wb,rc=this.dead?this.rest(c):wc;if(V)this.shadowTriangle(V.s,Vb.s,Vc.s);else this.shadowTriangle(this.shadowPoint(wa),this.shadowPoint(wb),this.shadowPoint(wc));if(Math.abs(det)<.015)return;
 const lowX=Math.max(0,Math.floor(Math.min(pa[0],pb[0],pc[0]))),highX=Math.min(this.w-1,Math.ceil(Math.max(pa[0],pb[0],pc[0]))),lowY=Math.max(0,Math.floor(Math.min(pa[1],pb[1],pc[1]))),highY=Math.min(this.h-1,Math.ceil(Math.max(pa[1],pb[1],pc[1]))),col=this.color(color),cid=this.colorId(this.noTeam?color+'!':color),normal=norm(this.rotate(cross(sub(b,a),sub(c,a))));
 this.noteColor(cid,this.noTeam?color+'!':color,a,b,c);const ns=normals?normals.map(n=>this.rotate(n)):null;
 // A body lying in death is lit as it now lies, not as it stood: turn this surface's normals by the same turn
 // the fall gave the surface (living rest pose -> fallen pose), so a bug on its back has a lit belly and a dark back.
 if(this.dead&&!this.drawingBones){const n0=cross(sub(rb,ra),sub(rc,ra)),n1=cross(sub(wb,wa),sub(wc,wa)),l0=Math.hypot(n0[0],n0[1],n0[2]),l1=Math.hypot(n1[0],n1[1],n1[2]);
  if(l0>1e-6&&l1>l0*.05){const p=n0.map(x=>x/l0),q=n1.map(x=>x/l1);let k=cross(p,q),sn=Math.hypot(k[0],k[1],k[2]),cs=dot(p,q);
   if(sn<1e-4&&cs<0){k=norm(cross(p,Math.abs(p[0])<.9?[1,0,0]:[0,1,0]));sn=0;cs=-1;}else if(sn>=1e-4)k=k.map(x=>x/sn);
   if(sn>=1e-4||cs<0){const turn=v=>{const kv=cross(k,v),kd=dot(k,v);return[0,1,2].map(j=>v[j]*cs+kv[j]*sn+k[j]*kd*(1-cs));};const t=turn(normal);normal[0]=t[0];normal[1]=t[1];normal[2]=t[2];if(ns)for(let j=0;j<3;j++)ns[j]=turn(ns[j]);}}}
 if(!ns&&dot(normal,this.eye)<0)for(let j=0;j<3;j++)normal[j]*=-1;const material=mats[this.mat],glow=this.mat==='glow',mat=this.mat,light=this.light,half=this.half,data=this.image.data;
 const u1=pb[1]-pc[1],u2=pc[0]-pb[0],v1=pc[1]-pa[1],v2=pa[0]-pc[0],cx=pc[0],cy=pc[1];
 const wide=highX-lowX>5;
 for(let y=lowY;y<=highY;y++){let xa=lowX,xb=highX;if(wide){reach(u1,u2,v1,v2,det,cx,y+.5-cy,lowX,highX);xa=span.a;xb=span.b;}for(let x=xa;x<=xb;x++){const u=(u1*(x+.5-cx)+u2*(y+.5-cy))/det,v=(v1*(x+.5-cx)+v2*(y+.5-cy))/det,w=1-u-v;if(u<-.0001||v<-.0001||w<-.0001)continue;const z=pa[2]*u+pb[2]*v+pc[2]*w,i=y*this.w+x;if(z<this.depth[i]-.008)continue;this.depth[i]=z;
 let nx=normal[0],ny=normal[1],nz=normal[2];if(ns){nx=ns[0][0]*u+ns[1][0]*v+ns[2][0]*w;ny=ns[0][1]*u+ns[1][1]*v+ns[2][1]*w;nz=ns[0][2]*u+ns[1][2]*v+ns[2][2]*w;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;}
 const diff=Math.max(0,nx*light[0]+ny*light[1]+nz*light[2]),spec=material[0]*Math.pow(Math.max(0,nx*half[0]+ny*half[1]+nz*half[2]),material[1])*(this.unit&&this.mat==='metal'?155:105);
 const mx=a[0]*u+b[0]*v+c[0]*w,my=a[1]*u+b[1]*v+c[1]*w,mz=a[2]*u+b[2]*v+c[2]*w,seed=(Math.imul(Math.floor(mx*3+113),73856093)^Math.imul(Math.floor(my*3+117),19349663)^Math.imul(Math.floor(mz*3+109),83492791))>>>0;
 // Material patterns live in object coordinates, so they rotate with the model.
 // Broad variation supplies form; fine detail is deliberately lower contrast.
 let grain=(seed%13-6)*material[2]*(this.unit&&['metal','cloth','skin'].includes(mat)?.12:.28),pattern=0;
 const along=Math.abs(normal[0]*this.ca+normal[1]*this.sa)>.55?my:mx;
 if(mat==='metal'||mat==='paint'){
  const u=mod(along,12),v=mod(mz,9),seam=Math.abs(nz)<.7&&(u<.18||v<.18);
  pattern=seam?-15:(u<.42||v<.42?5:0)+(Math.floor(mx*2+my*.3)%7===0?1.5:0);
  // Sparse chips and streaks, not uniform television noise.
  if(seed%149===0)pattern+=16;if(seed%211===0)pattern-=12;
  if(this.unit){pattern*=.24;grain*=.35;} // Unit panel joints are modeled; avoid a painted grid over faces and armor.
 }
 if(mat==='mold'){
  // Root bark under a mycelial web and dry mould blooms, matching the bio surface at unit scale.
  const patch=Math.sin(mx*.81+Math.sin(mz*.49)*2.3)*Math.sin(my*.93+mz*.62);
  const web=Math.abs(Math.sin(mx*.74+Math.sin(my*.52+mz*.33)*2.2)*Math.sin(mz*.63+Math.sin(mx*.41)*1.5));
  pattern=patch<-.32?-15:patch>.28?8:0;
  if(web<.06)pattern+=17;else if(web<.13)pattern+=8;
  pattern+=Math.sin(along*2.2+mz*.18)*2;
  if(seed%19===0)pattern-=12;if(seed%67===0)pattern+=7;
 }
 if(mat==='cloth'){const fold=Math.sin(along*1.5+mz*.14);pattern=fold*2.4+((Math.floor(along*6)+Math.floor(mz*6))%2?.65:-.65);}
 if(mat==='wood'){const knot=Math.sin(mz*.16+Math.sin(along*.21)*2);pattern=Math.sin(along*3+knot*1.4)*3.5+Math.sin(along*.7+knot)*2.5;if(mod(along,5.8)<.15)pattern-=12;}
 if(mat==='stone'){
  const row=Math.floor(mz/6.5),u=mod(along+(row%2)*7,14),v=mod(mz,6.5),wall=Math.abs(nz)<.6;
  const mortar=wall&&(v<.42||u<.4),block=(Math.imul(Math.floor((along+(row%2)*7)/14),37)+row*13)%7;
  pattern=mortar?-23:block*1.2+(wall&&(v<.78||u<.75)?6:0)+Math.sin(mx*.22+my*.31+mz*.47)*2;
 }
 if(mat==='brick'||mat==='cinderblock'){
  // Running bond in object coordinates: mortar, recessed joints and irregular fired faces.
  const brick=mat==='brick',bh=brick?3:5.8,bw=brick?7.2:12,wall=Math.abs(nz)<.65;
  const vertical=wall?mz:my,row=Math.floor(vertical/bh),horizontal=wall?along:mx;
  const u=mod(horizontal+(row%2)*bw*.5,bw),v=mod(vertical,bh),joint=brick?.28:.38;
  const blockSeed=(Math.imul(Math.floor((horizontal+(row%2)*bw*.5)/bw),31)^Math.imul(row,71))>>>0;
  pattern=(u<joint||v<joint)?-26:(u<joint+.22||v<joint+.22)?8:(blockSeed%13-6)*(brick?1.65:.6);
  if(u>joint&&v>joint){pattern+=Math.sin(mx*2.2+my*1.7+mz*3.1)*(brick?1.8:1);if(seed%43===0)pattern-=brick?6:11;}
 }
 if(mat==='concrete'){pattern=Math.sin(mx*.18+my*.14+mz*.1)*3;if(seed%29===0)pattern-=9;if(Math.abs(nz)<.7){const u=mod(along,23),v=mod(mz,19);if(u<.22||v<.22)pattern-=13;if(Math.abs(u-2)<.5&&Math.abs(v-2)<.5)pattern-=17;}}
 if(mat==='bio'){
  // Between plant and fungus: woody root grain running along the form, a pale mycelial network
  // branching across it, and dry mould patches. Matte and powdery, never wet or vascular.
  const grainLine=Math.sin(along*2.6+Math.sin(mz*.31)*1.9)*2.6+Math.sin(along*.9+mz*.11)*1.7;
  const cord=Math.abs(Math.sin(mx*.47+Math.sin(my*.38+mz*.22)*2.4)*Math.sin(mz*.41+Math.sin(mx*.29)*1.7));
  const patch=Math.sin(mx*.52+Math.sin(mz*.37)*1.6)*Math.sin(my*.61+mz*.28);
  pattern=grainLine;
  if(cord<.07)pattern+=19;else if(cord<.15)pattern+=9;
  pattern+=patch>.42?7:patch<-.46?-11:0;
  if(seed%53===0)pattern+=6;if(seed%89===0)pattern-=8;
  grain*=.45;
 }
 if(mat==='rock'){const strata=mz*.19+Math.sin(mx*.21+my*.13)*1.4,seam=mod(strata,4);pattern=Math.sin(mx*.33+my*.41+mz*.27)*4+(seam<.13?-14:seam<.32?7:0);if(seed%163===0)pattern-=15;}
 if(mat==='slate'){const u=mod(along+Math.floor(mz/3)*2.5,5),v=mod(my+mx*.12,4);pattern=v<.3?-14:v<.65?9:u<.18?-6:Math.sin(along*.4+mz)*2;}
 if(mat==='fur'){const strand=mod(along*3+Math.sin(mz*.8)+my*.4,2.8);pattern=strand<.42?-7:strand<.8?5:Math.sin(mz*2+along*.4)*2;}
 if(mat==='scales'){const row=Math.floor(mz/1.6),u=mod(along+(row%2)*1.2,2.4)-1.2,v=mod(mz,1.6),edge=Math.abs(u)*.62+v;pattern=edge>1.55?-13:edge>1.32?9:Math.sin(v*2)*3;grain*=.25;}
 if(mat==='chitin'){const row=Math.floor(mz/2.2),u=mod(along+(row%2)*1.8,3.6),v=mod(mz,2.2),rim=v<.2||Math.abs(u-1.8)>1.65;pattern=rim?-8:(v<.5?5:0)+Math.sin(mx*.24+my*.31)*2;}
 if(mat==='mail'){
  const row=Math.floor(mz*1.65),u=mod(along*1.65+(row%2)*.5,1)-.5,v=mod(mz*1.65,1)-.5,r=Math.hypot(u,v);
  pattern=r<.2?-35:r<.32?18:r<.43?7:-18;grain=0;
 }
 if(mat==='leather'){pattern=Math.sin(along*.6+mz*.2)*3;if(mod(along,7)<.12)pattern-=14;grain*=.4;}
 if(mat==='skin')pattern=Math.sin(mx*.27+my*.33+mz*.18)*2.5;
 if(mat==='bone')pattern=Math.sin(along*4+mz*.15)*1.2;
 if(mat==='glass'){pattern=Math.max(0,Math.sin(along*.15+mz*.19))**14*24;grain=0;}
 // Sky fill and restrained directional light preserve material color in shadow.
 if(mat==='leaf'){pattern=Math.sin(mx*2.8+my*1.9)*3+Math.sin(mz*3.1)*2;grain*=.18;}
 // Weathering belongs to the model surface, not the screen or team-color mask.
 // Edge relief gives masonry a lit lip and shaded recess instead of flat lines.
 if(['stone','brick','cinderblock'].includes(mat)){
  const bh=mat==='brick'?3:mat==='cinderblock'?5.8:6.5,bw=mat==='brick'?7.2:mat==='cinderblock'?12:14;
  const wall=Math.abs(nz)<.65,vertical=wall?mz:my,horizontal=wall?along:mx;
  const row=Math.floor(vertical/bh),u=mod(horizontal+(row%2)*bw*.5,bw),v=mod(vertical,bh),joint=mat==='brick'?.28:.4;
  if(u>joint&&v>joint){
   const lip=Math.min(u-joint,v-joint),back=Math.min(bw-u,bh-v);
   pattern+=lip<.55?(1-lip/.55)*7:back<.45?-(1-back/.45)*7:0;
  }
  // Irregular moisture staining at foundations and subtle mineral mottling.
  const damp=Math.max(0,1-Math.max(0,mz)/7);
  pattern-=damp*(5+Math.max(0,Math.sin(horizontal*.41))*7);
  pattern+=Math.sin(mx*.63+Math.sin(my*.38)+mz*.8)*1.8;
 }
 if(mat==='wood'){
  const ring=along+Math.sin(mz*.15)*.5,knot=Math.exp(-Math.pow(mod(mz+along*1.7,19)-9.5,2)*.55);
  pattern+=Math.sin(ring*5+knot*3)*2.2-knot*4;
 }
 const k=i*4,amb=.30+Math.max(0,nz)*.18;
 for(let j=0;j<3;j++){const warm=j===0?1.06:j===1?1.015:.91,ambient=j===2?1.18:j===0?.93:1.02;data[k+j]=Math.max(0,Math.min(255,Math.round(glow?col[j]*1.12:(col[j]*(amb*ambient+diff*.72*warm)+spec*.72+grain+pattern))));}data[k+3]=255;this.surfaceMaterial[i]=materialIds[mat];this.surfaceColor[i]=cid;this.lit[i]=glow?0:Math.round(diff*255);this.normalZ[i]=nz;this.xyz[i*3]=ra[0]*u+rb[0]*v+rc[0]*w;this.xyz[i*3+1]=ra[1]*u+rb[1]*v+rc[1]*w;this.xyz[i*3+2]=ra[2]*u+rb[2]*v+rc[2]*w;
 }}
 }
 shadowTriangle(a,b,c){const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(det)<.02)return;const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(this.sw-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(this.sw-1,Math.ceil(Math.max(a[1],b[1],c[1])));const u1=b[1]-c[1],u2=c[0]-b[0],v1=c[1]-a[1],v2=a[0]-c[0],cx=c[0],cy=c[1],az=a[2],bz=b[2],cz=c[2],sw=this.sw,shadow=this.shadow;const wide=x1-x0>5;for(let y=y0;y<=y1;y++){let xa=x0,xb=x1;if(wide){reach(u1,u2,v1,v2,det,cx,y+.5-cy,x0,x1);xa=span.a;xb=span.b;}for(let x=xa;x<=xb;x++){const u=(u1*(x+.5-cx)+u2*(y+.5-cy))/det,v=(v1*(x+.5-cx)+v2*(y+.5-cy))/det,w=1-u-v;if(u<0||v<0||w<0)continue;const z=az*u+bz*v+cz*w,i=y*sw+x;if(z>shadow[i])shadow[i]=z;}}}
 face(v,color){const own=!this.corners;if(own)this.corners=new Map();for(let j=1;j<v.length-1;j++)this.triangle(v[0],v[j],v[j+1],color);if(own)this.corners=null;}
 orb(x,y,z,rx,ry,rz,color){const lat=Math.max(5,Math.min(10,Math.ceil(Math.max(rx,ry,rz)))),lon=lat*2;for(let j=0;j<lat;j++){const row=[];for(let i=0;i<=lon;i++){const a=i*Math.PI*2/lon;for(const k of [j,j+1]){const b=-Math.PI/2+k*Math.PI/lat,n=[Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)];row.push({v:[x+rx*n[0],y+ry*n[1],z+rz*n[2]],n:norm([n[0]/rx,n[1]/ry,n[2]/rz])});}}for(let i=0;i<lon;i++){const a=row[i*2],b=row[i*2+1],c=row[i*2+2],d=row[i*2+3];this.triangle(a.v,b.v,c.v,color,[a.n,b.n,c.n]);this.triangle(c.v,b.v,d.v,color,[c.n,b.n,d.n]);}}}
 // Tapered limbs have a proper muscle belly and narrower joints.
 limb(a,b,color,width=3){const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[2])<.9?[0,0,1]:[0,1,0])),v=cross(axis,u),r=width*.55;const rings=[0,.18,.42,.7,1].map((t,k)=>Array.from({length:10},(_,i)=>{const an=i*Math.PI/5;return a.map((q,j)=>q+(b[j]-q)*t+(u[j]*Math.cos(an)+v[j]*Math.sin(an))*r*[.82,1.12,1.08,.85,.62][k]);}));this.rings(rings,color,true);}
 seg(a,b,color,width=2){const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[2])<.9?[0,0,1]:[0,1,0])),v=cross(axis,u),r=width*.58,sides=8;const rings=[a,b].map((p,k)=>Array.from({length:sides},(_,i)=>{const an=i*Math.PI*2/sides;return p.map((q,j)=>q+(u[j]*Math.cos(an)+v[j]*Math.sin(an))*r*(k?.83:1));}));this.rings(rings,color,true);}
 rings(rings,color,smooth=false){this.corners=new Map();const count=rings[0].length;let normals;if(smooth){normals=rings.map((ring,k)=>{const center=ring.reduce((c,v)=>c.map((x,j)=>x+v[j]/count),[0,0,0]);return ring.map((p,i)=>{const tangent=sub(ring[(i+1)%count],ring[(i+count-1)%count]),vertical=sub(rings[Math.min(k+1,rings.length-1)][i],rings[Math.max(k-1,0)][i]);let n=norm(cross(tangent,vertical));if(dot(n,sub(p,center))<0)n=n.map(x=>-x);return n;});});}for(let k=0;k<rings.length-1;k++){const a=rings[k],b=rings[k+1];for(let i=0;i<count;i++){const n=(i+1)%count;if(smooth){this.triangle(a[i],b[i],a[n],color,[normals[k][i],normals[k+1][i],normals[k][n]]);this.triangle(a[n],b[i],b[n],color,[normals[k][n],normals[k+1][i],normals[k+1][n]]);}else this.face([a[i],a[n],b[n],b[i]],color);}}this.face([...rings[0]].reverse(),color);this.face(rings[rings.length-1],color);this.corners=null;}
 loft(rings,color,sides=12){this.rings(rings.map(([x,y,z,rx,ry])=>Array.from({length:sides},(_,i)=>[x+Math.cos(i*Math.PI*2/sides)*rx,y+Math.sin(i*Math.PI*2/sides)*ry,z])),color,true);}
 box(x,y,z,w,l,h,color){const b=Math.min(w*.24,l*.24,h*.18,1.6),ring=(ww,ll,zz)=>[[-ww+b,-ll], [ww-b,-ll],[ww,-ll+b],[ww,ll-b],[ww-b,ll],[-ww+b,ll],[-ww,ll-b],[-ww,-ll+b]].map(q=>[q[0]+x,q[1]+y,zz]);this.rings([ring(w,l,z),ring(w,l,z+h-b),ring(w-b*.65,l-b*.65,z+h)],color);
 if(this.detail&&this.mat==='metal'&&w>=6&&l>=4&&h>=4){
  const rgb=this.color(color),shade=n=>'#'+rgb.map(v=>Math.max(0,Math.min(255,v+n)).toString(16).padStart(2,'0')).join(''),edge=shade(21),dark=shade(-25),top=z+h+.04;
  const ww=w*.56,ll=l*.56;
  this.face([[x-ww,y-ll,top],[x+ww,y-ll,top],[x+ww,y+ll,top],[x-ww,y+ll,top]],shade(-6));
  for(const side of [-1,1]){this.seg([x-ww,y+side*ll,top+.1],[x+ww,y+side*ll,top+.1],side<0?dark:edge,.28);}
  if(w>10)for(let j=-2;j<=2;j++)this.face([[x-ww*.65,y+j*ll*.28,top+.12],[x+ww*.65,y+j*ll*.28,top+.12],[x+ww*.65,y+j*ll*.28+.35,top+.12],[x-ww*.65,y+j*ll*.28+.35,top+.12]],dark);
 }
 }
 // Branchlets carry folded leaf blades: actual depth-tested geometry with gaps.
 foliage(x,y,z,rx,ry,rz,color,seed=1){
  const col=this.color(color),shade=n=>'#'+col.map(v=>Math.max(0,Math.min(255,Math.round(v+n))).toString(16).padStart(2,'0')).join('');
  const random=k=>{const v=Math.sin(k*127.1+seed*311.7)*43758.5453;return v-Math.floor(v);};
  for(let j=0;j<19;j++){
   const a=j*2.399963,reach=Math.sqrt((j+.5)/19),bx=x+Math.cos(a)*rx*reach,by=y+Math.sin(a)*ry*reach,bz=z+(random(j)-.35)*rz;
   this.material('wood');this.seg([x,y,z-rz*.5],[bx,by,bz],shade(-35),.32);
   for(let k=0;k<8;k++){
    const angle=a+k*2.17,spread=1.6+random(j*8+k+30)*2.5,cx=bx+Math.cos(angle)*spread,cy=by+Math.sin(angle)*spread,cz=bz+(random(j*8+k+91)-.25)*3;
    const dx=Math.cos(angle),dy=Math.sin(angle),length=1.8+random(j*8+k+52)*1.9,width=length*.48;
    // Each blade carries its own pitch and roll, so the canopy catches the light unevenly instead of reading as one flat plane.
    const pitch=(random(j*8+k+140)-.44)*2.7,roll=(random(j*8+k+203)-.5)*2.3;
    const base=[cx-dx*length*.6,cy-dy*length*.6,cz-pitch*.35],tip=[cx+dx*length,cy+dy*length,cz+.5+pitch],ridge=[cx,cy,cz+.7];
    // Blades deep inside the crown sit in the shade of the mass above them.
    const occl=Math.max(-1,Math.min(1,(cz-z)/(rz||1))),vary=(random(j*8+k+71)-.5)*23+occl*15;
    this.material('leaf');
    this.face([base,[cx-dy*width,cy+dx*width,cz+roll],tip,ridge],shade(vary-5));
    this.face([base,ridge,tip,[cx+dy*width,cy-dx*width,cz-.3-roll]],shade(vary-15));
   }
  }
 }
 cylinder(x,y,z,r,h,color,sides=16,topR=r){this.loft([[x,y,z,r,r],[x,y,z+h,topR,topR]],color,sides);}
 // Overlapping plates laid over a tube: scale armour, scutes or contour feathers.
 // stations are [a,b,c,r1,r2] cross-sections matching the spine()/loft() layouts, so a body can be
 // plated with the same numbers that built it. Each plate sits on the surface with its trailing edge
 // lifted, so the coat reads as many separate overlapping pieces rather than a patterned skin.
 pelt(stations,color,opts={}){
  const {rows=9,cols=14,axis='x',feather=false,seed=1,lift=.5,grow=.18,shade=11,flow=-1,arc=Math.PI*2,start=0,skip=null,narrow=1}=opts;
  const rnd=k=>{const v=Math.sin(k*127.1+seed*311.7)*43758.5453;return v-Math.floor(v);};
  const col=this.color(color),tone=n=>'#'+col.map(v=>Math.max(0,Math.min(255,Math.round(v+n))).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,t)=>a+(b-a)*t;
  const at=t=>{const u=Math.max(0,Math.min(.99999,t))*(stations.length-1),i=Math.floor(u),fr=u-i,a=stations[i],b=stations[Math.min(stations.length-1,i+1)];
   return [mix(a[0],b[0],fr),mix(a[1],b[1],fr),mix(a[2],b[2],fr),mix(a[3],b[3],fr),mix(a[4],b[4],fr)];};
  const put=(s,ang,extra)=>{const u=Math.cos(ang)*(s[3]+extra),v=Math.sin(ang)*(s[4]+extra);
   return axis==='x'?[s[0],s[1]+u,s[2]+v]:[s[0]+u,s[1]+v,s[2]];};
  for(let r=0;r<rows;r++){
   const t0=r/rows,t1=(r+1)/rows,tm=(t0+t1)*.5,s0=at(t0),s1=at(t1),sm=at(tm);
   const root=flow<0?s1:s0,free=flow<0?s0:s1;
   for(let c=0;c<cols;c++){
    if(skip&&skip(r,c))continue;
    const off=(r%2)*.5,a0=start+(c+off)*arc/cols,a1=start+(c+1+off)*arc/cols,am=(a0+a1)*.5;
    const wob=(rnd(r*53+c*7)-.5),hue=(rnd(r*17+c*31)-.5);
    const spread=(a1-a0)*.5*narrow;
    const reach=grow+lift*(feather?1.5:1)*(1+wob*.25);
    const base=put(root,am,grow),left=put(sm,am-spread,grow+lift*.3),right=put(sm,am+spread,grow+lift*.3);
    const tipL=put(free,am-spread*.42,reach),tipR=put(free,am+spread*.42,reach);
    this.face([base,left,tipL,tipR,right],tone(hue*shade*2+(feather?-3:0)));
    if(feather)this.seg(base,put(free,am,reach),tone(hue*shade+14),.28);
   }
  }
 }
 // A closed tapered box between two points, for forged heads, spikes, blades and wedges in any direction.
 wedge(a,b,wa,ha,wb,hb,color){
  const ax=norm(sub(b,a)),up=Math.abs(ax[2])>.92?[1,0,0]:[0,0,1],s=norm(cross(ax,up)),u=cross(ax,s);
  const ring=(p,w,h)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([q,r])=>[p[0]+s[0]*q*w+u[0]*r*h,p[1]+s[1]*q*w+u[1]*r*h,p[2]+s[2]*q*w+u[2]*r*h]);
  this.rings([ring(a,wa,ha),ring(b,wb,hb)],color);
 }
 finish(){if(this.decay>=2&&['body','cart'].includes(this.fallKind()))this.drawBones();if(this.decay>=2&&this.fallKind()==='beast')this.drawBeastBones();if(this.decay)this.decayPass();if(this.unit)root.FractureDetailArt?.unit(this,this.unit);const data=this.image.data,depth=this.depth,s=this.scale,sw=this.sw,near=[-2,0,2,0,0,-2,0,2,-3,-3,3,-3].map(v=>Math.round(v*s*.6));for(let y=1;y<this.h-1;y++)for(let x=1;x<this.w-1;x++){const i=y*this.w+x;if(!data[i*4+3])continue;let shade=1;const px=this.xyz[i*3],py=this.xyz[i*3+1],pz=this.xyz[i*3+2],sx=Math.round(sw*.5+(px*this.su[0]+py*this.su[1]+pz*this.su[2])*this.ss),sy=Math.round(sw*.65-(px*this.sv[0]+py*this.sv[1]+pz*this.sv[2])*this.ss),sd=px*this.light[0]+py*this.light[1]+pz*this.light[2];if(sx>0&&sy>0&&sx<sw-1&&sy<sw-1&&this.lit[i]>0){let occluded=0;const S=this.shadow,at=sy*sw+sx,lim=sd+1.25;if(S[at]>lim)occluded++;if(S[at+1]>lim)occluded++;if(S[at+sw]>lim)occluded++;if(S[at-1]>lim)occluded++;if(S[at-sw]>lim)occluded++;shade-=occluded*.065*(.4+this.lit[i]/425);}
 let cavity=0;for(let q=0;q<12;q+=2){const xx=x+near[q],yy=y+near[q+1];if(xx<0||yy<0||xx>=this.w||yy>=this.h)continue;const dz=depth[yy*this.w+xx]-depth[i];if(dz>1.3&&dz<10)cavity+=.017;}shade-=Math.min(.1,cavity);if(!data[(i-1)*4+3]||!data[(i+1)*4+3]||!data[(i-this.w)*4+3]||!data[(i+this.w)*4+3])shade*=.86;for(let k=0;k<3;k++)data[i*4+k]=Math.round(data[i*4+k]*shade);}
 this.ctx.putImageData(this.image,0,0);
 // Buildings: the civilization-coloured trim plus one whole upper surface (roof, awning, upper panels or top tier).
 const pend=root.FractureSpriteMesh?.pendingOwner;if(!this.unit&&!this.ownerColors&&pend){const pick=pend.override?.colors?pend.override:this.autoBuildingParts(pend.override||{});this.ownerColors=[...(pend.team?[pend.team]:[]),...(pick?.colors||[])];if(pick?.band)this.ownerBand=pick.band;}
 if(this.unit||this.ownerColors){
  if(this.unit&&Number.isFinite(this.modelScale)&&this.modelScale!==1&&this.unit.faction){const muzzle=root.FractureProjectiles?.profile(this.unit,root.FD?.factions[this.unit.faction])?.muzzle;if(muzzle)this.ctx.canvas.weaponMuzzle=Object.fromEntries(Object.entries(muzzle).map(([k,v])=>[k,v*this.modelScale]));}
  const d=this.unit||{},n=d.name||'',animal=/Dragon|Drake|Wyvern|Beast|Prowler|Spitter|Chimera|Hydra|Hellhound|Familiar/.test(n),machine=d.faction==='machines'||/Tank|Vehicle|Artillery|Gunship|Aircraft|Walker|Crawler|Ram|Catapult/.test(n),bug=d.faction==='insects';
  const zones=this.ownerZones||(n==='Broom Rider'?[{x:[-6,7],y:[-7,7],z:[21,24]}]:bug?[{x:[-11,-6],y:[-14,14],z:[15,42]}]:machine?[{x:[-9,-4],y:[-20,20],z:[11,50]},{x:[4,8],y:[-20,20],z:[11,50]}]:animal?[{x:[-8,-3],y:[-13,13],z:[20,55]}]:[{x:[-12,12],y:[-12,12],z:[20,24]}]);
  const auto=this.ownerColors?null:this.unit?this.autoOwnerParts():null,partHexes=this.ownerColors||auto?.colors,parts=partHexes?new Set(partHexes.map(h=>this.colorIds.get(h)).filter(Boolean)):null,band=this.ownerBand||auto?.band,xband=auto?.xband,top=Math.max(1,...[...this.colorStats.values()].map(v=>v.top||0));
  const collect=(parts,band)=>{const marks=[];let x0=this.w,y0=this.h,x1=0,y1=0,opaque=0;
  for(let i=0;i<this.w*this.h;i++){if(!data[i*4+3])continue;opaque++;if(parts&&parts.size&&!parts.has(this.surfaceColor[i]))continue;const x=(this.xyz[i*3]*this.ca+this.xyz[i*3+1]*this.sa)/(this.modelScale||1),y=(-this.xyz[i*3]*this.sa+this.xyz[i*3+1]*this.ca)/(this.modelScale||1),z=this.xyz[i*3+2]/(this.modelScale||1);if(parts&&parts.size){if(!parts.has(this.surfaceColor[i]))continue;if(band&&(z<band[0]*top||z>band[1]*top))continue;if(xband&&(x<xband[0]||x>xband[1]))continue;}else{if(this.ownerMaterials&&!this.ownerMaterials.includes(this.surfaceMaterial[i]))continue;if(!zones.some(q=>x>=q.x[0]&&x<=q.x[1]&&y>=q.y[0]&&y<=q.y[1]&&z>=q.z[0]&&z<=q.z[1]))continue;}const px=i%this.w,py=Math.floor(i/this.w);x0=Math.min(x0,px);y0=Math.min(y0,py);x1=Math.max(x1,px);y1=Math.max(y1,py);const luminance=(data[i*4]*.2126+data[i*4+1]*.7152+data[i*4+2]*.0722)/255;marks.push([px,py,Math.max(.25,Math.min(.98,.24+luminance*.83)),z]);}
   return {marks,x0,y0,x1,y1,opaque};};
  let got=collect(parts,band);
  // A building whose team parts cover under a tenth of it falls back to the upper part of its largest surface.
  if(!this.unit&&got.marks.length<got.opaque*.1){const alt=this.autoBuildingParts({minH:.15,maxF:.35,minF:.04});if(alt){const altParts=new Set(alt.colors.map(h=>this.colorIds.get(h)).filter(Boolean));for(const p of parts||[])altParts.add(p);const t=Math.max(1,...[...this.colorStats.values()].map(v=>v.top||0));const fb=collect(altParts,null);if(fb.marks.length>got.marks.length)got=fb;}}
  // A unit whose chosen part is hidden in this view (or very small) adds its next parts, then falls back to its body zone.
  if(this.unit&&!this.ownerColors&&got.marks.length<Math.max(12,got.opaque*.04)){const ids=h=>h.map(x=>this.colorIds.get(x)).filter(Boolean);
   if(this.ownerAlts?.length){const more=new Set([...(parts||[]),...ids(this.ownerAlts)]);const t=collect(more,null);if(t.marks.length>got.marks.length)got=t;}
   if(got.marks.length<Math.max(12,got.opaque*.04)){const t=collect(null,null);if(t.marks.length>got.marks.length)got=t;}}
  // The owner colour marks a unit without replacing its own colours: at most about a fifth of the model, taken from
  // the top of the chosen part (a tank's turret and upper hull, a soldier's shoulders and chest), cut at one height.
  const cap=this.unit?.2:.12;if(got.marks.length>got.opaque*(cap+.05)){const keep=Math.round(got.opaque*cap),cut=got.marks.map(m=>m[3]).sort((a,b)=>b-a)[keep];got.marks=got.marks.filter(m=>m[3]>=cut);}
  const {marks,x0,y0,x1,y1}=got;
  if(marks.length){const mean=marks.reduce((a,m)=>a+m[2],0)/marks.length;for(const m of marks)m[2]=Math.max(.32,Math.min(1.12,m[2]/mean*.8));const w=x1-x0+1,h=y1-y0+1,region=this.ctx.getImageData(x0,y0,w,h);this.ctx.canvas.ownerPaint={x:x0,y:y0,data:region,indices:marks.map(p=>((p[1]-y0)*w+p[0]-x0)*4),light:marks.map(p=>p[2])};root.FractureArt?.paintOwner(this.ctx.canvas,'#6eb8c6');}
 }
 }
}
root.FractureMotion={
 // An occasional gesture, staggered by stable unit ID. Only a handful of unique
 // baked poses are needed; a 48-frame idle loop would thrash the sprite cache.
 visual(u,d,time){
  if(u.activityPose==='worship')return{action:'worship',frame:Math.floor(time*1.4+(u.id||0)*.3)%4};
  if(u.windup)return{action:'attack',frame:u.windup.fired?(u.windup.time<.12?3:2):(u.windup.time>.45?0:1)};
  if(u.action==='ready')return{action:'ready',frame:0};
  if(u.action==='idle'&&!d.air&&!d.naval){
   const combat=time-(u.hitAt??-100)<5||time-(u.combatReadyAt??-100)<5;
   if(combat)return{action:d.worker?'idle':'ready',frame:0};
   if(d.faction!=='symbiotes'&&!u.order&&!(u.cooldown>0)){
    const t=((time+(Number(u.id)||0)*7.13)%29+29)%29;
    const gesture=t>=23&&t<24.6?'scratch':t>=26&&t<28?'yawn':null;
    if(gesture)return{action:gesture,frame:Math.min(3,Math.floor((t-(gesture==='scratch'?23:26))/(gesture==='scratch'?1.6:2)*4))};
   }
   return{action:'idle',frame:d.faction==='symbiotes'?Math.floor(time*3+(u.id||0)*.71)%6:0};
  }
  if(d.faction==='symbiotes'&&u.action==='idle')return{action:'idle',frame:Math.floor(time*3+(Number(u.id)||0)*.71)%6};
  return{action:u.action==='walk'&&!d.air&&!d.naval&&!d.worker&&time-(u.combatReadyAt??-100)<5?'walkReady':u.action,frame:Math.floor(d.air&&u.action==='idle'?time*6:u.action==='heal'?time*5:u.phase||0)%(['gather','gatherOil','build','heal'].includes(u.action)?4:6)};
 },
 step(frame,offset=0,reach=7.5){const t=((frame/6+offset)%1+1)%1,stance=.58;if(t<stance)return{x:reach*(1-2*t/stance),lift:0,planted:true};const q=(t-stance)/(1-stance),ease=q*q*(3-2*q);return{x:reach*(-1+2*ease),lift:Math.sin(q*Math.PI)*3.3,planted:false};}};
root.FractureSpriteMesh=SpriteMesh;SpriteMesh.wreckName=/Tank|Vehicle|Artillery|Walker|Crawler|Ram|Catapult|Cart|Wagon|Golem|Engine|Thrower|Bombard|Juggernaut|Sentinel|Relay/;SpriteMesh.flesh={};SpriteMesh.heights=SpriteMesh.heights||{};SpriteMesh.heightsAll=SpriteMesh.heightsAll||{};SpriteMesh.lowest=SpriteMesh.lowest||{};SpriteMesh.bounds=SpriteMesh.bounds||{};
})(globalThis);
