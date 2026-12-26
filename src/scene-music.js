'use strict';
/* Original chip-style music for the campaign, played by four small voices (two pulse waves, a triangle bass, noise drums)
   the way a 16-bit console would. Every tune is written out below; nothing is sampled or downloaded.
   A tune is bars of 16 steps separated by |. A lead token is note:steps, a dash is a rest. Chords name one bar each. */
(function(root){
const tracks={
 // Morning work, roads, shared bread.
 calm:{bpm:84,chords:'C Am F G C Em F G',lead:'E5:6 G5:2 C6:4 B5:4|A5:6 C6:2 E5:8|F5:4 A5:4 G5:4 F5:4|D5:6 E5:2 G5:8|E5:6 G5:2 C6:4 D6:4|B5:6 G5:2 E5:8|A5:4 G5:4 F5:4 D5:4|C5:12 -:4',arp:'x.o.y.o.x.o.y.o.',bass:'x.......y.......',duty:.25,lv:.5},
 // A repaired bridge, a kept promise.
 hope:{bpm:96,chords:'D A Bm G D A G A',lead:'F#5:4 A5:4 D6:6 C#6:2|C#6:4 B5:2 A5:2 E5:8|D6:4 C#6:4 B5:4 F#5:4|G5:6 A5:2 B5:8|A5:4 D6:4 F#6:6 E6:2|E6:4 D6:2 C#6:2 A5:8|B5:4 D6:4 G5:4 B5:4|A5:8 C#6:6 -:2',arp:'x.o.y.o.x.o.y.oy',bass:'x...x...y...x...',drum:'k.....h.s.....h.',duty:.25,lv:.5},
 // Names on a missing list.
 sorrow:{bpm:66,chords:'Am F C G Am Dm E Am',lead:'A4:6 C5:2 E5:8|F5:4 E5:4 C5:8|G5:6 E5:2 C5:4 D5:4|B4:12 -:4|C5:6 E5:2 A5:8|F5:4 D5:4 A4:8|G#4:4 B4:4 E5:4 D5:4|C5:4 B4:4 A4:8',arp:'x...o...y...o...',bass:'x...............',duty:.5,lv:.46},
 // Something in the wheat is listening.
 dread:{bpm:58,chords:'Em F Em Bb Em F Bdim Em',lead:'E4:12 F4:4|-:4 A4:4 F4:8|E4:8 B4:6 Bb4:2|Bb4:4 D5:4 F4:8|G4:12 F#4:4|F4:6 A4:2 C5:8|B4:4 D5:4 F5:8|E5:4 -:4 E4:8',arp:'x.......y.......',bass:'xx......xx......',duty:.125,lv:.42},
 // Orders, lanterns, a line that must hold.
 tense:{bpm:116,chords:'Gm Gm Eb D Gm Cm D Gm',lead:'D5:2 -:2 D5:2 Eb5:2 D5:4 -:4|Bb4:2 -:2 Bb4:2 C5:2 Bb4:4 -:4|G4:2 Bb4:2 Eb5:4 D5:4 Bb4:4|A4:4 C5:4 F#4:8|G5:2 -:2 G5:2 F5:2 D5:4 -:4|Eb5:2 -:2 Eb5:2 D5:2 C5:4 G4:4|F#4:2 A4:2 C5:4 D5:4 F#5:4|G5:8 -:8',arp:'x.o.x.o.x.o.x.o.',bass:'x.x.x.x.x.x.y.y.',drum:'k...h...k.k.h...',duty:.125,lv:.42},
 // The alarm has been rung.
 battle:{bpm:148,chords:'Em C D B Em G Am B',lead:'E5:3 E5:1 G5:2 B5:4 A5:2 G5:2 F#5:2|G5:4 E5:2 C5:2 G5:4 E5:4|F#5:3 F#5:1 A5:2 D6:4 C6:2 A5:2 F#5:2|B5:6 A5:2 F#5:4 D#5:4|E5:3 E5:1 G5:2 B5:4 E6:2 D6:2 B5:2|D6:4 B5:2 G5:2 D5:4 G5:4|C6:4 B5:2 A5:2 E5:4 A5:4|F#5:4 B5:4 D#6:6 B5:2',arp:'xoyoxoyoxoyoxoyo',bass:'x.xxx.xxx.xxy.yy',drum:'k.h.s.h.k.k.s.hh',duty:.25,lv:.42},
 // Three minds, one storm.
 storm:{bpm:126,chords:'Cm Ab Fm G Cm Eb Fm G',lead:'C5:2 Eb5:2 G5:4 F5:2 Eb5:2 D5:4|C5:2 Eb5:2 Ab5:6 G5:2 Eb5:4|F5:2 Ab5:2 C6:4 Bb5:2 Ab5:2 F5:4|G5:6 F5:2 D5:4 B4:4|C5:2 G5:2 C6:4 D6:2 C6:2 G5:4|Bb5:2 G5:2 Eb6:6 D6:2 Bb5:4|C6:4 Ab5:4 F5:4 Ab5:4|G5:4 B5:4 D6:8',arp:'xoyoyoxoxoyoyoxo',bass:'x..x..x.x..x..y.',drum:'k..k..s.k..k..s.',duty:.5,lv:.38},
 // Seals, tables, careful words.
 council:{bpm:76,chords:'F Bb C Dm Bb F C F',lead:'A4:4 C5:4 F5:6 E5:2|D5:4 F5:4 Bb5:8|G5:6 E5:2 C5:4 E5:4|F5:4 D5:4 A4:8|D5:6 F5:2 Bb5:4 A5:4|A5:4 F5:4 C5:8|G5:4 E5:4 Bb4:4 E5:4|F5:12 -:4',arp:'x...y...o...y...',bass:'x.......x...y...',drum:'k...............',duty:.5,lv:.44},
 // Tracks that should not be there.
 mystery:{bpm:78,chords:'Dm G Dm C Bb Gm A Dm',lead:'D5:4 F5:4 A5:4 G5:2 F5:2|G5:6 B4:2 D5:8|F5:4 E5:2 D5:2 A4:8|E5:4 G5:4 C5:8|D5:4 F5:4 Bb5:4 A5:4|G5:6 Bb5:2 D5:8|C#5:4 E5:4 A5:4 G5:4|F5:4 E5:4 D5:8',arp:'x..o..y.x..o..y.',bass:'x.....y.........',duty:.125,lv:.46},
 // Packs on, gate open.
 road:{bpm:104,chords:'G F C G Em C D G',lead:'G4:4 B4:2 D5:2 G5:4 D5:4|F5:4 C5:2 F5:2 A5:4 F5:4|E5:4 G5:2 E5:2 C5:4 E5:4|D5:6 B4:2 G4:8|G5:4 B5:2 G5:2 E5:4 G5:4|C6:4 G5:2 E5:2 C5:4 E5:4|F#5:4 A5:4 D5:4 F#5:4|G5:12 -:4',arp:'x.o.y.o.x.o.y.o.',bass:'x...y...x...y...',drum:'k...s.h.k...s.hh',duty:.25,lv:.46},
 // A works that thinks for itself.
 foundry:{bpm:120,chords:'Am Am F G Am C F E',lead:'A4:2 C5:2 E5:2 A5:2 E5:2 C5:2 A4:4|A4:2 C5:2 E5:2 B5:2 A5:2 E5:2 C5:4|F5:4 C5:4 A5:4 F5:4|G5:6 D5:2 B4:8|A5:2 E5:2 C5:2 E5:2 A5:2 C6:2 A5:4|G5:4 E5:4 C5:4 G5:4|A5:4 F5:4 C5:4 F5:4|G#5:8 B4:8',arp:'xyoyxyoyxyoyxyoy',bass:'x.x.y.x.x.x.y.x.',drum:'k.h.c.h.k.h.c.hh',duty:.5,lv:.36},
 // Marching and building between fights.
 field:{bpm:88,chords:'Am G F G Am C G Am',lead:'A4:8 E5:8|D5:6 B4:2 G4:8|C5:4 A4:4 F4:8|G4:4 B4:4 D5:8|E5:6 A5:2 E5:8|G5:4 E5:4 C5:8|D5:4 B4:4 G4:4 B4:4|A4:12 -:4',arp:'x...o...y...o...',bass:'x.......x.......',duty:.25,lv:.3}
};
const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11},midi=n=>{const m=/^([A-G])([#b]?)(\d)$/.exec(n);return 12*(+m[3]+1)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);},hz=m=>440*2**((m-69)/12);
const chord=c=>{const m=/^([A-G])([#b]?)(m|dim)?$/.exec(c),r=48+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);return[r,r+(m[3]?3:4),r+(m[3]==='dim'?6:7)];};
// Song data worked out once: for every step, what each voice does.
function compile(t){const chords=t.chords.split(' ').map(chord),lead=[];t.lead.split('|').forEach((bar,b)=>{let s=b*16;for(const tok of bar.trim().split(/\s+/)){const [n,l]=tok.split(':');if(n!=='-')lead[s]=[midi(n),+l];s+=+l;}if(s!==b*16+16)throw Error('Bar '+(b+1)+' is not 16 steps long');});if(lead.length>chords.length*16||t.lead.split('|').length!==chords.length)throw Error('Chords and lead differ in length');return{...t,chords,lead,steps:chords.length*16};}
let songs=null;const song=n=>(songs??=Object.fromEntries(Object.entries(tracks).map(([k,t])=>[k,compile(t)])))[n];
let ctx=null,out=null,echo=null,noise=null,waves=null,now=null,enabled=true;const debug={notes:0,track:null};
function wire(c,dest){if(ctx===c)return;ctx=c;out=ctx.createGain();out.gain.value=.0001;out.connect(dest);echo=ctx.createDelay(1);const fb=ctx.createGain(),wet=ctx.createGain();echo.delayTime.value=.27;fb.gain.value=.28;wet.gain.value=.3;echo.connect(fb);fb.connect(echo);echo.connect(wet);wet.connect(out);
 const n=ctx.createBuffer(1,ctx.sampleRate/2,ctx.sampleRate),a=n.getChannelData(0);let hold=0;for(let i=0;i<a.length;i++){if(i%5===0)hold=Math.random()*2-1;a[i]=hold;}noise=n;
 waves={};for(const d of [.125,.25,.5]){const N=24,re=new Float32Array(N),im=new Float32Array(N);for(let k=1;k<N;k++)im[k]=2/(k*Math.PI)*Math.sin(Math.PI*k*d);waves[d]=ctx.createPeriodicWave(re,im);}}
function note(bus,m,at,dur,vol,kind,duty,wet){const o=ctx.createOscillator(),g=ctx.createGain();if(kind==='tri')o.type='triangle';else o.setPeriodicWave(waves[duty]);o.frequency.setValueAtTime(hz(m),at);if(dur>.45&&kind==='lead'){const v=ctx.createOscillator(),vg=ctx.createGain();v.frequency.value=5.4;vg.gain.setValueAtTime(0,at);vg.gain.linearRampToValueAtTime(hz(m)*.007,at+.45);v.connect(vg);vg.connect(o.frequency);v.start(at);v.stop(at+dur+.05);}
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.linearRampToValueAtTime(vol*(kind==='arp'?.25:.62),at+Math.min(dur*.5,.16));g.gain.linearRampToValueAtTime(.0001,at+dur);o.connect(g);g.connect(bus);if(wet)g.connect(echo);o.start(at);o.stop(at+dur+.03);o.onended=()=>{o.disconnect();g.disconnect();};debug.notes++;}
function hit(bus,k,at){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),[type,fr,d,v]={k:['lowpass',220,.13,.55],s:['bandpass',1700,.14,.32],h:['highpass',6500,.035,.13],c:['bandpass',3600,.07,.22]}[k];s.buffer=noise;f.type=type;f.frequency.value=fr;g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.0001,at+d);s.connect(f);f.connect(g);g.connect(bus);s.start(at,Math.random()*.2);s.stop(at+d+.02);if(k==='k'){const o=ctx.createOscillator(),q=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(150,at);o.frequency.exponentialRampToValueAtTime(42,at+.12);q.gain.setValueAtTime(.5,at);q.gain.exponentialRampToValueAtTime(.0001,at+.15);o.connect(q);q.connect(bus);o.start(at);o.stop(at+.17);}s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
function step(p,at){const t=p.song,i=p.at%t.steps,s=i%16,c=t.chords[i>>4],dt=60/t.bpm/4,L=t.lead[i];if(L)note(p.bus,L[0],at,L[1]*dt*.94,.2*t.lv*2,'lead',t.duty,true);const a=t.arp?.[s];if(a&&a!=='.')note(p.bus,c[{x:0,o:1,y:2}[a]]+12,at,dt*1.9,.085,'arp',.5,true);const b=t.bass?.[s];if(b&&b!=='.'){let l=1;while(l<8&&t.bass[(s+l)%16]==='.')l++;note(p.bus,c[b==='y'?2:0]-12,at,dt*l*.96,.3,'tri');}const d=t.drum?.[s];if(d&&d!=='.')hit(p.bus,d,at);p.at++;}
/* tick(name|null): what should be sounding now. Schedules a little ahead, crossfades when the mood changes. */
function tick(name,audio){const c=audio?.context;if(!c||c.state!=='running')return;wire(c,audio.output);const t=c.currentTime,vol=enabled?audio.settings.music:0;out.gain.setTargetAtTime(Math.max(.0001,vol*1.9),t,.08);
 if((now?.name||null)!==(name||null)){if(now){now.bus.gain.cancelScheduledValues(t);now.bus.gain.setTargetAtTime(0,t,name?.35:.6);const old=now.bus;setTimeout(()=>old.disconnect(),3500);}now=null;if(name&&song(name)){const bus=c.createGain();bus.gain.setValueAtTime(.0001,t);bus.gain.setTargetAtTime(1,t,.4);bus.connect(out);now={name,song:song(name),bus,at:0,next:t+.12};}debug.track=name||null;}
 if(!now)return;if(now.next<t-.3)now.next=t+.05;const dt=60/now.song.bpm/4;let guard=0;while(now.next<t+.3&&guard++<24){step(now,now.next);now.next+=dt;}}
// The dialogue beep: one short pulse per letter, pitched for the person speaking.
function blip(audio,voice,letter){const c=audio?.context;if(!c||c.state!=='running')return;wire(c,audio.output);const [f,kind]=voice,t=c.currentTime,vary=1+((letter.toLowerCase().charCodeAt(0)*7)%5-2)*.022,o=c.createOscillator(),g=c.createGain(),v=.2*audio.settings.effects;if(kind==='tri')o.type='triangle';else o.setPeriodicWave(waves[kind==='thin'?.125:kind==='wide'?.5:.25]);o.frequency.setValueAtTime(f*vary,t);if(kind==='chirp')o.frequency.exponentialRampToValueAtTime(f*vary*1.5,t+.03);g.gain.setValueAtTime(v*(kind==='tri'?2.2:1),t);g.gain.setValueAtTime(v*(kind==='tri'?2.2:1),t+.022);g.gain.linearRampToValueAtTime(.0001,t+.042);o.connect(g);g.connect(audio.output);o.start(t);o.stop(t+.05);if(kind==='two'){const q=c.createOscillator();q.setPeriodicWave(waves[.125]);q.frequency.value=f*vary*1.189;q.connect(g);q.start(t);q.stop(t+.05);}debug.blips=(debug.blips||0)+1;}
const api={tracks,compile,tick,blip,debug,get enabled(){return enabled;},set enabled(v){enabled=v;},get playing(){return now?.name||null;}};root.FractureSceneMusic=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
