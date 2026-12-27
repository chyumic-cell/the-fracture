'use strict';
/* Scene director: plays the screenplay on the live battlefield.
   Everything that matters to the game lives in campaign.scene, so it saves, reloads, skips and tests without a screen.
   Phases: enter (interface leaves) -> play (beats) -> exit (interface returns) -> gameplay. scene-ui.js only draws it.

   Beats (src/campaign-scenes.js). Coordinates are tiles from the scene's own anchor.
    say who text      loc text          day text          cap text (sounds and signals, never narration)
    fell who   (stops someone where they are and drops them)
    shake strength secs   (screen shake)   walk who x y      arrive            wait seconds      enter who x y       exit who x y
    place who x y     face who target   pose who name     give from to item cam target [zoom]   sfx name    music name|null
    prop id kind x y  drop id           flag key value    choose key          shoot who target
   A last object {if:{flag:value}} limits a beat to one recorded choice. */
(function(root){
const data=()=>root.FractureScenes||(typeof require!=='undefined'?require('./campaign-scenes.js'):null);
const engine=()=>root.FractureCampaign||(typeof require!=='undefined'?require('./campaign.js'):null);
const people=()=>root.FractureCast||(typeof require!=='undefined'?require('./campaign-cast.js'):null);
const ENTER=.65,EXIT=.6,far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
/* Dialogue types itself out letter by letter at an easy reading pace, resting at commas and full stops, then waits.
   It runs on scene time, so pausing, saving and reloading stop and resume it exactly. pace is the player's text speed. */
const LETTER=1/26;let pace=1,auto=true;
const rest=(text,i)=>/[.?!…]/.test(text[i])&&(text[i+1]===' ')?.3:/[,;:—]/.test(text[i])&&text[i+1]===' '?.14:0;
const typeTime=(text,n=text.length)=>{if(pace===Infinity)return 0;let t=0;for(let i=0;i<n;i++)t+=LETTER+rest(text,i);return t/pace;};
const typed=(text,t)=>{if(pace===Infinity)return text.length;let s=t*pace,i=0;while(i<text.length&&s>=LETTER){s-=LETTER+rest(text,i);i++;}return i;};
const holdTime=text=>.95+text.length*.014,sayTime=text=>Math.max(1.6,typeTime(text)+holdTime(text));
const scenesFor=n=>data().scenes.filter(s=>s.mission===n),get=id=>data().scenes.find(s=>s.id===id);
const actor=(g,id)=>g.entities.find(e=>e.campaignActor===id&&e.hp>0&&!e.campaignGone);
const allowed=(g,b)=>{const last=b[b.length-1];return !(last&&typeof last==='object'&&last.if)||engine().holds(g,last.if);};
// Standing room only depends on ground and buildings, so watching and skipping end on the same tile.
function stand(g,p){for(let ring=0;ring<14;ring++){const count=Math.max(1,ring*8);for(let k=0;k<count;k++){const a=k/count*Math.PI*2,x=p.x+Math.cos(a)*ring*.8,y=p.y+Math.sin(a)*ring*.8;if(x<3||y<3||x>g.n-4||y>g.n-4||g.blocked(x,y))continue;if(g.entities.some(e=>e.hp>0&&['building','resource'].includes(e.kind)&&far(e,{x,y})<(e.size||1)+.7))continue;return{x,y};}}return{x:p.x,y:p.y};}
const spot=(g,sc,x,y)=>stand(g,{x:sc.anchor.x+x,y:sc.anchor.y+y});
function trigger(g,s){const c=g.campaign,on=s.on;if(s.if&&!engine().holds(g,s.if))return false;if(on.start)return true;if(on.after){const need=c.objectives.filter(o=>on.after.includes(o.id)&&(!o.if||engine().holds(g,o.if)));return need.length>0&&need.every(o=>o.complete);}if(on.stage)return c.stage>=on.stage&&(on.at===undefined||engine().clock(g)-c.stageStarted[on.stage]>=on.at);if(on.at!==undefined)return engine().clock(g)>=on.at;if(on.end)return !!c.closing;return false;}
// "Clear" and "patrol ahead" are the same report with opposite answers: say the true one.
function watched(g,b,p){const when=b[3]?.when;if(!when||!p)return true;const foe=g.entities.some(e=>e.kind==='unit'&&e.hp>0&&e.owner!==undefined&&g.hostile(0,e.owner)&&!e.campaignNpc&&far(e,p)<15);return when==='hostile'?foe:!foe;}
function collect(g){const c=g.campaign;if(c.replay){if(!c.played.includes(c.replay)){c.played.push(c.replay);c.sceneQueue.push(c.replay);}return c.sceneQueue.length>0;}
 for(const s of scenesFor(c.number)){if(c.played.includes(s.id)||!trigger(g,s))continue;c.played.push(s.id);if(s.bark){const p=c.sites.find(q=>q.id===s.at);for(const b of s.beats)if(b[0]==='enter'&&p&&!actor(g,b[1])){c.scene={anchor:p};const u=cast(g,b[1],b[2],b[3]);c.scene=null;if(u){look(u,engine().heroOf(g,c.heroes[0]));engine().reveal(g,p,6);}}else if(b[0]==='say'&&allowed(g,b)&&watched(g,b,p))c.barks.push({who:b[1],text:b[2],as:b[3]?.as,at:engine().clock(g)});else if(b[0]==='cap')c.barks.push({cap:b[1],at:engine().clock(g)});else if(b[0]==='sfx')c.barks.push({sfx:b[1],at:engine().clock(g)});}else c.sceneQueue.push(s.id);}
 return c.sceneQueue.length>0;}
function light(g,p,r){engine().reveal(g,p,r);const v=g.players[0].visible;for(let y=Math.max(0,Math.floor(p.y-r));y<Math.min(g.n,p.y+r);y++)for(let x=Math.max(0,Math.floor(p.x-r));x<Math.min(g.n,p.x+r);x++)if(far({x,y},p)<r)v[y*g.n+x]=1;g.visionRevision=(g.visionRevision||0)+1;}
function cast(g,id,x,y){const sc=g.campaign.scene,who=people().get(id);let u=actor(g,id);if(!who?.type)return null;const p=spot(g,sc,x,y);if(!u){u=engine().enlist(g,who.type,g.campaign.neutralOwner,p);u.x=p.x;u.y=p.y;u.campaignNpc=true;u.campaignImmune=true;u.campaignActor=id;u.campaignName=id==='morrow'&&!g.campaign.flags.morrowNamed?'Unnamed composite':who.name;}return u;}
function begin(g){const c=g.campaign;if(c.scene||!c.sceneQueue.length)return !!c.scene;const id=c.sceneQueue.shift(),s=get(id),E=engine();
 let p=s.at==='hero'?E.heroOf(g,c.heroes[0]||'')||g.players[0].home:s.at?c.sites.find(q=>q.id===s.at):g.players[0].home;if(!p)p=g.players[0].home;{/* people meet in front of a building, not inside its shadow */const b=g.entity(p.entityId),out=b&&b.kind==='building'&&!s.offset?(b.size||1.5)*1.05+1.3:0;p={x:p.x+(s.offset?.[0]??out),y:p.y+(s.offset?.[1]??out)};}
 for(const q of g.projectiles||[])q.elapsed=q.flight;g.projectiles=[];
 c.scene={id,phase:'enter',t:0,beat:0,hold:0,anchor:{x:p.x,y:p.y},focus:{x:p.x,y:p.y},zoom:s.zoom||1.45,line:null,loc:null,cap:null,walks:{},music:s.music||null,started:g.time};c.checkpointRequested='scene-'+id;
 // Hostile bodies left close by at a close have broken off; those of a waiting battle stay where they are.
 if(s.on.end||s.clears)g.entities=g.entities.filter(e=>!(e.kind==='unit'&&e.owner!==undefined&&g.hostile(0,e.owner)&&!e.campaignActor&&far(e,p)<17));
 for(const [who,x,y,opt] of s.cast||[]){if(opt?.if&&!E.holds(g,opt.if))continue;const known=actor(g,who),u=cast(g,who,x,y);if(!u)continue;u.order=null;u.path=[];u.windup=null;u.campaignPose=null;u.insideMine=null;if(u.campaignDown!==undefined){for(const k of ['campaignDown','campaignLift','campaignImmune'])delete u[k];u.hp=u.maxHp*.45;}if(!known)continue;const q=spot(g,c.scene,x,y);if(far(u,q)>11||g.blocked(u.x,u.y)){const a=Math.atan2(u.y-p.y,u.x-p.x),r=stand(g,{x:p.x+Math.cos(a)*8+x*.4,y:p.y+Math.sin(a)*8+y*.4});u.x=r.x;u.y=r.y;}if(!s.on.start)send(g,who,q);else{u.x=q.x;u.y=q.y;}}
 for(const [who] of s.cast||[]){const u=actor(g,who);if(u&&!c.scene.walks[who])look(u,p);}
 light(g,p,27);return true;}
const look=(u,p)=>{if(u&&p&&far(u,p)>.2)u.face=Math.atan2(p.y-u.y,p.x-u.x);};
function send(g,who,q,leave=false){const u=actor(g,who);if(!u)return;u.campaignPose=null;g.campaign.scene.walks[who]={x:q.x,y:q.y,leave,until:g.campaign.scene.t+8};g.order([u.id],{kind:'move',x:q.x,y:q.y});}
function land(g,who){const sc=g.campaign.scene,w=sc.walks[who],u=actor(g,who);delete sc.walks[who];if(!u)return;if(w.leave){u.campaignGone=true;return;}u.x=w.x;u.y=w.y;u.order=null;u.path=[];u.action='idle';delete u.march;}
const target=(g,sc,t)=>Array.isArray(t)?{x:sc.anchor.x+t[0],y:sc.anchor.y+t[1]}:actor(g,t)||g.campaign.props.find(p=>p.id===t)||sc.anchor;
// Runs one beat. Returns the seconds to hold, or -1 to ask again next step. quick: the skip path, state only.
function perform(g,b,quick){const c=g.campaign,sc=c.scene;switch(b[0]){
 case'say':{if(quick)return 0;const u=actor(g,b[1]);sc.line={who:b[1],text:b[2],as:b[3]?.as,at:sc.t,for:sayTime(b[2])};sc.waiting=true;const others=[...new Set((get(sc.id).beats).slice(Math.max(0,sc.beat-3),sc.beat+4).filter(x=>x[0]==='say'&&x[1]!==b[1]).map(x=>x[1]))].map(id=>actor(g,id)).filter(Boolean);
  if(u&&!sc.walks[b[1]]&&others[0]&&!u.campaignPose)look(u,others[0]);for(const o of others.slice(0,2))if(u&&!sc.walks[o.campaignActor]&&!o.campaignPose)look(o,u);if(u&&!sc.held)sc.focus={x:u.x*.45+sc.anchor.x*.55,y:u.y*.45+sc.anchor.y*.55};return sc.line.for+.22;}
 case'loc':sc.loc={text:b[1],at:sc.t};return quick?0:1.1;
 case'day':sc.day={text:b[1],at:sc.t};return quick?0:2.2;
 case'cap':sc.cap={text:b[1],at:sc.t};return quick?0:Math.max(1.7,1+b[1].length*.045);
 case'sfx':if(!quick)sc.sfx={name:b[1],n:(sc.sfx?.n||0)+1};return 0;
 case'music':sc.music=b[1];return 0;
 case'wait':return quick?0:b[1];
 case'cam':{const p=target(g,sc,b[1]);sc.focus={x:p.x,y:p.y};sc.held=true;if(typeof b[2]==='number')sc.zoom=b[2];light(g,p,22);return 0;}
 case'free':sc.held=false;return 0;
 case'walk':if(!quick)send(g,b[1],spot(g,sc,b[2],b[3]));return 0;
 case'arrive':return quick||!Object.keys(sc.walks).length?0:-1;
 case'enter':if(!quick||!actor(g,b[1])){const u=cast(g,b[1],b[2],b[3]);if(u&&actor(g,b[1])===u&&!quick)look(u,sc.anchor);}return 0;
 case'exit':if(quick){const u=actor(g,b[1]);if(u&&!u.campaignHero)u.campaignGone=true;}else send(g,b[1],spot(g,sc,b[2],b[3]),!actor(g,b[1])?.campaignHero);return 0;
 case'gone':{const u=actor(g,b[1]);if(u)u.campaignGone=true;g.entities=g.entities.filter(e=>!e.campaignGone);if(c.heroes.includes(b[1]))c.heroes=c.heroes.filter(h=>h!==b[1]);return 0;}
 case'place':{const u=actor(g,b[1]),p=spot(g,sc,b[2],b[3]);if(u){u.x=p.x;u.y=p.y;}return 0;}
 case'face':{const u=actor(g,b[1]);if(u)look(u,target(g,sc,b[2]));return 0;}
 case'pose':{const u=actor(g,b[1]);if(u)u.campaignPose=b[2]==='none'?null:b[2];return 0;}
 case'give':{if(quick)return 0;const a=actor(g,b[1]),z=actor(g,b[2]);if(a&&z){look(a,z);look(z,a);sc.item={kind:b[3],from:{x:a.x,y:a.y},to:{x:z.x,y:z.y},at:sc.t};}return .9;}
 case'shoot':{if(quick)return 0;const u=actor(g,b[1]),p=target(g,sc,b[2]);if(u){look(u,p);u.campaignPose='fire';}sc.sfx={name:'shot',n:(sc.sfx?.n||0)+1};sc.flash={at:sc.t,x:u?.x,y:u?.y};return typeof b[3]==='number'?b[3]:.7;}
 case'prop':{c.props=c.props.filter(p=>p.id!==b[1]);c.props.push({id:b[1],kind:b[2],x:sc.anchor.x+b[3],y:sc.anchor.y+b[4],...(typeof b[5]==='object'&&!b[5].if?b[5]:{})});return 0;}
 case'fell':{const u=actor(g,b[1]);if(u){delete sc.walks[b[1]];u.order=null;u.path=[];u.action='idle';delete u.march;u.campaignPose='lie';}return 0;}
 case'shake':if(!quick)sc.quake={at:sc.t,mag:typeof b[1]==='number'?b[1]:8,dur:typeof b[2]==='number'?b[2]:.5};return 0;
 case'drop':c.props=c.props.filter(p=>p.id!==b[1]);return 0;
 case'flag':c.flags[b[1]]=b[2];return 0;
 case'power':engine().grantPower(g,b[1]);return 0;
 case'choose':if(c.flags[b[1]]!==undefined&&c.choice?.flag!==b[1]){return 0;}if(!c.choice)c.choice={flag:b[1]};return -1;
 default:throw Error('Unknown scene beat: '+b[0]);}}
// Every actor's last mark, worked out from the script alone.
function marks(g,s){const c=g.campaign,sc=c.scene,at={},out={};for(const [who,x,y,opt] of s.cast||[])if(!opt?.if||engine().holds(g,opt.if)||actor(g,who))at[who]=[x,y];
 for(const b of s.beats){if(!allowed(g,b))continue;if(['walk','enter','place'].includes(b[0]))at[b[1]]=[b[2],b[3]];if(b[0]==='exit'&&!people().get(b[1])?.hero||b[0]==='gone')delete at[b[1]];else if(b[0]==='exit')at[b[1]]=[b[2],b[3]];}
 for(const [who,p]of Object.entries(at))out[who]=spot(g,sc,p[0],p[1]);return out;}
function settle(g){const c=g.campaign,sc=c.scene,s=get(sc.id);for(const who of Object.keys(sc.walks))land(g,who);
 for(const [who,x,y,opt] of s.cast||[])if((!opt?.if||engine().holds(g,opt.if))&&!actor(g,who)&&s.beats.every(b=>!(['exit','gone'].includes(b[0])&&b[1]===who)))cast(g,who,x,y);
 const end=marks(g,s);for(const u of g.entities)if(u.campaignActor){const p=end[u.campaignActor];if(p){u.x=p.x;u.y=p.y;}u.order=null;u.path=[];u.windup=null;u.action='idle';if(u.campaignHero||!['lie','sit','kneel'].includes(u.campaignPose))u.campaignPose=null;}
 g.entities=g.entities.filter(e=>!e.campaignGone);sc.line=null;sc.item=null;sc.cap=null;sc.phase='exit';sc.left=sc.t;}
// The player's tap: first it finishes the line, then it moves on. It never jumps over an action.
function advance(g){const sc=g.campaign?.scene,l=sc?.line;if(!sc||sc.phase!=='play'||g.paused)return false;if(l&&(sc.hold>0||sc.waiting)&&get(sc.id).beats[sc.beat-1]?.[0]==='say'){const full=typeTime(l.text);if(sc.t-l.at<full){sc.hold=Math.max(.05,sc.hold-(full-(sc.t-l.at)));l.at=sc.t-full;return 'line';}sc.waiting=false;sc.hold=.01;l.for=0;return 'next';}if(sc.hold>0&&get(sc.id).beats[sc.beat-1]?.[0]==='cap'){sc.hold=.01;return 'next';}return false;}
function skip(g){const c=g.campaign,sc=c?.scene;if(!sc||sc.phase==='exit')return false;const s=get(sc.id);sc.phase='play';sc.waiting=false;for(;sc.beat<s.beats.length;sc.beat++){const b=s.beats[sc.beat];if(!allowed(g,b))continue;if(perform(g,b,true)===-1){sc.hold=-1;sc.line=null;return false;}}settle(g);return true;}
function tick(g,dt){const c=g.campaign,sc=c.scene;if(!sc)return;g.time+=dt;c.sceneTime+=dt;sc.t+=dt;for(const e of g.effects)e.time-=dt;g.effects=g.effects.filter(e=>e.time>0);
 for(const who of Object.keys(sc.walks)){const u=actor(g,who),w=sc.walks[who];if(!u){delete sc.walks[who];continue;}if(sc.t>w.until||far(u,w)<.3||!u.order){land(g,who);continue;}g.tickUnit(u,dt);}
 if(g.entities.some(e=>e.campaignGone))g.entities=g.entities.filter(e=>!e.campaignGone);
 if(sc.phase==='enter'){if(sc.t>=ENTER)sc.phase='play';return;}
 if(sc.phase==='exit'){if(sc.t-sc.left>=EXIT){c.scene=null;g.updateVision();if(c.sceneQueue.length)begin(g);else c.checkpointRequested='after-'+sc.id;}return;}
 if(sc.hold>0){sc.hold-=dt;if(sc.hold>0)return;}
 if(sc.waiting){if(!auto)return;sc.waiting=false;}
 const s=get(sc.id);let guard=0;while(guard++<60){if(sc.beat>=s.beats.length){settle(g);return;}const b=s.beats[sc.beat];if(!allowed(g,b)){sc.beat++;continue;}const wait=perform(g,b,false);if(wait===-1){if(b[0]==='choose'&&sc.line&&sc.t-sc.line.at>sc.line.for+1)sc.line=null;return;}sc.beat++;if(wait>0){sc.hold=wait;return;}}}
const api={collect,begin,tick,skip,advance,typed,typeTime,get pace(){return pace;},set pace(v){pace=v;},get auto(){return auto;},set auto(v){auto=!!v;},get,scenesFor,actor,sayTime,ENTER,EXIT,get scenes(){return data().scenes;}};
root.FractureSceneDirector=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
