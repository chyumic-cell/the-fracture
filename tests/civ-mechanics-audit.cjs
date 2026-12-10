'use strict';
// Which civilization rules actually fire in real AI-vs-AI play? Wraps every hook of every civilization
// module and counts calls that change something: damage modifiers that differ from 1, incoming damage
// that changes, ability and power uses, kills, deaths, production boosts, traits researched.
//
//   node tests/civ-mechanics-audit.cjs [--seconds 1200] [--workers 4] [--only humans,night] [--out docs/civ-mechanics-audit.json]
const fs=require('fs'),{fork}=require('child_process');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>=0?process.argv[i+1]:fallback;};
// Opponents rotate so no civilization is audited against only one style.
const OPP={humans:'primates',reptilians:'wizards',machines:'insects',insects:'wizards',primates:'elders',wizards:'myth',elders:'dragons',myth:'night',dragons:'infernal',night:'symbiotes',infernal:'humans',symbiotes:'reptilians'};

function audit(spec){
 const D=require('../src/data.js'),{Game}=require('../src/simulation.js'),M=require('../src/civ-mechanics.js');
 const counts={},bump=(civ,k,n=1)=>{const c=counts[civ]??={};c[k]=(c[k]||0)+n;};
 // Per-player ledgers for "is the identity defining?": damage dealt in total and by the civilization's own
 // rules, damage taken and the part its rules healed, shielded or negated, income in total and from its
 // rules, units its rules created, and on-screen feedback.
 const L=[0,1].map(()=>({dealt:0,mechDealt:0,bonusDealt:0,taken:0,healed:0,shielded:0,negated:0,mechIncome:0,mechUnits:0,floats:0}));
 let mech=0,outMul=1;const stockSum=pl=>pl.stock.reduce((x,y)=>x+y,0);
 const g=new Game({size:spec.size,seed:spec.seed,layout:spec.layout,factions:spec.factions,difficulty:spec.difficulty,resourceAmount:2,spectate:true});
 g.players.forEach(p=>{p.ai=true;p.aiDifficulty=spec.difficulty;});
 const H=g.civHelpers||Object.getPrototypeOf(g).civHelpers,P=Object.getPrototypeOf(g);
 const own=o=>o===0||o===1?L[o]:null;
 // Hooks that move resources or create units are attributed to the civilization's rules.
 const ledgerWrap=(owner,fn)=>function(...x){const pl=g.players[owner],before=pl?stockSum(pl):0,units=g.entities.length;mech++;try{return fn.apply(this,x);}finally{mech--;if(pl){const d=stockSum(pl)-before;if(d>0&&own(owner))own(owner).mechIncome+=d;}}};
 for(const [civ,m] of Object.entries(M.civs)){
  const owners=g.players.filter(p=>p.faction===civ).map(p=>p.id);
  const wrap=(k,judge)=>{const f=m[k];if(typeof f!=='function')return;m[k]=function(...a){const r=f.apply(this,a);if(judge(r,a))bump(civ,k);return r;};};
  const fo=m.outgoing;if(fo)m.outgoing=function(...a){const r=fo.apply(this,a);if(r!==undefined&&Math.abs(r-1)>1e-9){bump(civ,'outgoing');outMul*=r;}return r;};
  const fi=m.incoming;if(fi)m.incoming=function(g2,e,v,...rest){const r=fi.call(this,g2,e,v,...rest);if(r!==v){bump(civ,'incoming');const l=own(e.owner);if(l&&v>0)l.negated+=Math.max(0,v-(r>0?r:0));}return r;};
  wrap('attackSpeed',r=>r&&Math.abs(r-1)>1e-9);wrap('speedMul',r=>r&&Math.abs(r-1)>1e-9);wrap('rangeAdd',r=>!!r);wrap('productionMul',r=>r&&Math.abs(r-1)>1e-9);
  for(const k of ['afterHit','onKill','onDeath','anyDeath','tick']){const f=m[k];if(typeof f!=='function')continue;m[k]=function(...x){const pl=x.find(v=>v&&v.stock&&v.faction===civ)||null,o=pl?pl.id:(x[1]&&x[1].owner);const before=pl?stockSum(pl):(g.players[o]?stockSum(g.players[o]):0);mech++;try{const r=f.apply(this,x);if(k!=='tick')bump(civ,k);return r;}finally{mech--;const P2=pl||g.players[o];if(P2&&P2.faction===civ){const d=stockSum(P2)-before;if(d>0&&own(P2.id))own(P2.id).mechIncome+=d;}}};}
  for(const [key,a] of Object.entries(m.abilities||{})){const use=a.use;a.use=function(g2,u,...x){mech++;const before=stockSum(g2.players[u.owner]);try{const r=use.call(this,g2,u,...x);if(r!==false)bump(civ,'ability:'+key);return r;}finally{mech--;const d=stockSum(g2.players[u.owner])-before;if(d>0&&own(u.owner))own(u.owner).mechIncome+=d;}};}
  for(const [key,a] of Object.entries(m.powers||{})){const use=a.use;a.use=function(g2,b,...x){mech++;const before=stockSum(g2.players[b.owner]);try{const r=use.call(this,g2,b,...x);if(r!==false&&r?.ok!==false)bump(civ,'power:'+key);return r;}finally{mech--;const d=stockSum(g2.players[b.owner])-before;if(d>0&&own(b.owner))own(b.owner).mechIncome+=d;}};}
 }
 // Damage: total per attacker, the part from rule damage (burns, poisons, abilities, powers, splashes)
 // and the bonus part of rule multipliers.
 // Patron bonuses (damage by unit group, damage taken) and attack-speed boosts (Stim Pack, Frenzy, Howl,
 // patron hastes) count as the civilization's rules too.
 const patronDmg=(src)=>{const pa=H.patronOf?.(g,src.owner);if(!pa?.dmg||src.kind!=='unit')return 1;const d=g.def(src);if(!d||d.worker)return 1;const gs=['all',(d.range||0)<2?'melee':'ranged'];if(!d.biological&&!d.air)gs.push('vehicle');if(d.air)gs.push('air');let k=1;for(const x of gs)if(pa.dmg[x])k=Math.max(k,pa.dmg[x]);return k;};
 const dmg=P.damage;g.damage=function(e,value,source){const hp=e?.hp??0,o=source?.owner;const outer=mech;outMul=1;const r=dmg.call(this,e,value,source);const lost=Math.max(0,hp-(e?.hp??0));if(lost>0){const l=own(o),t=own(e.owner);if(l&&this.hostile(o,e.owner)){l.dealt+=lost;if(outer)l.mechDealt+=lost;else{let k=outMul*(source?patronDmg(source):1);const f=source?.fx;if(f?.hasteUntil>this.time&&f.haste>0)k*=1+f.haste;if(k>1)l.bonusDealt+=lost*(1-1/k);}}if(t&&o!==e.owner){t.taken+=lost;const pa=H.patronOf?.(this,e.owner);if(pa?.taken&&e.kind==='unit')t.negated+=lost*(1/pa.taken-1);}}return r;};
 const usePower=P.usePower;g.usePower=function(...x){mech++;try{return usePower.apply(this,x);}finally{mech--;}};
 const hurt=H.hurt;H.hurt=function(g2,e,n,owner){const hp=e.hp;hurt.call(this,g2,e,n,owner);const lost=Math.max(0,hp-e.hp),l=own(owner),t=own(e.owner);if(lost>0&&l&&owner!==e.owner&&g2.hostile(owner,e.owner)){l.dealt+=lost;l.mechDealt+=lost;}if(lost>0&&t&&owner!==e.owner)t.taken+=lost;};
 const heal=H.heal;H.heal=function(g2,e,n){const hp=e.hp;heal.call(this,g2,e,n);const l=own(e.owner);if(l&&e.hp>hp)l.healed+=e.hp-hp;};
 const spawn=H.spawn;H.spawn=function(g2,type,owner,...x){const u=spawn.call(this,g2,type,owner,...x);if(u&&own(owner))own(owner).mechUnits++;return u;};
 const conv=H.convert;H.convert=function(g2,e,owner){if(own(owner))own(owner).mechUnits++;return conv.call(this,g2,e,owner);};
 const fl=H.float;H.float=function(g2,e,...x){const n=g2.effects.length;fl.call(this,g2,e,...x);if(g2.effects.length>n){const l=own(e.owner);if(l)l.floats++;}};
 // Shields absorbing damage count as the rules protecting the army.
 const shieldBefore=new WeakMap();
 const start=Date.now();let error=null;const timeline=[];
 try{while(g.time<spec.seconds&&g.winner===null){
   const favorBefore=g.players.map(p=>p.special||0);for(const e of g.entitiesByKind('unit'))if(e.fx?.shield>0)shieldBefore.set(e,e.fx.shield);
   g.tick(.15);
   g.players.forEach((p,i)=>{const d=(p.special||0)-favorBefore[i];if(i<2){if(d>0)L[i].favorEarned=(L[i].favorEarned||0)+d;else if(d<0)L[i].favorSpent=(L[i].favorSpent||0)-d;}});
   for(const e of g.entitiesByKind('unit')){const b=shieldBefore.get(e);if(b!==undefined){const now=e.fx?.shield||0;if(now<b){const l=own(e.owner);if(l)l.shielded+=b-now;}shieldBefore.delete(e);}}
   if(Math.floor(g.time/300)>timeline.length)timeline.push(g.players.map(p=>({t:Math.round(g.time),army:g.entities.filter(e=>e.owner===p.id&&e.kind==='unit'&&e.hp>0&&!g.def(e)?.worker).length,traits:p.tech.filter(id=>D.research[id]?.kind==='trait').length})));}}catch(e){error=String(e&&e.stack||e).slice(0,500);}
 const civ=spec.factions[0],p=g.players[0],l=L[0],gathered=p.gathered.reduce((a,b)=>a+b,0),minutes=Math.max(1,g.time/60);
 const traits=p.tech.filter(id=>D.research[id]?.kind==='trait').map(id=>D.research[id].name),f=D.factions[civ];
 const pct=(a,b)=>b>0?Math.round(a/b*1000)/10:0;
 const identity={damageShare:pct(l.mechDealt+l.bonusDealt,l.dealt),survivalShare:Math.min(100,pct(l.healed+l.shielded+l.negated,l.taken+l.shielded+l.negated)),economyShare:pct(l.mechIncome,gathered+l.mechIncome),unitsCreated:l.mechUnits,feedbackPerMinute:Math.round(l.floats/minutes*10)/10,favorPerMinute:Math.round((l.favorEarned||0)/minutes*10)/10,favorSpent:Math.round(l.favorSpent||0),activeUses:Object.entries(counts[civ]||{}).filter(([k])=>k.startsWith('ability:')||k.startsWith('power:')).reduce((n,[,v])=>n+v,0),traits:traits.length,raw:{...l,gathered:Math.round(gathered)}};
 // Defining: the rules decide a real share of fights or income, are used actively, and are visible.
 const weight=Math.max(identity.damageShare,identity.survivalShare,identity.economyShare*1.5)+Math.min(10,identity.unitsCreated);
 identity.verdict=weight>=20&&identity.activeUses>=3&&identity.feedbackPerMinute>=2?'defining':weight>=10?'noticeable':'footnote';
 const abilityUnits=f.units.filter(u=>u.ability).map(u=>({unit:u.name,ability:u.ability,alive:g.entities.filter(e=>e.owner===0&&e.type===u.id&&e.hp>0).length}));
 const powers=f.buildings.flatMap(b=>(b.powers||[]).map(x=>({building:b.name,power:x.key,built:g.entities.some(e=>e.owner===0&&e.type===b.id&&e.progress>=1)})));
 return{civ,opponent:spec.factions[1],layout:spec.layout,seconds:Math.round(g.time),winner:g.winner===null?null:spec.factions[g.winner],identity,counts:counts[civ]||{},traits,traitTotal:f.research.filter(r=>r.kind==='trait').length,abilityUnits,powers,timeline,wallMs:Date.now()-start,error};
}
if(process.send&&process.argv.includes('--worker')){process.on('message',s=>{let r;try{r=audit(s);}catch(e){r={civ:s.factions[0],error:String(e&&e.stack||e)};}process.send(r);});return;}
const D=require('../src/data.js'),civs=arg('only')?arg('only').split(','):Object.keys(D.factions),seconds=Number(arg('seconds',1200)),workers=Number(arg('workers',4)),out=arg('out','docs/civ-mechanics-audit.json'),layout=arg('layout','natural');
const specs=civs.map((c,i)=>({factions:[c,OPP[c]],layout,seed:4100+i,size:Number(arg('size',100)),seconds,difficulty:arg('difficulty','standard')}));
const results=[];let next=0;
function launch(){const w=fork(__filename,['--worker'],{stdio:['ignore','inherit','inherit','ipc']});const feed=()=>{if(next>=specs.length)return w.kill();w.send(specs[next++]);};w.on('message',r=>{results.push(r);fs.writeFileSync(out,JSON.stringify(results,null,1));const I=r.identity||{};console.log(`${r.civ} vs ${r.opponent}: ${r.winner??'time limit'} at ${r.seconds}s, traits ${r.traits?.length}/${r.traitTotal}, ${Math.round((r.wallMs||0)/1000)}s wall${r.error?' ERROR '+r.error.slice(0,120):''}\n  IDENTITY ${(I.verdict||'?').toUpperCase()}: damage ${I.damageShare}% | survival ${I.survivalShare}% | economy ${I.economyShare}% | units made ${I.unitsCreated} | active uses ${I.activeUses} | feedback ${I.feedbackPerMinute}/min | favor +${I.favorPerMinute}/min, spent ${I.favorSpent}\n  fired: ${Object.entries(r.counts||{}).map(([k,v])=>k+'='+v).join(' ')||'nothing'}\n  ability units: ${(r.abilityUnits||[]).map(a=>a.unit+'('+a.trained+')').join(', ')}\n  powers: ${(r.powers||[]).map(x=>x.power+(x.built?'':' (building never built)')).join(', ')}`);feed();});feed();}
// Personality fingerprints: how each civilization wins fights and runs its economy. Numeric profile
// (damage, survival, economy and favor shares, units its rules create) plus the set of rules and
// abilities that actually fired. Two civilizations whose fingerprints are too alike are flagged.
function fingerprints(rs){const ok=rs.filter(r=>r.identity);const vec=r=>{const I=r.identity;return[I.damageShare/100,I.survivalShare/100,I.economyShare/100*1.5,Math.min(1,I.unitsCreated/10),Math.min(1,(I.favorPerMinute||0)/10),Math.min(1,I.activeUses/150)];};
 const keys=r=>new Set(Object.keys(r.counts||{}).map(k=>k.startsWith('ability:')||k.startsWith('power:')?r.civ+':'+k:k));
 const pairs=[];for(let i=0;i<ok.length;i++)for(let j=i+1;j<ok.length;j++){const a=vec(ok[i]),b=vec(ok[j]),d=Math.sqrt(a.reduce((s,v,k)=>s+(v-b[k])**2,0));const A=keys(ok[i]),B=keys(ok[j]),inter=[...A].filter(k=>B.has(k)).length,union=new Set([...A,...B]).size||1;pairs.push({a:ok[i].civ,b:ok[j].civ,profileDistance:Math.round(d*100)/100,sharedRules:Math.round(inter/union*100)/100});}
 pairs.sort((x,y)=>(x.profileDistance+(1-x.sharedRules))-(y.profileDistance+(1-y.sharedRules)));return pairs;}
process.on('exit',()=>{if(results.length<specs.length)return;const pairs=fingerprints(results);fs.writeFileSync(out,JSON.stringify({results,fingerprints:pairs},null,1));
 console.log('\nClosest personality pairs (profile distance; share of rule types in common):');for(const x of pairs.slice(0,6))console.log('  '+x.a+' / '+x.b+': distance '+x.profileDistance+', shared '+Math.round(x.sharedRules*100)+'%'+(x.profileDistance<.12&&x.sharedRules>.6?'  <- TOO ALIKE':''));
 const v={};for(const r of results)v[r.identity?.verdict||'error']=(v[r.identity?.verdict||'error']||0)+1;console.log('Verdicts:',JSON.stringify(v));});
for(let i=0;i<Math.min(workers,specs.length);i++)launch();
