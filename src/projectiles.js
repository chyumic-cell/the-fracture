'use strict';
(function(root){
const categories={bomb:{speed:6,arc:0,color:'#a3aa91'},bullet:{speed:34,arc:0,color:'#ecd29a'},shell:{speed:15,arc:13,color:'#c1b79b'},rocket:{speed:19,arc:2,color:'#c1c7b4'},arrow:{speed:13,arc:9,color:'#c9b98c'},bolt:{speed:19,arc:3,color:'#b5bcaa'},javelin:{speed:12,arc:14,color:'#c2bca2'},rock:{speed:10,arc:24,color:'#aaa58c'},potion:{speed:11,arc:24,color:'#b898ce'},firepot:{speed:10,arc:25,color:'#c5985e'},acid:{speed:14,arc:7,color:'#a3bd6e'},spore:{speed:12,arc:8,color:'#a8ba91'},spine:{speed:20,arc:3,color:'#b8c08b'},spell:{speed:15,arc:4,color:'#acb9d9'},pulse:{speed:26,arc:0,color:'#9fd5d2'},flame:{speed:17,arc:0,color:'#e2aa63'},melee:{speed:0,arc:0,color:'#d0c0a0'}};
function profile(d,f){let kind='bullet',flavor='';const n=d.name||'';
if(d.bomber)kind='bomb';
else if(d.kind==='defense'||d.kind==='hq'){kind=({industrial:'bullet',machine:'pulse',insect:'acid',fungal:'spine',dragon:'flame',demon:'flame',ape:'rock',elder:'arrow',myth:'spell',wizard:'spell',night:'spell',reptile:'spine'})[f.style];}
else if(d.range<1.2)kind='melee';
else if(['Skink Scout','Kobold Scout','Imp Skirmisher','Harpy Raider','Centaur Scout'].includes(n))kind='javelin';
else if(['Harpy Scout','Warrior Lancer','Prowler'].includes(n))kind='spine';
else if(['Winged Hunter','Hydra','Spitter'].includes(n))kind='acid';
else if(n==='Gargoyle')kind='rock';
else if(n==='Goblin Sapper')kind='firepot';
else if(n==='Vampire Operative')kind='bolt';
else if(['Runner','Goblin Scout','Imp Scout','Troll Siege Breaker','Great Stone Thrower'].includes(n))kind='rock';
else if(['Dragon Sage','Blood Mage','Runic Siege Engine','Tormentor','Archdemon','Greater Demon'].includes(n))kind='spell';
else if(n==='Revenant Soldier')kind='rocket';
else if(n==='Siege Walker')kind='shell';
else if(n==='Armored Drake')kind='flame';
else if(/Crossbow/.test(n))kind='bolt';else if(/Archer/.test(n))kind='arrow';
else if(/Spear|Javelin|Lancer/.test(n))kind='javelin';
else if(/Sling|Catapult|Stone Thrower|Siege Breaker/.test(n))kind='rock';
else if(/Firepot/.test(n))kind='firepot';else if(n==='Hexer')kind='potion';
else if(/Acid|Bombardier|Siege Termite/.test(n))kind='acid';
else if(/Spore|Spitter/.test(n)||f.id==='symbiotes'&&/Brute|Beast|Colossus/.test(n))kind='spore';
else if(f.id==='insects'||/Listener/.test(n))kind='spine';
else if(/Venom/.test(n)){kind=d.range>2?'bullet':'spine';flavor='venom';}
else if(/Rocket|Fighter Aircraft|Gunship/.test(n))kind='rocket';
else if(/Tank|Self-Propelled|Artillery|Nightbreaker/.test(n)&&f.id!=='wizards')kind='shell';
else if(/Flame|Dragon|Wyvern|Siege Fiend|Archdemon|Greater Demon/.test(n)&&n!=='Dragon Sage')kind='flame';
else if(f.id==='machines')kind='pulse';
else if(f.id==='wizards'||/Spellweaver|Seer|Subjugator|Gorgon|Wraith|Ghost|Ancient Vampire|Neural Binder/.test(n))kind='spell';
else if(f.id==='infernal')kind='flame';
else if(f.id==='myth')kind='rock';
if(d.naval&&d.damage>0)kind=({humans:d.navalRole==='scout'?'bullet':d.navalRole==='escort'?'rocket':'shell',reptilians:d.navalRole==='escort'?'bullet':'shell',machines:'pulse',primates:d.navalRole==='escort'?'javelin':'rock',insects:d.navalRole==='escort'?'spine':'acid',wizards:'spell',elders:d.navalRole==='scout'?'arrow':'spell',myth:d.navalRole==='escort'?'arrow':'rock',dragons:'firepot',night:d.navalRole==='escort'?'rocket':'shell',infernal:'firepot',symbiotes:d.navalRole==='escort'?'spine':'spore'})[f.id];
if(d.projectileKind&&categories[d.projectileKind])kind=d.projectileKind;
if(kind==='spell')flavor=({night:'blood',wizard:'arcane',elder:'rune',myth:'oracle',fungal:'neural'})[f.style]||'arcane';
let color=categories[kind].color;if(kind==='spell')color=({blood:'#b97e9a',arcane:'#b6a6d1',rune:'#a2c9ae',oracle:'#d4c490',neural:'#afcda2'})[flavor];
let muzzle={x:27,y:6,z:27};if(d.id==='primates_condor_rider')muzzle={x:20,y:5,z:43};if(/Tank|Fighting Vehicle|Nightbreaker/.test(n))muzzle={x:28,y:0,z:18};if(/Self-Propelled/.test(n))muzzle={x:34,y:0,z:18};if(/Dwarven Artillery/.test(n))muzzle={x:28,y:0,z:20};if(/Catapult|Runic Siege/.test(n))muzzle={x:18,y:0,z:37};if(/Dragon|Wyvern/.test(n)&&n!=='Dragon Sage')muzzle={x:n==='Ancient Dragon'?39:n==='Mature Dragon'?37:32,y:0,z:n==='Dragon Whelp'?23:30};if(f.id==='insects'||f.id==='symbiotes')muzzle={x:19,y:0,z:20};if(f.id==='machines')muzzle={x:26,y:0,z:['tank','giant'].includes(d.role)?30:22};if(/Staff|Spell|Wizard|Hexer|Seer|Sage|Healer|Transfigurer/.test(n))muzzle={x:13,y:6,z:45};if(n==='Hexer')muzzle={x:16,y:6,z:30};
if(/Cyclops|Great Stone|Troll Siege/.test(n))muzzle={x:20,y:11,z:40};
if(/Harpy/.test(n))muzzle={x:21,y:6,z:28};
if(/Fighter Aircraft|Gunship/.test(n))muzzle={x:18,y:15,z:9};
if(kind==='arrow')muzzle={x:27,y:4,z:n==='Centaur Archer'?36:23};
if(n==='Hydra')muzzle={x:27,y:0,z:42};
if(n==='Winged Hunter')muzzle={x:26,y:0,z:32};
if(n==='Siege Walker')muzzle={x:35,y:0,z:30};
if(n==='Bombardier Caste')muzzle={x:4,y:4,z:38};
if(n==='Siege Termite')muzzle={x:18,y:0,z:26};
if(n==='Warrior Lancer')muzzle={x:27,y:0,z:34};
if(n==='Vampire Operative')muzzle={x:23,y:6,z:27};
if(d.naval)muzzle={x:d.navalRole==='siege'?43:32,y:0,z:d.navalRole==='escort'?27:d.navalRole==='siege'?25:19};
if(d.bomber){muzzle={x:0,y:0,z:9};color=({insects:'#a5ac67',symbiotes:'#94ac7e',wizards:'#b1a1ce',infernal:'#b58160',dragons:'#ae895f'})[f.id]||'#a3aa91';}
return{kind,flavor,color,...categories[kind],color,muzzle,small:kind==='rock'&&/Sling|Runner|Scout/.test(n)};}
// Projectiles, drawn larger and with real detail: lit shading, highlights, fletching, glowing cores and trails.
// The heading is +x; the frame is already scaled by zoom.
function draw(ctx,s,t,spin=0){const {poly,ellipse}=root.FractureArt,k=s.kind,c=s.color;ctx.lineCap='round';ctx.lineJoin='round';
const line=(x,y,xx,yy,col,w=1)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();};
const glow=(x,y,r,col,a=.5)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha*=a;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.globalAlpha/=a;};
const flick=Math.sin(spin*7)*.5+.5;
if(k==='bomb'){poly(ctx,[[-9,-4],[-5,-2.2],[-3,-3.6],[4,-3.4],[9,0],[4,3.4],[-3,3.6],[-5,2.2],[-9,4],[-7.5,0]],c,'#1f2a24');line(-2,-2.6,5,-2.2,'#e6e4c8',1);line(3,-3,3,3,'#5d5532',1.8);poly(ctx,[[-9,-4],[-12,-6],[-8,-1]],'#5d6658');poly(ctx,[[-9,4],[-12,6],[-8,1]],'#4d564a');}
else if(k==='bullet'){glow(0,0,7,'rgba(255,210,120,1)',.55);line(-14,0,2,0,'rgba(255,190,90,.45)',3.2);line(-8,0,3,0,'#ffe2a0',1.8);line(-2,0,4,0,'#fffbe8',1.4);}
else if(k==='shell'){for(let j=0;j<3;j++)ellipse(ctx,-11-j*5,Math.sin(spin+j)*1.2,2.4+j*.9,2+j*.7,'rgba(190,180,150,'+(.45-j*.12)+')');poly(ctx,[[-6,-2.6],[3,-2.6],[8,0],[3,2.6],[-6,2.6]],'#b99a52','#3b2f17');poly(ctx,[[-6,-2.6],[3,-2.6],[5,-1],[-6,-1]],'#e9cf8a');line(-3.5,-2.6,-3.5,2.6,'#8a4f22',1.6);}
else if(k==='rocket'){for(let j=0;j<5;j++)ellipse(ctx,-13-j*5,Math.sin(spin*2+j)*1.8,2.4+j*.9,2+j*.6,'rgba(200,200,190,'+(.5-j*.09)+')');glow(-9,0,8,'rgba(255,170,70,1)',.7);poly(ctx,[[-7,-1.6],[-15-4*flick,0],[-7,1.6]],'#ffd27a');poly(ctx,[[-7,-2.2],[4,-2.2],[9,0],[4,2.2],[-7,2.2]],'#d7dccb','#384740');poly(ctx,[[-7,-2.2],[4,-2.2],[6,-1],[-7,-1]],'#f3f6e8');poly(ctx,[[-5,-2],[-9,-5.5],[-2,-2]],'#8b9b8f');poly(ctx,[[-5,2],[-9,5.5],[-2,2]],'#6f7d72');line(4,-2.2,4,2.2,'#b84a3a',1.2);}
else if(k==='arrow'||k==='bolt'){const L=k==='arrow'?16:11,w=k==='arrow'?1.4:2;line(-L*.6,0,L*.45,0,'#6d4a26',w+.6);line(-L*.6,-.3,L*.45,-.3,'#b98b52',w*.6);poly(ctx,[[L*.62,0],[L*.3,-2.6],[L*.36,0],[L*.3,2.6]],'#c8ccd0','#40464c');line(L*.38,-1.2,L*.58,-.2,'#f2f4f6',.7);
 const fl=k==='arrow'?['#e2d6b4','#b84a3a']:['#9fb3ad','#6c7f7a'];for(const side of [-1,1])poly(ctx,[[-L*.6,0],[-L*.35,side*.4],[-L*.46,side*3.2],[-L*.7,side*3]],side<0?fl[0]:fl[1],'#2c2418');}
else if(k==='javelin'){line(-14,0,10,0,'#5e4022',2.2);line(-14,-.4,10,-.4,'#b48a55',1);poly(ctx,[[16,0],[10,-2.8],[8,0],[10,2.8]],'#c7ccd2','#3a4046');line(10,-1.4,15,-.2,'#f4f6f8',.8);line(-12,-1.6,-12,1.6,'#8a2f22',1.6);}
else if(k==='spine'){const g=ctx.createLinearGradient(-9,0,9,0);g.addColorStop(0,'#5a5a2a');g.addColorStop(1,'#efeec0');ctx.fillStyle=g;ctx.strokeStyle='#2b2a12';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(10,0);ctx.quadraticCurveTo(0,-3.4,-9,-1.6);ctx.lineTo(-7,0);ctx.lineTo(-9,1.6);ctx.quadraticCurveTo(0,3.4,10,0);ctx.fill();ctx.stroke();for(const x of [-3,1,5])line(x,-1.8,x-2,-3.6,'#c9c78f',.8);}
else if(k==='rock'){ctx.rotate(spin);const r=s.small?3.4:7.5;poly(ctx,[[-r,-r*.4],[-r*.3,-r],[r*.7,-r*.8],[r,r*.3],[r*.3,r],[-r*.8,r*.5]],'#8d9282','#3c463e');poly(ctx,[[-r*.3,-r],[r*.7,-r*.8],[r*.2,-r*.05],[-r,-r*.4]],'#c3c4ad');poly(ctx,[[r*.2,-r*.05],[r,r*.3],[r*.3,r]],'#6b7064');line(-r*.2,-r*.3,r*.3,r*.4,'#4c5248',.8);}
else if(k==='potion'||k==='firepot'){ctx.rotate(spin*2);const pot=k==='firepot';ellipse(ctx,0,1,4.6,5.2,pot?'#7d5a38':'#8a7fa6');const g=ctx.createRadialGradient(-1.6,-.4,0,0,1,5);g.addColorStop(0,pot?'#f2c27a':'#f0e8ff');g.addColorStop(.5,pot?'#c27a3c':c);g.addColorStop(1,pot?'#5a3a1e':'#4a3e66');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,1,4.1,4.7,0,0,Math.PI*2);ctx.fill();ellipse(ctx,-1.5,-.8,1.2,1.6,'rgba(255,255,255,.7)');ctx.fillStyle=pot?'#5a4430':'#cfc5b0';ctx.fillRect(-1.4,-5.8,2.8,3.2);
 if(pot){glow(0,-8,7,'rgba(255,170,60,1)',.8);poly(ctx,[[-1.6,-5.6],[-2.6,-9-2*flick],[0,-7.6],[2.2,-10-2*flick],[1.6,-5.6]],'#ffd27a');}}
else if(k==='acid'){for(let j=0;j<4;j++)ellipse(ctx,-7-j*3.6,Math.sin(spin+j)*2,2.2-j*.4,1.8-j*.3,'rgba(170,210,90,'+(.85-j*.18)+')');glow(0,0,8,'rgba(190,240,90,1)',.4);poly(ctx,[[6,0],[-2,-3.8],[-6.5,0],[-2,3.8]],'#7fa13e','#2e3e14');ellipse(ctx,0,-.8,3.6,2.2,'#c9e47a');ellipse(ctx,-.8,-1.6,1.4,.8,'#f6ffd8');}
else if(k==='spore'){glow(0,0,9,'rgba(200,230,160,1)',.35);for(let j=0;j<8;j++){const a=j*.785+spin;line(Math.cos(a)*3.6,Math.sin(a)*3,Math.cos(a)*6.6,Math.sin(a)*5.4,'#a7bb8d',1.1);ellipse(ctx,Math.cos(a)*6.8,Math.sin(a)*5.6,.8,.8,'#e2ecc8');}ellipse(ctx,0,0,4.6,3.8,c);ellipse(ctx,-1.2,-1.2,1.9,1.3,'#eef3d4');}
else if(k==='flame'){glow(0,0,12,'rgba(255,140,40,1)',.65);const w=1+.15*flick;poly(ctx,[[8,0],[1,-4.5*w],[-6,-2],[-14,-5*w],[-8,0],[-14,5*w],[-4,3],[1,4.5*w]],'#c2461e');poly(ctx,[[7,0],[0,-3],[-5,-1],[-9,-2.4],[-6,0],[-9,2.4],[-2,2],[0,3]],'#f08a2e');poly(ctx,[[6,0],[0,-1.8],[-3,0],[0,1.8]],'#ffd77a');ellipse(ctx,2.5,0,2.2,1.2,'#fffbe0');}
else if(k==='pulse'){glow(0,0,10,'rgba(120,230,255,1)',.6);line(-14,0,0,0,'rgba(120,220,255,.45)',4);line(-8,0,4,0,'#9ff0ff',2.6);line(-3,0,5,0,'#ffffff',1.6);ctx.strokeStyle='rgba(180,245,255,.7)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(-4,0,2,4,0,0,Math.PI*2);ctx.stroke();}
else{// spells: an orb of the school's colour, a swirling ring and trailing motes
 glow(0,0,12,c,.75);for(let j=0;j<4;j++)ellipse(ctx,-6-j*4,Math.sin(spin*2+j)*2.4,1.6-j*.3,1.6-j*.3,c);ellipse(ctx,0,0,4.6,4.6,c);ellipse(ctx,-1,-1.2,2,1.6,'#ffffff');ctx.strokeStyle=c;ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(0,0,8,4,spin,0,Math.PI*1.5);ctx.stroke();ctx.strokeStyle='#ffffffa0';ctx.lineWidth=.7;ctx.beginPath();ctx.ellipse(0,0,8,4,spin+Math.PI,0,Math.PI*.8);ctx.stroke();}
}
function impact(ctx,e){const {ellipse,poly}=root.FractureArt,progress=1-e.time/e.max,k=e.projectileKind,color=e.color||'#c2b69b',r=3+progress*13;
 if(['acid','spore','potion'].includes(k)){ellipse(ctx,0,1,r,r*.35,color+'70');for(let j=0;j<6;j++){const a=j*Math.PI/3;ellipse(ctx,Math.cos(a)*r,Math.sin(a)*r*.4-progress*2,1.5,1.8,color);}}
 else if(['bomb','shell','rocket','firepot','flame'].includes(k)){ellipse(ctx,0,-4,r,r*.65,'#a4704f70');ellipse(ctx,0,-5,r*.55,r*.5,'#e0b975');for(let j=0;j<5;j++)poly(ctx,[[0,-3],[Math.cos(j*1.256)*r,-3+Math.sin(j*1.256)*r],[Math.cos(j*1.256+.3)*r*.6,-3+Math.sin(j*1.256+.3)*r*.6]],'#e7cc91');}
 else if(k==='spell'||k==='pulse'){ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(0,-7,r,r*.7,0,0,Math.PI*2);ctx.stroke();for(let j=0;j<4;j++)ellipse(ctx,Math.cos(j*1.57)*r,-7+Math.sin(j*1.57)*r*.7,1,2,color);}
 else{for(let j=0;j<4;j++)ellipse(ctx,(j-1.5)*r*.35,-j%2*r*.4,1.2,1.2,k==='rock'?'#a8a48e':'#cfbd91');}
}
root.FractureProjectiles={categories,profile,draw,impact};if(typeof module!=='undefined')module.exports=root.FractureProjectiles;
})(globalThis);
