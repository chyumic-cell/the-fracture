#!/usr/bin/env node
// Unit voice lines live in assets/audio/voices, one file per civilization, instead of 9,612 separate .ogg files (itch.io
// takes at most 1,000 files). Recordings are stored byte for byte; identical ones are stored once. Each pack is a script
// because a page opened straight from disk may load scripts but not fetch other files.
//   node tools/pack-voices.cjs            assets/audio/units/**.ogg -> assets/audio/voices/*.js
//   node tools/pack-voices.cjs --unpack   the other way, for the recording tools in tests/ (that folder is git-ignored)
// The commander's warnings are a pack of their own, since every civilization hears them.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),loose=path.join(root,'assets/audio/units'),packs=path.join(root,'assets/audio/voices'),folder=group=>group==='commander'?'humans/commander':group;
if(process.argv.includes('--unpack')){
 let n=0;globalThis.FractureVoicePacks={add(group,pack){for(const [name,i] of Object.entries(pack.lines)){const file=path.join(loose,folder(group),name+'.ogg');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(pack.clips[i],'base64'));n++;}}};
 for(const f of fs.readdirSync(packs).filter(f=>f.endsWith('.js')))require(path.join(packs,f));
 console.log('Unpacked '+n+' voice files.');
}else{
 require(path.join(root,'src/voice-bank.js'));const bank=globalThis.FractureVoiceBank,groups={};
 const take=line=>{const m=/^assets\/audio\/units\/(?:humans\/(?=commander))?([^/]+)\/(.+)\.ogg$/.exec(line.path),n=line.layers||1;for(let i=0;i<n;i++)(groups[m[1]]??=new Set()).add(m[2]+(n>1?'-layer'+i:''));};
 for(const u of Object.values(bank.units))for(const lines of Object.values(u.categories))lines.forEach(take);
 for(const lines of Object.values(bank.alerts))lines.forEach(take);
 // Read everything before writing, so a missing recording leaves the existing packs alone.
 const out=Object.entries(groups).map(([group,names])=>{const seen=new Map(),clips=[],lines={};for(const name of [...names].sort()){const data=fs.readFileSync(path.join(loose,folder(group),name+'.ogg')),h=crypto.createHash('sha256').update(data).digest('hex');if(!seen.has(h)){seen.set(h,clips.length);clips.push(data.toString('base64'));}lines[name]=seen.get(h);}return[group,{lines,clips}];});
 fs.mkdirSync(packs,{recursive:true});let total=0;
 for(const [group,pack] of out){const text='FractureVoicePacks.add('+JSON.stringify(group)+','+JSON.stringify(pack)+');\n';fs.writeFileSync(path.join(packs,group+'.js'),text);total+=text.length;console.log(group.padEnd(12),Object.keys(pack.lines).length+' lines,',pack.clips.length+' recordings,',(text.length/1e6).toFixed(1)+' MB');}
 console.log(out.length+' files, '+(total/1e6).toFixed(1)+' MB');
}
