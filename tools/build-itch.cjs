#!/usr/bin/env node
// Builds the itch.io upload: dist/the-fracture-itch.zip, with index.html at the top of the zip.
// itch.io takes at most 1,000 files in an HTML game, and the unit voice lines alone are 9,612 small
// files (assets/audio), so this build leaves them out. Everything else plays the same: sound effects
// and music are generated in the browser, and a voice line whose file is absent is simply not heard.
// The archived first campaign's narration and pictures (assets/campaign) are left out too: the current campaign
// plays on the battlefield and needs no media. Built from the last commit (HEAD),
// so commit first. Dependency-free: it only needs git.
//   node tools/build-itch.cjs
const {execFileSync}=require('child_process'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist','the-fracture-itch.zip');
const include=['index.html','style.css','icon.svg','src'];
const files=execFileSync('git',['ls-files','--',...include],{cwd:root,encoding:'utf8'}).split('\n').filter(Boolean);
if(files.length>=1000)throw new Error('The itch build has '+files.length+' files; itch.io allows at most 1,000.');
fs.mkdirSync(path.dirname(out),{recursive:true});
execFileSync('git',['archive','--format=zip','-9','-o',out,'HEAD','--',...include],{cwd:root});
const head=execFileSync('git',['rev-parse','--short','HEAD'],{cwd:root,encoding:'utf8'}).trim();
console.log('Built '+path.relative(root,out)+' from '+head+': '+files.length+' files, '+(fs.statSync(out).size/1048576).toFixed(1)+' MB (unit voice lines left out).');
