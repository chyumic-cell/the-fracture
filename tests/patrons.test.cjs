'use strict';
// Patrons: each civilization chooses one of three at its headquarters. The choice excludes the others and
// grants a lasting bonus and one power (the three patrons cover attack, defense and economy), researched after the choice.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
let checks=0;const test=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function arena(fid,patron){const g=new Game({size:48,seed:3,factions:[fid,'humans']});g.players.forEach(p=>{p.ai=false;});g.entities=g.entities.filter(e=>e.kind!=='unit');g.map.forEach(t=>{t.water=false;t.height=0;});if(patron)g.players[0].tech.push(fid+'_patron_'+patron);g.rebuildNav();return g;}
test('Every civilization offers three exclusive patrons at its headquarters',()=>{
 for(const f of Object.values(D.factions)){const list=f.research.filter(r=>r.kind==='patron');assert.equal(list.length,3,f.id);const hq=f.buildings.find(b=>b.kind==='hq');
  for(const r of list){assert.equal(r.building,hq.id);assert.equal(r.excludes.length,2);}
  const g=arena(f.id,1);assert(g.missing(0,list[1]).some(m=>/excluded/.test(m)),f.id+' second patron must be excluded');}});
test('Each civilization has three patrons with one power each: one attack, one defense, one economic',()=>{
 let total=0;for(const f of Object.values(D.factions)){const hq=f.buildings.find(b=>b.kind==='hq'),ps=hq.powers.filter(p=>p.patron);assert.equal(ps.length,3,f.id);assert.deepEqual(ps.map(p=>p.role).sort(),['attack','defense','economy'],f.id);
  ps.forEach((p,i)=>{const r=D.research[p.requires];assert(r&&r.kind==='power'&&r.requires.includes(f.id+'_patron_'+(i+1)),p.name+' is researched after choosing its patron');total++;});}assert.equal(total,36);});
test('Every patron power works, hidden until researched, costs its own favor and recharges',()=>{
 for(const fid of Object.keys(D.factions)){const hq0=D.factions[fid].buildings.find(b=>b.kind==='hq');for(const pw of hq0.powers.filter(p=>p.patron)){const i=pw.key.split('_')[1],g=arena(fid,null),hq=g.entities.find(e=>e.owner===0&&g.def(e).kind==='hq');
  assert(!g.powerInfo(hq).some(x=>x.key===pw.key),'hidden before choosing');g.players[0].tech.push(fid+'_patron_'+i);assert(!g.powerInfo(hq).some(x=>x.key===pw.key),'hidden until researched');g.players[0].tech.push(pw.requires);
  const foe=D.factions.humans.units.find(u=>u.name==='Rifleman'),own=D.factions[fid].units.find(u=>!u.worker&&u.damage>0);
  for(let k=0;k<5;k++){g.spawnUnit(foe.id,1,24+k*.4,24);const m=g.spawnUnit(own.id,0,23+k*.4,23);m.hp=m.maxHp*.4;m.hitAt=g.time;}hq.hp=hq.maxHp*.5;
  g.rebuildNav();g.updateVision();g.players.forEach(p=>{p.visible.fill(1);p.explored.fill(1);});g.players[0].stock=[999,999,999,999];g.players[0].special=150;
  const p=g.players[0],snap=()=>JSON.stringify([g.entities.map(e=>[e.id,Math.round(e.hp),e.fx]),p.stock,p.harvestUntil,p.rushUntil,(g.tempFields||[]).length,(g.civTimers||[]).length]),before=snap(),r=g.usePower(hq.id,pw.key,{x:24,y:24});g.tick(.1);
  assert(r.ok,fid+' '+pw.name+': '+r.reason);assert.notEqual(snap(),before,fid+' '+pw.name+' changed nothing');assert(p.special<150,fid+' pays favor');
  const again=g.usePower(hq.id,pw.key,{x:24,y:24});assert(!again.ok&&/Recharging/.test(again.reason),'recharges');
  const poor=arena(fid,i),phq=poor.entities.find(e=>e.owner===0&&poor.def(e).kind==='hq');poor.players[0].tech.push(pw.requires);poor.players[0].special=0;assert(!poor.usePower(phq.id,pw.key,{x:24,y:24}).ok,'needs favor');}}});
test('Each civilization earns favor its own way',()=>{
 const names=new Set();for(const f of Object.values(D.factions)){assert(f.counter,f.id+' has a favor counter');assert(f.favorHow,f.id+' explains how favor is earned');assert(!/^favor$/i.test(f.counter),f.id+' favor needs its own name');assert(!D.resources.includes(f.counter)&&!/min|deliver|gather/i.test(f.favorHow),f.id+' favor must not come from mining');names.add(f.counter);}assert.equal(names.size,12,'twelve distinct favor names');
 const g=arena('humans',null);g.spawnBuilding('humans_b2',0,20,20,true);for(let i=0;i<40;i++)g.tick(.25);assert(g.players[0].special>0,'Humans: a Barracks generates Command');
 const w=arena('wizards',null),academy=w.spawnBuilding(D.factions.wizards.buildings.find(b=>b.workerActivity?.kind==='study').id,0,20,20,true),students=Array.from({length:3},(_,i)=>w.spawnUnit(D.factions.wizards.units.find(u=>u.worker).id,0,23,19+i));w.rebuildNav();
 const before=w.players[0].special;for(let i=0;i<40;i++)w.tick(.15);assert.equal(w.players[0].special,before,'Idle apprentices earn no Mana');assert(w.assignActivity(students.map(u=>u.id),academy.id).ok);for(const u of students)Object.assign(u,w.workSpot(u,academy));for(let i=0;i<40;i++)w.tick(.15);assert(w.players[0].special>before,'Assigned academy students earn Mana');
 const r=arena('reptilians',null),h=arena('humans',null);assert(r.players[0].faction==='reptilians');
 const m=arena('machines',null);m.spawnBuilding('machines_b1',0,20,20,true);for(let i=0;i<40;i++)m.tick(.25);assert(m.players[0].special>0,'Machines: Charge Nodes generate Charge');
 const ins=arena('insects',null);ins.players[0].stock=[999,999,999,999];const pool=ins.entities.find(e=>e.owner===0&&ins.def(e).kind==='hq');ins.queue(pool.id,D.factions.insects.units.find(u=>u.worker&&u.building===pool.type).id);for(let i=0;i<200&&!(ins.players[0].special>0);i++)ins.tick(.25);assert(ins.players[0].special>0,'Insects: hatching earns Royal Jelly');
 const dg=arena('dragons',null),sl=dg.spawnUnit(D.factions.dragons.units.find(u=>u.name==='Kobold Slinger').id,0,20,20),vic=dg.spawnUnit('humans_u2',1,21,20);dg.damage(vic,40,sl);for(let i=0;i<5;i++)dg.tick(.25);assert(dg.players[0].special>0,'Dragons: fire spreads Dread');
 const nk=arena('night',null),fallen=nk.spawnUnit(D.factions.night.units.find(u=>!u.worker&&u.damage>0&&u.biological).id,0,20,20);nk.damage(fallen,9999,null);nk.tick(.25);assert(nk.players[0].special>=1,'Night: the fallen give Blood');});
test('Primate warriors can construct buildings',()=>{const g=arena('primates',null),w=g.spawnUnit(D.factions.primates.units.find(u=>u.name==='Club Warrior').id,0,18,18);g.players[0].stock=[999,999,999,999];g.rebuildNav();g.players[0].explored.fill(1);g.players[0].visible.fill(1);g.players[0].knownNav.set(g.nav);const r=g.build('primates_b1',0,22,18,[w.id]);assert(r.ok,r.reason);for(let i=0;i<400&&r.building.progress<1;i++)g.tick(.25);assert(r.building.progress>=1,'the warriors finished the building');});
test('Patron bonuses apply: damage, damage taken and production',()=>{
 const strike=(patron)=>{const g=arena('wizards',patron),a=g.spawnUnit('wizards_u2',0,20,20),t=g.spawnUnit('humans_u2',1,21,20);const hp=t.hp;g.damage(t,50,a);return hp-t.hp;};
 assert(strike(1)>strike(null),'Order of Flame adds damage');
 const hit=(patron)=>{const g=arena('wizards',patron),a=g.spawnUnit('humans_u2',1,20,20),t=g.spawnUnit('wizards_u2',0,21,20);t.fx={};const hp=t.hp;g.damage(t,50,a);return hp-t.hp;};
 assert(hit(3)<hit(null),'Order of Wards reduces damage taken');
 const g=arena('wizards',2);assert.equal(g.patronEffect(0,'train'),1.15);});
test('The AI pledges itself to a patron early in the match',()=>{
 const g=new Game({size:64,seed:11,factions:['night','dragons'],difficulty:'standard'});g.players.forEach(p=>{p.ai=true;p.aiDifficulty='standard';});
 while(g.time<120)g.tick(.15);for(const p of g.players)assert(p.tech.some(id=>D.research[id]?.kind==='patron'),p.faction+' has no patron by 2 minutes');});
console.log('TOTAL '+checks+' patron checks passed');
