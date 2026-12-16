'use strict';
(function(root){
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function install(Game,D){
 const P=Game.prototype,base={order:P.order,tick:P.tick,tickUnit:P.tickUnit,go:P.go};
 P.order=function(ids,order){if(root.fracture?.game===this)root.FractureAudio?.order(ids,order);for(const id of ids){const u=this.entity(id);if(u){delete u.march;if(order.kind!=='explore')delete u.autoExplore;}}const result=base.order.call(this,ids,order);
  if(!['move','attackMove'].includes(order.kind)||ids.length<3)return result;
  let units=ids.map(id=>this.entity(id)).filter(u=>u?.kind==='unit'&&!this.movementMode(u)&&!u.embarkedBy&&u.order?.kind===order.kind);
  // A few markedly slow units (siege, heavy walkers) no longer set the pace for everyone: they follow on their
  // own route at full speed, and the rest march at their own pace. The march used to crawl at 90% of the
  // slowest member, half again slower than the same units on patrol.
  {const sp=units.map(u=>this.def(u).speed||1).sort((x,y)=>x-y),median=sp[Math.floor(sp.length/2)],slow=units.filter(u=>(this.def(u).speed||1)<median*.85);if(slow.length&&slow.length<=units.length*.34)units=units.filter(u=>!slow.includes(u));}
  if(units.length<3)return result;
  const center={x:units.reduce((s,u)=>s+u.x,0)/units.length,y:units.reduce((s,u)=>s+u.y,0)/units.length};
  // Dispersed selection keeps individual routes until it can assemble at the order.
  if(units.some(u=>distance(u,center)>18)||distance(center,order)<5)return result;
  const probe=[...units].sort((a,b)=>distance(a,center)-distance(b,center))[0],start=this.blocked(center.x,center.y,false,probe.owner)?{x:probe.x,y:probe.y}:center,route=this.path({...probe,...start},order);
  if(!route.length||distance(route.at(-1),order)>2)return result;
  const group={id:(this.marchSequence=(this.marchSequence||0)+1),ids:units.map(u=>u.id),route:[start,...route],cursor:0,anchor:{...start},history:[{...start}],speed:Math.min(...units.map(u=>this.def(u).speed)),destination:{x:order.x,y:order.y},kind:order.formation||'line',face:order.face??Math.atan2(order.y-start.y,order.x-start.x),narrow:false};
  const heading=Math.atan2(order.y-start.y,order.x-start.x),ca=Math.cos(heading),sa=Math.sin(heading);group.start={...start};group.travelled=0;group.offsets={};group.initial={};group.blendDistance=Math.max(8,...units.map(u=>distance(u,start)*1.8));
  for(const slot of this.formationLayout(units,group.kind,start,heading)){const dx=slot.x-start.x,dy=slot.y-start.y;group.offsets[slot.unit.id]={x:dx*ca+dy*sa,y:-dx*sa+dy*ca};}
  group.trailOrder=[...units].sort((a,b)=>(b.x-a.x)*ca+(b.y-a.y)*sa||a.id-b.id).map(u=>u.id);
  for(const u of units){group.initial[u.id]={x:u.x-start.x,y:u.y-start.y};u.march={id:group.id,final:{...u.order}};u.order={...u.order,x:u.x,y:u.y};}
  (this.marches||(this.marches=[])).push(group);return result;
 };
 // On arrival the final formation places go to the nearest unit of the same type, so units do not cross
 // the whole group to reach the place they were given when the order was issued.
 function settle(us){const types=new Map();for(const u of us){const f=u.march?.final;if(!f||!Number.isFinite(f.x))continue;if(!types.has(u.type))types.set(u.type,[]);types.get(u.type).push(u);}
  for(const group of types.values()){if(group.length<2)continue;const spots=group.map(u=>({x:u.march.final.x,y:u.march.final.y})),pairs=[];for(const u of group)for(const q of spots)pairs.push({u,q,d:Math.hypot(u.x-q.x,u.y-q.y)});pairs.sort((a,b)=>a.d-b.d||a.u.id-b.u.id);const du=new Set(),dq=new Set();for(const p of pairs){if(du.has(p.u)||dq.has(p.q))continue;du.add(p.u);dq.add(p.q);p.u.march.final={...p.u.march.final,x:p.q.x,y:p.q.y};}}}
 function trail(g,back){let left=back,b=g.anchor;for(let i=g.history.length-1;i>=0;i--){const a=g.history[i],len=distance(a,b);if(len>=left&&len>0)return{x:b.x+(a.x-b.x)*left/len,y:b.y+(a.y-b.y)*left/len};left-=len;b=a;}return {...b};}
 P.updateMarches=function(dt){if(!this.marches?.length)return;const keep=[];
  for(const g of this.marches){const us=g.ids.map(id=>this.entity(id)).filter(u=>u?.march?.id===g.id&&!u.embarkedBy&&['move','attackMove'].includes(u.order?.kind));if(us.length<2){for(const u of us){u.order=u.march.final;delete u.march;}continue;}
   // Contact pauses the shared anchor; individual attack-move behavior remains active.
   const contact=g.ids.some(id=>this.entity(id)?.windup),lag=Math.max(...us.map(u=>distance(u,u.order)));
   const previousAnchor={...g.anchor};if(!contact&&lag<6){let travel=g.speed*dt*.9;while(travel>0&&g.cursor<g.route.length-1){const q=g.route[g.cursor+1],len=distance(g.anchor,q);if(len<=travel){g.anchor={...q};travel-=len;g.cursor++;}else{g.anchor.x+=(q.x-g.anchor.x)*travel/len;g.anchor.y+=(q.y-g.anchor.y)*travel/len;travel=0;}}}
   g.travelled=(g.travelled||0)+distance(previousAnchor,g.anchor);
   if(distance(g.history.at(-1),g.anchor)>.35){g.history.push({...g.anchor});if(g.history.length>us.length*6+40)g.history.shift();}
   // On arrival the group is already in formation around the destination: each unit keeps the place it
   // marched into instead of walking across to a freshly assigned slot (an 8-second shuffle on every order).
   if(g.cursor>=g.route.length-1){settle(us);for(const u of us){const here={x:u.x,y:u.y},fin=u.march.final,keep=Number.isFinite(fin?.x)&&distance(here,fin)<4&&!this.blocked(here.x,here.y,false,u.owner);u.order=keep?{...fin,x:here.x,y:here.y}:fin;delete u.march;u.destination=null;u.path=[];}continue;}
   const next=g.route[Math.min(g.cursor+5,g.route.length-1)],desired=Math.atan2(next.y-g.anchor.y,next.x-g.anchor.x);g.heading??=Math.atan2(g.destination.y-g.start.y,g.destination.x-g.start.x);const turn=Math.atan2(Math.sin(desired-g.heading),Math.cos(desired-g.heading));g.heading+=Math.max(-dt*1.5,Math.min(dt*1.5,turn));const face=g.heading,slots=g.offsets?us.map(u=>{const o=g.offsets[u.id];return {unit:u,x:g.anchor.x+o.x*Math.cos(face)-o.y*Math.sin(face),y:g.anchor.y+o.x*Math.sin(face)+o.y*Math.cos(face)};}):this.formationLayout(us,g.kind,g.anchor,face),owner=us[0].owner;
   const clear=(a,b)=>{const n=Math.max(1,Math.ceil(distance(a,b)*3));for(let j=1;j<=n;j++){const q={x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n},prev={x:a.x+(b.x-a.x)*(j-1)/n,y:a.y+(b.y-a.y)*(j-1)/n};if(!this.canTraverse(prev.x,prev.y,q.x,q.y,false,owner))return false;}return true;};
   const blocked=slots.some(s=>!clear(g.anchor,s)||!clear(s,{x:s.x+Math.cos(face)*2,y:s.y+Math.sin(face)*2}));
   if(blocked)g.clearSince=null;else g.clearSince??=this.time;
   g.narrow=blocked||g.narrow&&this.time-g.clearSince<1.8;
   g.columnBlend=Math.max(0,Math.min(1,(g.columnBlend||0)+(g.narrow?1:-1)*dt*.65));
   // The column order is fixed when the group starts to narrow: within each formation rank, whoever is furthest
   // forward leads, so nobody is handed a column place behind where it already stands. It resets once the group
   // has fully opened out again.
   if(g.narrow&&!g.trailOrder){const fwd=u=>(u.x-g.anchor.x)*Math.cos(face)+(u.y-g.anchor.y)*Math.sin(face);g.trailOrder=[...us].sort((a,b)=>this.formationRank(a)-this.formationRank(b)||fwd(b)-fwd(a)).map(u=>u.id);}
   else if(!g.narrow&&g.columnBlend<=0)g.trailOrder=null;
   if(g.trailOrder)for(const u of us)if(!g.trailOrder.includes(u.id))g.trailOrder.push(u.id);
   const sorted=[...us].sort((a,b)=>g.trailOrder?g.trailOrder.indexOf(a.id)-g.trailOrder.indexOf(b.id):this.formationRank(a)-this.formationRank(b)||a.id-b.id);
   for(const [i,u]of sorted.entries()){const wide=slots.find(s=>s.unit.id===u.id),column=trail(g,i*.78),slot={x:wide.x+(column.x-wide.x)*g.columnBlend,y:wide.y+(column.y-wide.y)*g.columnBlend};const blend=Math.min(1,(g.travelled||0)/(g.blendDistance||1)),initial=g.initial?.[u.id],x=initial?g.anchor.x+initial.x+(slot.x-g.anchor.x-initial.x)*blend:slot.x,y=initial?g.anchor.y+initial.y+(slot.y-g.anchor.y-initial.y)*blend:slot.y;// A column place behind the unit (early in a march the walked trail is still short, so it reaches
    // back to the start) means waiting for the column, not turning around to walk back to it.
    let tx=x,ty=y;if(g.narrow&&((x-u.x)*Math.cos(face)+(y-u.y)*Math.sin(face))<-.3&&Math.abs(-(x-u.x)*Math.sin(face)+(y-u.y)*Math.cos(face))<1.2){tx=u.x;ty=u.y;}
    u.order={...u.march.final,x:Math.max(.5,Math.min(this.n-.5,tx)),y:Math.max(.5,Math.min(this.n-.5,ty)),face};u.march.speed=g.speed;u.march.narrow=g.narrow;}
   keep.push(g);
  }this.marches=keep;
 };
 P.go=function(u,p,dt,near){if(u.march&&u.order===p&&!u.windup){const speed=this.def(u).speed,lag=distance(u,p);dt*=Math.min(1,u.march.speed/speed*(lag>3?1.25:1));
 if(lag<.04){u.action='idle';u.stuck=0;return false;}
 if(lag<5){let clear=true,prev=u;const steps=Math.max(1,Math.ceil(lag*4));for(let i=1;i<=steps;i++){const q={x:u.x+(p.x-u.x)*i/steps,y:u.y+(p.y-u.y)*i/steps};if(!this.canTraverse(prev.x,prev.y,q.x,q.y,false,u.owner,true)){clear=false;break;}prev=q;}
 if(clear){const step=Math.min(lag,speed*dt),a=Math.atan2(p.y-u.y,p.x-u.x);u.x+=Math.cos(a)*step;u.y+=Math.sin(a)*step;u.face=a;u.action='walk';u.phase+=step*9;u.stuck=0;u.path=[];u.destination=null;return lag-step<Math.max(.12,near||.25);}}
 }return base.go.call(this,u,p,dt,near);};
 P.tickUnit=function(u,dt){const order=u.order;const result=base.tickUnit.call(this,u,dt);if(u.march&&!u.order&&order&&u.hp>0)u.order=order;return result;};
 P.tick=function(dt){if(!this.paused&&this.winner===null){this.updateMarches(Math.min(dt,.15));if(!this.marches)for(const u of this.entitiesByKind('unit'))if(u.march){u.order=u.march.final;delete u.march;}}return base.tick.call(this,dt);};
}
root.FractureMarch={install};if(typeof module!=='undefined')module.exports=root.FractureMarch;
})(globalThis);
