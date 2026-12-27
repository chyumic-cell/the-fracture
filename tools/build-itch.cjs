#!/usr/bin/env node
// Builds the itch.io upload: dist/the-fracture-itch.zip, with index.html at the top of the zip.
// This is the whole playable game, the same files GitHub's main branch holds: the page, the sources and the
// unit voice lines (bundled by tools/pack-voices.cjs into 13 pack files, so the game is far under itch.io's
// 1,000-file limit). Documentation, tests and reference art are not needed to play and are not in the zip.
// Built from the last commit (HEAD), so commit first, then commit the zip. Dependency-free: it only needs git.
//   node tools/build-itch.cjs
const {execFileSync}=require('child_process'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist','the-fracture-itch.zip');
const include=['index.html','style.css','icon.svg','src','assets/audio/packs'];
const files=execFileSync('git',['ls-files','--',...include],{cwd:root,encoding:'utf8'}).split('\n').filter(Boolean);
if(files.length>=1000)throw new Error('The itch build has '+files.length+' files; itch.io allows at most 1,000.');
fs.mkdirSync(path.dirname(out),{recursive:true});
execFileSync('git',['archive','--format=zip','-9','-o',out,'HEAD','--',...include],{cwd:root});
const head=execFileSync('git',['rev-parse','--short','HEAD'],{cwd:root,encoding:'utf8'}).trim();
console.log('Built '+path.relative(root,out)+' from '+head+': '+files.length+' files, '+(fs.statSync(out).size/1048576).toFixed(1)+' MB (with every unit voice line).');
