'use strict';
/* Campaign scenery shares the ordinary terrain/nav state; it does not invent invisible barriers. */
(function(root){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function decorate(g,m){
 if(!g.campaign)return;
 g.campaign.landmarks=[];
 // No physical bridge crossings: campaign sites use ordinary land and transports.
 for(const s of g.campaign.sites){
  const e=g.entity(s.entityId);if(!e)continue;
  // People waiting by their tents, unless the place is one of the world's own buildings.
  if(s.kind==='rescue'&&s.building==='market')e.campaignVisual='camp';
  else if(/infirmary|hospital|medical shelter|treatment/i.test(s.name))e.campaignAdornment='infirmary';
  else if(e.campaignFaction==='symbiotes'&&/relay|node|junction|anchor|trunk|growth|root/i.test(s.name))e.campaignAdornment='network';
 }
}
function polygon(ctx,points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x??p[0],p.y??p[1]):ctx.moveTo(p.x??p[0],p.y??p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function drawGround(ctx,g,point,zoom){if(g.campaign)root.FractureCampaignProps?.draw(ctx,g,point,zoom,'back');}
function box(ctx,x,y,w,h,depth,color){
 polygon(ctx,[[x,y],[x+w,y-depth],[x+w,y-depth-h],[x,y-h]],color,'#424a49');
 polygon(ctx,[[x+w,y-depth],[x+w+depth,y-depth/2],[x+w+depth,y-depth/2-h],[x+w,y-depth-h]],'#596565','#394547');
 polygon(ctx,[[x,y-h],[x+w,y-depth-h],[x+w+depth,y-depth/2-h],[x+depth,y+depth/2-h]],'#a4ada3','#556365');
}
function drawObject(ctx,g,e,d){
 if(!g.campaign||!e.campaignVisual)return false;
 const size=d.size||1.5,scale=clamp(size/1.8,.75,1.4);ctx.save();ctx.scale(scale,scale);
 if(e.campaignVisual==='camp'){
  polygon(ctx,[[-48,6],[-4,-16],[48,5],[5,28]],'#797b63','#636b55');
  // Canvas tents, raised along their real occupied foundation; ropes are decorative.
  for(const [x,y,k] of [[-19,0,1],[19,-15,.8]]){
   ctx.save();ctx.translate(x,y);ctx.scale(k,k);
   polygon(ctx,[[-26,13],[-2,-30],[28,0]],'#bbb69b','#6e786b');
   polygon(ctx,[[-2,-30],[17,-39],[46,-10],[28,0]],'#8c9d90','#5c6c65');
   polygon(ctx,[[-19,10],[-2,-22],[8,10]],'#626d60','#9b9d85');
   polygon(ctx,[[-14,10],[-2,-16],[3,10]],'#293f3c');
   ctx.strokeStyle='#a6aa90';ctx.beginPath();ctx.moveTo(-2,-31);ctx.lineTo(-33,18);ctx.moveTo(17,-39);ctx.lineTo(52,-5);ctx.stroke();
   for(const p of [[-33,18],[52,-5]]){ctx.fillStyle='#4e5544';ctx.fillRect(p[0],p[1]-4,2,5);}ctx.restore();
  }
  for(const [x,y]of[[-36,18],[31,17],[39,10]])box(ctx,x,y,8,8,4,'#8f8262');
  ctx.strokeStyle='#aabcab';ctx.beginPath();ctx.moveTo(-4,1);ctx.lineTo(-4,-49);ctx.stroke();polygon(ctx,[[-4,-48],[10,-45],[10,-36],[-4,-39]],'#b8ad82');
 }
 ctx.restore();return true;
}
function drawAdornment(ctx,g,e,d){
 if(!g.campaign)return;
 if(e.campaignAdornment==='infirmary'){
  const y=-(d.size||1.8)*28;ctx.fillStyle='#d2cbb2';ctx.fillRect(-19,y,24,15);ctx.strokeStyle='#6e7666';ctx.strokeRect(-19,y,24,15);ctx.fillStyle='#a55c51';ctx.fillRect(-10,y+2,5,11);ctx.fillRect(-13,y+5,11,5);
 }
 if(e.campaignAdornment==='network'){
  const lit=!g.campaign.sites.find(s=>s.entityId===e.id)?.secured;
  for(let j=0;j<9;j++){const a=j*2.4,xx=Math.cos(a)*45,yy=Math.sin(a)*16;ctx.strokeStyle=j%2?'#675967':'#514c48';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx*.5,yy-20,0,-(d.size||2)*25);ctx.stroke();ctx.fillStyle=lit?'#b1a0ca':'#777673';ctx.fillRect(xx-1,yy-1,2,2);}
 }
}
const api={decorate,drawGround,drawObject,drawAdornment};root.FractureCampaignLandmarks=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

