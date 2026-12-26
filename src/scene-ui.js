'use strict';
/* Draws what the scene director decides: camera, interface leaving and returning, captions, decisions, sounds.
   It never changes the story state except by asking the director to skip or the engine to record a decision. */
(()=>{
const $=id=>document.getElementById(id),KEY='the-fracture-scene-settings-v1';let settings={captions:true,large:false,sounds:true,motion:'system',auto:true,music:true,blips:true,speed:'normal'};try{Object.assign(settings,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(_){}
const box=document.createElement('section');box.id='scene';box.hidden=true;box.setAttribute('aria-label','Scene');
box.innerHTML='<p id="sceneLoc"></p><p id="sceneDay"></p><div id="sceneText"><p id="sceneCap" role="status"></p><div id="sceneLine" hidden><canvas width="192" height="192" aria-hidden="true"></canvas><div><b></b><p aria-hidden="true"><span></span><i></i></p></div><em aria-hidden="true">▼</em></div><p id="sceneRead" aria-live="polite"></p></div><div id="sceneChoice" role="group" hidden><h2></h2><p></p><div></div></div><div id="sceneControls"><button id="sceneAuto" title="Move on by itself after each line">Auto</button><button id="sceneMusic" title="Music in the campaign">Music</button><button id="sceneBlips" title="The beep each letter makes">Blips</button><button id="scenePause">Pause</button><button id="sceneSkip">Skip</button></div><div id="scenePaused" hidden><h2>Scene paused</h2><button id="sceneResume" class="primary">Resume</button><button id="sceneSkip2">Skip scene</button><label>Text speed <select id="sceneSpeed"><option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option><option value="instant">Instant</option></select></label><label><input type="checkbox" id="sceneCaptions"> Dialogue text</label><label><input type="checkbox" id="sceneLarge"> Larger text</label><button id="sceneMenu">Campaign menu</button></div>';
document.body.appendChild(box);
const bark=document.createElement('div');bark.id='bark';bark.hidden=true;bark.innerHTML='<canvas width="192" height="192" aria-hidden="true"></canvas><div><b></b><p><span></span><i></i></p></div>';document.body.appendChild(bark);
const api=()=>window.fracture,cast=id=>FractureCast.get(id),reduced=()=>settings.motion==='reduced'||settings.motion==='system'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
let shown=null,home=null,view=null,sfxAt='',barkUntil=0,choiceShown=null,quietAt=0,keep=[],aim=null;
function persist(){try{localStorage.setItem(KEY,JSON.stringify(settings));}catch(_){} }
function set(value){Object.assign(settings,value);persist();apply();}
const D=()=>FractureSceneDirector,M=()=>window.FractureSceneMusic,speeds={slow:.65,normal:1,fast:1.7,instant:Infinity};
function apply(){D().pace=speeds[settings.speed]||1;D().auto=settings.auto;if(M())M().enabled=settings.music;for(const [id,k] of [['sceneAuto','auto'],['sceneMusic','music'],['sceneBlips','blips']])$(id)?.setAttribute('aria-pressed',!!settings[k]);box.classList.toggle('large',settings.large);bark.classList.toggle('large',settings.large);document.body.classList.toggle('still',reduced());}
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
// Everyone with a look of their own is drawn by campaign-cast-art.js; ordinary soldiers keep their unit's picture.
// Families and delegates on the road wear their own clothes, not a worker's uniform. The same person always looks the same.
const folk={humans_u0:['villager','refugee','civil1','farmer'],night_u0:['nightwoman','civil2','settler'],infernal_u0:['clerk'],primates_u0:['hunter']},plain=e=>{const l=!e.campaignActor&&folk[e.type];return l?l[e.id%l.length]:null;};
function drawActor(ctx,e,d,f,visual,team,vs,alt,art){const id=e.campaignActor||plain(e),who=cast(id)||{},A=window.FractureCastArt,lift=who.ground||A?.has(id)?0:alt,scale=(who.scale||1)*vs*(who.ground?.86:1);let pose=e.campaignDown!==undefined?'lie':e.campaignPose,action=visual.action,frame=visual.frame;
 if(pose&&action==='walk')pose=null;
 if(A?.has(id)){if(pose==='work'||['build','heal','gather'].includes(action)){frame=Math.floor((api()?.game.time||0)*4+e.id)%4;}const im=A.sprite(id,art,e.face||0,pose,action,frame);A.paint(ctx,im,A.remixes[id]?scale:vs*(id==='tender'?.8:1));return;}
 if(pose==='lie'){action='dead';frame=0;}else if(pose==='fire'){action='attack';frame=2;}else if(pose&&action!=='walk')action=pose==='work'&&d.worker?'build':'idle';
 let im=art.unit(d,f,e.face,action,frame,0);if(!im||im.width<4)im=art.unit(d,f,e.face,'idle',0,0);const w=89.6*scale;ctx.drawImage(FractureArt.paintOwner(im,team),-w/2,-69.6*scale-lift,w,w);}
function overlay(ctx,point,g,zoom){const c=g.campaign;if(!c)return;FractureCampaignProps.draw(ctx,g,point,zoom,'front');const sc=c.scene;
 for(const e of g.entities)if(e.campaignDown!==undefined){const p=point(e.x,e.y),k=Math.min(1,(e.campaignLift||0)/6),left=1-Math.min(1,(FractureCampaign.clock(g)-e.campaignDown)/50);ctx.save();ctx.strokeStyle='#1a1512';ctx.lineWidth=5;ctx.beginPath();ctx.arc(p.x,p.y-30*zoom,10,0,7);ctx.stroke();ctx.strokeStyle=k?'#9fd08a':'#d98a5a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y-30*zoom,10,-Math.PI/2,-Math.PI/2+Math.PI*2*(k||left));ctx.stroke();ctx.restore();}
 if(!sc){for(const e of g.entities)if(e.campaignHero&&e.campaignDown===undefined){const p=point(e.x,e.y);if(p.x<0||p.x>innerWidth||p.y<50||p.y>innerHeight)continue;ctx.save();ctx.font='600 10px "Segoe UI",sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#0c1014cc';const n=(e.campaignName||'').split(' ')[0],y=p.y+15*zoom;ctx.strokeText(n,p.x,y);ctx.fillStyle='#e9ddb4';ctx.fillText(n,p.x,y);ctx.restore();}return;}
 if(sc.item){const k=Math.min(1,(sc.t-sc.item.at)/.8);if(k<1){const a=point(sc.item.from.x,sc.item.from.y),b=point(sc.item.to.x,sc.item.to.y);FractureCampaignProps.drawSprite(ctx,sc.item.kind,{},a.x+(b.x-a.x)*ease(k),a.y+(b.y-a.y)*ease(k)-(24+Math.sin(k*Math.PI)*12)*zoom,zoom);}}
 if(sc.flash&&sc.t-sc.flash.at<.16&&sc.flash.x){const p=point(sc.flash.x,sc.flash.y);ctx.save();ctx.fillStyle='#ffe9a8';ctx.beginPath();ctx.arc(p.x,p.y-30*zoom,5*zoom,0,7);ctx.fill();ctx.restore();}
 const e=sc.line&&g.entities.find(e=>e.campaignActor===sc.line.who);if(e){const p=point(e.x,e.y),who=cast(e.campaignActor),y=p.y-(48*(who.scale||1)+6+Math.sin(g.time*4)*1.5)*zoom;ctx.save();ctx.fillStyle='#f2dda0';ctx.strokeStyle='#14181c';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(p.x-6,y-7);ctx.lineTo(p.x+6,y-7);ctx.lineTo(p.x,y);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();}}
// Frame -------------------------------------------------------------------------------------------
function enter(g){home={view:api().view,selection:[...api().selection]};view={...home.view};shown=g.campaign.scene.id;box.hidden=false;document.body.classList.remove('leaving');document.body.classList.add('cinematic');api().mode=null;api().choose([]);for(const id of ['tooltip','dragbox','toast'])$(id).hidden=true;const pn=$('powersPanel');if(pn)pn.hidden=true;bark.hidden=true;talk=null;quietAt=performance.now()+3500;setTimeout(()=>{if(document.body.classList.contains('cinematic'))document.body.classList.add('cleared');},reduced()?0:560);document.activeElement?.blur?.();}
function leave(g){const keepIds=home.selection.filter(id=>g.entity(id)?.owner===0);api().choose(keepIds.length?keepIds:g.entities.filter(e=>e.campaignHero).map(e=>e.id));shown=null;box.hidden=true;$('scenePaused').hidden=true;$('sceneChoice').hidden=true;choiceShown=null;aim=null;if(!g.campaign?.closing&&!g.campaign?.replay)document.body.classList.remove('cinematic','cleared');}
// The voice of each speaker: a pitch and a kind of beep.
const pitch={corran:[205],joss:[310],tok:[470,'thin'],ysolde:[350,'thin'],wren:[420],sarek:[185,'thin'],relay7:[520,'chirp'],neri:[610,'chirp'],keth:[165,'wide'],rhyss:[330,'chirp'],ianthe:[370],dagna:[240,'wide'],morrow:[118,'two'],haskett:[225,'thin'],vance:[142,'wide'],brandt:[300,'wide'],okafor:[270],sszarak:[156,'two'],vhal:[136],warden:[98,'tri'],unitzero:[440,'thin'],motherforge:[110,'two'],siegebreaker:[82,'wide'],vessa:[480,'two'],kzzt:[560,'two'],grakul:[128,'two'],greyback:[92,'tri'],ashka:[290,'thin'],moss:[230,'tri'],ignatius:[215,'wide'],selwyn:[195],morwen:[320,'tri'],borin:[122,'wide'],aelith:[440,'tri'],grukk:[104,'wide'],achilleon:[176,'wide'],daedalos:[210,'tri'],pyrrhax:[86,'two'],aurelion:[112,'two'],nyxhorn:[74,'two'],varga:[380,'thin'],fenris:[108],gravewright:[132,'tri'],azkarel:[78,'wide'],malphas:[96,'thin'],vorgath:[120,'thin'],tokvoice:[470,'two'],captive:[250,'tri'],farmer:[190,'wide'],halen:[235]};
const voiceOf=id=>{if(pitch[id])return pitch[id];let h=0;for(const ch of id||'x')h=(h*31+ch.charCodeAt(0))%997;return[170+h%190,h%2?'thin':'wide'];};
// Letters appear in place: the rest of the line is already laid out but invisible, so words never jump to a new row.
function type(host,text,n){const a=host.querySelector('span'),b=host.querySelector('i'),old=a.textContent.length;if(host.dataset.text!==text||old!==n){host.dataset.text=text;a.textContent=text.slice(0,n);b.textContent=text.slice(n);}}
let beat={key:'',n:0};
function beeps(key,text,n,who){if(beat.key!==key)beat={key,n:0};if(n>beat.n){const ch=text.slice(beat.n,n).replace(/[^\p{L}\p{N}]/gu,'');const jump=n-beat.n;beat.n=n;if(ch&&settings.blips&&jump<8)M()?.blip(window.FractureAudio,voiceOf(who),ch.at(-1));}}
function face(canvas,id,open){const k=id+open;if(canvas.dataset.k===k)return;canvas.dataset.k=k;const x=canvas.getContext('2d'),box2=cast(id)?.terminal&&FractureCampaignProps.sprite('terminal'),im=box2?null:window.FractureCastArt?.portrait(id,api().art,open);x.clearRect(0,0,192,192);canvas.hidden=!im&&!box2;if(im)x.drawImage(im,0,0);if(box2){x.imageSmoothingQuality='high';x.drawImage(box2.c,-24,-20,240,240);if(open){x.fillStyle='rgba(150,230,255,.28)';x.fillRect(0,0,192,192);}}}
function captions(sc){const line=$('sceneLine'),l=sc.line,who=l&&cast(l.who),show=settings.captions&&l&&!api().game.campaign.choice&&(sc.waiting||sc.t-l.at<l.for+.35)&&sc.phase==='play';const key=l?l.who+l.at+l.text:'';
 if(show){const n=D().typed(l.text,sc.t-l.at),done=n>=l.text.length;if(line.dataset.key!==key){line.dataset.key=key;line.querySelector('b').textContent=l.as||who.label;$('sceneRead').textContent=(l.as||who.label)+': '+l.text;}type(line.querySelector('p'),l.text,n);const id=l.who;if(who.type||who.terminal)face(line.querySelector('canvas'),id,done||n%7<3||/[\s.,]/.test(l.text[n]||'')?0:1);else{line.querySelector('canvas').hidden=true;line.querySelector('canvas').dataset.k='';}line.classList.toggle('done',done);if(!api().game.paused)beeps(key,l.text,n,l.who);}
 line.hidden=!show;
 const cap=$('sceneCap'),on=settings.captions&&sc.cap&&sc.t-sc.cap.at<Math.max(2.6,1.4+sc.cap.text.length*.05);if((cap.textContent||'')!==(on?sc.cap.text:''))cap.textContent=on?sc.cap.text:'';cap.hidden=!on;const loc=$('sceneLoc'),near=sc.loc&&sc.t-sc.loc.at<3.6;loc.textContent=near?sc.loc.text:loc.textContent;loc.classList.toggle('on',!!near);const day=$('sceneDay'),q=sc.day&&sc.t-sc.day.at<2.6;day.textContent=q?sc.day.text:day.textContent;day.classList.toggle('on',!!q);}
function decision(g){const c=g.campaign,flag=c.choice?.flag;if(choiceShown===(flag||null))return;choiceShown=flag||null;const el=$('sceneChoice');el.hidden=!flag;if(!flag)return;const spec=FractureCampaignMissions.choices[flag];el.querySelector('h2').textContent=spec.title;el.querySelector('p').textContent=spec.text;el.querySelector('div').replaceChildren(...spec.options.map(o=>{const b=document.createElement('button');b.dataset.value=o.value;const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=o.label;small.textContent=o.detail;b.append(strong,small);b.onclick=()=>FractureCampaign.choose(api().game,flag,o.value);return b;}));el.querySelector('button').focus({preventScroll:true});}
function frame(g,now,dt){score(g);window.FractureCastArt?.work(g?.campaign?.scene?6:3);const c=g?.campaign;if(!c){if(shown)leave({entity:()=>null,entities:[]});bark.hidden=true;talk=null;return;}const sc=c.scene;
 if(!sc){if(shown)leave(g);barks(g,now);return;}
 if(!shown)enter(g);else if(shown!==sc.id){shown=sc.id;$('sceneChoice').hidden=true;choiceShown=null;}
 // The last scene goes straight to the road, so the interface stays away.
 if(sc.phase==='exit'&&!document.body.classList.contains('leaving')&&!c.sceneQueue.length&&!c.closing&&!c.replay){document.body.classList.remove('cleared');document.body.classList.add('leaving');document.body.classList.remove('cinematic');}
 if(sc.phase!=='exit'&&document.body.classList.contains('leaving')){document.body.classList.remove('leaving');document.body.classList.add('cinematic');}
 captions(sc);decision(g);if(sc.sfx&&sfxAt!==sc.id+sc.sfx.n){sfxAt=sc.id+sc.sfx.n;sound(sc.sfx.name);}
 $('scenePaused').hidden=!g.paused;$('sceneControls').classList.toggle('faint',now>quietAt);
 const small=innerWidth<900,p=api().project(sc.focus.x,sc.focus.y),lastScene=c.replay||c.closing&&!c.sceneQueue.length,target=sc.phase==='exit'&&!c.sceneQueue.length&&!lastScene?home.view:{x:p.x,y:p.y+(small?20:14)/sc.zoom,zoom:sc.zoom*(small?1:1.22)},k=reduced()?1:1-Math.exp(-dt*(sc.phase==='enter'?4.6:sc.phase==='exit'?7:2.6));
 view={x:view.x+(target.x-view.x)*k,y:view.y+(target.y-view.y)*k,zoom:view.zoom+(target.zoom-view.zoom)*k};api().view=view;}
// Lines spoken during play type out in a strip and never stop the game.
let talk=null;
function barks(g,now){const c=g.campaign;if(g.paused){if(talk)talk.at+=now-talk.seen;if(talk)talk.seen=now;return;}
 if(talk){talk.seen=now;const n=D().typed(talk.text,(now-talk.at)/1000);type(bark.querySelector('p'),talk.text,n);if(talk.who){beeps('bark'+talk.at,talk.text,n,talk.who);if(window.FractureCastArt?.has(talk.who)&&settings.captions)face(bark.querySelector('canvas'),talk.who,n<talk.text.length&&n%7>2?1:0);}if(now<talk.until)return;talk=null;}
 if(now<barkUntil)return;const b=c.barks.shift();if(!b){bark.hidden=true;return;}if(b.sfx){sound(b.sfx);barkUntil=now+350;return;}const text=b.cap||b.text;talk={text,who:b.cap?null:b.who,at:now,seen:now,until:now+(b.cap?1700:D().sayTime(text)*1000+500)};bark.hidden=!settings.captions;bark.querySelector('b').textContent=b.cap?'':b.as||cast(b.who).label;bark.querySelector('canvas').hidden=!!b.cap||!window.FractureCastArt?.has(b.who);bark.querySelector('canvas').dataset.k='';type(bark.querySelector('p'),text,b.cap?text.length:0);bark.classList.toggle('sign',!!b.cap);}
// What should be playing: the scene's own tune, or the march and the fight while you command.
let fought=-99;
function score(g){const c=g?.campaign,A=window.FractureAudio,m=M();if(!m)return;let name=null;if(c&&api().playing&&!document.querySelector('dialog[open]')){if(c.scene)name=g.paused?null:c.scene.phase==='exit'&&!c.closing&&!c.sceneQueue.length?'field':c.scene.music||null;else if(!g.paused&&c.status==='active'){if(g.entities.some(e=>e.owner===0&&e.hp>0&&g.time-(e.hitAt??-99)<4))fought=g.time;if(fought>g.time)fought=-99;name=g.time-fought<9?(c.number>=34?'storm':'battle'):'field';}}m.tick(name,A);}
const skip=()=>{const g=api().game;g.paused=false;FractureSceneDirector.skip(g);},pause=v=>{const g=api().game;if(g.campaign?.scene)g.paused=v??!g.paused;$('scenePaused').hidden=!g.paused||!shown;if(g.paused){$('sceneCaptions').checked=settings.captions;$('sceneLarge').checked=settings.large;$('sceneSpeed').value=settings.speed;setTimeout(()=>$('sceneResume').focus(),0);}};
const tap=()=>D().advance(api().game);
for(const [id,k] of [['sceneAuto','auto'],['sceneMusic','music'],['sceneBlips','blips']])$(id).onclick=e=>{set({[k]:!settings[k]});e.currentTarget.blur();};
$('sceneSpeed').onchange=e=>set({speed:e.target.value});box.addEventListener('click',e=>{if(!e.target.closest('button,label,select,input,#sceneChoice,#scenePaused'))tap();});
$('sceneSkip').onclick=skip;$('sceneSkip2').onclick=skip;$('scenePause').onclick=()=>pause();$('sceneResume').onclick=()=>pause(false);$('sceneCaptions').onchange=e=>set({captions:e.target.checked});$('sceneLarge').onchange=e=>set({large:e.target.checked});$('sceneMenu').onclick=()=>FractureCampaignUI.open();
box.addEventListener('pointermove',()=>{quietAt=performance.now()+2500;});box.addEventListener('contextmenu',e=>e.preventDefault());box.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
// While a scene runs, the keyboard belongs to it.
window.addEventListener('keydown',e=>{if(!shown||document.querySelector('dialog[open]'))return;quietAt=performance.now()+2500;if(e.key==='Escape'){pause();}else if([' ','Enter'].includes(e.key)&&(!e.target.closest?.('button,input,select')||e.target.id==='sceneSkip')&&!api().game.campaign.choice){if(!e.repeat)tap();}else if(['Tab','Enter',' '].includes(e.key)||/^F\d/.test(e.key)&&e.key!=='F5'&&e.key!=='F9'){e.stopPropagation();return;}e.preventDefault();e.stopImmediatePropagation();},true);
apply();
const restore=()=>document.body.classList.remove('cinematic','cleared','leaving');window.addEventListener('fracture-ready',()=>{restore();if(shown){shown=null;box.hidden=true;}});
window.FractureSceneUI={restore,frame,overlay,drawActor,sound,skip,set,get settings(){return{...settings};},get active(){return shown;}};
})();
