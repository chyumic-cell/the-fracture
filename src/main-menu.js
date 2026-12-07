'use strict';
(()=>{
const $=id=>document.getElementById(id),setup=$('setup'),panel=setup.querySelector('.setup-panel');
const menu=document.createElement('section');menu.id='modeMenu';menu.setAttribute('aria-label','Choose a game mode');
menu.innerHTML='<span class="eyebrow">CHOOSE YOUR GAME</span><button id="skirmishButton" class="mode-choice"><strong>Skirmish <span aria-hidden="true">&rarr;</span></strong><small>Create your own battle. Choose a civilization, an opponent and a world.</small></button>';
const campaign=$('campaignButton');campaign.className='mode-choice';campaign.innerHTML='<strong>Campaign <span aria-hidden="true">&rarr;</span></strong><small>Follow the story across three worlds, one mission at a time.</small>';menu.append(campaign);panel.before(menu);
const back=document.createElement('button');back.id='setupBack';back.className='text-button';back.textContent='\u2190 Main menu';panel.prepend(back);
panel.querySelector('.section-top .eyebrow').textContent='SKIRMISH';
$('start').innerHTML='START SKIRMISH <span aria-hidden="true">\u2192</span>';
const grid=panel.querySelector('.setup-grid');
function group(id,title,ids){const details=document.createElement('details');details.id=id;details.className='setup-disclosure';const summary=document.createElement('summary');summary.textContent=title;const body=document.createElement('div');body.className='setup-grid';for(const key of ids)body.append($(key).closest('label'));details.append(summary,body);return details;}
const battlefield=group('battlefieldSettings','World & map',['theme','environment','layout','size']);
const advanced=group('advancedSettings','Resources & match options',['resourceAmount','resourcePlacement','seed']);
advanced.append(panel.querySelector('.setup-options'));grid.after(battlefield,advanced);
// Resuming a saved game is a primary skirmish action, not a custom rule.
$('start').after($('load'));
function chooseMode(skirmish,focus=true){panel.hidden=!skirmish;menu.hidden=skirmish;setup.classList.toggle('choosing-mode',!skirmish);if(focus)(skirmish?back:$('skirmishButton')).focus();}
$('skirmishButton').onclick=()=>chooseMode(true);back.onclick=()=>chooseMode(false);
// Returning from a match starts at the same two-choice entrance.
new MutationObserver(()=>{if(!setup.hidden)chooseMode(false);}).observe(setup,{attributes:true,attributeFilter:['hidden']});
chooseMode(false,false);
})();
