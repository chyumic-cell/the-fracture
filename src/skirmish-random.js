'use strict';
(()=>{
const $=id=>document.getElementById(id);
function seed(){if(globalThis.crypto?.getRandomValues)return crypto.getRandomValues(new Uint32Array(1))[0];return (Date.now()+Math.floor(performance.now()*1000)+Math.floor(Math.random()*4294967296))>>>0;}
function pick(values){return values[Math.floor(seed()/4294967296*values.length)];}
function select(id){const el=$(id);el.value=pick([...el.options].filter(o=>!o.disabled).map(o=>o.value));el.dispatchEvent(new Event('change',{bubbles:true}));}
function summary(){const labels=['theme','environment','layout','size'].map(id=>$(id).selectedOptions[0]?.textContent.split(' · ')[0]);$('battlefieldSettings').querySelector('summary').textContent='World & map — '+labels.join(' / ');}
function randomize(){
 const factions=[...$('faction').options].map(o=>o.value);
 for(const id of ['faction','opponent','opponent2','opponent3']){const value=pick(factions);factions.splice(factions.indexOf(value),1);$(id).value=value;$(id).dispatchEvent(new Event('change',{bubbles:true}));}
 select('theme');select('environment');select('layout');select('size');$('seed').value='';summary();
}
for(const id of ['theme','environment','layout','size'])$(id).addEventListener('change',summary);
// Randomize once on arrival and once after leaving a match. Back navigation preserves edits.
let wasHidden=$('setup').hidden;
new MutationObserver(()=>{const hidden=$('setup').hidden;if(wasHidden&&!hidden)randomize();wasHidden=hidden;}).observe($('setup'),{attributes:true,attributeFilter:['hidden']});
window.FractureSkirmishRandom={seed,randomize};randomize();
})();
