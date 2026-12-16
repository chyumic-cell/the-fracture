'use strict';
// Collapsed, passable architecture, authored with the same materials as live buildings.
// Every ruin is assembled from independent choices made from its variant (0-63), so no two fall the same way:
//  - which way it fell (one of eight orientations; long walls only turn end for end),
//  - the shape of the heap (scattered, one tall mound, a fan spilled to one side, or a few big blocks),
//  - one to three surviving remnants from a pool of about twenty (corner walls, a facade, an arch, toppled
//    column drums, a fallen wall lying flat, a slid-off roof, charred posts, bare foundations, a crater...),
//  - the civilization's own flavor (lodge timbers, resin shells, fungal stalks, metal panels), each part
//    present or missing by chance.
(function(root){
const palettes={industrial:['#84918d','#c0c5b3','#354447','#966647'],reptile:['#85885e','#c2af72','#3f4936','#6f6a4b'],machine:['#45535e','#94a7ad','#202c35','#618c95'],ape:['#806344','#b49769','#493e2d','#6c7050'],insect:['#927644','#c1a66b','#55452d','#828965'],fungal:['#665363','#9b8890','#342f3d','#9685af'],wizard:['#9390a0','#cbc4b8','#555266','#9b85c4'],elder:['#97a08b','#d1cbb0','#4e6756','#82a293'],myth:['#b6a78c','#e0cbaa','#736653','#9f8c6b'],dragon:['#796f60','#b7a17d','#403d36','#997253'],night:['#75707c','#aaa09c','#39353e','#866475'],demon:['#62545a','#99837b','#30262d','#bc7955']};
const VARIANTS=64;
function render(ctx,d,f,variant=0){
 // Symbiote remains dry out over time: variant 64*stage+layout, stage 0 fresh, 1 drying, 2 dried, 3 skeleton (app.js picks it by age).
 const stage=Math.floor(variant/VARIANTS)%4;variant%=VARIANTS;
 const [base,light,dark,accent]=palettes[f.style]||palettes.industrial,style=f.style,wood=style==='ape',organic=['insect','fungal'].includes(style),metal=['industrial','machine','reptile'].includes(style),classical=['myth','wizard','elder','dragon','night','demon'].includes(style);
 const mesh=new root.FractureSpriteMesh(ctx,0,false,{originX:120,originY:181,logicalWidth:240,detail:false});
 const seed=[...d.id].reduce((n,c)=>n+c.charCodeAt(0),variant*137),rand=(i,k=0)=>root.FractureSim.hash(i,seed,k+98),V=k=>root.FractureSim.hash(variant+1,seed,k+500),tint=root.FractureArt.tint;
 const mat=wood?'wood':organic?(style==='insect'?'chitin':'skin'):metal?'metal':'stone';
 const wall=d.kind==='wall',small=['wall','trap','defense'].includes(d.kind),w=wall?43:small?27:43,l=wall?10:small?25:36,sc=wall?.45:small?.7:1;
 // Which way it fell: the whole ruin is built in one frame (debris spills toward +x, what stands is at -x and
 // the back, -y) and then turned and mirrored. Lighting is computed after the turn, so shading stays right.
 const rot=wall?Math.floor(V(1)*2)*2:Math.floor(V(1)*4),mir=V(2)<.5,ca=[1,0,-1,0][rot],sa=[0,1,0,-1][rot];
 const tp=p=>{const x=p[0],y=mir?-p[1]:p[1];return[x*ca-y*sa,x*sa+y*ca,p[2]];};
 const M={material:m=>mesh.material(m),finish:()=>mesh.finish(),face:(v,c)=>mesh.face(v.map(tp),c),seg:(a,b,...r)=>mesh.seg(tp(a),tp(b),...r),limb:(a,b,...r)=>mesh.limb(tp(a),tp(b),...r),
  rings:(rs,...r)=>mesh.rings(rs.map(x=>x.map(tp)),...r),loft:(rs,...r)=>mesh.loft(rs.map(q=>{const t=tp(q);return[t[0],t[1],t[2],q[3],q[4]];}),...r),
  cylinder:(x,y,z,...r)=>{const t=tp([x,y,z]);mesh.cylinder(t[0],t[1],t[2],...r);}};
 function chunk(x,y,z,rx,ry,h,i,col=base){const n=5,low=[],high=[];for(let j=0;j<n;j++){const a=j*2*Math.PI/n,r=.72+rand(i*7+j,2)*.28;low.push([x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r,z]);high.push([x+Math.cos(a+.13)*rx*r*.8,y+Math.sin(a+.13)*ry*r*.8,z+h*(.6+rand(j+i,5)*.4)]);}M.rings([low,high],col);}
 function plank(a,b,width,col=base){const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/len*width,ny=(b[0]-a[0])/len*width,v=[[a[0]+nx,a[1]+ny,a[2]],[a[0]-nx,a[1]-ny,a[2]],[b[0]-nx,b[1]-ny,b[2]],[b[0]+nx,b[1]+ny,b[2]]];M.rings([v,v.map(p=>[p[0],p[1],p[2]+1.2])],col);M.seg(a.map((q,i)=>q+(i===2?1.3:0)),b.map((q,i)=>q+(i===2?1.3:0)),tint(col,14),.35);}
 function box(x,y,z,sx,sy,sz,col,turn=0){const c=Math.cos(turn),s=Math.sin(turn),v=[[-sx,-sy],[sx,-sy],[sx,sy],[-sx,sy]].map(([a,b])=>[x+a*c-b*s,y+a*s+b*c]);M.rings([v.map(p=>[p[0],p[1],z]),v.map(p=>[p[0],p[1],z+sz])],col);}

 const own=style==='insect'||style==='fungal';/* nests and living remains are made by nest() and growth() below */
 function mix(a,b,t){const A=a.match(/\w\w/g).map(h=>parseInt(h,16)),B=b.match(/\w\w/g).map(h=>parseInt(h,16));return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}
 function clod(x,y,z,rx,ry,h,col,sides=8){M.loft([[x,y,z,rx,ry],[x,y,z+h*.55,rx*.86,ry*.86],[x,y,z+h,rx*.32,ry*.32]],col,sides);}
 function blob(pts,z,col){M.face(pts.map(p=>[p[0],p[1],z]),col);}
 function ring(cx,cy,R,Ry,n,k,jit=.3){const pts=[];for(let j=0;j<n;j++){const a=j*2*Math.PI/n,q=1-jit/2+rand(j,k)*jit;pts.push([cx+Math.cos(a)*R*q,cy+Math.sin(a)*Ry*q]);}return pts;}
 // ---- A broken insect nest: a slumped mound of earth and resin, its papery walls cracked open ----
 function nest(){
  const soil='#6b5434',soilD='#4c3b25',resin=base,paper=light;
  M.material('stone');blob(ring((V(200)-.5)*6,(V(201)-.5)*6,w*1.05,l*1.05,12,600,.35),.12,tint(soilD,-8));
  // the slumped base of the nest: one low rounded mound with lumps of earth and resin on it
  const mx=(V(202)-.4)*w*.3,my=(V(203)-.5)*l*.3,mh=(5+V(204)*7)*sc;M.material('skin');
  M.loft([[mx,my,0,w*.85,l*.8],[mx,my,mh*.6,w*.62,l*.58],[mx+2,my,mh,w*.3,l*.28]],tint(soil,6),12);
  const lumps=10+Math.floor(V(205)*12);for(let i=0;i<lumps;i++){const a=i*2.4,q=Math.sqrt(rand(i,610)),x=mx+Math.cos(a)*w*.75*q,y=my+Math.sin(a)*l*.7*q,z=mh*(1-q)*.85;clod(x,y,z,(2+rand(i,611)*4)*sc,(2+rand(i,612)*3)*sc,(1.5+rand(i,613)*3)*sc,i%3?tint(soil,(rand(i,614)-.5)*20):resin);}
  // what is left of the outer wall: a broken ring of thin papery resin, standing on the far side
  M.material('chitin');const wallArc=(.5+V(206)*.9)*Math.PI,start=Math.PI*(.75+V(207)*.5),R0=w*.78,R1=l*.74,wh=(10+V(208)*14)*sc,segs=12;
  for(let i=0;i<segs;i++){const a=start+wallArc*i/segs,b=start+wallArc*(i+1)/segs;if(rand(i,620)<.15)continue;const h0=wh*(.35+rand(i,621)*.65),h1=wh*(.35+rand(i+1,621)*.65),p=(a,z,k=1)=>[mx+Math.cos(a)*R0*k,my+Math.sin(a)*R1*k,z];
   M.face([p(a,mh*.2),p(b,mh*.2),p(b,h1),p(a,h0)],i%2?paper:tint(paper,-12));M.face([p(a,mh*.2,.9),p(b,mh*.2,.9),p(b,h1*.92,.9),p(a,h0*.92,.9)],tint(resin,-20));M.seg(p(a,h0),p(b,h1),tint(paper,15),1.1);
   for(let z=4;z<Math.min(h0,h1)-2;z+=4)M.seg(p(a,z),p(b,z+.6),tint(paper,-25),.45);/* the papery growth lines */}
  const pool=[['hiveShell',2],['honeycomb',2.6],['combSlab',2],['burrow',2.4],['tunnels',2],['spire',small?.4:2],['husks',1.8],['plates',1.2],['scorch',.6]];
  const count=small?1:2+Math.floor(V(209)*2.2),chosen=[];for(let k=0;k<count&&pool.length;k++){const total=pool.reduce((t,p)=>t+p[1],0);let q=V(210+k)*total,i=0;while(i<pool.length-1&&(q-=pool[i][1])>0)i++;chosen.push(pool.splice(i,1)[0][0]);}
  for(const c of chosen)F[c]();
  // spilled earth and resin crumbs around the edge
  M.material('stone');for(let i=0;i<22;i++){const a=i*2.4,q=.85+rand(i,630)*.4;clod(mx+Math.cos(a)*w*q,my+Math.sin(a)*l*q,.1,(1+rand(i,631)*1.8)*sc,(1+rand(i,632)*1.4)*sc,(.8+rand(i,633)*1.2)*sc,i%3?soil:resin,6);}
 }
 // ---- Symbiote remains: torn flesh and plant matter that dries out and leaves a pale frame behind ----
 function growth(){
  const fresh=stage===0,lump=[1,.72,.38,0][stage],wet=[1,.45,.12,0][stage];
  const flesh=[mix('#8c4a62','#6f5544',stage/2.2),mix('#b06a80','#7d6450',stage/2.2)],inner=mix('#5b2236','#4a3a2c',stage/2),plant=[mix('#5e7a4e','#7a6646',Math.min(1,stage/1.5)),mix('#6f8a5a','#8a7452',Math.min(1,stage/1.5))];
  const bone=mix('#b9a98c','#e2d9c2',stage/3),boneD=mix('#8f7f66','#c4b89e',stage/3),root=stage===3?'#c8b998':mix('#6a3f52','#7a6650',stage/2);
  // the stain the fluids left: wet and glossy at first, then dull, then almost gone
  if(stage<3){M.material(wet>.5?'glass':'skin');blob(ring((V(220)-.5)*8,(V(221)-.5)*8,w*(.95-stage*.12),l*(.9-stage*.12),12,700,.4),.12,mix('#3a1b29','#4a4033',stage/2.5));}
  else{M.material('stone');blob(ring((V(220)-.5)*8,(V(221)-.5)*8,w*.6,l*.55,10,700,.4),.1,'#57503f');}
  const cx=(V(222)-.5)*w*.3,cy=(V(223)-.5)*l*.3;
  // the frame that stays: one or two rib cages and a spine lying across the remains
  M.material('bone');const cages=small?1:1+(V(224)<.5?1:0);
  for(let c=0;c<cages;c++){const x0=cx-w*.35+c*w*.45+(V(225+c)-.5)*8,y0=cy+(V(227+c)-.5)*l*.4,ang=(V(229+c)-.5)*1.4,n=4+Math.floor(V(231+c)*3),span=(8+V(233+c)*6)*sc,h=(9+V(235+c)*9)*sc,ca2=Math.cos(ang),sa2=Math.sin(ang),P=(u,v,z)=>[x0+u*ca2-v*sa2,y0+u*sa2+v*ca2,z];
   for(let i=0;i<n;i++){const u=i*5*sc;M.cylinder(...P(u,0,.6),1.6*sc,1.8*sc,boneD,6,1.4*sc);for(const sd of [-1,1]){if(rand(i*2+sd+c*20,710)<(stage===3?.12:.05))continue;const lean=(rand(i*3+sd,711)-.3)*.4,p0=P(u,sd*1.5,1.6),p1=P(u+lean*4,sd*span*.8,h*.75),p2=P(u+lean*6,sd*span*.95,h*.25+.5);M.limb(p0,p1,bone,1.1*sc+.3);M.limb(p1,p2,tint(bone,-8),.9*sc+.2);}}
   if(lump>0){M.material('skin');for(let i=0;i<n;i++){const u=i*5*sc;clod(...P(u,0,.4).slice(0,2),.4,span*.75*lump+.5,span*.55*lump+.5,h*.8*lump+.4,i%2?flesh[0]:flesh[1],9);}M.material('bone');}}
  // torn flesh lying in heaps, shrinking as it dries
  if(lump>0){M.material(fresh?'skin':'skin');const n=8+Math.floor(V(240)*10);for(let i=0;i<n;i++){const a=i*2.4+V(241)*6,q=.2+rand(i,720)*.8,x=cx+Math.cos(a)*w*.8*q,y=cy+Math.sin(a)*l*.75*q,rr=(2.5+rand(i,721)*4.5)*sc*lump;clod(x,y,.2,rr,rr*.8,rr*(.7+rand(i,722)*.5),i%3?flesh[i%2]:inner,9);if(fresh&&i%3===0)M.seg([x-rr*.6,y,rr*.6],[x+rr*.5,y+rr*.3,rr*.4],'#d08aa0',.5);}}
  // plant matter: broad fronds lying flat, curling and browning, then crumbling away
  if(stage<3){M.material('skin');const n=5+Math.floor(V(242)*6);for(let i=0;i<n;i++){const x=cx+(rand(i,730)-.5)*w*1.5,y=cy+(rand(i,731)-.5)*l*1.4,a=rand(i,732)*Math.PI*2,L2=(7+rand(i,733)*7)*sc*[1,.85,.55][stage],W2=L2*(.35-stage*.07),curl=stage*2.2,c2=Math.cos(a),s2=Math.sin(a),P=(u,v,z)=>[x+u*c2-v*s2,y+u*s2+v*c2,z];if(stage===2&&rand(i,734)<.4)continue;
   M.face([P(0,0,.4),P(L2*.45,-W2,.5+curl),P(L2,0,.6+curl*.6),P(L2*.45,W2,.5+curl)],plant[i%2]);M.seg(P(0,0,.7),P(L2,0,.9+curl*.6),tint(plant[0],-22),.5);}}
  // roots: fleshy and thick at first, then thin dry fibres that stay
  M.material(stage===3?'bone':'skin');{const n=5+Math.floor(V(243)*6);for(let i=0;i<n;i++){let a=i*2*Math.PI/n+rand(i,740),x=cx,y=cy,z=2;for(let k=0;k<4;k++){const len=(5+rand(i*4+k,741)*6)*sc;a+=(rand(i*4+k,742)-.5)*.9;const nx=x+Math.cos(a)*len,ny=y+Math.sin(a)*len*.85,nz=Math.max(.4,z-.6);M.limb([x,y,z],[nx,ny,nz],root,(1.8-k*.35)*[1,.75,.5,.35][stage]+.15);x=nx;y=ny;z=nz;}}}
  // pods: burst and dark inside, then dried shells, then a few bleached half-shells
  {const n=2+Math.floor(V(244)*4),px=cx+(V(245)-.5)*w*.8,py=cy+(V(246)-.5)*l*.6;M.material('skin');for(let i=0;i<n;i++){if(stage===3&&i%2)continue;const x=px+(rand(i,750)-.5)*22,y=py+(rand(i,751)-.5)*16,r=(3+rand(i,752)*2.5)*sc*[1,.85,.7,.55][stage],h=r*[1.6,1.3,1,.6][stage],col=stage===3?bone:i%2?flesh[1]:mix('#9a7aa6','#7a6450',stage/2);M.loft([[x,y,.3,r*.85,r*.85],[x,y,h*.55,r*1.05,r],[x,y,h,r*.75,r*.7]],col,10);M.cylinder(x,y,h,r*.7,.3,stage===3?boneD:inner,10,r*.7);}}
  // a draped sheet of tissue over the heap, tearing into tatters as it dries
  if(stage<3&&V(247)<.7){M.material('skin');const G=4,L2=(16+V(248)*8)*sc*[1,.8,.55][stage],W2=(11+V(249)*5)*sc*[1,.8,.55][stage],h=(5+V(250)*5)*sc*lump+1;for(let i=0;i<G;i++)for(let j=0;j<G;j++){if(rand(i*G+j,760)<[0,.3,.6][stage])continue;const Pm=(u,v)=>{const a=u/G*2-1,b=v/G*2-1;return[cx+a*L2,cy+b*W2,.5+h*(1-Math.max(Math.abs(a),Math.abs(b)))];};M.face([Pm(i,j),Pm(i+1,j),Pm(i+1,j+1),Pm(i,j+1)],(i+j)%2?flesh[0]:flesh[1]);}}
  // fungal caps: plump, then shrivelled, then gone
  if(stage<2&&V(251)<.6){M.material('skin');const n=2+Math.floor(V(252)*3);for(let i=0;i<n;i++){const x=cx+(rand(i,770)-.5)*w*1.2,y=cy+(rand(i,771)-.5)*l,a=rand(i,772)*Math.PI*2,R=(4+rand(i,773)*3)*sc*(stage?0.7:1),ex=x+Math.cos(a)*6,ey=y+Math.sin(a)*6;M.limb([x,y,1],[ex,ey,R*.5],mix('#d8c8d0','#9a8a70',stage),1.3);M.loft([[ex,ey,.3,R*.4,R*.4],[ex,ey,R*.5,R,R*.9],[ex,ey,R*.75,R*.3,R*.3]],mix('#9685af','#7a6450',stage),10);}}
  // small drifts of dry matter and grit at the edges
  M.material('stone');for(let i=0;i<14;i++){const a=i*2.4,q=.8+rand(i,780)*.4;clod(cx+Math.cos(a)*w*q,cy+Math.sin(a)*l*q,.1,(1+rand(i,781)*1.5)*sc,(1+rand(i,782))*sc,(.6+rand(i,783))*sc,stage===3?'#8c826c':mix('#4a3040','#6b5a46',stage/2),6);}
 }
 // ---- The heap ----
 if(!own){
 const heap=Math.floor(V(3)*4),broken=organic?'skin':wood?'wood':'stone';
 M.material(broken);
 const slabs=heap===3?9:14+Math.floor(V(4)*8);
 for(let i=0;i<slabs;i++){const x=(rand(i,11)-.5)*w*2.1,y=(rand(i,12)-.5)*l*2.1;chunk(x,y,0,6+rand(i,13)*8,4+rand(i,14)*6,.6+rand(i,15)*2,i,tint(dark,rand(i,16)*13));}
 M.material(mat);
 if(heap===0){// scattered over the whole footprint
  const n=24+Math.floor(V(5)*14);for(let i=0;i<n;i++){const a=i*2.4,r=.25+rand(i,20)*.87,x=Math.cos(a)*w*r,y=Math.sin(a)*l*r;chunk(x,y,1,2+rand(i,21)*6,2+rand(i,22)*5,2+rand(i,23)*6,i+30,tint(base,(rand(i,24)-.5)*25));}
 }else if(heap===1){// one tall mound, off centre toward where it fell
  const cx=w*(.05+V(6)*.25),cy=(V(7)-.5)*l*.4,n=34+Math.floor(V(8)*12),R=(.45+V(9)*.2)*sc;
  for(let i=0;i<n;i++){const a=i*2.4,r=Math.pow(rand(i,20),.7),x=cx+Math.cos(a)*w*R*r,y=cy+Math.sin(a)*l*R*r,z=1+(1-r)*(9+V(10)*7)*sc;chunk(x,y,z*.8,2+rand(i,21)*6,2+rand(i,22)*5,2+rand(i,23)*6,i+30,tint(base,(rand(i,24)-.5)*28));}
 }else if(heap===2){// a fan of debris spilled toward the fall
  const n=30+Math.floor(V(11)*10);for(let i=0;i<n;i++){const t=rand(i,20),x=(-.45+t*1.55)*w,spread=.35+t*.8,y=(rand(i,25)-.5)*l*spread*1.6,h=(1-t*.7);chunk(x,y,1,2+rand(i,21)*5*h+1,2+rand(i,22)*4*h+1,2+rand(i,23)*6*h,i+30,tint(base,(rand(i,24)-.5)*25));}
 }else{// a few big blocks, the floor showing between them
  const n=9+Math.floor(V(12)*6);for(let i=0;i<n;i++){const a=i*2.4+V(13)*6,r=.2+rand(i,20)*.75,x=Math.cos(a)*w*r,y=Math.sin(a)*l*r;chunk(x,y,1,(5+rand(i,21)*7)*sc,(4+rand(i,22)*6)*sc,(4+rand(i,23)*7)*sc,i+30,tint(base,(rand(i,24)-.5)*22));}
 }

 // ---- The civilization's own flavor, each part present or missing by chance ----
 const has=(k,p=.7)=>V(40+k)<p;
 if(wood){
  // Splintered lodge posts, collapsed rafters, rope lashings and torn woven thatch.
  if(has(0,.8))for(let i=0;i<5+Math.floor(V(30)*6);i++){const x=(rand(i,31)-.5)*w*1.6,y=(rand(i,32)-.5)*l*1.5;plank([x-12,y-8,3],[x+16,y+7,5+rand(i,33)*6],2+rand(i,34)*2,i%3?base:dark);}
  if(has(1))for(const [x,y,h]of [[-w+6,-l+5,23],[w-8,-l+7,13],[-w+6,l-6,10]].filter((_,i)=>V(31+i)<.65)){M.cylinder(x,y,1,3.2,h*(.6+V(34)*.6),base,7,2.3);M.face([[x-3,y-2,h],[x+1,y-3,h+4],[x+3,y+2,h-1],[x-2,y+3,h+1]],light);for(let z=h-6;z<h-2;z+=1.3)M.seg([x-3,y-3,z],[x+3,y+3,z+1],light,.6);}
  if(has(2,.6)){const ox=(V(35)-.5)*20,oy=(V(36)-.5)*16;for(let i=0;i<11;i++)plank([-13+i*2.1+ox,-13+oy,6],[3+i*2.1+ox,2+rand(i,36)*5+oy,3],1,light);}
 }else if(organic){
  if(style==='insect'){
   // Open resin shell arcs expose the interior instead of leaving miniature intact hives.
   const arcs=1+Math.floor(V(30)*3);for(let j=0;j<arcs;j++){const x=(j-1)*21+(V(31+j)-.5)*12,y=j%2*16-10,r=(10+j*2+V(34)*6),span=.9+V(35+j)*.8;for(let i=0;i<7;i++){const a=(i/6*span+.1)*Math.PI,b=a+.21;M.face([[x+Math.cos(a)*r,y+Math.sin(a)*r,2],[x+Math.cos(b)*r,y+Math.sin(b)*r,2],[x+Math.cos(b)*r*.65,y+Math.sin(b)*r*.65,8+rand(i+j,41)*8],[x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,8+rand(i+j+1,41)*8]],i%2?base:light);M.seg([x+Math.cos(a)*r,y+Math.sin(a)*r,2],[x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,13],dark,1);}}
  }else{
   if(has(0,.8))for(let i=0;i<7+Math.floor(V(30)*8);i++){const a=i*2.4,x=Math.cos(a)*w*.9,y=Math.sin(a)*l*.9,b=[x*.45,y*.45,5+rand(i,44)*6];M.limb([x,y,1],b,i%2?base:dark,2);M.limb(b,[x*.1+9,y*.1-6,3],accent,1.1);}
   const caps=1+Math.floor(V(31)*4);for(let i=0;i<caps;i++){const x=(i-1.5)*16+(V(32+i)-.5)*10,y=i%2*15-7;M.limb([x,y,2],[x+6,y+5,10],light,5);M.face([[x-8,y-8,4],[x+8,y-4,12],[x+12,y+8,7],[x-2,y+9,2]],base);for(let j=0;j<4;j++)M.seg([x-5+j*3,y-5,4],[x+3+j*2,y+4,7],accent,.6);}
  }
 }else if(metal){
  if(has(0))for(let j=0;j<2+Math.floor(V(30)*3);j++){const x=-19+j*13+(V(31+j)-.5)*8,y=(j%2)*16-8;M.face([[x-10,y-9,2],[x+8,y-8,3],[x+7,y+2,8+j],[x-8,y+7,4]],j%2?base:light);M.seg([x-9,y-8,3],[x+6,y-7,4],dark,1.5);for(let k=0;k<3;k++)M.seg([x-6+k*4,y-6,4],[x-5+k*4,y+2,7],dark,.65);}
  if(has(1,.6)){M.material('metal');M.seg([-w+8,-l+7,4],[-w+5,-l+10,27*sc],dark,2.2);M.seg([-w+5,-l+10,27*sc],[-14,-5,7],base,2.1);}
  if(has(2,.5)){M.material('metal');M.seg([18,-15,2],[27,-12,20*sc],dark,1.8);M.seg([27,-12,20*sc],[39,-2,10],light,1.2);}
  if(style==='machine'&&has(3,.6))for(let i=0;i<5;i++){M.seg([-7+i*2,4,8],[i*4-8,20,1],accent,.8);}
  if(['armor','air','deepMine','extractor','dock'].includes(d.kind)&&has(4,.75)){const x=10+V(36)*12,y=(V(37)-.5)*20;M.cylinder(x,y,3,9,6,dark,12,8);for(let i=0;i<8;i++){const a=i*Math.PI/4;M.seg([x,y,9],[x+Math.cos(a)*7,y+Math.sin(a)*7,9],light,.8);}}
 }else{
  if(['wizard','elder'].includes(style)&&has(0,.6)){M.material('glass');for(let j=0;j<4;j++)chunk(-7+j*5+(V(30)-.5)*16,3+j%2*5+(V(31)-.5)*12,3,2,2,5+j%2*4,j+130,accent);}
  if(['dragon','demon','night'].includes(style)&&has(1,.6)){M.material(style==='dragon'?'bone':'stone');const x=22+(V(32)-.5)*14,y=13+(V(33)-.5)*14;M.loft([[x,y,1,5,4],[x+5,y+3,7,3,2],[x+11,y+2,10,.2,.2]],light,6);}
 }

 }
 // ---- What survived: one to three remnants chosen from the pool ----
 const F={
  corner:()=>{// broken courses of a corner wall, stepping down
   M.material(mat);const rows=2+Math.floor(V(60)*3),len=3+Math.floor(V(61)*4);for(let row=0;row<rows;row++)for(let j=0;j<len-row;j++){if(rand(j+row*7,49)<.15)continue;const x=-w+8+j*9+row%2*3,y=-l+5;chunk(x,y,2+row*4,4.7,3.8,4.5,80+j+row*9,row===rows-1?light:base);}
   const side=1+Math.floor(V(62)*4);for(let j=0;j<side;j++)chunk(-w+5,-l+14+j*9,2,4,5,6+rand(j,51)*8,100+j,base);},
  facade:()=>{// a standing front wall with an empty window: everything behind it fell
   M.material(mat);const y=-l+6,x0=-w*(.6+V(63)*.3),x1=w*(.1+V(64)*.4),hh=.7+V(65)*.5,top=[30,36,24,33,19].map(v=>v*sc*hh),win=[x0+(x1-x0)*.38,x0+(x1-x0)*.66],wz=[10*sc*hh,22*sc*hh];
   const xs=[x0,x0+(x1-x0)*.25,x0+(x1-x0)*.5,x0+(x1-x0)*.75,x1];
   for(let i=0;i<4;i++){const a0=xs[i],a1=xs[i+1],lo=Math.max(a0,win[0]),hi=Math.min(a1,win[1]);
    if(hi>lo){if(lo>a0)M.face([[a0,y,1],[lo,y,1],[lo,y,top[i]],[a0,y,top[i]]],i%2?base:light);M.face([[lo,y,1],[hi,y,1],[hi,y,wz[0]],[lo,y,wz[0]]],base);M.face([[lo,y,wz[1]],[hi,y,wz[1]],[hi,y,Math.min(top[i],top[i+1])],[lo,y,Math.min(top[i],top[i+1])]],light);if(hi<a1)M.face([[hi,y,1],[a1,y,1],[a1,y,top[i+1]],[hi,y,top[i+1]]],i%2?light:base);}
    else M.face([[a0,y,1],[a1,y,1],[a1,y,top[i+1]],[a0,y,top[i]]],i%2?base:light);
    M.seg([a0,y,top[i]],[a1,y,top[i+1]],tint(light,8),3.2);M.seg([a0,y-3,top[i]-.5],[a1,y-3,top[i+1]-.5],dark,2.4);}
   for(const xx of [x0,x1])M.face([[xx,y,1],[xx,y-3,1],[xx,y-3,top[xx===x0?0:4]],[xx,y,top[xx===x0?0:4]]],dark);
   M.seg([win[0],y,wz[0]],[win[1],y,wz[0]],dark,1.4);M.seg([win[0],y,wz[1]],[win[1],y,wz[1]],dark,1);M.seg([win[0],y,wz[0]],[win[0],y,wz[1]],dark,1);M.seg([win[1],y,wz[0]],[win[1],y,wz[1]],dark,1);
   for(let i=0;i<5;i++)chunk(x0+i*10,y+6,1,4,3,4+rand(i,201)*4,220+i,tint(base,-10));},
  crater:()=>{// scorched ground, a dark pit and debris thrown outward
   M.material('stone');const n=11,k=.8+V(66)*.5,cx=(V(67)-.5)*w*.4,cy=(V(68)-.5)*l*.4,pit=[],rim=[];for(let j=0;j<n;j++){const a=j*2*Math.PI/n,r=.85+rand(j,210)*.3;pit.push([cx+Math.cos(a)*w*.42*r*sc*k,cy+Math.sin(a)*l*.42*r*sc*k,.3]);rim.push([cx+Math.cos(a)*w*.75*r*sc*k,cy+Math.sin(a)*l*.75*r*sc*k,.2]);}
   M.face(rim,tint(dark,-25));M.face(pit,tint(dark,-45));
   for(let i=0;i<14;i++){const a=i*2.7,r=.8+rand(i,211)*.5;chunk(cx+Math.cos(a)*w*r*sc*k,cy+Math.sin(a)*l*r*sc*k,.3,2+rand(i,212)*4,2+rand(i,213)*3,1+rand(i,214)*3,240+i,i%2?base:dark);}},
  slab:()=>{// a roof or floor slab collapsed at an angle across the heap
   M.material(mat);const s3=sc,lift=(12+V(69)*12)*s3,ox=(V(70)-.5)*14,P=[[-w*.6*s3+ox,-l*.1,3],[w*.35*s3+ox,-l*.55*s3,lift],[w*.6*s3+ox,l*.2,lift*.7],[-w*.3*s3+ox,l*.55*s3,2]];
   for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4];M.face([p,q,[q[0],q[1],q[2]-3],[p[0],p[1],p[2]-3]],tint(dark,i*6));}M.face(P,tint(base,6));
   for(let i=0;i<3;i++){const t=.25+i*.25;M.seg([P[0][0]+(P[1][0]-P[0][0])*t,P[0][1]+(P[1][1]-P[0][1])*t,P[0][2]+(P[1][2]-P[0][2])*t+.3],[P[3][0]+(P[2][0]-P[3][0])*t*1.1,P[3][1]+(P[2][1]-P[3][1])*t,P[3][2]+(P[2][2]-P[3][2])*t+.3],dark,.8);}
   M.seg(P[0],P[1],dark,1.4);M.seg(P[1],P[2],tint(dark,10),1.1);},
  beams:()=>{// twisted beams or bars sticking out of the rubble
   M.material(wood?'wood':'metal');const n=3+Math.floor(V(71)*6);for(let i=0;i<n;i++){const x=(rand(i,230)-.5)*w*1.2,y=(rand(i,231)-.5)*l*1.1,h=(12+rand(i,232)*22)*sc,bx=x+(rand(i,233)-.5)*16,by=y+(rand(i,234)-.5)*12;const c=wood?base:dark;M.seg([x,y,2],[x+(bx-x)*.4,y+(by-y)*.4,h*.7],i%2?c:tint(c,15),wood?3:2.6);M.seg([x+(bx-x)*.4,y+(by-y)*.4,h*.7],[bx,by,h],wood?tint(base,-15):tint(accent,-10),2);M.seg([x+(bx-x)*.4,y+(by-y)*.4,h*.7+.4],[bx,by,h+.4],tint(light,-5),.6);}},
  pillar:()=>{// a chimney or corner pillar left standing alone
   M.material(mat);const spots=[[w*.45,-l*.35],[-w*.55,-l*.4],[-w*.5,l*.3],[w*.1,-l*.6]],[x,y]=spots[Math.floor(V(72)*4)],h=(20+V(73)*18)*sc;M.cylinder(x,y,1,4.5*sc,h,base,6,4);M.face([[x-4,y-3,h],[x+1,y-5,h+4],[x+5,y+1,h-1],[x-1,y+4,h+1]],light);for(let z=6;z<h-2;z+=5)M.seg([x-4.4,y+1,z],[x+4.4,y+1,z+.4],tint(dark,8),.5);},
  stump:()=>{// the broken stump of a round tower
   M.material(mat);const x=w*(.2+V(74)*.3)*(V(75)<.5?1:-1),y=-l*(.1+V(76)*.3),h=(7+V(77)*10)*sc;M.cylinder(x,y,2,6,h,base,style==='myth'?10:7,5);M.cylinder(x,y,h+2,7,3,light,8,6);for(let i=0;i<4;i++)chunk(x+6+i*4,y+5+rand(i,250)*6,1,3,2.5,3,260+i,base);},
  arch:()=>{// two pillars of an arch, the span broken off partway across
   M.material(mat);const y=-l*(.2+V(78)*.3),half=(12+V(79)*8)*sc,h=(14+V(80)*10)*sc,x0=-w*.2;for(const s of [-1,1])M.cylinder(x0+s*half,y,1,3.6*sc,s<0?h:h*(.55+V(81)*.4),light,8,3.2);
   const steps=9,keep=3+Math.floor(V(82)*5);for(let i=0;i<keep;i++){const a=Math.PI*(1-i/steps),x=x0+Math.cos(a)*half,z=h+Math.sin(a)*half*.6;chunk(x,y,z-2,2.6,2.6,3.4,300+i,i%2?base:light);}
   for(let i=keep;i<steps;i++)chunk(x0+(i-steps/2)*3+8,y+8+rand(i,301)*8,1,2.6,2.4,2.6,320+i,base);},
  fallenWall:()=>{// a whole wall lying flat where it fell, cracked into pieces, window holes showing
   M.material(mat);const pieces=2+Math.floor(V(83)*2),len=w*1.4/pieces,y0=-l*.1+(V(84)-.5)*l*.6,th=2.5*sc;
   for(let i=0;i<pieces;i++){const x=-w*.65+i*(len+2),turn=(rand(i,270)-.5)*.25,cx=x+len/2,cy=y0+(rand(i,271)-.5)*4;box(cx,cy,.5,len/2,9*sc,th,i%2?base:light,turn);M.face([[cx-len*.18,cy-3,th+.6],[cx+len*.12,cy-3,th+.6],[cx+len*.12,cy+3,th+.6],[cx-len*.18,cy+3,th+.6]],tint(dark,-20));}},
  columns:()=>{// a column toppled across the rubble, broken into drums
   M.material(classical?'stone':mat);const n=2+Math.floor(V(85)*3),ang=(V(86)-.5)*1.2,r=(3.4+V(87)*1.6)*sc;let x=-w*.5,y=(V(88)-.5)*l*.8;
   for(let i=0;i<n;i++){const len=(7+rand(i,280)*5)*sc,a=ang+(rand(i,281)-.5)*.35,ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len;M.limb([x,y,r],[ex,ey,r],i%2?light:base,r);x=ex+Math.cos(a)*1.5;y=ey+Math.sin(a)*1.5;}
   M.cylinder(-w*.5-4,y-4,1,r*1.2,(3+V(89)*5)*sc,light,8,r*1.1);},
  roof:()=>{// a pitched roof section slid off in one piece, lying tilted on the heap
   M.material(wood?'wood':mat);const x=(V(90)-.3)*w*.5,y=(V(91)-.5)*l*.5,L2=(16+V(92)*8)*sc,W2=(10+V(93)*5)*sc,h=(8+V(94)*6)*sc,tilt=(V(95)-.5)*6,c=tint(accent,-20);
   const r0=[x-L2,y,h+tilt],r1=[x+L2,y,h-tilt];M.face([r0,r1,[x+L2,y-W2,1],[x-L2,y-W2,2+tilt]],c);M.face([r0,r1,[x+L2,y+W2,1],[x-L2,y+W2,2]],tint(c,-18));M.seg(r0,r1,tint(c,25),1.6);
   for(let i=1;i<5;i++){const t=i/5;M.seg([x-L2+t*2*L2,y,h+tilt*(1-2*t)],[x-L2+t*2*L2,y-W2,1.5],tint(c,-30),.6);}},
  timber:()=>{// charred posts of a burnt frame standing in rows
   M.material('wood');for(let i=0;i<3;i++)for(let j=0;j<3;j++){if(rand(i*3+j,290)<.35)continue;const x=(i-1)*w*.5+(rand(i*3+j,291)-.5)*4,y=(j-1)*l*.5+(rand(i*3+j,292)-.5)*4,h=(4+rand(i*3+j,293)*12)*sc;M.cylinder(x,y,1,1.8,h,'#2c2420',6,1.2);M.seg([x,y,h],[x+(rand(i,294)-.5)*3,y+(rand(j,295)-.5)*3,h+2],'#171210',1.2);}
   for(let i=0;i<6;i++)chunk((rand(i,296)-.5)*w,(rand(i,297)-.5)*l,.2,3,2,.8,340+i,'#2a2522');},
  foundation:()=>{// only the foundation outline left, broken in places
   M.material('stone');const fw=w*.85,fl=l*.85,hh=(2.5+V(96)*3)*sc,sides=[[[-fw,-fl],[fw,-fl]],[[fw,-fl],[fw,fl]],[[fw,fl],[-fw,fl]],[[-fw,fl],[-fw,-fl]]];
   sides.forEach(([a,b],s)=>{const n=6;for(let i=0;i<n;i++){if(rand(s*9+i,300)<.3)continue;const t0=i/n,t1=(i+.85)/n;box(a[0]+(b[0]-a[0])*(t0+t1)/2,a[1]+(b[1]-a[1])*(t0+t1)/2,.5,Math.abs(b[0]-a[0])/n*.45+1.6,Math.abs(b[1]-a[1])/n*.45+1.6,hh*(.6+rand(s*9+i,301)*.5),i%2?base:light);}});},
  door:()=>{// a door frame still standing, the wall gone around it
   M.material(mat);const x=-w*(.1+V(97)*.4),y=-l*.5,h=(16+V(98)*8)*sc,half=5*sc;for(const s of [-1,1])box(x+s*half,y,1,2,2,h,light);box(x,y,h+1,half+2.5,2.2,3,base);chunk(x+3,y+7,1,3,3,3,360,base);},
  stairs:()=>{// a stair climbing to nothing
   M.material(mat);const x=-w*(.2+V(99)*.3),y=l*(V(100)-.5)*.6,n=4+Math.floor(V(101)*3);for(let i=0;i<n;i++)box(x+i*4*sc,y,.5,2.4*sc,6*sc,(2.5+i*2.6)*sc,i%2?base:light);},
  scorch:()=>{// fire-blackened ground and ash
   M.material('stone');const n=8,cx=(V(102)-.5)*w*.6,cy=(V(103)-.5)*l*.6,R=(.5+V(104)*.4)*w,pts=[];for(let j=0;j<n;j++){const a=j*2*Math.PI/n,r=.7+rand(j,310)*.4;pts.push([cx+Math.cos(a)*R*r,cy+Math.sin(a)*R*r*.8,.15]);}M.face(pts,'#231f1c');
   for(let i=0;i<10;i++)chunk(cx+(rand(i,311)-.5)*R,cy+(rand(i,312)-.5)*R*.7,.2,1.6,1.3,.8,370+i,i%2?'#8d8882':'#3a3430');},
  crates:()=>{// stores that survived: crates, sacks and barrels near an edge
   M.material('wood');const ex=w*(.4+V(105)*.3),ey=(V(106)-.5)*l;for(let i=0;i<3+Math.floor(V(107)*4);i++){const x=ex+(rand(i,320)-.5)*14,y=ey+(rand(i,321)-.5)*14;if(rand(i,322)<.5)box(x,y,.5,2.6,2.6,4.5,i%2?'#7a5a38':'#6a4c30',rand(i,323));else M.cylinder(x,y,.5,2.4,5,i%2?'#5d4a35':'#6b563c',8,2.4);}},
  // ---- Insect hives ----
  hiveShell:()=>{// one great broken dome of the hive, split open
   M.material('chitin');const x=(V(130)-.5)*w*.4,y=-l*(.05+V(131)*.25),R=(16+V(132)*8)*sc,span=.8+V(133)*.7,rows=4;
   for(let i=0;i<9;i++){const a=(i/8*span-.1)*Math.PI,b=a+span*Math.PI/8;for(let k=0;k<rows;k++){if(rand(i*5+k,400)<.18*k)continue;const e0=k/rows*Math.PI/2,e1=(k+1)/rows*Math.PI/2,P=(a,e)=>[x+Math.cos(a)*Math.cos(e)*R,y+Math.sin(a)*Math.cos(e)*R*.85,1+Math.sin(e)*R*.9];M.face([P(a,e0),P(b,e0),P(b,e1),P(a,e1)],k%2?base:light);}M.seg([x+Math.cos(a)*R,y+Math.sin(a)*R*.85,1],[x+Math.cos(a)*R*.4,y+Math.sin(a)*R*.34,R*.82],dark,.9);}},
  honeycomb:()=>{// a cluster of broken six-sided brood cells
   M.material('chitin');const cx=(V(134)-.5)*w*.6,cy=(V(135)-.5)*l*.5,n=5+Math.floor(V(136)*7),r=3.2*sc;
   for(let i=0;i<n;i++){const ring=i===0?0:1+Math.floor((i-1)/6),a=(i-1)%6*Math.PI/3+ring*.5,x=cx+Math.cos(a)*r*1.75*ring,y=cy+Math.sin(a)*r*1.75*ring,h=(3+rand(i,410)*9)*sc;M.cylinder(x,y,.5,r,h,i%2?light:base,6,r);M.cylinder(x,y,h+.4,r*.72,.3,tint(dark,-30),6,r*.72);}},
  burrow:()=>{// the mouth of a tunnel, dark, inside a ring of thrown-up soil
   M.material('stone');const x=(V(137)-.5)*w*.5,y=(V(138)-.5)*l*.4,R=(7+V(139)*5)*sc,hole=[];for(let j=0;j<10;j++){const a=j*Math.PI/5,q=.85+rand(j,420)*.3;hole.push([x+Math.cos(a)*R*q,y+Math.sin(a)*R*.8*q,.4]);}M.face(hole,'#1a140f');
   for(let j=0;j<14;j++){const a=j*Math.PI/7,q=1.15+rand(j,421)*.3;chunk(x+Math.cos(a)*R*q,y+Math.sin(a)*R*.8*q,.3,2.6,2.2,2+rand(j,422)*3,430+j,j%2?'#6b5638':'#7d6644');}},
  plates:()=>{// curved chitin plates shed across the heap, ridged
   M.material('chitin');const n=4+Math.floor(V(140)*5);for(let i=0;i<n;i++){const x=(rand(i,440)-.5)*w*1.3,y=(rand(i,441)-.5)*l*1.2,a=rand(i,442)*Math.PI,L2=(6+rand(i,443)*6)*sc,W2=(3+rand(i,444)*3)*sc,c=Math.cos(a),sn=Math.sin(a),P=(u,v,z)=>[x+u*c-v*sn,y+u*sn+v*c,z];
    M.face([P(-L2,-W2,.6),P(L2,-W2,.6),P(L2*.8,0,2.6+rand(i,445)*2),P(-L2*.8,0,2.6+rand(i,445)*2)],i%2?accent:tint(accent,-15));M.face([P(-L2*.8,0,2.6+rand(i,445)*2),P(L2*.8,0,2.6+rand(i,445)*2),P(L2,W2,.6),P(-L2,W2,.6)],tint(accent,-28));M.seg(P(-L2*.8,0,2.8),P(L2*.8,0,2.8),dark,.7);}},
  spire:()=>{// the broken stump of a mound spire, ridged, its top sheared off
   M.material('chitin');const x=-w*(.2+V(146)*.35),y=-l*(.1+V(147)*.3),h=(14+V(148)*16)*sc,R=(7+V(149)*3)*sc;M.loft([[x,y,0,R,R*.85],[x+1,y,h*.45,R*.72,R*.62],[x+2,y,h,R*.45,R*.4]],base,9);M.cylinder(x+2,y,h,R*.42,.3,tint(dark,-25),9,R*.42);for(let k=0;k<5;k++){const a=k*1.26;M.seg([x+Math.cos(a)*R,y+Math.sin(a)*R*.85,1],[x+2+Math.cos(a)*R*.45,y+Math.sin(a)*R*.4,h],tint(dark,10),.8);}},
  husks:()=>{// split egg husks, pale and empty
   M.material('skin');const n=3+Math.floor(V(150)*4),ex=(V(151)-.3)*w*.6,ey=(V(152)-.5)*l*.6;for(let i=0;i<n;i++){const x=ex+(rand(i,450)-.5)*16,y=ey+(rand(i,451)-.5)*12,r=(2.2+rand(i,452))*sc;M.loft([[x,y,.3,r*.8,r*.8],[x,y,r*1.1,r,r],[x+.6,y,r*2,r*.7,r*.7]],'#d9cfae',8);M.cylinder(x+.6,y,r*2,r*.66,.3,'#3b3024',8,r*.66);}},
  combSlab:()=>{// a slab of brood comb fallen on its side, its cells open to the sky
   M.material('chitin');const x=(V(180)-.5)*w*.5,y=(V(181)-.5)*l*.4,tilt=.25+V(182)*.5,cols=4+Math.floor(V(183)*3),rows2=3,r=2.4*sc;
   for(let i=0;i<cols;i++)for(let j=0;j<rows2;j++){if(rand(i*5+j,640)<.15)continue;const u=(i-cols/2)*r*1.75+(j%2)*r*.87,v=(j-1)*r*1.5,z=2+v*tilt+(rows2*r)*tilt;M.cylinder(x+u,y+v,Math.max(.4,z-2),r,2.2,j%2?light:base,6,r);M.cylinder(x+u,y+v,Math.max(.4,z-2)+2.3,r*.7,.25,tint(dark,-30),6,r*.7);}},
  tunnels:()=>{// tunnel galleries broken open across the mound, dark channels in the earth
   M.material('stone');const n=2+Math.floor(V(184)*3);for(let i=0;i<n;i++){let x=(rand(i,650)-.5)*w*.8,y=(rand(i,651)-.5)*l*.7,a=rand(i,652)*Math.PI*2;for(let k=0;k<4;k++){const len=(5+rand(i*4+k,653)*5)*sc;a+=(rand(i*4+k,654)-.5)*1.1;const nx=x+Math.cos(a)*len,ny=y+Math.sin(a)*len*.85;M.seg([x,y,3.2],[nx,ny,3.2],'#20170f',2.4*sc+.6);M.seg([x,y+1,3.6],[nx,ny+1,3.6],'#7b6441',.6);x=nx;y=ny;}}},
  // ---- Symbiote growths ----
  pods:()=>{// birthing pods burst open, their insides dark
   M.material('skin');const n=3+Math.floor(V(153)*5),px=(V(154)-.5)*w*.6,py=(V(155)-.5)*l*.5;for(let i=0;i<n;i++){const x=px+(rand(i,460)-.5)*24,y=py+(rand(i,461)-.5)*18,r=(3+rand(i,462)*3)*sc,h=r*(1.4+rand(i,463)*.8);M.loft([[x,y,.3,r*.85,r*.85],[x,y,h*.55,r*1.1,r],[x,y,h,r*.75,r*.7]],i%2?light:base,10);M.cylinder(x,y,h,r*.7,.4,tint(dark,-30),10,r*.7);for(let k=0;k<3;k++){const a=k*2.1+rand(i,464);M.seg([x+Math.cos(a)*r,y+Math.sin(a)*r,.5],[x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.75,h],accent,.5);}}},
  membrane:()=>{// a sheet of living tissue collapsed over the heap, sagging, veined
   M.material('skin');const x=(V(156)-.5)*w*.3,y=(V(157)-.5)*l*.3,L2=(18+V(158)*10)*sc,W2=(12+V(159)*6)*sc,h=(6+V(160)*6)*sc,G=4;for(let i=0;i<G;i++)for(let j=0;j<G;j++){const P=(u,v)=>{const a=u/G*2-1,b=v/G*2-1;return[x+a*L2,y+b*W2,1+h*(1-Math.max(Math.abs(a),Math.abs(b)))*(1-.35*Math.sin(u*2.3+v*1.7)**2)];};M.face([P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],(i+j)%2?base:tint(base,8));}
   for(let k=0;k<5;k++){const a=k*1.25+V(161);M.seg([x,y,1+h],[x+Math.cos(a)*L2*.9,y+Math.sin(a)*W2*.9,1.2],accent,.7);}},
  ribs:()=>{// curved spines arching out of the remains like ribs
   M.material('bone');const n=3+Math.floor(V(162)*4),x0=-w*(.3+V(163)*.2),y=(V(164)-.5)*l*.3,span=(9+V(165)*5)*sc,h=(12+V(166)*10)*sc;for(let i=0;i<n;i++){const x=x0+i*6*sc;for(const sd of [-1,1]){if(rand(i*2+sd,470)<.2)continue;const p0=[x,y+sd*span,1],p1=[x+1,y+sd*span*.75,h*.7],p2=[x+2,y+sd*span*.25,h];M.limb(p0,p1,'#cfc3a8',1.2);M.limb(p1,p2,'#d8cdb3',.9);}}},
  tendrils:()=>{// roots and tendrils spreading out across the ground
   M.material('skin');const n=5+Math.floor(V(167)*6),cx=(V(168)-.5)*w*.3,cy=(V(169)-.5)*l*.3;for(let i=0;i<n;i++){let a=i*2*Math.PI/n+rand(i,480),x=cx,y=cy,z=3;for(let k=0;k<4;k++){const len=(5+rand(i*4+k,481)*5)*sc;a+=(rand(i*4+k,482)-.5)*.9;const nx=x+Math.cos(a)*len,ny=y+Math.sin(a)*len*.85,nz=Math.max(.6,z-.8);M.limb([x,y,z],[nx,ny,nz],k%2?accent:tint(dark,12),1.6-k*.3);x=nx;y=ny;z=nz;}}},
  ooze:()=>{// a glossy pool of spilled fluid
   M.material('glass');const x=(V(170)-.2)*w*.6,y=(V(171)-.5)*l*.6,R=(7+V(172)*6)*sc,pts=[];for(let j=0;j<12;j++){const a=j*Math.PI/6,q=.7+rand(j,490)*.5;pts.push([x+Math.cos(a)*R*q,y+Math.sin(a)*R*.75*q,.25]);}M.face(pts,tint(accent,-20));M.face(pts.map(p=>[x+(p[0]-x)*.55,y+(p[1]-y)*.55,.32]),tint(accent,12));},
  caps:()=>{// fungal caps toppled on their stalks
   M.material('skin');const n=2+Math.floor(V(173)*3);for(let i=0;i<n;i++){const x=(rand(i,495)-.5)*w*1.1,y=(rand(i,496)-.5)*l,a=rand(i,497)*Math.PI*2,L2=(7+rand(i,498)*6)*sc,R=(5+rand(i,499)*4)*sc,ex=x+Math.cos(a)*L2,ey=y+Math.sin(a)*L2;M.limb([x,y,1.4],[ex,ey,R*.5],light,1.6);M.loft([[ex,ey,.3,R*.4,R*.4],[ex+Math.cos(a)*1.5,ey+Math.sin(a)*1.5,R*.5,R,R*.9],[ex+Math.cos(a)*2.5,ey+Math.sin(a)*2.5,R*.75,R*.3,R*.3]],i%2?accent:base,10);}},
  glassShards:()=>{// a spill of bright fragments from a window or crystal
   M.material('glass');for(let i=0;i<8;i++)chunk((rand(i,330)-.2)*w*.8,(rand(i,331)-.5)*l*.8,1,1.2,1,2+rand(i,332)*3,380+i,i%2?accent:light);},
 };
 if(style==='insect'){nest();mesh.finish();return;}
 if(style==='fungal'){growth();mesh.finish();return;}
 const pool=[['corner',!organic&&!wall,3],['facade',!organic&&!wall,2],['crater',true,1.6],['slab',!wall,2],['beams',true,metal?3:1.4],['pillar',!wall,1.8],['stump',!wall&&!organic,1.4],
  ['arch',!wall&&!small&&(classical||style==='industrial'),classical?2.4:.8],['fallenWall',!organic,2],['columns',!wall&&classical,2.4],['roof',!wall&&!organic,1.6],['timber',!metal&&!organic||wood,wood?3:1.2],
  ['foundation',!wall,2],['door',!wall&&!organic,1.2],['stairs',!wall&&!small,1],['scorch',true,1.6],['crates',!wall,1],['glassShards',['wizard','elder','machine','industrial'].includes(style),1]].filter(p=>p[1]);
 // Hives and living growths do not leave masonry: they have their own remnants (plus craters and scorch).
 if(organic){pool.length=0;const own=style==='insect'?[['hiveShell',2.6],['honeycomb',2.4],['burrow',2],['plates',2],['spire',small?.4:2],['husks',1.4]]:[['pods',2.6],['membrane',wall?.3:2.2],['ribs',2],['tendrils',2.2],['ooze',1.6],['caps',1.8]];
  for(const [k,wt] of own)pool.push([k,true,wt]);pool.push(['crater',true,1],['scorch',true,1]);}
 const count=wall?1:small?1+(V(110)<.4?1:0):1+Math.floor(V(110)*2.7),chosen=[];
 for(let k=0;k<count&&pool.length;k++){const total=pool.reduce((s,p)=>s+p[2],0);let r=V(111+k)*total,i=0;while(i<pool.length-1&&(r-=pool[i][2])>0)i++;chosen.push(pool.splice(i,1)[0][0]);}
 for(const c of chosen)F[c]();

 // Fine rubble and localized char marks make contact with the terrain without a blanket shadow.
 M.material('stone');const fine=15+Math.floor(V(120)*20);for(let i=0;i<fine;i++){const a=i*2.4,r=.65+rand(i,60)*.55;chunk(Math.cos(a)*w*r,Math.sin(a)*l*r,.1,1+rand(i,61)*2.2,1+rand(i,62)*1.7,1+rand(i,63)*1.4,i+160,i%3?base:dark);}
 mesh.finish();
}
root.FractureRuinsArt={render,VARIANTS};
})(globalThis);
