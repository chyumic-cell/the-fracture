'use strict';
(function(root){
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const allies=(g,p)=>g.players.filter(a=>a.id!==p.id&&a.team===p.team);
function prepare(g,p,ctx){
 tradePartners(g,p,ctx);
 if(ctx.config.id==='gentle')return;
 const ids=new Set(allies(g,p).map(a=>a.id));if(!ids.size)return;
 const friendly=g.entities.filter(e=>ids.has(e.owner)&&e.hp>0);
 ctx.alliedAnchors=friendly.filter(e=>e.kind==='building'&&e.progress>=1&&['hq','extractor','deepMine'].includes(g.def(e).kind));
 ctx.alliedMilitary=friendly.filter(e=>e.kind==='unit'&&!e.embarkedBy&&!e.returning&&!e.aiLogistics&&g.def(e).damage>0&&!g.def(e).worker);
 // Shared vision is supplied by the normal team fog rules. Use only already-known objectives.
 const operations=allies(g,p).map(a=>a.operation).filter(o=>o&&['assemble','advance'].includes(o.phase)&&g.time-o.changed<120);
 const preferred=ctx.targets.find(t=>operations.some(o=>o.target.id===t.id)&&t.score>=(ctx.targets[0]?.score||0)-65);
 if(preferred){ctx.targets=[preferred,...ctx.targets.filter(t=>t!==preferred)];ctx.target=preferred;}
}
function schedule(g,p){const op=p.operation;if(!op)return;const partners=allies(g,p).map(a=>a.operation).filter(o=>o?.phase==='assemble'&&o.target.id===op.target.id&&o.teamLaunchAt>g.time);op.teamLaunchAt=partners.length?Math.min(...partners.map(o=>o.teamLaunchAt)):g.time+15;}
function waiting(g,p){const op=p.operation;if(!op||g.time>=(op.teamLaunchAt||0))return false;
 return allies(g,p).some(a=>{const other=a.operation;if(other?.phase!=='assemble'||other.target.id!==op.target.id)return false;const us=other.ids.map(id=>g.entity(id)).filter(u=>u&&u.hp>0&&!u.embarkedBy);return us.length&&us.filter(u=>dist(u,other.rally)<5).length<us.length*.7;});
}
function tradePartners(g,p,ctx){
 if(g.time<(p.nextAlliedTradeReview||0))return;p.nextAlliedTradeReview=g.time+30;
 const merchants=ctx.own.filter(u=>u.kind==='unit'&&['merchant','navalMerchant'].includes(g.def(u).role)&&!u.embarkedBy);
 for(const u of merchants){const from=g.entity(u.order?.from)||ctx.ready.find(b=>g.def(b).kind===g.tradePortKind(u));if(!from)continue;
 const current=g.entity(u.order?.to);let best=null,value=0;
 const ports=g.entities.filter(b=>b.owner!==p.id&&g.known(p.id,b)&&g.validTradePort(u,b)&&dist(from,b)>=8).sort((a,b)=>g.tradeIncome(from,b)-g.tradeIncome(from,a)).slice(0,6);
 const origin=g.tradeLeg(u,from);if(!origin)continue;const probe={...u,...origin.point};
 if(current){const leg=g.tradeLeg(probe,current);if(leg)value=g.tradeIncome(from,current)/Math.max(8,leg.length)*1.2;}
 for(const port of ports){const leg=g.tradeLeg(probe,port);if(!leg)continue;const score=g.tradeIncome(from,port)/Math.max(8,leg.length);if(score>value){value=score;best=port;}}
 if(best)g.order([u.id],{kind:'trade',target:best.id});
 }
}
root.FractureAITeams={prepare,schedule,waiting,tradePartners};if(typeof module!=='undefined')module.exports=root.FractureAITeams;
})(typeof window!=='undefined'?window:globalThis);
