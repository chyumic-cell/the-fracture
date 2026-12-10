'use strict';
// Civilization tree: a readable plan of every building, the units it trains, its technologies by tier, its
// extensions and upgrades, and its powers, laid out left to right in the order buildings unlock each other,
// with lines from each building to the ones it requires. Opens over the game or the menus; any civilization.
(function(root){
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const RES=['Ore','Oil','Aetherite','Rift'];
const price=c=>(c||[]).map((v,i)=>v?v+' '+RES[i]:'').filter(Boolean).join(' · ')||'free';
let host=null,current=null;
function style(){if(document.getElementById('civTreeStyle'))return;const st=document.createElement('style');st.id='civTreeStyle';st.textContent=`
#civTree{position:fixed;inset:0;z-index:60;background:radial-gradient(ellipse at top,#1d1a12 0%,#0b0c0d 70%);color:#e8dcc0;font:12px Georgia,serif;display:flex;flex-direction:column}
#civTree header{display:flex;align-items:center;gap:14px;padding:12px 18px;border-bottom:1px solid #5a4a28;background:#0f0e0b}
#civTree header h2{margin:0;font:600 18px Georgia,serif;letter-spacing:.2em;color:#e7c983}
#civTree header select{max-width:260px;background:#1a1710;color:#f3e6c4;border:1px solid #6b5a33;font:13px Georgia,serif;padding:4px 8px}
#civTree header .legend{display:flex;gap:10px;margin-left:auto;font-size:11px;color:#b9ad92}
#civTree header .legend i{display:inline-block;width:10px;height:10px;margin-right:4px;vertical-align:-1px;border-radius:2px}
#civTree header button{background:#2a2416;color:#f3e6c4;border:1px solid #9c8346;padding:6px 14px;font:600 12px Georgia,serif;cursor:pointer}
#civTree .intro{padding:8px 18px;color:#b9ad92;border-bottom:1px solid #2a2418;line-height:1.4}
#civTree .scroll{flex:1;overflow:auto;position:relative}
#civTree .stages{display:flex;gap:46px;padding:22px 28px 40px;align-items:flex-start;position:relative;min-width:max-content}
#civTree .stage{display:flex;flex-direction:column;gap:18px;width:250px}
#civTree .stage>h4{margin:0 0 -6px;font:600 10px Georgia,serif;letter-spacing:.2em;color:#8c7a50;text-transform:uppercase}
#civTree .card{background:linear-gradient(#1e1b13,#151410);border:1px solid #5a4a28;box-shadow:0 4px 14px #0008;position:relative;z-index:1}
#civTree .card>.head{padding:7px 9px;border-bottom:1px solid #3a3222;background:#241f14}
#civTree .card>.head b{font-size:13px;color:#f3e6c4;letter-spacing:.04em}
#civTree .card>.head small{display:block;color:#a99a76;margin-top:2px}
#civTree .sec{padding:5px 8px 7px;border-top:1px solid #241f16}
#civTree .sec>em{display:block;font:600 9px Georgia,serif;letter-spacing:.16em;color:#8c7a50;text-transform:uppercase;font-style:normal;margin-bottom:4px}
#civTree .row{display:flex;flex-wrap:wrap;gap:4px}
#civTree .n{padding:3px 6px;border-radius:2px;font-size:11px;line-height:1.25;cursor:help;border:1px solid transparent;max-width:226px}
#civTree .n.unit{background:#20324a;border-color:#3d5f86;color:#dce9f7}
#civTree .n.tech{background:#2c2a16;border-color:#6b6230;color:#efe7bd}
#civTree .n.patron{background:#3a2140;border-color:#7a4a86;color:#f0dcf5}
#civTree .n.power{background:#40231a;border-color:#8a4a32;color:#f8e0d4}
#civTree .n.ext{background:#1e3a2c;border-color:#3f7a5a;color:#d8f2e2}
#civTree .n.special{display:block;margin-top:2px;color:#b9ad92;font-size:10px;border:0;padding:0}
#civTree svg.links{position:absolute;left:0;top:0;pointer-events:none;z-index:0}`;document.head.appendChild(st);}
function tierOf(r){return r.tier||1;}
function render(fid){const D=root.FD,f=D.factions[fid];current=fid;
 const bs=f.buildings.filter(b=>!['deepMine'].includes(b.kind));const byId=new Map(bs.map(b=>[b.id,b]));
 const depth=new Map();const dep=b=>{if(depth.has(b.id))return depth.get(b.id);depth.set(b.id,0);let d=0;for(const r of b.requires||[]){const x=byId.get(r);if(x)d=Math.max(d,dep(x)+1);}depth.set(b.id,d);return d;};bs.forEach(dep);
 const stages=[];for(const b of bs)(stages[depth.get(b.id)]??=[]).push(b);
 const research=b=>f.research.filter(r=>r.building===b.id&&r.kind!=='patron'&&r.kind!=='power');
 const node=(cls,name,tip)=>`<span class="n ${cls}" title="${esc(tip)}">${esc(name)}</span>`;
 const card=b=>{const units=f.units.filter(u=>u.building===b.id&&!u.summonOnly);const techs=research(b);const exts=f.extensions.filter(x=>x.building===b.id);const pw=b.powers||[];
  const patrons=f.research.filter(r=>r.building===b.id&&r.kind==='patron');const powerR=f.research.filter(r=>r.building===b.id&&r.kind==='power');
  let h=`<div class="card" data-id="${b.id}"><div class="head"><b>${esc(b.name)}</b><small>${esc(price(b.cost))}${(b.requires||[]).length?' · needs '+esc(b.requires.map(r=>D.buildings[r]?.name||r).join(', ')):''}</small></div>`;
  if(units.length)h+=`<div class="sec"><em>Trains</em><div class="row">${units.map(u=>node('unit',u.name+(u.brood?' ×'+u.brood:''),u.name+' — '+price(u.cost)+'\nHP '+u.hp+' · damage '+u.damage+' · range '+u.range+(u.requires?.length?'\nNeeds: '+u.requires.map(r=>D.research[r]?.name||r).join(', '):'')+(u.abilityName?'\nSpecial: '+u.abilityName+' — '+u.abilityText:'')+(u.traitText?.length?'\n'+u.traitText.join('\n'):''))).join('')}</div></div>`;
  for(const t of [...new Set(techs.map(tierOf))].sort((a,c)=>a-c))h+=`<div class="sec"><em>Tier ${t} technologies</em><div class="row">${techs.filter(r=>tierOf(r)===t).map(r=>node('tech',r.name,r.name+' — '+price(r.cost)+', '+r.time+' s\n'+(r.description||'')+(r.requires?.length?'\nNeeds: '+r.requires.map(q=>D.research[q]?.name||D.buildings[q]?.name||q).join(', '):''))).join('')}</div></div>`;
  if(exts.length)h+=`<div class="sec"><em>Extensions and upgrades</em><div class="row">${exts.map(x=>node('ext',x.name,x.name+' — '+price(x.cost)+(x.description?'\n'+x.description:''))).join('')}</div></div>`;
  if(patrons.length)h+=`<div class="sec"><em>Patrons (choose one)</em><div class="row">${patrons.map(r=>node('patron',r.name.replace('Patron: ',''),r.description||'')).join('')}</div></div>`;
  if(pw.length)h+=`<div class="sec"><em>Powers (researched here)</em><div class="row">${pw.map(p=>{const r=powerR.find(x=>x.id===p.requires)||D.research[p.requires];return node('power',p.name+(p.role?' ('+p.role+')':''),p.name+'\n'+(p.description||'')+(r?'\nResearch: '+price(r.cost)+(r.requires?.length?' after '+r.requires.map(q=>(D.research[q]?.name||q).replace('Patron: ','')).join(', '):''):''));}).join('')}</div></div>`;
  return h+'</div>';};
 const civs=Object.values(D.factions);
 host.innerHTML=`<header><h2>CIVILIZATION TREE</h2><select>${civs.map(c=>`<option value="${c.id}" ${c.id===fid?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
  <div class="legend"><span><i style="background:#3d5f86"></i>Unit</span><span><i style="background:#6b6230"></i>Technology</span><span><i style="background:#3f7a5a"></i>Extension</span><span><i style="background:#7a4a86"></i>Patron</span><span><i style="background:#8a4a32"></i>Power</span></div><button>Close (T)</button></header>
  <div class="intro">${esc(f.identity||f.description||'')} Buildings unlock left to right; lines show what each building needs. Hover anything for details.${f.counter?' Favor: '+esc(f.counter)+' — '+esc(f.favorHow||''):''}</div>
  <div class="scroll"><div class="stages">${stages.map((list,i)=>`<div class="stage"><h4>${i===0?'Available at once':'Step '+(i+1)}</h4>${list.map(card).join('')}</div>`).join('')}</div></div>`;
 host.querySelector('select').onchange=ev=>render(ev.target.value);host.querySelector('header button').onclick=close;
 requestAnimationFrame(()=>links(f));}
function links(f){const wrap=host.querySelector('.stages');if(!wrap)return;wrap.querySelector('svg.links')?.remove();const box=wrap.getBoundingClientRect(),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.classList.add('links');svg.setAttribute('width',wrap.scrollWidth);svg.setAttribute('height',wrap.scrollHeight);
 const pos=id=>{const el=wrap.querySelector(`.card[data-id="${id}"]`);if(!el)return null;const r=el.getBoundingClientRect();return{l:r.left-box.left,r:r.right-box.left,y:r.top-box.top+16};};
 for(const b of f.buildings)for(const req of b.requires||[]){const a=pos(req),c=pos(b.id);if(!a||!c)continue;const path=document.createElementNS(ns,'path'),x1=a.r,x2=c.l,mid=(x1+x2)/2;path.setAttribute('d',`M${x1},${a.y} C${mid},${a.y} ${mid},${c.y} ${x2},${c.y}`);path.setAttribute('stroke','#9c834680');path.setAttribute('stroke-width','2');path.setAttribute('fill','none');svg.appendChild(path);}
 wrap.prepend(svg);}
function open(fid){style();if(!host){host=document.createElement('div');host.id='civTree';document.body.appendChild(host);addEventListener('keydown',ev=>{if(host&&!host.hidden&&ev.key==='Escape')close();});}host.hidden=false;render(fid||current||Object.keys(root.FD.factions)[0]);}
function close(){if(host)host.hidden=true;}
function toggle(fid){if(host&&!host.hidden)close();else open(fid);}
root.FractureCivTree={open,close,toggle,isOpen:()=>!!host&&!host.hidden};
})(globalThis);
// A "Civilization tree" button on the setup screen, beside "Randomize my civilization" (outside the player rows,
// so it never pushes the Control and Team fields onto a second line). The roster is built and rebuilt by the setup
// screen, so the button is placed (or moved back) whenever the anchor appears.
(function(){if(typeof document==='undefined')return;const place=()=>{const anchor=document.getElementById('randomFaction'),sel=document.getElementById('faction');if(!anchor||!sel)return;let b=document.getElementById('civTreeSetup');
  if(!b){b=document.createElement('button');b.type='button';b.id='civTreeSetup';b.textContent='View civilization tree';b.title='Every building, unit, technology and power of the chosen civilization, and what each needs.';b.onclick=ev=>{ev.preventDefault();globalThis.FractureCivTree.open(document.getElementById('faction').value);};}
  b.className=anchor.className||'text-button';b.style.marginLeft='18px';if(b.previousElementSibling!==anchor)anchor.after(b);};
 setInterval(place,800);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',place);else place();})();
