'use strict';
/* Everyone who appears in The Quiet Thing. One entry per person: the same id, sprite, tint and name are used in
   cinematics and in play, so a character never changes when control returns to the player.
   type: the unit whose rules (speed, weapon, voice) the person uses. How they look is modelled in campaign-cast-art.js;
   tint is the first version's dye and is kept only as a note of their colour.
   hero: hit points when the person fights under the player's command. */
(function(root){
const P=(name,label,type,tint,extra={})=>({name,label,type,tint,...extra});
const cast={
 // The twelve ordinary characters and Corran's circle.
 corran:P('Corran Dray','CORRAN','humans_u2','#a9794a',{hero:780,title:'Militia captain'}),
 joss:P('Joss Harlan','JOSS','humans_u2','#7f8f5a',{hero:440,title:'Militia recruit'}),
 tok:P('Tok','TOK','primates_u1','#c98a3d',{hero:440,title:'Scout apprentice'}),
 ysolde:P('Ysolde Duskmere','YSOLDE','night_u2','#7a4f8f',{hero:710,title:'Night field officer'}),
 wren:P('Wren Callow','WREN','wizards_u2','#4f8fa8',{hero:510,title:'Collegium apprentice'}),
 sarek:P('Sarek','SAREK','reptilians_u3','#b59a52',{hero:580,title:'Dominion quartermaster'}),
 relay7:P('Relay-7','RELAY-7','machines_u4','#d0a84a',{hero:540,title:'Construction drone'}),
 neri:P('Neri','NERI','insects_u0','#d8c070',{title:'Brood tender'}),
 keth:P('Keth','KETH','infernal_u3','#b8b0a0',{hero:610,title:'Field medic'}),
 rhyss:P('Rhyss','RHYSS','dragons_u3','#5fa0a8',{hero:540,title:'Young courier'}),
 ianthe:P('Ianthe','IANTHE','myth_u1','#b06a4a',{hero:580,title:'Centaur courier'}),
 dagna:P('Dagna','DAGNA','elders_u2','#b5823a',{hero:650,title:'Bridge engineer'}),
 morrow:P('Morrow','MORROW','symbiotes_u6','#5f8f4a',{hero:1530,title:'Independent composite',ridge:true,scale:1.35}),
 haskett:P('Haskett','HASKETT','humans_u4','#8a7a6a',{title:'Civilian registrar'}),
 // Patrons appear as staged people with their own offices, never as skirmish units.
 vance:P('General Hale Vance','VANCE','humans_u5','#6f7a88',{scale:1.08}),
 brandt:P('Quartermaster Ida Brandt','BRANDT','humans_u0','#b8923f'),
 okafor:P('Surgeon-General Amara Okafor','OKAFOR','humans_u4','#d8d8d0'),
 sszarak:P('Sszarak the Coil-Mother','SSZARAK','reptilians_u12','#5f9a6a',{scale:1.45}),
 vhal:P('Overseer Vhal','VHAL','reptilians_u5','#9a5a4a',{scale:1.12}),
 warden:P('The Scaled Warden','SCALED WARDEN','reptilians_u4','#7f8a90',{scale:1.3}),
 unitzero:P('Unit Zero','UNIT ZERO',null,null,{terminal:true}),
 motherforge:P('Mother Forge','MOTHER FORGE',null,null,{terminal:true}),
 siegebreaker:P('The Siegebreaker','SIEGEBREAKER','machines_u11','#a8503a',{scale:1.1}),
 vessa:P('Queen Vessa','VESSA','insects_u10','#d0a040',{scale:1.5}),
 kzzt:P('Kzzt the Acid Queen','KZZT','insects_u3','#8fbf3a',{scale:1.6}),
 grakul:P("Grak'ul the Swarmlord","GRAK'UL",'insects_u4','#8a5a3a',{scale:1.55}),
 greyback:P('Old Greyback','GREYBACK','primates_u11','#a8a8a8',{scale:1.25}),
 ashka:P('Ashka the Huntress','ASHKA','primates_u5','#9a5a3a',{scale:1.08}),
 moss:P('Grandmother Moss','MOSS','primates_u0','#7f9a5a',{scale:1.05}),
 ignatius:P('Ignatius Vale','IGNATIUS','wizards_u12','#c85a3a'),
 selwyn:P('Selwyn Hart','SELWYN','wizards_u12','#5a7ac0'),
 morwen:P('Archwarden Morwen','MORWEN','wizards_u4','#a8c0b0',{scale:1.06}),
 borin:P('Thane Borin Ironhand','BORIN','elders_u2','#8a8f98',{scale:1.18}),
 aelith:P('Lady Aelith','AELITH','elders_u4','#c8d8d8',{scale:1.08}),
 grukk:P('Grukk Skullsplitter','GRUKK','elders_u7','#7f8a4a',{scale:1.2}),
 achilleon:P('Achilleon','ACHILLEON','myth_u3','#d0a850',{scale:1.15}),
 hydra:P('The Hydra of the Marsh','HYDRA','myth_u11','#5a8a5a',{scale:1.1}),
 daedalos:P('Daedalos','DAEDALOS','myth_u0','#c0a070',{scale:1.1}),
 pyrrhax:P('Pyrrhax the Crimson','PYRRHAX','dragons_u10','#c8402f',{ground:true,scale:2}),
 aurelion:P('Aurelion the Gilded','AURELION','dragons_u10','#e0b040',{ground:true,scale:2}),
 nyxhorn:P('Nyxhorn the Black','NYXHORN','dragons_u10','#4a4058',{ground:true,scale:2}),
 varga:P('Countess Elisabet Varga','VARGA','night_u13','#8f2f4a',{scale:1.08}),
 fenris:P('Fenris Bloodmoon','FENRIS','night_u6','#8a8078',{scale:1.18}),
 gravewright:P('The Gravewright','GRAVEWRIGHT','night_u7','#7a8a80',{scale:1.06}),
 azkarel:P('Azkarel of the Burning Pit','AZKAREL','infernal_u10','#c84a2a',{scale:1.1}),
 malphas:P('Malphas the Chainmaster','MALPHAS','infernal_u6','#8a8078',{scale:1.15}),
 vorgath:P('Vorgath the Pestilent','VORGATH','infernal_u9','#7f9a4a'),
 // People met once or twice.
 courier:P('Courier','COURIER','humans_u1','#7a7f88'),adjutant:P('Adjutant','ADJUTANT','humans_u2','#6a7280'),
 envoy:P('Night envoy','ENVOY','night_u1','#6a5a78'),watchman:P('Watchman','WATCHMAN','humans_u2','#8a8070'),
 officer:P('Border officer','BORDER OFFICER','reptilians_u2','#8a9a60'),captive:P('Elan','CAPTIVE','humans_u0','#9a8a78'),
 pcaptain:P('Primate captain','PRIMATE CAPTAIN','primates_u3','#a07a50'),villager:P('Villager','VILLAGER','humans_u0','#8f7f60'),
 herald:P('Infernal herald','HERALD','infernal_u2','#a86a4a'),iofficer:P('Infernal officer','INFERNAL OFFICER','infernal_u6','#905040'),
 icommander:P('Infernal commander','INFERNAL COMMANDER','infernal_u6','#904a3a'),clerk:P('Supply clerk','CLERK','infernal_u0','#8a7060'),
 wofficer:P('Wizard officer','WIZARD OFFICER','wizards_u3','#6a80b0'),scout:P('Scout','SCOUT','humans_u1','#8a8a60'),
 iscout:P('Brood scout','SCOUT','insects_u1','#b0a060'),messenger:P('Messenger','MESSENGER','humans_u1','#8a7a60'),
 halen:P('Halen','HALEN','humans_u1','#6f8f9a'),refugee:P('Refugee','REFUGEE','humans_u0','#9a8f80'),
 nightwoman:P('Woman with the blue cart','REFUGEE','night_u0','#4f6fa8'),sentry:P('Elf sentry','SENTRY','elders_u4','#a0b8a8'),
 cook:P('Camp cook','COOK','humans_u0','#c0b8a8'),wounded:P('Wounded soldier','WOUNDED','infernal_u3','#907060'),
 wounded2:P('Wounded militia','WOUNDED','humans_u2','#90806a'),orcwounded:P('Wounded orc','WOUNDED','elders_u6','#80905a'),
 elfwounded:P('Wounded elf','WOUNDED','elders_u4','#a0a890'),brother:P("Ianthe's brother",'BROTHER','myth_u3','#b07a5a'),
 hunter:P('Hunter','HUNTER','primates_u4','#8a7050'),guard:P('Militia guard','GUARD','humans_u2','#8a8070'),
 guard2:P('Militia guard','GUARD','humans_u2','#80806a'),nguard:P('Night guard','GUARD','night_u3','#6a5a78'),
 rguard:P('Dominion guard','GUARD','reptilians_u2','#7a9060'),revenant:P('Licensed Revenant','REVENANT','night_u8','#90a0a0'),
 revenant2:P('Licensed Revenant','REVENANT','night_u8','#8a9898'),farmer:P('Farmer','FARMER','humans_u0','#a8925a'),
 ferryman:P('Ferryman','FERRYMAN','humans_u0','#6f8a90'),civil1:P('Townsman','CIVILIAN','humans_u0','#8f8878'),
 civil2:P('Night townsman','CIVILIAN','night_u0','#80788f'),crowd9:P('Night townsperson','CIVILIAN','night_u0','#8f8878'),crowd10:P('Market townsperson','CIVILIAN','humans_u0','#8f8878'),crowd11:P('Night townsperson','CIVILIAN','night_u0','#8f8878'),crowd12:P('Market townsperson','CIVILIAN','humans_u0','#8f8878'),crowd1:P('Market townsperson','CIVILIAN','humans_u0','#8f8878'),crowd2:P('Night townsperson','CIVILIAN','night_u0','#8f8878'),crowd3:P('Market townsperson','CIVILIAN','humans_u4','#8f8878'),crowd4:P('Night townsperson','CIVILIAN','night_u0','#8f8878'),crowd5:P('Market townsperson','CIVILIAN','humans_u0','#8f8878'),crowd6:P('Market townsperson','CIVILIAN','humans_u4','#8f8878'),crowd7:P('Night townsperson','CIVILIAN','night_u0','#8f8878'),crowd8:P('Market townsperson','CIVILIAN','humans_u0','#8f8878'),drone:P('Construction drone','DRONE','machines_u4','#9aa0a0'),
 tender:P('Young brood tender','TENDER','insects_u0','#e0d0a0',{scale:.8}),settler:P('East-bank settler','SETTLER','night_u0','#7f8fa8'),
 // Bodies of the Chorus. A graft never carries a person's own name.
 // The pack: ordinary Lycans of the Night Kingdom, each with one green vein. Nothing about them says what they carry.
 pack1:P('Lycan tracker','LYCAN','night_u4','#6f8a4f',{tell:true}),pack2:P('Lycan assault trooper','LYCAN','night_u5','#6f8a4f',{tell:true}),pack3:P('Lycan tracker','LYCAN','night_u4','#6f8a4f',{tell:true}),pack4:P('Lycan assault trooper','LYCAN','night_u5','#6f8a4f',{tell:true}),
 pack5:P('Lycan tracker','LYCAN','night_u4','#6f8a4f',{tell:true}),pack6:P('Lycan assault trooper','LYCAN','night_u5','#6f8a4f',{tell:true}),pack7:P('Lycan tracker','LYCAN','night_u4','#6f8a4f',{tell:true}),pack8:P('Lycan assault trooper','LYCAN','night_u5','#6f8a4f',{tell:true}),
 
 wolf:P('Malformed wolf','GRAFT','symbiotes_u1','#5f9f4a',{ridge:true,scale:1.25}),graft1:P('Graft','GRAFT','symbiotes_u2','#7a8a50'),
 graft2:P('Graft','GRAFT','symbiotes_u6','#80704a'),carrier1:P('Carrier','GRAFT','symbiotes_u0','#8a7a4a'),carrier2:P('Carrier','GRAFT','symbiotes_u0','#7a8a5a'),
 primegraft:P('Prime graft','GRAFT','symbiotes_u11','#8f7fc0'),bloomgraft:P('Bloom graft','GRAFT','symbiotes_u5','#6fb07a'),mawgraft:P('Maw graft','GRAFT','symbiotes_u8','#b0603f')
};
const voices={tokvoice:{name:'A voice in the fog',label:'CHORUS (Tok)'}};
const api={cast,voices,get:id=>cast[id]||voices[id],heroes:Object.keys(cast).filter(k=>cast[k].hero)};
root.FractureCast=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
