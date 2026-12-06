require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),{chromium}=require('C:/Users/pc1/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});try{
const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:4088');await p.waitForFunction(()=>typeof fracture!=='undefined');
const ids=await p.evaluate(()=>{const g=new FractureSim.Game({size:48,seed:42,factions:['elders','machines']});g.entities=[];g.map.forEach(t=>{t.height=0;t.water=false;});g.players.forEach(p=>p.ai=false);g.spawnBuilding('elders_b0',0,10,10,true);g.spawnBuilding('machines_b0',1,40,40,true);const mine=g.spawnBuilding('elders_deep_ore',0,20,20,true),ws=Array.from({length:3},(_,i)=>g.spawnUnit(FD.factions.elders.units.find(u=>u.worker).id,0,18,18+i));g.rebuildNav();g.order(ws.map(u=>u.id),{kind:'extract',target:mine.id});ws.forEach(u=>u.insideMine=mine.id);g.updateVision();fracture.activate(g);g.paused=true;fracture.choose([mine.id]);return {mine:mine.id,workers:ws.map(u=>u.id)};});
await p.locator('[data-action-label="Select all miners"]').waitFor();await p.locator('[data-action-label$="#'+ids.workers[0]+'"]').click();assert.deepEqual(await p.evaluate(()=>fracture.selection),[ids.workers[0]]);assert(await p.evaluate(id=>!!fracture.game.entity(id).insideMine,ids.workers[0]));await p.keyboard.press('s');assert(await p.evaluate(id=>!fracture.game.entity(id).insideMine,ids.workers[0]));
await p.evaluate(id=>fracture.choose([id]),ids.mine);await p.locator('[data-action-label="Select all miners"]').click();assert.deepEqual(await p.evaluate(()=>fracture.selection),ids.workers.slice(1));await p.keyboard.press('s');assert(await p.evaluate(ids=>ids.every(id=>!fracture.game.entity(id).insideMine),ids.workers));
for(const height of [900,720]){await p.setViewportSize({width:1440,height});const b=await p.locator('#scoreboard').boundingBox();assert(b&&b.y>=0&&b.y+b.height<height);assert.equal(await p.locator('#scoreboard .score-row').count(),2);}
await p.setViewportSize({width:1440,height:900});
// Click known world locations through the diamond projection, including off-center targets.
for(const target of [{x:12,y:30},{x:35,y:9},{x:24,y:24}]){
 const expected=await p.evaluate(t=>{fracture.center(t);return fracture.point(t.x,t.y);},target);
 await p.evaluate(()=>fracture.center({x:5,y:5}));const r=await p.locator('#minimap').boundingBox();
 await p.mouse.click(r.x+(135+(target.x-target.y)*135/48)*r.width/270,r.y+((target.x+target.y)*95/48)*r.height/190);
 const actual=await p.evaluate(t=>fracture.point(t.x,t.y),target);assert(Math.abs(actual.x-expected.x)<1&&Math.abs(actual.y-expected.y)<1,JSON.stringify({actual,expected}));
}
const before=await p.evaluate(()=>fracture.point(24,24)),r=await p.locator('#minimap').boundingBox();await p.mouse.click(r.x+2,r.y+2);assert.deepEqual(await p.evaluate(()=>fracture.point(24,24)),before);
await p.evaluate(ids=>{const g=fracture.game;g.order(ids.workers,{kind:'extract',target:ids.mine});ids.workers.forEach(id=>g.entity(id).insideMine=ids.mine);fracture.choose([ids.mine]);},ids);
await p.locator('[data-action-label$="#'+ids.workers[0]+'"]').waitFor();
await p.locator('#minimap').scrollIntoViewIfNeeded();
const pane=await p.locator('#minimap').boundingBox();assert(Math.abs(pane.width-pane.height)<2);assert(pane.width>260);assert((await p.locator('#minimap').evaluate(e=>getComputedStyle(e).clipPath)).startsWith('polygon'));
const memory=await p.evaluate(()=>{const g=fracture.game,scout=g.spawnUnit(FD.factions.elders.units.find(u=>u.worker).id,0,35,33),b=g.spawnBuilding('machines_b1',1,35,35,true);g.updateVision();const discovered=!!g.players[0].knowledge[b.id];scout.x=5;scout.y=5;g.updateVision();const hidden=!g.visible(0,b)&&!!g.players[0].knowledge[b.id];b.hp=0;g.updateVision();const retained=!!g.players[0].knowledge[b.id],saved=FractureSim.Game.restore(g.serialize());const persisted=!!saved.players[0].knowledge[b.id];scout.x=35;scout.y=33;g.updateVision();return{discovered,hidden,retained,persisted,cleared:!g.players[0].knowledge[b.id]};});assert(Object.values(memory).every(Boolean),JSON.stringify(memory));
await p.screenshot({path:'D:/TheFracture/.test-tmp/miner-panel-scoreboard.png'});assert.deepEqual(errors,[]);console.log('PASS underground worker selection, uninterrupted mining, reassignment, select-all and visible scoreboard');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
