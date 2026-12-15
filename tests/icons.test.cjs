'use strict';
// Command icons: every unit and building a civilization can field has its own icon (no two alike within the
// civilization), every glyph and badge exists, and every fixed order button maps to an icon of its own.
const assert=require('node:assert/strict'),D=require('../src/data.js'),I=require('../src/icons.js');
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
test('Each civilization has one distinct icon per unit and building',()=>{
 for(const f of Object.values(D.factions)){const seen=new Map();for(const d of [...f.units,...f.buildings]){const c=I.choose(d);
  assert(I.glyphs[c.glyph],`${d.name}: glyph ${c.glyph} missing`);if(c.badge)assert(I.badges[c.badge],`${d.name}: badge ${c.badge} missing`);
  const k=I.signature(c);assert(!seen.has(k),`${f.id}: ${d.name} shares its icon with ${seen.get(k)}`);seen.set(k,d.name);}}
});
test('Signature units and buildings use the motif their name promises',()=>{
 const expect={'Lycan Training Compound':'wolf','Vampire Military Academy':'bat','Rifleman':'rifle','Acid Spitter':'acid','Blade Drone':'blade','Barracks':'rifle','Soldier Ant':'antSolid','Hellhound':'wolf'};
 const all=Object.values(D.factions).flatMap(f=>[...f.units,...f.buildings]);
 for(const [name,glyph]of Object.entries(expect))assert.equal(I.choose(all.find(d=>d.name===name)).glyph,glyph,name);
});
test('Orders have their own icons, shared by every civilization',()=>{
 const orders=['Move','Attack move','Hold position','Stop','Patrol','Field ability','Line','Column','Wedge','Circle','Scatter','Delete / demolish','Unload passengers','Release garrison','Take root','Uproot','Convert to gate','Clear mines','Select all miners','Assign workers','Trade for Credits','Auto-explore','Cancel foundation'];
 const glyphs=new Map();for(const o of orders){const g=I.forOrder(o).glyph;assert(I.glyphs[g],o+': '+g);glyphs.set(o,g);}
 const core=['Move','Attack move','Hold position','Stop','Patrol','Line','Column','Wedge','Circle','Scatter','Delete / demolish'];
 assert.equal(new Set(core.map(o=>glyphs.get(o))).size,core.length,'core orders must not share an icon');
});
test('Every tech in a building has its own icon (what it does, whom it serves, its rank)',()=>{
 const byB={};for(const r of Object.values(D.research))(byB[r.building]||=[]).push(r);
 for(const [b,rs]of Object.entries(byB)){const seen=new Map();for(const r of rs){const c=I.forResearch(r,D);assert(I.glyphs[c.glyph],r.name+': '+c.glyph);if(c.sub)assert(I.glyphs[c.sub],r.name+': '+c.sub);
  const k=I.signature(c);assert(!seen.has(k),`${b}: ${r.name} looks like ${seen.get(k)}`);seen.set(k,r.name);}}
});
test('No tech, power, ability, wing or deep-mine conversion falls back to a generic icon',()=>{
 const bad=[];for(const r of Object.values(D.research)){const c=I.forResearch(r,D);if(['research','power'].includes(c.glyph))bad.push(r.name);}
 for(const x of Object.values(D.extensions)){const c=I.forExtension(x,D);if(['build','house'].includes(c.glyph))bad.push(x.name);if(x.upgradeTo)assert.equal(c.glyph,'pick',x.name);}
 const civ=require('fs').readdirSync(__dirname+'/../src/civs').map(n=>require('fs').readFileSync(__dirname+'/../src/civs/'+n,'utf8')).join('\n');
 for(const m of civ.matchAll(/\.ability\('[^']*','[^']*','([^']*)'/g))if(I.forOrder(m[1]).glyph==='research')bad.push('ability '+m[1]);
 assert.deepEqual(bad,[]);
});
console.log(count+' icon tests passed');
