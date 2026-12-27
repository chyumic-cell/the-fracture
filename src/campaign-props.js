'use strict';
/* Hand-built scenery and hand props for the campaign's scenes, in the game's own mesh renderer.
   Everything is authored geometry, baked once per look and cached. Moving things (mist, fire, fog, wards) are drawn live. */
(function(root){
const cache=new Map();
const wood='#7d6242',dark='#4a3a2a',iron='#6f7678',cloth='#b9ae94',stone='#8d8f84',flesh='#6b4238',vein='#7fae5a',pale='#cfd0b4';
// name:[logical width, build(mesh, options)]
const M={
 post:[96,(m,o)=>{const t=o.tilt?6:0;m.material('wood');m.limb([0,0,0],[t,0,30],wood,5);m.limb([-14,0,18],[14+t,0,o.tilt?14:20],wood,2.6);m.limb([-14,0,9],[14,0,o.tilt?6:10],wood,2.4);if(o.band){m.material('cloth');m.loft([[0,0,20,4.2,4.2],[0,0,24,4.2,4.2]],'#c98a3d');m.limb([3,-3,22],[8,-6,14],'#c98a3d',1.6);m.limb([3,-3,22],[5,-8,13],'#b57a35',1.4);}}],
 farmwall:[300,m=>{m.material('stone');for(let i=0;i<13;i++){const t=-58+i*9.7;for(let r=0;r<3;r++)m.orb(t+(r%2)*4,-t-(r%2)*4,4+r*6.6,6.6,6.2,4.4,(i+r)%3?'#8f8b7c':'#a39d8b');}m.material('rock');for(let i=0;i<6;i++){const t=-60+i*22;m.orb(t+9,-t+9,1,5,4,3,'#7d786b');}}],
 wheat:[110,(m,o)=>{m.material('cloth');for(let i=0;i<34;i++){const x=(i*7.3)%38-19,y=(i*11.7)%32-16,h=17+(i*5)%9,lean=o.gold?1.5:5+(i%3)*3;m.limb([x,y,0],[x+lean,y,h],o.gold?'#d2ad52':'#a39d74',1.5);m.orb(x+lean,y,h+2,1.9,1.9,3.6,o.gold?'#f0cc66':'#b8b08a');}if(!o.gold)for(let i=0;i<7;i++)m.limb([i*5-14,8-i*2.4,0],[i*5-9,5-i*2.4,9],'#e2e4c8',1.1);}],
 strand:[80,m=>{m.material('bio');for(let i=0;i<9;i++){const a=i*.9,r=6+i*1.3;m.limb([Math.cos(a)*r,Math.sin(a)*r,.8],[Math.cos(a+.8)*(r+3),Math.sin(a+.8)*(r+3),1.6+(i%3)],i%3?'#e6e8cf':'#a4cf7c',2);}}],
 map:[72,m=>{m.material('cloth');m.box(0,0,6,11,8,.6,'#d9cba0');m.material('paint');m.seg([-7,-3,7],[2,1,7],'#6a7f8a',.5);m.seg([2,1,7],[8,-4,7],'#6a7f8a',.5);m.seg([-6,4,7],[5,5,7],'#a05a3a',.5);m.orb(2,1,7,1,1,.4,'#a03a2a');}],
 table:[112,m=>{m.material('wood');for(const x of[-15,15])for(const y of[-9,9])m.box(x,y,0,1.4,1.4,13,dark);m.box(0,0,13,18,11,1.8,wood);}],
 paper:[64,m=>{m.material('cloth');m.box(0,0,.3,5,4,.4,'#e6dcc0');m.material('paint');for(let i=-2;i<3;i++)m.seg([-3.4,i*1.2,.9],[3,i*1.2,.9],'#5a5a56',.25);}],
 letter:[64,m=>{m.material('cloth');m.box(0,0,14,4,3,.5,'#dccfae');m.material('glow');m.orb(0,0,14.7,.9,.9,.4,'#a03a3a');}],
 ledger:[64,m=>{m.material('leather');m.box(0,0,14,5,6.5,1.4,'#6a4030');m.material('cloth');m.box(0,0,15.2,4.4,5.9,.5,'#e2d6b6');}],
 cart:[150,(m,o)=>{const z=o.tilt?4:9,k=o.tilt?.5:0;m.material('wood');m.box(0,0,z,22,12,2,wood);for(const y of[-12,12])m.box(0,y,z+2,22,1,7,o.color||'#8a6c48');for(const x of[-22,22])m.box(x,0,z+2,1,12,7,o.color||'#8a6c48');for(const y of[-15,15])for(let i=0;i<10;i++){const a=i*Math.PI/5,b=(i+1)*Math.PI/5;m.seg([Math.cos(a)*8+2,y,Math.sin(a)*8+8-k*y],[Math.cos(b)*8+2,y,Math.sin(b)*8+8-k*y],dark,1.8);m.seg([2,y,8-k*y],[Math.cos(a)*8+2,y,Math.sin(a)*8+8-k*y],wood,.9);}m.limb([22,-5,z],[42,-5,3],wood,2);m.limb([22,5,z],[42,5,3],wood,2);if(!o.empty){m.material(o.green?'leaf':'cloth');for(let i=0;i<8;i++)m.orb(-15+(i%4)*10,-5+Math.floor(i/4)*10,z+8,6,5.5,5,o.green?(i%2?'#5f9a4a':'#7fb45a'):(i%2?'#b7a47c':'#a59270'));}}],
 wagon:[176,(m,o)=>{M.cart[1](m,{...o,empty:1});if(o.empty)return;m.material('cloth');const ring=x=>Array.from({length:9},(_,i)=>{const a=i*Math.PI/8;return[x,Math.cos(a)*13,17+Math.sin(a)*15];});for(let k=0;k<4;k++){const a=ring(-21+k*10.5),b=ring(-21+(k+1)*10.5);for(let i=0;i<8;i++)m.face([a[i],b[i],b[i+1],a[i+1]],k%2?'#c9c0a6':cloth);}m.material('paint');m.box(0,13.4,12,5,.5,5,o.mark||'#b8923f');}],
 crate:[80,(m,o)=>{m.material('wood');m.box(0,0,0,9,9,14,wood);for(const z of[1,12])m.box(0,0,z,9.6,9.6,1.6,dark);if(o.mark){m.material('paint');m.box(0,9.5,5,3.6,.4,5,o.mark);}}],
 sack:[72,m=>{m.material('cloth');m.orb(-5,0,5,6,5,5,'#b7a47c');m.orb(6,2,4.6,6,5,4.8,'#a59270');m.orb(0,-4,10,5,4.6,4.4,'#c0ae86');m.loft([[0,-4,13,1.6,1.6],[0,-4,16,2.6,2.6]],'#a59270');}],
 banner:[110,(m,o)=>{m.material('wood');m.limb([0,0,0],[0,0,46],dark,2);const c=o.color||'#a9b0b0';m.material('cloth');m.face([[0,0,44],[18,4,42],[17,5,28],[0,0,26]],c);m.face([[0,0,26],[17,5,28],[18,4,42],[0,0,44]],c);if(o.branch){m.material('leaf');const s=o.branch,mid=35;m.seg([9,4.6,mid-6*s],[9,4.6,mid+6*s],'#2f5a3a',.9);m.seg([9,4.6,mid],[13,5,mid+4*s],'#2f5a3a',.7);m.seg([9,4.6,mid],[5,4,mid+4*s],'#2f5a3a',.7);}}],
 stretcher:[110,m=>{m.material('wood');for(const y of[-7,7])m.limb([-26,y,4],[26,y,4],wood,1.6);m.material('cloth');m.box(0,0,4,20,6.6,1,'#b8b09a');}],
 sheet:[110,m=>{m.material('cloth');m.loft([[0,0,0,20,7],[0,0,4,18,6],[1,0,6.5,12,3.6]],'#cfc8b4');m.orb(-15,0,5,4.4,4,4,'#d6d0be');}],
 tent:[190,m=>{m.material('cloth');m.face([[-32,-24,0],[-32,24,0],[-30,0,40]],'#a89f86');m.face([[-32,-24,0],[-30,0,40],[30,0,40],[32,-24,0]],cloth);m.face([[-32,24,0],[32,24,0],[30,0,40],[-30,0,40]],'#c6bda2');m.face([[32,-24,0],[30,0,40],[32,24,0]],'#9f967e');m.face([[32.6,-8,0],[31.2,0,28],[32.6,8,0]],'#3a3a34');m.material('wood');m.limb([31,0,0],[31,0,44],dark,1.8);}],
 hut:[210,(m,o)=>{m.material('stone');m.box(0,0,0,30,26,26,o.color||'#9a8f78');m.material('wood');const c=o.color?'#8a6f35':'#6d5637';m.face([[-35,-31,24],[35,-31,24],[24,0,48],[-24,0,48]],c);m.face([[35,31,24],[-35,31,24],[-24,0,48],[24,0,48]],c);m.face([[35,-31,24],[35,31,24],[24,0,48]],c);m.box(30.5,0,0,.6,7,17,dark);}],
 stake:[72,(m,o)=>{const t=o.tilt?9:0;m.material('wood');m.limb([0,0,0],[t,0,26],'#a08a60',2.4);m.material('paint');for(let z=5;z<25;z+=5)m.box(t*z/26,0,z,1.8,1.8,1.2,z%2?'#c23b2e':'#e6e2d2');}],
 grave:[90,(m,o)=>{m.material('stone');m.box(-10,0,0,2.6,8,17,'#8f9691');m.orb(-10,0,17,2.6,8,5,'#8f9691');m.material('rock');if(o.empty){m.box(6,0,-.2,13,8,.5,'#1c1a18');for(const y of[-9,9])m.orb(6,y,1,13,3,3,'#5a4c3e');}else m.orb(6,0,0,13,7.5,4,'#6a5c4a');m.material('paint');m.box(-7.2,0,8,.4,5,4,'#c9c3ac');}],
 root:[130,m=>{m.material('bio');for(let i=0;i<7;i++){const a=i*.9,r=14+i*2;m.limb([0,0,2],[Math.cos(a)*r*.55,Math.sin(a)*r*.55,12+(i%3)*5],flesh,7-i*.5);m.limb([Math.cos(a)*r*.55,Math.sin(a)*r*.55,12+(i%3)*5],[Math.cos(a)*r*1.5,Math.sin(a)*r*1.5,0],'#7a5240',5-i*.35);m.seg([Math.cos(a)*r*.55,Math.sin(a)*r*.55,15+(i%3)*5],[Math.cos(a)*r*1.2,Math.sin(a)*r*1.2,6],vein,.8);}m.orb(0,0,7,9,9,9,'#5a372f');}],
 vent:[96,m=>{m.material('bio');m.loft([[0,0,0,11,11],[0,0,10,7,7],[0,0,18,8.5,8.5],[0,0,20,6,6]],'#74503f');m.material('cloth');m.orb(0,0,18.6,5.4,5.4,1,'#1d1512');m.material('bio');m.orb(-11,5,5,6,6,6,'#a8604e');m.orb(10,-6,4,5,5,5,'#9a5a4a');}],
 relay:[150,(m,o)=>{m.material('bio');for(let i=0;i<8;i++){const a=i*Math.PI/4;m.limb([0,0,6],[Math.cos(a)*25,Math.sin(a)*25,0],flesh,5);}m.loft([[0,0,0,13,13],[0,0,16,8,8],[0,0,30,11,11],[0,0,38,6,6]],'#79503e');for(let i=0;i<6;i++){const a=i*Math.PI/3;m.material('chitin');m.horn?.([Math.cos(a)*8,Math.sin(a)*8,30],[Math.cos(a)*18,Math.sin(a)*18,46],'#c4a35a',1.6);m.seg([Math.cos(a)*8,Math.sin(a)*8,30],[Math.cos(a)*17,Math.sin(a)*17,45],'#c4a35a',1.4);}m.material('glow');m.orb(0,0,34,4,4,4,'#a9d06a');if(o.two){m.material('bio');m.orb(20,0,16,9,9,9,'#8a5a46');m.material('glow');m.orb(26,0,18,3,3,3,'#8fc4e0');}}],
 node:[110,(m,o)=>{const k=o.small?.55:1;m.material('bio');m.orb(0,0,9*k,13*k,13*k,11*k,'#8a5444');for(let i=0;i<6;i++){const a=i*1.05;m.limb([0,0,6*k],[Math.cos(a)*22*k,Math.sin(a)*22*k,0],flesh,4*k);}m.material('glow');m.orb(3*k,3*k,15*k,3.6*k,3.6*k,3*k,'#b7d46a');}],
 link:[170,(m,o)=>{const c=o.dead?'#4d4640':'#8a5444',w=o.thin?2.4:7;m.material('bio');if(o.dead){m.limb([-34,0,2],[-12,0,8],c,6);m.limb([34,0,2],[13,0,6],c,6);m.orb(-10,0,8,4,4,3,'#2a2320');m.orb(11,0,6,4,4,3,'#2a2320');}else{m.limb([-36,0,2],[-12,2,11],c,w);m.limb([-12,2,11],[12,-2,11],c,w);m.limb([12,-2,11],[36,0,2],c,w);m.material('glow');for(let i=-3;i<4;i++)m.orb(i*9,0,12-Math.abs(i)*2,1.5,1.5,1.5,'#b7d46a');}}],
 rootgate:[190,(m,o)=>{m.material('bio');const span=o.shut?6:22;for(let i=0;i<7;i++){const y=-24+i*8,side=i%2?1:-1;m.limb([0,y,0],[side*5,y*(o.shut?.5:.9),30],flesh,6);m.limb([side*5,y*(o.shut?.5:.9),30],[0,0,50],'#7a5240',5);}m.material('rock');for(const y of[-span-10,span+10])m.orb(0,y,12,12,9,22,'#6f6a60');m.material('cloth');if(!o.shut)m.box(-2,0,0,1,16,30,'#120f0e');else{m.material('bio');for(let i=0;i<5;i++)m.limb([2,-14+i*7,0],[2,12-i*6,34],'#8a5a46',4);}}],
 cradle:[130,(m,o)=>{m.material('bio');m.loft([[0,0,0,24,17],[0,0,6,22,15],[0,0,8,17,11]],o.dead?'#55463c':'#7d4b3e');m.orb(0,0,6.5,16,10,2,o.dead?'#2c2623':'#b0705a');for(let i=0;i<8;i++){const a=i*Math.PI/4;m.limb([Math.cos(a)*22,Math.sin(a)*15,3],[Math.cos(a)*10,Math.sin(a)*7,12],o.dead?'#5f5044':flesh,2.6);}}],
 animal:[100,m=>{m.material('fur');m.orb(0,0,6,14,7,6,'#8a6a48');m.orb(14,4,5,5,4,4,'#8a6a48');m.limb([-6,6,4],[-12,14,1],'#75583a',2.4);m.limb([6,7,4],[8,16,1],'#75583a',2.4);m.limb([-10,2,5],[-20,2,2],'#75583a',1.8);}],
 sapling:[100,m=>{m.material('wood');m.limb([0,0,0],[2,0,18],'#6f5a3a',2.6);m.material('leaf');for(let i=0;i<14;i++){const a=i*2.4,z=12+i*1.5;m.orb(Math.cos(a)*8+1,Math.sin(a)*7,z,4,4,3,i%2?'#5f9a4a':'#79ad55');}}],
 sample:[64,m=>{m.material('glass');m.box(0,0,0,6,4.4,8,'#8fa6a0');m.material('bio');m.limb([-4,0,8.5],[4,1,8.5],'#8a4a3e',2);m.material('metal');m.box(0,0,8.4,6.2,4.6,.6,iron);}],
 bowl:[56,m=>{m.material('wood');m.loft([[0,0,0,3,3],[0,0,3.4,5.6,5.6]],'#8a6a45');m.material('cloth');m.orb(0,0,3.4,4.9,4.9,.9,'#c4a878');}],
 cage:[170,(m,o)=>{const H=44,W=22;m.material('stone');if(!o.front)m.box(0,0,0,W+4,W+4,3,stone);m.material('metal');const bars=o.front?[[W,1],[W,0]]:[[-W,1],[-W,0]];for(const [k,onX] of bars)for(let i=-4;i<=4;i++){if(o.open&&onX&&i>-3&&i<3)continue;const p=onX?[k,i*5.4]:[i*5.4,k];m.seg([p[0],p[1],3],[p[0],p[1],H],iron,1.3);}for(const z of[4,H]){if(o.front){m.limb([W,-W,z],[W,W,z],iron,2);m.limb([-W,W,z],[W,W,z],iron,2);}else{m.limb([-W,-W,z],[-W,W,z],iron,2);m.limb([-W,-W,z],[W,-W,z],iron,2);}}}],
 barrier:[150,m=>{m.material('wood');for(const y of[-22,22])m.box(0,y,0,3,3,18,dark);m.limb([0,-30,15],[0,30,15],'#a58a5a',3.4);m.material('paint');for(const y of[-15,0,15])m.box(0,y,13.2,2.4,3,3.8,'#b8503a');}],
 fence:[140,(m,o)=>{m.material('metal');for(let i=-4;i<=4;i++){if(o.open&&i>0)continue;m.seg([0,i*6,0],[0,i*6,26],'#7c7460',1.6);}m.limb([0,-26,21],[0,o.open?2:26,21],'#6a634f',2);m.limb([0,-26,8],[0,o.open?2:26,8],'#6a634f',2);if(o.open)for(let i=1;i<5;i++)m.seg([i*5,4+i,0],[i*5,4+i,26],'#7c7460',1.6);}],
 gatepost:[140,m=>{m.material('stone');m.box(0,0,0,9,9,44,stone);m.box(0,0,44,11,11,4,'#a3a498');m.material('wood');m.limb([0,9,12],[0,34,12],wood,3);m.limb([0,9,30],[0,34,30],wood,3);}],
 dais:[210,m=>{m.material('stone');m.box(0,0,0,38,34,4,'#a08d6a');m.box(0,0,4,30,27,4,'#b39d76');m.box(0,0,8,22,20,3,'#c4ad84');}],
 crack:[150,m=>{m.material('rock');let y=-34;for(let i=0;i<8;i++,y+=8.5){const x=Math.sin(i*1.9)*7,w=2+4*Math.sin((i+.5)*Math.PI/8);m.face([[x-w,y,.4],[x+w,y,.4],[Math.sin((i+1)*1.9)*7+w*.8,y+8.5,.4],[Math.sin((i+1)*1.9)*7-w*.8,y+8.5,.4]],'#15110f');m.orb(x-w-2,y+4,0,3,4,2.4,'#6b6154');m.orb(x+w+2,y+4,0,3,4,2.2,'#7a6f60');}}],
 chasm:[300,m=>{m.material('rock');for(let i=0;i<12;i++){const y=-66+i*12,x=Math.sin(i*1.3)*7,x2=Math.sin((i+1)*1.3)*7;m.face([[x-13,y,.4],[x+13,y,.4],[x2+13,y+12,.4],[x2-13,y+12,.4]],'#0f0d0f');m.orb(x-15,y+6,0,5,7,4,'#6b6660');m.orb(x+15,y+6,0,5,7,3.6,'#7a746a');}}],
 well:[110,m=>{m.material('stone');m.loft([[0,0,0,14,14],[0,0,12,14,14],[0,0,13,11,11]],stone);m.material('cloth');m.orb(0,0,11.6,10.4,10.4,.8,'#12181a');m.material('wood');for(const y of[-15,15])m.limb([0,y,0],[0,y,34],dark,2.4);m.limb([0,-17,33],[0,17,33],wood,2.4);m.seg([0,0,33],[0,0,20],'#b5a37a',.6);m.orb(0,0,18,3,3,3.4,wood);}],
 claw:[72,m=>{m.material('bone');for(let i=0;i<3;i++)m.horn([-4+i*4,0,1],[-8+i*7,9,5],'#d8cda6',2.2);m.material('bio');m.orb(0,-3,2,6,4,3,flesh);}],
 cloak:[96,(m,o)=>{m.material('cloth');const c=o.color||'#c98a3d';m.loft([[0,0,0,14,9],[1,1,2.6,11,7],[3,-1,4.4,6,3.6]],c);m.limb([-9,4,1],[-17,9,.6],c,3);}],
 band:[56,m=>{m.material('cloth');for(let i=0;i<14;i++){const a=i*Math.PI/7,b=(i+1)*Math.PI/7;m.seg([Math.cos(a)*5,Math.sin(a)*5,1],[Math.cos(b)*5,Math.sin(b)*5,1],i%2?'#c98a3d':'#7a3f2a',1.8);}}],
 charm:[48,m=>{m.material('metal');m.orb(0,0,1.4,3,3,1.2,'#d8b050');m.material('glow');m.orb(0,0,2.6,1.1,1.1,.7,'#5fb0b8');m.material('leather');m.seg([2,0,1],[7,4,.6],'#5a4030',.6);}],
 key:[56,m=>{m.material('metal');m.seg([-5,0,1],[5,0,1],'#d0c080',1.3);m.orb(-7,0,1,2.6,2.6,1,'#d0c080');m.box(4,1.8,.4,.8,1.6,1,'#d0c080');}],
 pencil:[48,m=>{m.material('wood');m.seg([-6,0,1],[5,2,1],'#c0903a',1.1);m.seg([5,2,1],[7,2.4,1],'#2a2a2a',.7);}],
 satchel:[72,m=>{m.material('leather');m.box(0,0,0,8,4.5,9,'#7a5232');m.box(0,4.8,4,8.2,.6,5,'#8f6440');m.limb([-8,0,8],[0,-9,1],'#5f4028',1.4);m.limb([0,-9,1],[8,0,8],'#5f4028',1.4);}],
 staff:[90,m=>{m.material('wood');m.limb([-22,0,1.4],[22,4,1.4],'#7a5f3c',2.6);m.orb(24,4,2,4,4,3.4,'#8a6f48');}],
 pod:[90,m=>{m.material('chitin');m.loft([[0,0,0,8,8],[0,0,8,10,10],[0,0,18,7,7],[0,0,23,2,2]],'#d9c79a');m.material('glow');m.orb(3,4,11,4.4,4.4,5,'#e8d890');}],
 hive:[230,(m,o)=>{m.material('mold');m.orb(0,0,12,34,30,26,'#a08a5a');m.orb(-20,14,8,20,18,18,'#8f7a4e');m.orb(20,-14,8,18,18,22,'#ab9562');m.material('cloth');for(const [x,y,z] of[[28,10,12],[10,29,14],[-10,30,8],[33,-6,24]])m.orb(x,y,z,5,5,6,'#241c14');if(o.broken){m.material('rock');for(let i=0;i<9;i++)m.orb(34+(i*7)%22,20-(i*9)%30,0,5,5,3,'#8f7a4e');}}],
 hoist:[200,m=>{m.material('metal');for(const y of[-18,18]){m.limb([-20,y,0],[0,y,62],iron,3.4);m.limb([20,y,0],[0,y,62],iron,3.4);}m.limb([0,-24,62],[0,24,62],'#8a5a3a',4);for(let z=58;z>18;z-=4)m.orb(0,(z%8?1:-1),z,1.6,1.6,2.2,'#a08a60');m.material('stone');m.box(0,0,6,9,9,12,'#6a4038');}],
 beam:[190,m=>{m.material('wood');m.limb([-46,0,4],[46,4,9],'#6f5538',7);m.material('metal');for(const x of[-30,0,30])m.box(x,1+x*.04,2,1.6,4.6,9,iron);}],
 rock:[190,m=>{m.material('rock');for(let i=0;i<9;i++){const a=i*2.3,r=i*4.2;m.orb(Math.cos(a)*r,Math.sin(a)*r,4,12-i*.6,11-i*.5,14-i,i%2?'#7a7468':'#8b8577');}}],
 terminal:[110,m=>{m.material('metal');m.box(0,0,0,12,8,26,'#5f6a70');m.box(1,0,26,13,9,3,'#7d888c');m.material('glow');m.box(12.4,0,12,.5,6,9,'#6fc0d8');m.material('metal');m.seg([0,-6,29],[0,-6,46],iron,1);m.orb(0,-6,47,2,2,2,'#d0a84a');}],
 receiver:[96,(m,o)=>{m.material('metal');m.box(0,0,0,10,7,12,'#6a7478');if(!o.broken){m.seg([0,0,12],[0,0,32],iron,1.2);for(let i=0;i<3;i++)m.limb([-7+i,0,20+i*5],[7-i,0,20+i*5],iron,1);m.material('glow');m.orb(0,0,33,2,2,2,'#d06a4a');}else{m.seg([2,0,12],[12,5,18],iron,1.2);m.material('cloth');m.box(10.2,0,4,.4,4,5,'#1a1f22');}}],
 track:[72,(m,o)=>{m.material('rock');if(o.hoof){m.orb(-2.4,0,.2,2.4,4.6,.5,'#33291f');m.orb(2.8,0,.2,2.4,4.6,.5,'#33291f');}else{m.orb(0,0,.2,3.8,3.4,.5,'#33291f');for(const [x,y] of[[-3.6,-4.4],[-1.2,-6],[1.8,-6],[4.2,-4.2]])m.orb(x,y,.2,1.2,1.6,.4,'#33291f');}}],
 wheel:[190,m=>{m.material('stone');for(let i=0;i<20;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10;m.limb([0,Math.cos(a)*28,32+Math.sin(a)*28],[0,Math.cos(b)*28,32+Math.sin(b)*28],'#9aa09a',7);}for(let i=0;i<4;i++){const a=i*Math.PI/4;m.limb([0,Math.cos(a)*26,32+Math.sin(a)*26],[0,-Math.cos(a)*26,32-Math.sin(a)*26],'#858b84',4);}m.box(0,0,0,9,16,8,stone);}],
 bell:[130,m=>{m.material('wood');for(const y of[-15,15])m.limb([0,y,0],[0,y,44],dark,3.4);m.limb([0,-19,43],[0,19,43],wood,3.4);m.material('metal');m.loft([[0,0,18,10,10],[0,0,24,7.4,7.4],[0,0,34,5,5],[0,0,38,2,2]],'#b08a40');m.orb(0,0,17,2,2,2.4,'#6a5228');}],
 board:[140,m=>{m.material('wood');for(const y of[-17,17])m.limb([0,y,0],[0,y,34],dark,2.6);m.box(0,0,12,1.4,19,19,wood);m.material('cloth');for(let i=0;i<6;i++)m.box(1.8,-12+(i%3)*12,15+Math.floor(i/3)*8,.3,4.4,3,'#e0d6b8');}],
 bridge:[380,(m,o)=>{m.material('stone');for(const y of[-62,62]){m.box(0,y,0,26,14,13,stone);for(const x of[-22,22])m.box(x,y,13,3,10,9,'#a3a498');}m.material('wood');for(let i=-7;i<=7;i++){if(o.broken&&i>-3&&i<4)continue;m.box(0,i*6.6,11,20,2.9,2,i%2?'#8d7046':'#7f643e');}for(const x of[-19,19]){if(o.broken){m.limb([x,-50,20],[x,-24,16],wood,2.6);m.limb([x,50,20],[x,30,15],wood,2.6);}else m.limb([x,-52,22],[x,52,22],wood,2.6);}}],
 circle:[150,(m,o)=>{m.material(o.lit?'glow':'stone');for(let i=0;i<28;i++){const a=i*Math.PI/14,b=(i+.7)*Math.PI/14;for(const r of[30,24])m.seg([Math.cos(a)*r,Math.sin(a)*r,.6],[Math.cos(b)*r,Math.sin(b)*r,.6],o.lit?'#a8e0f0':'#7f96a0',1);}}],
 bread:[48,m=>{m.material('cloth');m.orb(0,0,3,6,4,3,'#c08a48');}],water:[48,m=>{m.material('metal');m.loft([[0,0,0,3,3],[0,0,7,3.6,3.6]],iron);}],
 seal:[48,m=>{m.material('metal');m.orb(0,0,2,4,4,1.4,'#c8a040');}],badge:[48,m=>{m.material('metal');m.orb(0,0,2,3.4,3.4,1.2,'#c8ccd0');m.box(0,0,3,1,2.6,.6,'#4a5a7a');}],
 sword:[72,m=>{m.material('metal');m.limb([-14,0,3],[12,3,3],'#c0c8cc',1.6);m.material('leather');m.limb([12,3,3],[17,3.6,3],dark,2);}],shield:[72,m=>{m.material('metal');m.orb(0,0,4,9,9,2.4,'#b07a4a');m.orb(0,0,6,2.6,2.6,1.6,'#d0b070');}],
 case:[64,m=>{m.material('leather');m.box(0,0,0,9,4,7,'#7a4f30');m.material('metal');m.box(0,4.2,4,2,.4,1.6,'#c8a040');}],fruit:[40,m=>{m.material('skin');m.orb(-2,0,2,2.6,2.2,2,'#a8623a');m.orb(2.4,1,2,2.4,2.2,2,'#c08040');}],ingot:[56,m=>{m.material('metal');for(let i=0;i<3;i++)m.box(-6+i*6,0,i===1?3:0,3,6,3,'#dcae40');}]
};
const live=new Set(['fire','smoke','fog','mist','ward','diagram','storm']);
function sprite(kind,o={}){const spec=M[kind];if(!spec||typeof document==='undefined')return null;const key=kind+JSON.stringify([o.tilt,o.color,o.empty,o.dead,o.open,o.shut,o.front,o.two,o.thin,o.small,o.broken,o.gold,o.green,o.mark,o.branch,o.hoof,o.lit,o.band]);if(cache.has(key))return cache.get(key);
 const [w,build]=spec,k=2.6,c=document.createElement('canvas');c.width=c.height=Math.round(w*k);const m=new root.FractureSpriteMesh(c.getContext('2d'),0,false,{logicalWidth:w,originX:w/2,originY:w*.66});if(!m.horn)m.horn=(a,b,color,r)=>m.limb(a,b,color,r);build(m,o);m.finish();const out={c,w};cache.set(key,out);return out;}
const SCALE=.92;
function drawSprite(ctx,kind,o,x,y,zoom,alpha=1){const s=sprite(kind,o);if(!s)return;const px=s.w*SCALE*zoom;ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=true;ctx.drawImage(s.c,x-px/2,y-px*.66,px,px);ctx.restore();}
function drawLive(ctx,p,x,y,z,t){ctx.save();ctx.translate(x,y);ctx.scale(z,z);const n=(a,b)=>Math.sin(t*a+b);
 if(p.kind==='fire'){for(let i=0;i<4;i++){ctx.fillStyle='#4c3524';ctx.save();ctx.rotate(i*.8-.9);ctx.fillRect(-11,-1.5,22,3);ctx.restore();}const g=ctx.createRadialGradient(0,-4,2,0,-4,44);g.addColorStop(0,'rgba(255,170,70,.34)');g.addColorStop(1,'rgba(255,120,30,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,44,24,0,0,7);ctx.fill();// Tongues of flame that lick, split and throw sparks.
 ctx.globalCompositeOperation='lighter';for(let i=0;i<26;i++){const k=((t*(.9+(i%5)*.11)+i*.391)%1),sp=((i*37)%19-9)/9,x0=sp*10*(1-k*.8)+n(6,i)*2.6*k,y0=2-k*(30-Math.abs(sp)*12),r=(7.4-Math.abs(sp)*2.4)*(1-k)*(.7+k*1.1)+.6,g2=ctx.createRadialGradient(x0,y0,0,x0,y0,r);const hot=k<.3?'255,214,120':k<.62?'255,140,44':'206,58,22';g2.addColorStop(0,`rgba(${hot},${.62*(1-k*.7)})`);g2.addColorStop(1,`rgba(${hot},0)`);ctx.fillStyle=g2;ctx.beginPath();ctx.ellipse(x0,y0,r*.72,r*1.3,0,0,7);ctx.fill();}
 for(let i=0;i<7;i++){const k=((t*.5+i*.143)%1);ctx.fillStyle=`rgba(255,190,90,${.9*(1-k)})`;ctx.fillRect(n(3,i*2)*8+((i*13)%11-5),-8-k*46,1.3,1.3);}ctx.globalCompositeOperation='source-over';}
 else if(p.kind==='smoke'){for(let i=0;i<9;i++){const k=((t*.12+i/9)%1);ctx.fillStyle=`rgba(${58+i*3},${54+i*3},${52+i*3},${.42*(1-k)})`;ctx.beginPath();ctx.arc(k*46+n(.6,i)*6,-k*170,9+k*30,0,7);ctx.fill();}}
 else if(p.kind==='fog'){for(let i=0;i<7;i++){const x0=(i*53)%150-75+n(.25,i)*12,y0=(i*31)%60-30,g=ctx.createRadialGradient(x0,y0,4,x0,y0,78);g.addColorStop(0,'rgba(214,222,226,.26)');g.addColorStop(1,'rgba(214,222,226,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x0,y0,78,36,0,0,7);ctx.fill();}}
 else if(p.kind==='mist'){for(let i=0;i<3;i++){const k=((t*.35+i/3)%1);ctx.strokeStyle=`rgba(178,214,110,${.55*(1-k)})`;ctx.lineWidth=2.4;ctx.setLineDash([7,5]);ctx.beginPath();ctx.ellipse(0,-6,20+k*105,(20+k*105)*.5,0,0,7);ctx.stroke();}ctx.setLineDash([]);for(let i=0;i<22;i++){const a=i*2.4+t*.3,r=18+((i*17+t*9)%80);ctx.fillStyle='rgba(206,226,140,.5)';ctx.fillRect(Math.cos(a)*r,Math.sin(a)*r*.5-10-(i%5)*4,1.8,1.8);}}
 else if(p.kind==='ward'){ctx.strokeStyle='rgba(168,196,255,.85)';ctx.lineWidth=1.6;for(const r of[40,33]){ctx.beginPath();ctx.ellipse(0,0,r,r*.5,0,0,7);ctx.stroke();}for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.25,x0=Math.cos(a)*36,y0=Math.sin(a)*18;ctx.fillStyle='rgba(200,216,255,'+(.55+.35*n(2,i))+')';ctx.fillRect(x0-1.5,y0-5,3,7);}const g=ctx.createLinearGradient(0,-46,0,6);g.addColorStop(0,'rgba(150,180,255,0)');g.addColorStop(1,'rgba(150,180,255,.17)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-40,0);ctx.lineTo(-40,-42);ctx.lineTo(40,-42);ctx.lineTo(40,0);ctx.ellipse(0,0,40,20,0,0,Math.PI);ctx.fill();}
 else if(p.kind==='diagram'){ctx.strokeStyle='rgba(180,226,240,.9)';ctx.lineWidth=1.4;const q=[[-24,-40],[4,-58],[27,-36],[8,-24]];ctx.beginPath();q.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.stroke();for(const [x0,y0] of q){ctx.fillStyle='rgba(230,248,255,.95)';ctx.beginPath();ctx.arc(x0,y0,2.6+n(3,x0)*.6,0,7);ctx.fill();}}
 else if(p.kind==='storm'){for(let i=0;i<70;i++){const x0=((i*97+t*160)%560)-280,y0=((i*61+t*620)%420)-250;ctx.strokeStyle='rgba(170,190,205,.32)';ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0-4,y0+13);ctx.stroke();}}
 ctx.restore();}
// layer 'back' is under people, 'front' over them.
// Roads are scenery only. Each campaign bakes its routes once into a pixel-art ground texture (packed dirt, deep wheel ruts, gravel, stones,
// and an edge that dithers into the grass), then lays it over the terrain with the map's own projection. Nothing here touches movement.
const roadBakes=new WeakMap(),RS=14;
function bakeRoads(list,n,grey){
 const hash=(x,y,k)=>{const v=Math.sin(x*127.1+y*311.7+k*74.7)*43758.5453;return v-Math.floor(v);};
 const vn=(x,y,k)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=hash(xi,yi,k),b=hash(xi+1,yi,k),c=hash(xi,yi+1,k),d=hash(xi+1,yi+1,k);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;};
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const r of list){x0=Math.min(x0,r[0],r[2]);y0=Math.min(y0,r[1],r[3]);x1=Math.max(x1,r[0],r[2]);y1=Math.max(y1,r[1],r[3]);}
 x0=Math.max(0,Math.floor(x0-5));y0=Math.max(0,Math.floor(y0-5));x1=Math.min(n,Math.ceil(x1+5));y1=Math.min(n,Math.ceil(y1+5));
 const W=(x1-x0)*RS,H=(y1-y0)*RS,cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),im=cx.createImageData(W,H),px=im.data;
 const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
 const dirt=(grey?['#77756a','#6a685e','#85836f','#5d5b52']:['#8b7552','#7b6644','#9a8460','#6c593c']).map(hex),rutC=hex(grey?'#4c4a42':'#52412b'),ridge=hex(grey?'#8e8c7c':'#a08a62'),grit=[hex('#b8ad90'),hex('#d0c7ac'),hex('#4a4136')],grass=[hex('#3f5a2a'),hex('#52713a'),hex('#2f4a22'),hex('#6a8a45')],dark=hex(grey?'#55544a':'#5f4e34');
 const put=(i,c,sh=1,a=255)=>{px[i]=Math.min(255,c[0]*sh);px[i+1]=Math.min(255,c[1]*sh);px[i+2]=Math.min(255,c[2]*sh);px[i+3]=a;};
 list.forEach((r,ri)=>{const [ax,ay,bx,by]=r,len=Math.hypot(bx-ax,by-ay);if(len<1)return;const ux=(bx-ax)/len,uy=(by-ay)/len,nx=-uy,ny=ux,hw=1.2;
  const calm=Math.min(1,len/22),wob=f=>(Math.sin(f*Math.PI*3+ri*1.7)*.75*Math.sin(f*Math.PI)+(vn(f*len*.35,ri,3)-.5)*.5*Math.sin(f*Math.PI))*calm;
  const bxmin=Math.max(x0,Math.floor(Math.min(ax,bx)-3)),bxmax=Math.min(x1,Math.ceil(Math.max(ax,bx)+3)),bymin=Math.max(y0,Math.floor(Math.min(ay,by)-3)),bymax=Math.min(y1,Math.ceil(Math.max(ay,by)+3));
  for(let py=Math.floor(bymin*RS);py<bymax*RS;py++)for(let qx=Math.floor(bxmin*RS);qx<bxmax*RS;qx++){
   const tx=(qx+.5)/RS,ty=(py+.5)/RS,rx=tx-ax,ry=ty-ay,along=rx*ux+ry*uy,f=along/len;if(f<-.02||f>1.02)continue;
   const lat=rx*nx+ry*ny-wob(Math.max(0,Math.min(1,f))),end=Math.min(1,Math.min(f+.02,1.02-f)*len/3.2),half=hw*(.86+.14*Math.max(0,end));
   const edge=(vn(tx*3.1,ty*3.1,5)-.5)*.55+(hash(qx,py,9)-.5)*.16,d=Math.abs(lat)/half-edge*.4;if(d>1.32)continue;
   const o=((py-y0*RS)*W+(qx-x0*RS))*4,gx=Math.floor(qx/2),gy=Math.floor(py/2);
   if(d<.86){
    const mott=vn(tx*2.2,ty*2.2,1)*.6+vn(tx*7,ty*7,2)*.4,ci=Math.min(3,Math.floor(mott*4+(hash(gx,gy,4)-.5)*1.4+.5)),c=dirt[Math.max(0,ci)];let sh=.94+hash(qx,py,6)*.12;
    const rl=Math.abs(Math.abs(lat)/half-.42);
    if(rl<.1+vn(along*1.3,ri,7)*.06){put(o,rutC,1-(.1-rl)*1.4+(hash(qx,py,8)-.5)*.1);continue;}
    if(rl<.19&&lat*0+hash(gx,gy,11)>.35){put(o,ridge,.96+hash(qx,py,12)*.1);continue;}
    if(Math.abs(lat)/half<.2&&hash(gx,gy,13)>.55){put(o,dirt[3],1.05);continue;}
    const e=hash(gx,gy,14);if(e>.965){put(o,grit[1],.95);continue;}if(e>.925){put(o,grit[0],.9);continue;}if(e<.03){put(o,grit[2],1);continue;}
    if(lat>half*.72)sh*=.82;if(lat<-half*.72)sh*=1.06;put(o,c,sh);
   }else{
    const t=(d-.86)/.46,k=hash(qx,py,15);
    if(k<1-t*.95){const g=hash(gx,gy,16);if(g>.72)put(o,grass[Math.floor(hash(qx,py,17)*4)],1);else if(g>.25)put(o,dark,.9+hash(qx,py,18)*.18);else put(o,dirt[1],.85);}
    else if(k>.985)put(o,grass[3],1);
   }
  }
  // Stones and tufts that spill past the edge.
  for(let i=0;i<len*4;i++){const f=hash(i,ri,21),side=hash(i,ri,22)>.5?1:-1,off=hw*(1.0+hash(i,ri,23)*.5),cxm=ax+bx*0-ax+(bx-ax)*f+nx*(side*off+wob(f)),cym=ay+(by-ay)*f+ny*(side*off+wob(f)),sx=Math.floor((cxm-x0)*RS),sy=Math.floor((cym-y0)*RS);
   if(sx<2||sy<2||sx>=W-3||sy>=H-3)continue;const stone=hash(i,ri,24)>.45,col=stone?(hash(i,ri,25)>.5?grit[0]:[116,110,98]):grass[Math.floor(hash(i,ri,26)*4)],w=stone?2+Math.floor(hash(i,ri,27)*3):1,h=stone?2:3+Math.floor(hash(i,ri,28)*2);
   for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const o=((sy-(stone?0:yy))*W+sx+xx)*4;put(o,col,stone?(yy?.78:1.05):1);}}
 });
 cx.putImageData(im,0,0);return{cv,x0,y0};
}
function roads(ctx,g,point,zoom){const list=g.campaign.roads;if(!list?.length)return;let bake=roadBakes.get(list);if(!bake){bake=bakeRoads(list,g.n,(g.campaign.number||0)>=30);roadBakes.set(list,bake);}
 const o=point(0,0),a=point(1,0),b=point(0,1);ctx.save();ctx.imageSmoothingEnabled=true;ctx.transform(a.x-o.x,a.y-o.y,b.x-o.x,b.y-o.y,o.x,o.y);ctx.translate(bake.x0,bake.y0);ctx.scale(1/RS,1/RS);ctx.drawImage(bake.cv,0,0);ctx.restore();}
function draw(ctx,g,point,zoom,layer){const c=g.campaign;if(!c)return;if(layer==='back')roads(ctx,g,point,zoom);const list=c.props.filter(p=>(!!p.front||['mist','fog','ward','diagram','storm','smoke'].includes(p.kind)&&p.kind!=='ward')===(layer==='front')).sort((a,b)=>a.x+a.y-b.x-b.y);
 for(const p of list){const i=Math.floor(p.y)*g.n+Math.floor(p.x);if(!c.scene&&!g.players[0].explored[i])continue;const q=point(p.x,p.y);if(q.x<-320||q.x>innerWidth+320||q.y<-320||q.y>innerHeight+320)continue;if(live.has(p.kind))drawLive(ctx,p,q.x,q.y,zoom,g.time);else{if(p.kind==='cage'&&p.front&&layer==='front')drawSprite(ctx,'cage',p,q.x,q.y,zoom);else drawSprite(ctx,p.kind,p,q.x,q.y,zoom,p.fade?.45:1);}
  if(p.kind==='cage'&&p.front&&layer==='front')continue;}
 if(layer==='back')for(const p of c.props)if(p.kind==='cage'&&p.front){const q=point(p.x,p.y);drawSprite(ctx,'cage',{...p,front:undefined},q.x,q.y,zoom);}}
const api={draw,drawSprite,sprite,models:M,clear:()=>cache.clear(),kinds:[...Object.keys(M),...live]};root.FractureCampaignProps=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
