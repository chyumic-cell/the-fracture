'use strict';
// Every civilization can actually obtain everything its own requirements ask for, using real player orders.
const assert=require('node:assert/strict'),D=require('../src/data'),{Game}=require('../src/simulation');
let count=0;const test=(name,fn)=>{fn();count++;console.log('PASS '+name);};

function playthrough(f){
 const other=Object.keys(D.factions).find(id=>id!==f.id),g=new Game({size:120,seed:11,layout:'coastal',factions:[f.id,other]}),p=g.players[0];
 p.explored.fill(1);p.knownNav.set(g.nav);g.map.forEach((t,i)=>p.knownTiles[i]=(t.water?128:0)|t.height);p.visible.fill(1);
 const home=g.starts[0],own=new Set(f.buildings.map(b=>b.id)),done=new Set(),give=()=>{p.stock=[1e7,1e7,1e7,1e7];};
 const research=Object.values(D.research).filter(r=>own.has(r.building)&&!['wall','deepMine'].includes(D.buildings[r.building]?.kind)),exts=Object.values(D.extensions).filter(x=>own.has(x.building));
 const hosts=type=>g.entities.filter(e=>e.owner===0&&e.type===type&&e.hp>0&&e.progress>=1);
 const finish=b=>{while(b.queue.length){const q=b.queue.shift();if(q.kind==='research'&&!p.tech.includes(q.type))p.tech.push(q.type);if(q.kind==='extension')b.extension=D.extensions[q.type].name;}};
 const place=d=>{for(let r=4;r<60;r+=1.5)for(let k=0;k<24;k++){const a=k*Math.PI/12,x=home.x+Math.cos(a)*r,y=home.y+Math.sin(a)*r;give();if(!g.placement(d.id,0,x,y,true))return g.spawnBuilding(d.id,0,x,y,true);}return null;};
 for(let changed=true;changed;){changed=false;
  for(const d of f.buildings)if(!done.has(d.id)&&d.kind!=='deepMine'&&!['wall','gate'].includes(d.kind)&&!g.missing(0,d).length&&place(d)){done.add(d.id);changed=true;}
  for(const r of research)if(!done.has(r.id))for(const h of hosts(r.building)){give();if(g.queue(h.id,r.id,'research').ok){finish(h);done.add(r.id);changed=true;break;}}
  for(const x of exts){if(done.has(x.id))continue;
   for(const h of hosts(x.building)){if(h.extension&&!x.upgradeTo)continue;give();if(g.queue(h.id,x.id,'extension').ok){h.queue=[];if(!x.upgradeTo)h.extension=x.name;done.add(x.id);changed=true;break;}}
   if(!done.has(x.id)&&!x.upgradeTo&&hosts(x.building).length&&hosts(x.building).every(h=>h.extension)&&place(D.buildings[x.building]))changed=true;}
 }
 // Exclusive choices (Decrees, Rites): each alternative must be reachable when chosen instead of its rival.
 for(const r of research)if(!done.has(r.id)&&r.excludes?.some(x=>p.tech.includes(x))){const kept=p.tech.slice();p.tech=p.tech.filter(t=>!r.excludes.includes(t));
  for(const h of hosts(r.building)){give();if(g.queue(h.id,r.id,'research').ok){h.queue=[];done.add(r.id);break;}}p.tech=kept;}
 // Research that follows an exclusive choice (a patron's power) must be reachable after making that choice.
 for(const r of research)if(!done.has(r.id)&&(r.requires||[]).some(q=>D.research[q]?.excludes)){const kept=p.tech.slice();for(const q of r.requires){const rq=D.research[q];if(rq?.excludes){p.tech=p.tech.filter(t=>!rq.excludes.includes(t));if(!p.tech.includes(q))p.tech.push(q);}}
  for(const h of hosts(r.building)){give();if(g.queue(h.id,r.id,'research').ok){h.queue=[];done.add(r.id);break;}}p.tech=kept;}
 const refused=[];
 for(const d of f.buildings)if(!done.has(d.id)&&d.kind!=='deepMine'&&!['wall','gate'].includes(d.kind))refused.push('building '+d.name);
 for(const r of research)if(!done.has(r.id))refused.push('technology '+r.name);
 for(const x of exts)if(!done.has(x.id))refused.push('extension '+x.name);
 for(const u of f.units.filter(u=>u.summonOnly)){const miss=g.missing(0,{...u,summonOnly:false});if(miss.length||!hosts(u.summonAt).length)refused.push('summoned unit '+u.name+': '+(miss.join(', ')||'no '+D.buildings[u.summonAt]?.name));}
 for(const u of f.units.filter(u=>!u.summonOnly)){let reason='no '+D.buildings[u.building]?.name;for(const h of hosts(u.building)){const host=u.extension?hosts(u.building).find(e=>e.extension===u.extension)||h:h;give();const q=g.queue(host.id,u.id);if(q.ok){host.queue=[];reason=null;break;}reason=q.reason;}
  // Captives and Biomass are earned in battle, not unlocked; everything else must be orderable.
  if(reason&&!(u.special&&f.counter&&reason.includes(f.counter)))refused.push('unit '+u.name+': '+reason);}
 return refused;
}

test('Every requirement names a real building or technology of the same civilization',()=>{for(const f of Object.values(D.factions)){const own=new Set(f.buildings.map(b=>b.id));
 for(const d of [...f.buildings,...f.units,...Object.values(D.research).filter(r=>own.has(r.building)),...Object.values(D.extensions).filter(x=>own.has(x.building))]){
  for(const r of d.requires||[]){assert(D.buildings[r]||D.research[r],d.name+' requires unknown '+r);if(D.buildings[r])assert(own.has(r),d.name+' requires another civilization\'s '+D.buildings[r].name);}
  if(d.research)assert(D.research[d.research],d.name+' needs unknown technology '+d.research);
  if(d.extension)assert(Object.values(D.extensions).some(x=>x.name===d.extension&&x.building===d.building),d.name+' needs unknown extension '+d.extension);}}});

test('All twelve civilizations can build, research, extend and train everything through real orders',()=>{for(const f of Object.values(D.factions))assert.deepEqual(playthrough(f),[],f.id);});

test('Requirement messages say whether each item is a building, technology or extension and where to get it',()=>{
 const g=new Game({size:64,seed:3,factions:['dragons','humans']}),f=D.factions.dragons,find=n=>f.buildings.find(b=>b.name===n);
 assert.deepEqual(g.requirementLabels(0,find('Furnace Forge')),['Building: Ember Well (Economy build menu)']);
 assert.equal(g.placement(find('Furnace Forge').id,0,g.starts[0].x+6,g.starts[0].y,true),'Requires Building: Ember Well (Economy build menu)');
 const bloodline=Object.values(D.research).find(r=>r.name==='Elder Bloodline');assert.deepEqual(g.requirementLabels(0,bloodline),['Technology: Draconian Scale Harness (research at Furnace Forge)']);
 const medic=D.factions.humans.units.find(u=>u.name==='Medic'),h=new Game({size:64,seed:3,factions:['humans','dragons']});
 assert(h.requirementLabels(0,medic,{type:medic.building}).includes('Extension: Medical Wing attached to this Barracks'));
 assert.equal(g.placement(f.buildings.find(b=>b.kind==='depot').id,0,g.starts[0].x+6,g.starts[0].y,true)?.includes('Requires'),false,'Economic institutions are buildable');});

console.log('TOTAL '+count+' tech tree checks passed');
