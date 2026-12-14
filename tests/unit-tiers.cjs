'use strict';
// Do advanced units pay off? For every civilization, units from basic to advanced (by the tech they need), with combat
// power per full cost. Power follows the square law: a group's strength grows with damage per second x health, so
// sqrt(dps x effective health) is linear in numbers and comparable with cost. Effective health counts armor against a
// typical 12-damage hit; range adds a little (ranged units fire while closing). Flags an advanced unit that is not
// clearly stronger per cost than the civilization's basic line. Healers, scouts, workers and transports are skipped.
//   node tests/unit-tiers.cjs [--only dragons]
const D=require('../src/data.js');
const price=c=>c?c[0]+c[1]*1.5+c[2]*1.5+c[3]*3:0;
const techCost=(ids,seen=new Set())=>{let v=0;for(const id of ids||[]){if(!id||seen.has(id))continue;seen.add(id);const d=D.buildings[id]||D.research[id]||D.extensions?.[id];if(!d)continue;v+=price(d.cost)+(d.time||0)*2.5+techCost(d.requires,seen)+(d.building&&!D.buildings[id]?techCost([d.building],seen):0);}return v;};
const tech=u=>techCost([u.building,...(u.requires||[]),u.research,u.extension].filter(Boolean));
const full=u=>{const b=u.brood||1;return (price(u.cost)+(u.time||0)*2.5)/b+(u.pop||1)*12+tech(u)/25/b;};
const power=u=>{const hp=u.hp,dmg=u.damage,dps=dmg/(u.cooldown||1.25)*(u.splash?1.4:1),eh=hp*12/Math.max(1,12-(u.armor||0));return Math.sqrt(dps*eh)*(1+Math.min(8,u.range||1)*.04);};
const only=process.argv.includes('--only')?process.argv[process.argv.indexOf('--only')+1]:null;
const rows=[];
for(const [fid,f] of Object.entries(D.factions)){if(only&&fid!==only)continue;
 const us=f.units.filter(u=>u.damage>0&&!u.worker&&!['scout','support','merchant'].includes(u.role)&&!u.transport&&!u.naval&&!u.summonOnly&&!u.retired);
 const list=us.map(u=>({u,tech:tech(u),full:full(u),eff:power(u)/full(u)})).sort((a,b)=>a.tech-b.tech);
 const basic=list.slice(0,3),base=basic.reduce((n,r)=>n+r.eff,0)/basic.length;
 console.log('\n'+f.name+' (basic-line efficiency '+base.toFixed(3)+')');
 for(const r of list){const rel=r.eff/base,adv=r.tech>list[2].tech*1.6;const flag=adv&&rel<1.05?'  <- advanced but not stronger per cost':!adv&&rel<.75?'  <- weak basic unit':'';
  console.log('  '+r.u.name.padEnd(26),r.u.role.padEnd(8),'tech',String(Math.round(r.tech)).padStart(5),'full cost',String(Math.round(r.full)).padStart(4),'power/cost x'+rel.toFixed(2)+flag);rows.push({f:fid,name:r.u.name,rel,adv});}}
const bad=rows.filter(r=>r.adv&&r.rel<1.05);console.log('\n'+bad.length+' advanced units are not stronger per full cost than their basic line.');
