# The Quiet Thing: campaign guide

35 missions and an epilogue, built from the screenplay revision of 18 December 2026. Its dialogue is in the game in order, with the story revision of 26 December listed in [STORY-REVISION.md](STORY-REVISION.md).

## How it plays

- A scene runs on the live battlefield. The actors are the same entities the player commands. Combat, waves and timers hold still.
- The interface leaves over half a second and returns the same way. With reduced motion it fades instead.
- Dialogue types itself in letter by letter at reading speed, beside the speaker's face, with a beep per letter pitched for each speaker. A tap, Enter or Space finishes the line, then moves on. Auto, Music, Blips, Pause and Skip are on screen; text speed is in the pause menu and Campaign Settings.
- Roads are part of the ground texture: home and every place are joined by their shortest links (a tree, so roads never cross) and painted into the terrain's own 25-cell-per-tile pixel grid in the terrain worker, so they are as sharp as the grass. Each biome has its own surface: dirt (temperate), cobbles (missions 2, 4, 27), sand (desert), lava-cracked basalt (hell), wet mud (dreadhollow), pale slabs (aetherland, starfall), boardwalk (rotmire), mossy flagstone (osland), violet petal dirt (duskbloom), and modern asphalt streets with kerbs, sidewalks and lane lines (missions 29, 30, 35, 36). `game.options.roads` carries the segments and style. Purely visual; the links are also carved flat like the old routes.
- Scenes are framed like film: black bars slide in, the camera pushes to extreme close-ups on faces, objects and reactions (`cam who zoom`), the screen shakes on shots and impacts (`shake`), and music cuts to silence before the worst moments. `shoot who target secs` can fire rapid volleys and `fell who` drops a running person where they stand. Mission 3's market shooting is a sustained volley into a twelve-person crowd.
- Lines spoken during play use a strip at the top and never pause the game.
- Every scene has a tune (`music` in `campaign-scenes.js`). While you command, a march plays, and a battle tune while your people are under attack.
- Skipping applies the scene's whole end state. A skip stops at a decision, because only the player can make it.
- After a mission the closing scene leads to a travel card with the next date and place. There is no result screen after a victory.
- A named hero who falls is down for 50 seconds. Clear the attackers and stand beside them for six seconds to lift them. If nobody comes, the mission fails.
- Units marked `yields` are real soldiers. At about a third of their health they stand down and leave.
- Patrons lend one use of their power for a mission. The skirmish patron rule is unchanged.

## Decisions

| Decision | Mission | Later effect |
|---|---|---|
| Granaries: burn or seize | 2 | How long each store takes; Corran's confession in 19 |
| Brandt, Vance or Okafor | 3 | The power available in 3 |
| Food: give or keep | 10 | Two daily units; three scouts, or a lane to scout yourself |
| Fenris: release or return | 12 | Pack support in 29, 30, 33 and 35, or a repair wagon in 29 and hostile pack tactics in 30 and 35 |
| Nursery: rescue or bypass | 20 | Two daily units; Vessa's brood in 33 and 35 |
| Grukk's trial | 26 | One optional task and one line |

Wagons saved in 6 and admissions in 5 are recorded. Relay-7's partner's archive is optional in 17. The food ledger is calculated from the day and the decisions, so retries cannot charge twice. It never falls below zero; the hardest road reaches day 26 with 10 units.

## Changing it

People are modelled in `src/campaign-cast-art.js`: a look is a list of build, clothes and what is carried, and the poses are real ones. Buildings, growths and scenery are in `src/campaign-structures.js` and `src/campaign-props.js`. Tunes are written out note by note in `src/scene-music.js`.

Scenes are lists of short beats in `src/campaign-scenes.js`; the verbs are explained at the top of `src/scene-director.js`. Maps, forces and orders are in `src/campaign-missions.js`. `PACE` there stretches long holds and the attacks inside them together.

## Tests

```
node tests/campaign-definitions.test.cjs     references, 96 branch combinations, ledger, who may appear when
node tests/campaign-runtime.test.cjs         objective rules and saves
node tests/campaign-scenes.test.cjs          every scene watched and skipped on two sets of choices, and mid-scene saves
node tests/campaign-review.test.cjs          fog and marching
node tests/campaign-route-audit.cjs          every site can be reached on foot
node tests/campaign-command-playtest.cjs 1 35 standard a --write
node tests/campaign-browser.cjs              menu, scenes, decisions, saves, journal and phone layout in Chrome
```

The command playtest uses ordinary orders and wins all 35 missions at Easy, Standard and Hard. It covers two opposite sets of choices, not all 96. It shows the missions can be won, not how hard they are for a person.

## Known limits

- No recorded speech; letters beep instead. Reading time sets the length of each line.
- Mouths move in the dialogue portrait, but faces on the field do not.
- Dragons, insects and machines start from the game's own models with their own colours and added parts; everyone else is a separate model.
- Missions are short for an experienced commander, roughly one to seven minutes of battle each before scenes. Pacing and difficulty need human playtesting.
- The optional orbital strike in 17 does not leave separate fragments; the evidence is the same either way.
- Screenplay notes for writers are not shown in the game.

## Symbiote disguise (missions 1–24)
Until the Chorus is named (mission 25) the Symbiotes' units are drawn as ordinary units of a host faction (`campaignGuise`, `campaignFaction`; chosen per mission by `HOSTS` in `src/campaign.js`, Night Lycans in mission 1) with one small pulsing green vein (`FractureCampaignProps.tell`). Only the drawing changes: stats, speed and weapons stay the Symbiotes'. Corpses and the selection panel keep the disguise. From mission 25 they show openly.

## Staging principle
Story beats must be big enough to be believed. Mission 1 is a full Lycan pack (eight, drawn from the Night Kingdom tracker/assault-trooper art) that runs through the wall and kills defenders, and eleven bodies are laid out afterward. In mission 3 Joss fires into the crowd, flees, is chased and fired at by the guards, and escapes into the reeds. Dialogue is untouched.
