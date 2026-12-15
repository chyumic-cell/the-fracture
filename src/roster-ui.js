'use strict';
(()=>{
const $=id=>document.getElementById(id),panel=document.querySelector('#setup .setup-panel'),count=$('players');
count.replaceChildren(new Option('2 players','2'),new Option('3 players','3'),new Option('4 players','4'));count.title='Choose the number of civilizations, then assign each civilization a team.';
const roster=document.createElement('section');roster.id='playerRoster';roster.setAttribute('aria-label','Players and teams');roster.innerHTML='<h3>Players & teams</h3><p class="small">Same team means allies. Give every opponent the same team to play against them together.</p><div class="roster-head"><span>Player</span><span>Civilization</span><span>Control / difficulty</span><span>Team</span></div>';
const rows=[],difficulties=[],teams=[];const firstDifficulty=$('difficulty');
for(let i=0;i<4;i++){
 const row=document.createElement('div');row.className='roster-row';row.dataset.player=i;const name=document.createElement('b');name.textContent=i===0?'You':'AI '+i;
 const civ=$(i===0?'faction':i===1?'opponent':'opponent'+i);const label=civ.closest('label');if(label)label.remove();
 civ.setAttribute('aria-label','Player '+(i+1)+' civilization');
 const difficulty=i===1?firstDifficulty:firstDifficulty.cloneNode(true);difficulty.id=i===1?'difficulty':'difficulty'+i;difficulty.setAttribute('aria-label','Player '+(i+1)+' difficulty');
 if(i===0){difficulty.add(new Option('Human','human'),0);difficulty.value='human';difficulty.disabled=true;}
 const team=document.createElement('select');team.id='team'+i;team.setAttribute('aria-label','Player '+(i+1)+' team');for(let t=0;t<4;t++)team.add(new Option('Team '+(t+1),String(t)));team.value=String(i);
 row.append(name,civ,difficulty,team);roster.append(row);rows.push(row);difficulties.push(difficulty);teams.push(team);
}
// Retain the civilization preview and randomizer, now driven by the first row.
firstDifficulty.closest('label')?.remove();
for(const label of panel.querySelectorAll('.setup-grid>label'))if(!label.querySelector('input,select,button'))label.remove();
const picker=panel.querySelector('.faction-picker');$('randomFaction').textContent='Randomize my civilization';$('randomFaction').className='text-button';roster.append($('randomFaction'));picker.remove();panel.querySelector('h2').textContent='Set up your battle';
panel.querySelector('.faction-preview').before(roster);roster.querySelector('.roster-head').before(count.closest('label'));
function refresh(){const n=Number(count.value);rows.forEach((row,i)=>{row.hidden=i>=n;row.querySelectorAll('select').forEach(s=>s.hidden=false);});}
count.addEventListener('change',refresh);$('spectate').addEventListener('change',()=>{const d=difficulties[0];d.disabled=!$('spectate').checked;d.value=d.disabled?'human':'challenging';rows[0].querySelector('b').textContent=d.disabled?'You':'AI 0';});
window.FractureRoster={read:()=>({teams:teams.slice(0,Number(count.value)).map(s=>Number(s.value)),difficulties:difficulties.slice(0,Number(count.value)).map(s=>s.value==='human'?'standard':s.value)})};refresh();
})();
