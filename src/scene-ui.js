'use strict';
/* Draws what the scene director decides: camera, interface leaving and returning, captions, decisions, sounds.
   It never changes the story state except by asking the director to skip or the engine to record a decision. */
(()=>{
const $=id=>document.getElementById(id),KEY='the-fracture-scene-settings-v1';let settings={captions:true,large:false,sounds:true,motion:'system'};try{Object.assign(settings,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(_){}
const box=document.createElement('section');box.id='scene';box.hidden=true;box.setAttribute('aria-label','Scene');
box.innerHTML='<p id="sceneLoc"></p><p id="sceneDay"></p><div id="sceneText"><p id="sceneCap" role="status"></p><p id="sceneLine" aria-live="polite"><b></b><span></span></p></div><div id="sceneChoice" role="group" hidden><h2></h2><p></p><div></div></div><div id="sceneControls"><button id="scenePause">Pause</button><button id="sceneSkip">Skip scene</button></div><div id="scenePaused" hidden><h2>Scene paused</h2><button id="sceneResume" class="primary">Resume</button><button id="sceneSkip2">Skip scene</button><label><input type="checkbox" id="sceneCaptions"> Captions</label><label><input type="checkbox" id="sceneLarge"> Larger text</label><button id="sceneMenu">Campaign menu</button></div>';
document.body.appendChild(box);
const bark=document.createElement('div');bark.id='bark';bark.hidden=true;bark.innerHTML='<b></b><span></span>';document.body.appendChild(bark);
const api=()=>window.fracture,cast=id=>FractureCast.get(id),reduced=()=>settings.motion==='reduced'||settings.motion==='system'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
let shown=null,home=null,view=null,sfxAt='',barkUntil=0,choiceShown=null,quietAt=0,keep=[],aim=null;
function persist(){try{localStorage.setItem(KEY,JSON.stringify(settings));}catch(_){} }
function set(value){Object.assign(settings,value);persist();apply();}
function apply(){box.classList.toggle('large',settings.large);bark.classList.toggle('large',settings.large);document.body.classList.toggle('still',reduced());}
const ease=k=>k<0?0:k>1?1:k*k*(3-2*k);
// Sounds ------------------------------------------------------------------------------------------
function sound(name){if(!settings.sounds)return;const A=window.FractureAudio,ctx=A?.context;if(!ctx||ctx.state!=='running'||name==='silence')return;const vol=A.settings.master*A.settings.effects;if(vol<=0)return;const out=ctx.createGain();out.gain.value=vol;out.connect(ctx.destination);const t=ctx.currentTime;
 const tone=(f,at,d,v,type='sine',to=f)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+at+d);g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(v,t+at+.03);g.gain.exponentialRampToValueAtTime(.0001,t+at+d);o.connect(g);g.connect(out);o.start(t+at);o.stop(t+at+d+.05);};
 const hiss=(at,d,v,f)=>{const n=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate),a=n.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/a.length);const s=ctx.createBufferSource(),q=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=n;q.type='lowpass';q.frequency.value=f;g.gain.value=v;s.connect(q);q.connect(g);g.connect(out);s.start(t+at);};
 switch(name){
 // Tok's three calls. They sound the same from the first mission to the last.
 case'danger':tone(1900,0,.13,.2,'sine',1750);tone(1450,.2,.2,.2,'sine',1300);break;
 case'query':tone(1150,0,.42,.18,'sine',2100);break;
 case'clear':tone(2050,0,.5,.18,'sine',1050);break;
 case'report':for(let i=0;i<3;i++)tone(1500+i*120,i*.17,.11,.15);break;
 case'birds':for(let i=0;i<9;i++)tone(2200+(i*337)%1100,i*.27+(i%3)*.05,.12,.07,'sine',2600+(i*211)%900);break;
 case'howl':tone(260,0,1.7,.16,'triangle',470);tone(255,.7,1.5,.09,'sawtooth',210);break;
 case'roar':hiss(0,1.3,.4,420);tone(105,0,1.2,.22,'sawtooth',52);break;
 case'horn':tone(174,0,1.4,.16,'sawtooth',178);tone(261,.05,1.3,.08,'sawtooth',262);break;
 case'bells':for(let i=0;i<4;i++){tone(523,i*.62,1.5,.13);tone(1318,i*.62,.9,.04);tone(784,i*.62+.3,1.3,.08);}break;
 case'chime':tone(1318,0,1,.12);tone(1760,.14,1,.1);tone(2093,.28,1.1,.08);break;
 case'rumble':hiss(0,1.9,.7,130);tone(48,0,1.6,.25,'sine',33);break;
 case'river':hiss(0,1.7,.25,900);break;case'fire':hiss(0,1.4,.35,1500);break;
 case'pulse':tone(70,0,.24,.34,'sine',46);tone(64,.3,.24,.22,'sine',44);break;
 case'scent':hiss(0,.7,.1,2600);tone(620,.05,.3,.04,'triangle',760);break;
 case'song':[196,220,262,220,196,175,196].forEach((f,i)=>tone(f,i*.52,.7,.1,'triangle'));break;
 case'shot':hiss(0,.16,1,5200);tone(150,0,.09,.4,'sawtooth',40);break;}
 setTimeout(()=>out.disconnect(),6000);}
// People ------------------------------------------------------------------------------------------
const tinted=new WeakMap();
function dye(src,color,id){if(!color)return src;let m=tinted.get(src);const k=id+color+(src.ownerPaint?.color||'');if(m?.k===k)return m.c;const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const x=c.getContext('2d');x.drawImage(src,0,0);x.globalCompositeOperation='source-atop';x.globalAlpha=.2;x.fillStyle=color;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='soft-light';x.globalAlpha=.5;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='destination-in';x.globalAlpha=1;x.drawImage(src,0,0);tinted.set(src,{k,c});return c;}
function drawActor(ctx,e,d,f,visual,team,vs,alt,art){const who=cast(e.campaignActor)||{},pose=e.campaignPose,scale=(who.scale||1)*vs*(who.ground?.86:1);let action=visual.action,frame=visual.frame;
 if(pose==='lie'){action='dead';frame=0;}else if(pose==='fire'){action='attack';frame=2;}else if(pose==='work'){action=d.worker?'build':'heal';frame=Math.floor((api().game.time*4+e.id)%4);if(!d.worker&&d.role!=='support')action='ready';}else if(pose==='point')action='ready';else if(pose&&action!=='walk')action='idle';
 let im=art.unit(d,f,e.face,action,frame,0);if(!im||im.width<4)im=art.unit(d,f,e.face,'idle',0,0);im=FractureArt.paintOwner(im,team);im=dye(im,who.tint,e.campaignActor+action+frame+e.face.toFixed(2));
 const w=89.6*scale;ctx.save();const t=api().game.time;if(pose==='kneel')ctx.transform(1,0,0,.78,0,0);if(pose==='sit')ctx.transform(1,0,0,.7,0,0);if(pose==='recoil')ctx.translate(-Math.cos(e.face)*3,0);if(pose==='work'&&action==='ready')ctx.translate(0,Math.abs(Math.sin(t*4))*-1.6);if(pose==='open')ctx.translate(0,Math.sin(t*2)*.6);
 const lift=who.ground?0:alt;ctx.drawImage(im,-w/2,-69.6*scale-lift,w,w);
 if(who.ridge){// The broad green ridge that everyone who has seen it remembers.
  const a=(e.face||0)+Math.PI/4,dx=Math.cos(a),dy=Math.sin(a)*.5;for(let i=-3;i<=3;i++){const x=-dx*i*3.4*scale-dx*2,y=(-dy*i*3.4-30+Math.abs(i)*1.1)*scale,h=(8.5-Math.abs(i)*1.3)*scale;ctx.fillStyle=i%2?'#5f9a45':'#7ab957';ctx.beginPath();ctx.moveTo(x-3*scale,y+2);ctx.lineTo(x+dx*2,y-h);ctx.lineTo(x+3*scale,y+2);ctx.closePath();ctx.fill();ctx.strokeStyle='#2f4a26';ctx.lineWidth=.6;ctx.stroke();}}
 if(pose==='point'){ctx.strokeStyle='#f0e4bc';ctx.lineWidth=1.6;const a=(e.face||0)+Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*7,-26*scale);ctx.lineTo(Math.cos(a)*17,-28*scale+Math.sin(a)*5);ctx.stroke();}
 ctx.restore();}
function overlay(ctx,point,g,zoom){const c=g.campaign;if(!c)return;FractureCampaignProps.draw(ctx,g,point,zoom,'front');const sc=c.scene;
 for(const e of g.entities)if(e.campaignDown!==undefined){const p=point(e.x,e.y),k=Math.min(1,(e.campaignLift||0)/6),left=1-Math.min(1,(FractureCampaign.clock(g)-e.campaignDown)/50);ctx.save();ctx.strokeStyle='#1a1512';ctx.lineWidth=5;ctx.beginPath();ctx.arc(p.x,p.y-30*zoom,10,0,7);ctx.stroke();ctx.strokeStyle=k?'#9fd08a':'#d98a5a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y-30*zoom,10,-Math.PI/2,-Math.PI/2+Math.PI*2*(k||left));ctx.stroke();ctx.restore();}
 if(!sc){for(const e of g.entities)if(e.campaignHero&&e.campaignDown===undefined){const p=point(e.x,e.y);if(p.x<0||p.x>innerWidth||p.y<50||p.y>innerHeight)continue;ctx.save();ctx.font='600 10px "Segoe UI",sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#0c1014cc';const n=(e.campaignName||'').split(' ')[0],y=p.y+15*zoom;ctx.strokeText(n,p.x,y);ctx.fillStyle='#e9ddb4';ctx.fillText(n,p.x,y);ctx.restore();}return;}
 if(sc.item){const k=Math.min(1,(sc.t-sc.item.at)/.8);if(k<1){const a=point(sc.item.from.x,sc.item.from.y),b=point(sc.item.to.x,sc.item.to.y);FractureCampaignProps.drawSprite(ctx,sc.item.kind,{},a.x+(b.x-a.x)*ease(k),a.y+(b.y-a.y)*ease(k)-(24+Math.sin(k*Math.PI)*12)*zoom,zoom);}}
 if(sc.flash&&sc.t-sc.flash.at<.16&&sc.flash.x){const p=point(sc.flash.x,sc.flash.y);ctx.save();ctx.fillStyle='#ffe9a8';ctx.beginPath();ctx.arc(p.x,p.y-30*zoom,5*zoom,0,7);ctx.fill();ctx.restore();}
 const e=sc.line&&g.entities.find(e=>e.campaignActor===sc.line.who);if(e){const p=point(e.x,e.y),who=cast(e.campaignActor),y=p.y-(48*(who.scale||1)+6+Math.sin(g.time*4)*1.5)*zoom;ctx.save();ctx.fillStyle='#f2dda0';ctx.strokeStyle='#14181c';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(p.x-6,y-7);ctx.lineTo(p.x+6,y-7);ctx.lineTo(p.x,y);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();}}
// Frame -------------------------------------------------------------------------------------------
function enter(g){home={view:api().view,selection:[...api().selection]};view={...home.view};shown=g.campaign.scene.id;box.hidden=false;document.body.classList.remove('leaving');document.body.classList.add('cinematic');api().mode=null;api().choose([]);for(const id of ['tooltip','dragbox','toast'])$(id).hidden=true;const pn=$('powersPanel');if(pn)pn.hidden=true;bark.hidden=true;quietAt=performance.now()+3500;setTimeout(()=>{if(document.body.classList.contains('cinematic'))document.body.classList.add('cleared');},reduced()?0:560);$('sceneSkip').focus({preventScroll:true});}
function leave(g){const keepIds=home.selection.filter(id=>g.entity(id)?.owner===0);api().choose(keepIds.length?keepIds:g.entities.filter(e=>e.campaignHero).map(e=>e.id));shown=null;box.hidden=true;$('scenePaused').hidden=true;$('sceneChoice').hidden=true;choiceShown=null;aim=null;if(!g.campaign?.closing&&!g.campaign?.replay)document.body.classList.remove('cinematic','cleared');}
function captions(sc){const line=$('sceneLine'),who=sc.line&&cast(sc.line.who),show=settings.captions&&sc.line&&sc.t-sc.line.at<sc.line.for+.6;const key=show?sc.line.who+sc.line.text:'';if(line.dataset.key!==key){line.dataset.key=key;line.querySelector('b').textContent=show?(sc.line.as||who.label):'';line.querySelector('span').textContent=show?sc.line.text:'';line.hidden=!show;}
 const cap=$('sceneCap'),on=settings.captions&&sc.cap&&sc.t-sc.cap.at<2.6;if((cap.textContent||'')!==(on?sc.cap.text:''))cap.textContent=on?sc.cap.text:'';cap.hidden=!on;const loc=$('sceneLoc'),l=sc.loc&&sc.t-sc.loc.at<3.6;loc.textContent=l?sc.loc.text:loc.textContent;loc.classList.toggle('on',!!l);const day=$('sceneDay'),q=sc.day&&sc.t-sc.day.at<2.6;day.textContent=q?sc.day.text:day.textContent;day.classList.toggle('on',!!q);}
function decision(g){const c=g.campaign,flag=c.choice?.flag;if(choiceShown===(flag||null))return;choiceShown=flag||null;const el=$('sceneChoice');el.hidden=!flag;if(!flag)return;const spec=FractureCampaignMissions.choices[flag];el.querySelector('h2').textContent=spec.title;el.querySelector('p').textContent=spec.text;el.querySelector('div').replaceChildren(...spec.options.map(o=>{const b=document.createElement('button');b.dataset.value=o.value;const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=o.label;small.textContent=o.detail;b.append(strong,small);b.onclick=()=>FractureCampaign.choose(api().game,flag,o.value);return b;}));el.querySelector('button').focus({preventScroll:true});}
function frame(g,now,dt){const c=g?.campaign;if(!c){if(shown)leave({entity:()=>null,entities:[]});bark.hidden=true;return;}const sc=c.scene;
 if(!sc){if(shown)leave(g);barks(g,now);return;}
 if(!shown)enter(g);else if(shown!==sc.id){shown=sc.id;$('sceneChoice').hidden=true;choiceShown=null;}
 // The last scene goes straight to the road, so the interface stays away.
 if(sc.phase==='exit'&&!document.body.classList.contains('leaving')&&!c.sceneQueue.length&&!c.closing&&!c.replay){document.body.classList.remove('cleared');document.body.classList.add('leaving');document.body.classList.remove('cinematic');}
 if(sc.phase!=='exit'&&document.body.classList.contains('leaving')){document.body.classList.remove('leaving');document.body.classList.add('cinematic');}
 captions(sc);decision(g);if(sc.sfx&&sfxAt!==sc.id+sc.sfx.n){sfxAt=sc.id+sc.sfx.n;sound(sc.sfx.name);}
 $('scenePaused').hidden=!g.paused;$('sceneControls').classList.toggle('faint',now>quietAt);
 const small=innerWidth<900,p=api().project(sc.focus.x,sc.focus.y),lastScene=c.replay||c.closing&&!c.sceneQueue.length,target=sc.phase==='exit'&&!c.sceneQueue.length&&!lastScene?home.view:{x:p.x,y:p.y+(small?20:14)/sc.zoom,zoom:sc.zoom*(small?1:1.22)},k=reduced()?1:1-Math.exp(-dt*(sc.phase==='enter'?4.6:sc.phase==='exit'?7:2.6));
 view={x:view.x+(target.x-view.x)*k,y:view.y+(target.y-view.y)*k,zoom:view.zoom+(target.zoom-view.zoom)*k};api().view=view;}
function barks(g,now){const c=g.campaign;if(now<barkUntil||g.paused)return;const b=c.barks.shift();if(!b){bark.hidden=true;return;}if(b.sfx){sound(b.sfx);barkUntil=now+350;return;}const show=settings.captions;bark.hidden=!show;bark.querySelector('b').textContent=b.cap?'':b.as||cast(b.who).label;bark.querySelector('span').textContent=b.cap||b.text;bark.classList.toggle('sign',!!b.cap);barkUntil=now+(b.cap?1700:FractureSceneDirector.sayTime(b.text)*1000+500);}
const skip=()=>{const g=api().game;g.paused=false;FractureSceneDirector.skip(g);},pause=v=>{const g=api().game;if(g.campaign?.scene)g.paused=v??!g.paused;if(g.paused){$('sceneCaptions').checked=settings.captions;$('sceneLarge').checked=settings.large;setTimeout(()=>$('sceneResume').focus(),0);}};
$('sceneSkip').onclick=skip;$('sceneSkip2').onclick=skip;$('scenePause').onclick=()=>pause();$('sceneResume').onclick=()=>pause(false);$('sceneCaptions').onchange=e=>set({captions:e.target.checked});$('sceneLarge').onchange=e=>set({large:e.target.checked});$('sceneMenu').onclick=()=>FractureCampaignUI.open();
box.addEventListener('pointermove',()=>{quietAt=performance.now()+2500;});box.addEventListener('contextmenu',e=>e.preventDefault());box.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
// While a scene runs, the keyboard belongs to it.
window.addEventListener('keydown',e=>{if(!shown||document.querySelector('dialog[open]'))return;quietAt=performance.now()+2500;if(e.key==='Escape'){pause();}else if(e.key===' '&&!e.target.closest?.('button,input')){pause();}else if(['Tab','Enter',' '].includes(e.key)||/^F\d/.test(e.key)&&e.key!=='F5'&&e.key!=='F9'){e.stopPropagation();return;}e.preventDefault();e.stopImmediatePropagation();},true);
apply();
const restore=()=>document.body.classList.remove('cinematic','cleared','leaving');window.addEventListener('fracture-ready',()=>{restore();if(shown){shown=null;box.hidden=true;}});
window.FractureSceneUI={restore,frame,overlay,drawActor,sound,skip,set,get settings(){return{...settings};},get active(){return shown;}};
})();
