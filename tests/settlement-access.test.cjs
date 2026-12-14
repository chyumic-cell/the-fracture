'use strict';
// Neutral settlements must be usable without a Market: a bid's Credit shortfall is paid in spare goods at the market sell
// rate, recruitment needs only the settlement's allegiance, recruits appear and fight, and a merchant then trades there.
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),D=require('../src/data');
const g=new Game({factions:['humans','machines'],seed:52,size:96,neutralSettlements:true});g.players.forEach(p=>p.ai=false);
const p=g.players[0],site=g.entities.find(e=>e.kind==='building'&&D.buildings[e.type]?.kind==='neutral');assert(site,'match has a settlement');
const scout=g.entities.find(e=>e.owner===0&&e.kind==='unit');p.stock=[400,100,100,100];p.tradeCredits=0;
assert.equal(g.bidSettlement(site.id,0).ok,false,'bid needs a unit nearby');
scout.x=site.x+3;scout.y=site.y;g.updateVision();
const cost=g.settlementBidCost(0,site);assert(cost.ok&&cost.credits===0&&cost.goods.some(v=>v>0),'with no Credits the bid is priced in goods');
const before=p.stock.slice(),bid=g.bidSettlement(site.id,0);assert(bid.ok,bid.reason);assert.equal(site.allegiance,0);
cost.goods.forEach((v,r)=>assert.equal(p.stock[r],before[r]-v,'goods paid exactly'));assert(p.stock.every(v=>v>=60),'60 of each resource kept back');
console.log('PASS a settlement can be won without a Market: the Credit shortfall is paid in spare goods');
// Credits are used first.
{const h=new Game({factions:['humans','machines'],seed:52,size:96,neutralSettlements:true}),s2=h.entities.find(e=>e.kind==='building'&&D.buildings[e.type]?.kind==='neutral');h.players[0].tradeCredits=30;h.players[0].stock=[400,100,100,100];const c=h.settlementBidCost(0,s2);assert.equal(c.credits,30);assert(c.goods.reduce((a,v)=>a+v,0)>0&&c.ok);
 h.players[0].stock=[60,60,60,60];h.players[0].tradeCredits=0;assert.equal(h.settlementBidCost(0,s2).ok,false,'no spare goods, no Credits: bid unaffordable');console.log('PASS Credits are spent first; reserves are never offered');}
// Recruitment: no unit needs to stand at the settlement.
scout.x=site.x+30;scout.y=site.y;p.stock=[400,100,100,100];const id=g.settlementRoster(site)[0];
const r=g.recruitNeutral(site.id,0,id);assert(r.ok,r.reason);for(let i=0;i<300&&!g.entities.some(e=>e.owner===0&&e.type===id);i++)g.tick(.1);
const recruit=g.entities.find(e=>e.owner===0&&e.type===id);assert(recruit,'recruit appears at the settlement');assert(Math.hypot(recruit.x-site.x,recruit.y-site.y)<8);
console.log('PASS recruitment needs only the settlement\'s allegiance; the recruit appears beside it');
{const d=D.units[id],price=g.recruitCredits(0,d);p.tradeCredits=price+5;const st=p.stock.slice();assert(g.recruitNeutral(site.id,0,id).ok);assert.equal(p.tradeCredits,5,'recruit paid in Credits');assert.deepEqual(p.stock,st,'no goods used while Credits cover it');console.log('PASS settlement recruits are priced in Trade Credits ('+price+' for '+d.name+') and spend Credits first');}
// A rival outbids: recruitment stops for the old holder.
g.players[1].tradeCredits=999;const rival=g.spawnUnit('machines_u1',1,site.x-3,site.y);g.updateVision();assert(g.bidSettlement(site.id,1).ok);assert.equal(g.recruitNeutral(site.id,0,id).ok,false,'lost allegiance stops recruitment');
console.log('PASS outbid settlements stop recruiting for the previous holder');
// The AI bids and recruits when a settlement pays: tech-free units at least as good as its infantry.
{const a=new Game({factions:['humans','reptilians'],seed:17,size:200,layout:'natural',difficulty:'challenging',neutralSettlements:true});a.players.forEach(q=>q.ai=true);const ev={};const rec=a.recordMatchEvent?.bind(a);a.recordMatchEvent=(k,d)=>{if(d?.owner!=null)ev[k]=(ev[k]||0)+1;return rec?.(k,d);};
 while(a.time<1200&&!(ev.indigenousRecruited>0))a.tick(.25);assert(ev.settlementBid>0,'AI bids for a settlement');assert(ev.indigenousRecruited>0,'AI recruits there ('+JSON.stringify(ev)+')');
 console.log('PASS AI wins a settlement and recruits from it ('+ev.settlementBid+' bids, '+ev.indigenousRecruited+' recruits by '+Math.round(a.time)+' s)');}
