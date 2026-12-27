'use strict';
/* Bundles the per-line voice files (assets/audio/units/**.ogg) into a few pack scripts so the whole game stays under 1000 files.
   Every byte is kept as it was; src/voice-packs.js maps each original path to [pack, offset, length] and src/audio.js reads from there.
   Run after regenerating voices:  node tools/pack-voices.cjs */
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),src=path.join(root,'assets/audio/units'),out=path.join(root,'assets/audio/packs'),LIMIT=24*1024*1024;
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):e.name.endsWith('.ogg')?[path.join(d,e.name)]:[]);
const files=walk(src),groups=new Map();
for(const f of files){const rel=path.relative(src,f).split(path.sep),key=rel[0]+'/'+rel[1];if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f);}
const packs=[];let cur=null;
for(const [key,list] of groups){const faction=key.split('/')[0],size=list.reduce((n,f)=>n+fs.statSync(f).size,0);
 if(!cur||cur.faction!==faction||cur.size+size>LIMIT){cur={faction,size:0,list:[]};packs.push(cur);}cur.size+=size;cur.list.push(...list);}
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const count={},names=[],index={};
for(const p of packs){count[p.faction]=(count[p.faction]||0)+1;const name=p.faction+'-'+count[p.faction],chunks=[];let at=0;
 for(const f of p.list){const b=fs.readFileSync(f),rel='assets/audio/units/'+path.relative(src,f).split(path.sep).join('/');index[rel]=[names.length,at,b.length];chunks.push(b);at+=b.length;}
 names.push(name);fs.writeFileSync(path.join(out,name+'.js'),"(globalThis.FracturePackData=globalThis.FracturePackData||{})['"+name+"']='"+Buffer.concat(chunks).toString('base64')+"';\n");}
fs.writeFileSync(path.join(root,'src/voice-packs.js'),"'use strict';globalThis.FractureVoicePacks={packs:"+JSON.stringify(names)+",files:"+JSON.stringify(index)+"};\n");
console.log(files.length+' voice files into '+names.length+' packs');
