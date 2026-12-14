require('./browser-runtime.cjs');
// Infernal buildings are summoned, not built by units: the Build tab appears when nothing of the player's is selected,
// and is hidden while a demon or a building is selected. Other civilizations keep the worker-driven Build tab.
const assert=require('node:assert/strict'),{chromium}=require('C:/Users/pc1/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});try{const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4088');
 const tabs=async()=>{await page.waitForTimeout(400);return page.evaluate(()=>[...document.querySelectorAll('#tabs button')].filter(b=>!b.hidden).map(b=>b.dataset.tab).concat(document.getElementById('tabs').hidden?['(hidden)']:[]));};
 const ids=await page.evaluate(()=>{const g=new FractureSim.Game({factions:['infernal','humans'],seed:52,size:48});fracture.activate(g);g.paused=true;const own=g.entities.filter(e=>e.owner===0);return {unit:own.find(e=>e.kind==='unit')?.id,building:own.find(e=>e.kind==='building')?.id};});
 assert(ids.unit&&ids.building,'infernal start has a demon and a building');
 await page.evaluate(()=>fracture.choose([]));let t=await tabs();assert(t.includes('build'),'nothing selected: Build tab shown ('+t+')');
 const buttons=await page.evaluate(()=>[...document.querySelectorAll('#actions button')].filter(b=>!b.disabled).length);assert(buttons>0,'summon buttons are usable with nothing selected');
 await page.evaluate(id=>fracture.choose([id]),ids.unit);t=await tabs();assert(!t.includes('build'),'demon selected: no Build tab ('+t+')');
 await page.evaluate(id=>fracture.choose([id]),ids.building);t=await tabs();assert(!t.includes('build'),'building selected: no Build tab ('+t+')');
 // Summon placement with nothing selected
 const placed=await page.evaluate(()=>{fracture.choose([]);const g=fracture.game,h=g.starts[0],b=FD.factions.infernal.buildings.find(b=>b.kind==='house');g.players[0].stock=[999,999,999,999];for(let r=3;r<9;r++)for(let k=0;k<16;k++){const x=Math.floor(h.x+Math.cos(k*Math.PI/8)*r)+.5,y=Math.floor(h.y+Math.sin(k*Math.PI/8)*r)+.5;const res=g.build(b.id,0,x,y,[]);if(res.ok)return true;}return false;});
 assert(placed,'a building can be summoned with no unit selected');
 // Humans unchanged: worker selected shows Build, nothing selected does not.
 const hid=await page.evaluate(()=>{const g=new FractureSim.Game({factions:['humans','infernal'],seed:52,size:48});fracture.activate(g);g.paused=true;return g.entities.find(e=>e.owner===0&&e.kind==='unit'&&g.def(e).worker)?.id;});
 await page.evaluate(()=>fracture.choose([]));t=await tabs();assert(!t.includes('build'),'humans, nothing selected: no Build tab');
 await page.evaluate(id=>fracture.choose([id]),hid);t=await tabs();assert(t.includes('build'),'humans, worker selected: Build tab');
 assert.equal(errors.length,0,errors.join('\n'));console.log('PASS infernal Build tab only with nothing selected; summoning needs no unit; other civilizations unchanged');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
