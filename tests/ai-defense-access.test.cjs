// Planning fixture: full chart, normal defense prices, completed construction.
// Worker travel/build completion is independently tested in ai-fortifications.test.cjs.
const assert=require('node:assert/strict');
const {Game}=require('../src/simulation'),A=require('../src/ai'),L=require('../src/ai-logistics');
// Probe beyond the largest candidate perimeter (21 tiles), including diagonals.
function chart(g){g.rebuildNav();g.updateVision();for(const p of g.players){p.visible.fill(1);p.explored.fill(1);p.knownNav.set(g.nav);p.knownTiles.set(g.map.map(t=>(t.water?128:0)|t.height));p.navigationRevision++;}g.pathCache?.clear();}
for(const layout of ['natural','rivers','labyrinth']){
 const g=new Game({size:100,seed:42,layout,difficulty:'challenging',factions:['humans','machines']}),p=g.players[0];g.players.forEach(p=>p.ai=false);p.stock=[10000,10000,10000,10000];g.time=240;chart(g);
 const hq=g.entities.find(e=>e.owner===0&&g.def(e)?.kind==='hq'),worker=g.entities.find(e=>e.owner===0&&g.def(e)?.worker),inside=g.approach(worker,hq,1),approaches=[];
 for(let k=0;k<16;k++){const q={x:Math.floor(hq.x+Math.cos(k*Math.PI/8)*34)+.5,y:Math.floor(hq.y+Math.sin(k*Math.PI/8)*34)+.5};if(q.x<1||q.y<1||q.x>g.n-2||q.y>g.n-2||g.blocked(q.x,q.y,false,1))continue;const u=g.spawnUnit('machines_u2',1,q.x,q.y),end=g.path(u,inside).at(-1)||u;if(Math.hypot(end.x-inside.x,end.y-inside.y)<2)approaches.push(u);}
 g.entities=g.entities.filter(e=>!approaches.includes(e)&&!(e.owner===1&&e.kind==='unit'));chart(g);for(let i=0;i<180;i++){L.fortify(g,p,A.context(g,p));for(const b of g.entities.filter(e=>e.owner===0&&e.kind==='building')){if(b.pendingSite)g.startConstructionSite(b);b.progress=1;}for(const u of g.entities.filter(e=>e.owner===0&&e.kind==='unit'))u.order=null;g.time+=13;chart(g);}
 const open=approaches.filter(u=>{const end=g.path(u,inside).at(-1)||u;return Math.hypot(end.x-inside.x,end.y-inside.y)<2;});assert(approaches.length>0);assert.equal(open.length,0,layout+' enemy can bypass the defenses');for(const q of approaches){const end=g.path(worker,q).at(-1)||worker;assert(Math.hypot(end.x-q.x,end.y-q.y)<2,layout+' gate must preserve friendly access');}console.log(JSON.stringify({layout,approaches:approaches.length,open:open.length,plans:p.aiLogistics?.defensePlans.map(a=>({kind:a.kind,cells:a.cells.length,gates:a.gates.length})),stock:p.stock}));
}

