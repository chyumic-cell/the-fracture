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
  else if(/infirmary|hospital|medical shelter|treatment/i.test(s.name))e.campaignVisual='hospital';
  else if(e.campaignFaction==='symbiotes'&&/relay|node|junction|anchor|trunk|growth|root/i.test(s.name))e.campaignAdornment='network';
 }
}
function drawGround(ctx,g,point,zoom){if(g.campaign)root.FractureCampaignProps?.draw(ctx,g,point,zoom,'back');}
// Camps and field hospitals are the campaign's own models; everything else is the civilization's building.
const structure=e=>e.campaignVisual==='camp'?'camp':e.campaignVisual==='hospital'?'fieldhospital':null;
function drawObject(ctx,g,e,d){
 const kind=g.campaign&&structure(e);if(!kind)return false;
 root.FractureCampaignProps.drawSprite(ctx,kind,{},0,0,clamp((d.size||1.5)/1.8,.8,1.35)*.82);return true;
}
// A Chorus junction keeps its lights while it still carries the signal and goes dark when it is cut.
function drawAdornment(ctx,g,e,d){
 if(!g.campaign||e.campaignAdornment!=='network')return;
 const dead=!!g.campaign.sites.find(s=>s.entityId===e.id)?.secured,r=(d.size||2)*21,draw=root.FractureCampaignProps.drawSprite;
 draw(ctx,'link',dead?{dead:1}:{},-r*.95,r*.12,.62);draw(ctx,'node',{small:1},r*.95,r*.2,dead?.5:.8,dead?.6:1);if(!dead)draw(ctx,'relay',{},0,r*.52,.6);
}
const api={decorate,drawGround,drawObject,drawAdornment};root.FractureCampaignLandmarks=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

