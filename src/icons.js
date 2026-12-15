'use strict';
// Command icons: one clean silhouette per unit, building and order, drawn from vector glyphs on a 24-unit grid.
// No imported artwork. An icon is a glyph (what it is), an optional small badge (its role) and the civilization's
// colours on the plate rim. Shared civic items (resource collectors, merchant ships) reuse a glyph in every
// civilization; signature units and buildings get their own. icons.test.cjs checks that no two buttons a player can
// see at once share a signature.
(function(root){
// Glyphs: SVG path data on a 24x24 grid, filled with one colour (evenodd for cut-outs).
const G={
 // people and weapons
 rifle:'M1 10.2h6v.8H1z M2 9.4h.7v.8H2z M5 9.4h5v.8H5z M7 9.6h5v2.2H7z M12 9.4h6.5v2.8H12z M13 8.9h1v.5h-1z M12.6 12.2h2.2c.3 2 .9 3.5 1.8 4.8l-2 1c-1-1.6-1.8-3.6-2-5.8z M15.6 12.2h1.5l-.6 3.4h-1.6z M18.5 9.6l5 1.6v3.2l-1.4.2-3.6-2.4z',
 musket:'M2 12h14l2-1h4v2h-4l-2 2h-3l-1 3H9l1-3H3z M18 8c1-2 3-2 4-1-2 0-3 1-4 1z',
 scopeRifle:'M2 13h13l1-1h6v2h-4l-1 2h-3l-1 3H9l1-3H4l-2-1z M8 8h6v3H8z M6 9h2v1H6z M14 9h2v1h-2z',
 rocket:'M3 18l11-11 3-1-1 3-11 11z M14 7l3-3 2 2-3 3z M3 15l2 2-3 2z M7 19l2 2-3 1z',
 gatling:'M2 10h14v1H2z M2 12h14v1H2z M2 14h14v1H2z M15 9h4l3 2v3l-3 2h-4z M9 16h3l-1 5H8z',
 cross:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 sword:'M17 2h5v5L10 19l2 2-2 2-3-3-3 3-2-2 3-3-3-3 2-2 2 2z',
 swords:'M3 2l9 9 9-9h1v1l-9 9 3 3 2-1 1 1-2 3 2 2-2 2-2-2-3 2-1-1 1-2-3-3-3 3 1 2-1 1-3-2-2 2-2-2 2-2-2-3 1-1 2 1 3-3-9-9V2z',
 spear:'M20 1l3 0 0 3-2 4-2-2-15 15-2-2L17 4l-2-2z',
 javelin:'M2 20L18 4l-1-3 6 0 0 6-3-1L4 22z M6 15l3 3-2 1-2-2z',
 bow:'M5 2c9 3 13 9 13 20h-2C16 12 12 6 4 4z M5 3L17 21 M3 12h14l-2-2 4 3-4 3 2-2H3z',
 crossbow:'M2 7h20v2H2z M11 4h2v17h-2z M3 9l8 4v1L3 10z M21 9l-8 4v1l8-4z M9 19h6v2H9z',
 club:'M14 2c4 0 7 3 7 6s-2 5-4 5l-9 10-3-3 10-9c-1-3-2-5-1-9z',
 sling:'M6 2c0 6 2 9 5 11h2c3-2 5-5 5-11h-2c0 5-2 7-4 8-2-1-4-3-4-8z M10 13h4v3h-4z M12 18a3 3 0 1 0 .1 0z',
 shield:'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4z M12 4v16c3-2 6-5 6-9V6z',
 axe:'M10 2h3v20h-3z M13 3c5 0 8 3 8 8-3-1-5-1-8 1z M10 3c-5 0-8 3-8 8 3-1 5-1 8 1z',
 hammer:'M4 3h14v7H4z M10 10h3v12h-3z M18 5h3v3h-3z',
 staff:'M11 9h2v14h-2z M12 1a4 4 0 1 1-.1 0z M12 3a2 2 0 1 0 .1 0z',
 spark:'M12 1l2 8 8 3-8 3-2 8-2-8-8-3 8-3z',
 flame:'M12 1c2 5 8 8 8 14a8 8 0 0 1-16 0c0-4 3-6 4-9 1 2 1 4 3 5 0-4 0-7 1-10z M12 14c-2 2-3 3-3 5a3 3 0 0 0 6 0c0-2-1-3-3-5z',
 skull:'M12 2c5 0 9 3 9 8 0 3-2 5-3 6v4H6v-4c-1-1-3-3-3-6 0-5 4-8 9-8z M8 9a2 2 0 1 0 .1 0z M16 9a2 2 0 1 0 .1 0z M11 13h2l-1 2z M8 18h2v2H8z M14 18h2v2h-2z',
 bloodDrop:'M12 2c3 6 7 10 7 14a7 7 0 0 1-14 0c0-4 4-8 7-14z M9 13c-1 2-1 4 1 5-3 0-4-3-1-5z',
 eye:'M1 12c3-5 7-7 11-7s8 2 11 7c-3 5-7 7-11 7s-8-2-11-7z M12 8a4 4 0 1 0 .1 0z M12 10a2 2 0 1 1-.1 0z',
 pick:'M3 6c5-4 13-4 18 0-3-1-6-1-8 0l-8 16-3-1 7-15c-2 0-4 0-6 0z',
 wrench:'M15 2a6 6 0 0 0-5 8L2 18l4 4 8-8a6 6 0 0 0 8-5l-4 2-3-1-1-3 4-4c-1 0-2-1-3-1z',
 cloak:'M12 2c3 0 5 2 5 5 3 2 5 8 5 15H2c0-7 2-13 5-15 0-3 2-5 5-5z M10 7h4v2h-4z',
 helmet:'M12 2c6 0 9 4 9 10v6h-6v-5h-6v5H3v-6c0-6 3-10 9-10z M11 5h2v6h-2z',
 knight:'M12 1c5 0 8 3 8 8v9l-3 3H7l-3-3V9c0-5 3-8 8-8z M6 9h12v2H6z M11 12h2v7h-2z',
 crown:'M2 8l5 4 5-8 5 8 5-4-2 11H4z M4 20h16v2H4z',
 fist:'M6 10.5c0-1.4.9-2.2 2-2.2.3-1.3 1.2-2 2.3-2 .5-1.2 1.4-1.8 2.5-1.8 1.3 0 2.2.8 2.5 2 1.4-.1 2.5.8 2.6 2.2v1.6c1.3.3 2.1 1.3 2.1 2.8 0 4.4-3.3 8-7.6 8-3.7 0-6.4-2.7-6.4-6.3z M8.3 8.3v4.3 M10.6 6.5v5.8 M13.1 4.9v7 M15.7 6.9v5.6 M18.3 11.3c-1.8-.4-3.8.1-5 1.6',
 // machines and vehicles
 tank:'M3 14h18l1 2-2 4H4l-2-4z M7 9h9l2 4H5z M16 10h7v2h-6z M6 16a1 1 0 1 0 .1 0z M10 16a1 1 0 1 0 .1 0z M14 16a1 1 0 1 0 .1 0z M18 16a1 1 0 1 0 .1 0z',
 ifv:'M2 12h20v6H2z M5 9h10l2 3H4z M15 10h6v1h-6z M5 18a2 2 0 1 0 .1 0z M12 18a2 2 0 1 0 .1 0z M19 18a2 2 0 1 0 .1 0z',
 artillery:'M3 15h12l2-3h3v3l-2 3H3z M10 13L20 3l2 2-10 10z M5 20a2 2 0 1 0 .1 0z M13 20a2 2 0 1 0 .1 0z',
 catapult:'M2 18h20v2H2z M4 14h16v4H4z M8 14l9-11 2 1-9 10z M17 3a3 3 0 1 0 .1 0z M6 20a2 2 0 1 0 .1 0z M18 20a2 2 0 1 0 .1 0z',
 ram:'M2 9h16l4 3-4 3H2z M4 15h12v2H4z M3 6l7-3 7 3z M5 19a2 2 0 1 0 .1 0z M14 19a2 2 0 1 0 .1 0z',
 walker:'M6 3h12v8H6z M16 5h6v2h-6z M8 11l-3 6-2 4h3l2-4 2-6z M16 11l3 6 2 4h-3l-2-4-2-6z M9 6h2v2H9z',
 spider:'M12 8a4 3 0 1 0 .1 0z M12 14a3 3 0 1 0 .1 0z M8 8L3 4 2 5l5 4z M16 8l5-4 1 1-5 4z M8 11l-6 0v1l6 1z M16 11l6 0v1l-6 1z M8 14l-5 5 1 1 5-4z M16 14l5 5-1 1-5-4z',
 drone:'M9 10h6v4H9z M4 6h5v1H4z M15 6h5v1h-5z M6 7h1v4l2 1-1 1-2-1z M17 7h1v4l-2 1 1 1 2-1z M11 14h2v3h-2z M10 17h4v1h-4z',
 blade:'M4 20L20 4l2 1-2 3L8 20z M2 22l3-6 3 3z M13 5l6-3 1 2z',
 sentry:'M8 6h8v8H8z M11 2h2v4h-2z M10 14h4v3h-4z M6 17h12v3H6z M16 9h6v2h-6z',
 relay:'M11 6h2v16h-2z M7 22h10v1H7z M12 2a2 2 0 1 0 .1 0z M7 4c-3 3-3 7 0 10l1-1c-2-3-2-5 0-8z M17 4c3 3 3 7 0 10l-1-1c2-3 2-5 0-8z',
 juggernaut:'M5 2h14v9H5z M2 5h3v4H2z M19 5h3v4h-3z M7 11h4v8H7z M13 11h4v8h-4z M5 19h7v3H5z M12 19h7v3h-7z M9 5h2v2H9z M13 5h2v2h-2z',
 jet:'M12 1l2 6 8 6v2l-8-3v6l3 3v1l-5-1-5 1v-1l3-3v-6l-8 3v-2l8-6z',
 heli:'M2 4h20v1H2z M11 5h2v3h-2z M6 8h10a4 4 0 0 1 0 8H8l-3-3H1v-2h4z M16 16v3h-8v-1h6v-2z',
 bomber:'M1 11l10-2V4h2v5l10 2v2l-10 1v5l3 2v1l-4-1-4 1v-1l3-2v-5L1 13z',
 ship:'M2 14h20l-3 6H5z M6 9h11v5H6z M9 5h4v4H9z M17 11h5v1h-5z',
 cargoShip:'M2 14h20l-3 6H5z M5 9h5v5H5z M11 10h5v4h-5z M17 7h2v7h-2z',
 sailShip:'M3 16h18l-3 5H6z M11 2h1v14h-1z M12 3l7 9h-7z M11 5l-6 7h6z',
 galley:'M2 13h20l-3 4H5z M5 17l-2 4 M9 17l-1 4 M13 17v4 M17 17l1 4 M3 17h1l-1 4H2z M8 17h1v4H8z M12 17h1v4h-1z M16 17h1v4h-1z M19 17h1l1 4h-1z M11 4h1v9h-1z M12 4l6 7h-6z',
 raft:'M2 15h20v3H2z M4 18v3h16v-3 M11 4h2v11h-2z M13 5l6 6h-6z',
 canoe:'M1 13c4 3 18 3 22 0l-2 4c-5 2-13 2-18 0z M8 6l2 0 3 7h-2z',
 anchor:'M11 6h2v14h-2z M12 2a2 2 0 1 0 .1 0z M7 9h10v2H7z M4 14c1 5 4 7 8 7s7-2 8-7l-2 1c-1 3-3 4-6 4s-5-1-6-4z',
 coins:'M8 8a6 3 0 1 0 .1 0z M8 12c3 0 6-1 6-3v3c0 2-3 3-6 3s-6-1-6-3V9c0 2 3 3 6 3z M16 12a6 3 0 1 0 .1 0z M16 16c3 0 6-1 6-3v3c0 2-3 3-6 3s-6-1-6-3v-3c0 2 3 3 6 3z',
 cart:'M2 8h16v8H2z M18 10h3l2 3v3h-5z M6 18a2 2 0 1 0 .1 0z M16 18a2 2 0 1 0 .1 0z M4 5h12v3H4z',
 crate:'M3 6l9-4 9 4v12l-9 4-9-4z M12 10L3 6 M12 10l9-4 M12 10v12 M4 7l8 4v10l-8-4z',
 // creatures
 wolf:'M4 23L5 19 3.5 18 5.5 16.5 4 15 6.5 13.5 5.5 11.5 7.5 10.5 7 4.5 10.5 8 13 7 17.5 3 21 1 20 3.2 17.6 5.6 19.5 5.4 16.5 8.2 15.8 10.5 16.8 13 16 15.5 17.5 17.5 17 20 19 23z M11.6 9.4l1.6-.7-.5 1.4z',
 blimp:'M2 9.5C2 6.5 6 4.5 12 4.5s10 2 10 5-4 5-10 5-10-2-10-5z M8.5 15.5h7v3h-7z M10 14.4h1v1.2h-1z M13 14.4h1v1.2h-1z M20.5 6.5l2.5-2v10l-2.5-2z M6 9.5h12',
 bat:'M12 7.5l-.9-1.6-.4 1.6C9.8 7.6 9 8.2 8.6 9.3 6.6 7.8 3.8 7 .8 7.6c1.8 1 2.6 2.4 2.5 4 1.3-.4 2.7-.1 3.5 1 1-.5 2.3 0 2.8 1.2 1 .4 1.8 1.6 2.4 3.2.6-1.6 1.4-2.8 2.4-3.2.5-1.2 1.8-1.7 2.8-1.2.8-1.1 2.2-1.4 3.5-1-.1-1.6.7-3 2.5-4-3-.6-5.8.2-7.8 1.7-.4-1.1-1.2-1.7-2.1-1.8l-.4-1.6z',
 ant:'M17 8a3 3 0 1 0 .1 0z M12 12a2 2 0 1 0 .1 0z M6 15a4 3 0 1 0 .1 0z M19 6l3-3 M19 6l3-1 M11 12l-1 6 M13 12l2 6 M12 12l-3-4 M13 12l3-4 M7 13l-3-3 M8 17l-3 4',
 antSolid:'M16 5a3 3 0 1 1-.1 0z M19 4l3-3 1 1-3 3z M20 7l3-1v1l-3 1z M12 10a2 2 0 1 1-.1 0z M6 13a4 3 0 1 1-.1 0z M10 12l-1 7h1l1-7z M13 12l3 6h1l-3-6z M11 11l-3-4-1 1 3 4z M14 11l2-5h1l-2 5z M5 13l-3-3-1 1 3 3z',
 termite:'M18 3a4 4 0 1 1-.1 0z M20 2l3-1v1l-3 2z M12 10a3 2 0 1 1-.1 0z M5 15a5 4 0 1 1-.1 0z M10 12l-2 7h1l2-7z M13 12l3 7h1l-3-7z',
 beetle:'M12 2c2 0 3 1 3 3h-6c0-2 1-3 3-3z M6 7h12c1 4 1 9-1 13-2 2-8 2-10 0-2-4-2-9-1-13z M11 7h2v14h-2z M5 10L1 8 M19 10l4-2 M5 15l-4 2 M19 15l4 2',
 wasp:'M12 9a3 3 0 1 1-.1 0z M12 2a2 2 0 1 1-.1 0z M10 13h4l1 4-3 6-3-6z M9 9L2 6l1 6z M15 9l7-3-1 6z',
 stinger:'M12 3a3 3 0 1 1-.1 0z M10 8h4l2 6-4 9-4-9z M8 9L1 5l2 7z M16 9l7-4-2 7z M10 12h4v1h-4z M9 15h6v1H9z',
 acid:'M10 2h4v6l5 8a5 5 0 0 1-4 7H9a5 5 0 0 1-4-7l5-8z M8 15h8l1 2c0 2-2 3-3 3h-4c-1 0-3-1-3-3z',
 dragon:'M3 21l4-7-2-6 4 2 3-6 2 3 4-4-1 6 5 1-4 3 2 5-6-2-3 4-2-3z M12 10a1 1 0 1 0 .1 0z',
 dragonHead:'M4 6l5 2 3-6 1 5 6-2-2 5 5 3-6 2-1 7-4-4-5 2 1-6-4-2z M12 10a1 1 0 1 0 .1 0z',
 wing:'M2 20C4 9 12 3 22 2c-2 3-3 5-6 6 2 1 3 1 5 1-3 3-6 4-9 4 1 1 3 1 4 2-4 2-8 3-14 5z',
 egg:'M12 2c5 0 8 9 8 13a8 8 0 0 1-16 0c0-4 3-13 8-13z M8 13l3 2 2-3 3 3',
 claw:'M5 21c0-8 2-14 6-18-1 6-1 11 1 15z M11 21c0-6 3-11 8-15-2 5-3 9-2 13z M16 21c1-4 3-7 6-9-1 3-2 6-2 9z',
 spore:'M12 8a4 4 0 1 1-.1 0z M5 4a2 2 0 1 1-.1 0z M19 5a2 2 0 1 1-.1 0z M4 17a2 2 0 1 1-.1 0z M19 18a2 2 0 1 1-.1 0z M12 19a2 2 0 1 1-.1 0z',
 brain:'M12 3c-3-2-7 0-7 3-3 1-4 4-2 6-2 2 0 6 3 6 1 3 4 4 6 2V3z M12 3c3-2 7 0 7 3 3 1 4 4 2 6 2 2 0 6-3 6-1 3-4 4-6 2V3z M12 3v18 M7 8c1 1 2 1 3 0 M14 8c1 1 2 1 3 0 M6 13c2 1 3 0 4-1 M14 12c1 1 2 2 4 1',
 heart:'M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13z',
 root:'M11 2h2v9l5-4 1 1-6 5v3l6 4-1 1-5-3v4h-2v-4l-5 3-1-1 6-4v-3L5 8l1-1 5 4z',
 tendril:'M4 22c0-6 4-9 8-9s6-3 4-6-6-3-6 0c0 2 2 2 3 1-1 3-6 2-6-1 0-5 7-7 10-3 4 5 0 11-5 11-3 0-5 2-5 7z',
 snake:'M18 3c3 0 4 3 2 5l-6 3c-3 1-3 4 0 5l3 1c3 2 1 6-3 6H4v-2h10c2 0 2-2 0-2l-3-1c-5-2-5-8 0-10l5-2c1 0 1-1 0-1h-2V3z M18 5a1 1 0 1 0 .1 0z',
 lizard:'M20 3l2 2-3 2-2 4-4 2-2 4-3 2-6 3 4-5 3-1 2-4 3-2 2-4z M19 4a1 1 0 1 0 .1 0z M14 9l4 3 M11 14l-3-3 M9 16l4 3',
 gorilla:'M12 2c4 0 7 2 7 6 2 1 3 3 2 5-1 5-5 9-9 9s-8-4-9-9c-1-2 0-4 2-5 0-4 3-6 7-6z M8 9h3v2H8z M13 9h3v2h-3z M9 15c2 2 4 2 6 0z',
 horse:'M6 22l2-8-3-2 3-6 3-1 2-3 2 2 5 3 1 4-2 1-3-2-1 4 2 8z M13 6a1 1 0 1 0 .1 0z',
 bull:'M2 3c2 4 4 5 7 5h6c3 0 5-1 7-5 0 5-2 7-5 8l-1 6c0 3-2 5-4 5s-4-2-4-5l-1-6c-3-1-5-3-5-8z M9 12a1 1 0 1 0 .1 0z M15 12a1 1 0 1 0 .1 0z',
 harpy:'M12 4a2 2 0 1 1-.1 0z M10 8h4l1 7-3 2-3-2z M10 9L1 4c2 6 5 9 9 9z M14 9l9-5c-2 6-5 9-9 9z M10 17l-2 5h2l2-3 2 3h2l-2-5z',
 cyclops:'M12 2c5 0 8 4 8 9 0 6-3 11-8 11S4 17 4 11c0-5 3-9 8-9z M12 7a4 4 0 1 0 .1 0z M12 9a2 2 0 1 1-.1 0z M9 17h6v1H9z',
 hydra:'M6 22l2-10c-3-1-5-4-4-7l2 1c0 2 1 3 3 4l1-6-2-2 3-1 1 2v6l2-6 1-2 3 1-2 2 1 6c2-1 3-2 3-4l2-1c1 3-1 6-4 7l2 10z',
 gorgon:'M12 8c3 0 5 2 5 6s-2 8-5 8-5-4-5-8 2-6 5-6z M7 10C3 9 2 5 4 3c0 3 2 4 4 5z M17 10c4-1 5-5 3-7 0 3-2 4-4 5z M10 7C9 4 10 2 12 1c-1 2 0 4 1 6z M14 7c2-2 4-3 6-2-2 1-3 2-4 3z M10 14h1v1h-1z M13 14h1v1h-1z',
 lion:'M12 3l2 2 3-1 1 3 3 1-1 3 2 2-2 2 1 3-3 1-1 3-3-1-2 2-2-2-3 1-1-3-3-1 1-3-2-2 2-2-1-3 3-1 1-3 3 1z M9 11a1 1 0 1 0 .1 0z M15 11a1 1 0 1 0 .1 0z M10 15h4l-2 2z',
 imp:'M5 2l4 5h6l4-5-1 7c2 2 2 6 0 9-2 3-4 4-6 4s-4-1-6-4c-2-3-2-7 0-9z M9 12h2v2H9z M13 12h2v2h-2z M10 17h4v1h-4z',
 demon:'M3 1c0 5 2 8 5 9l-1 4c0 5 2 8 5 8s5-3 5-8l-1-4c3-1 5-4 5-9-2 3-4 4-7 4h-4C7 5 5 4 3 1z M9 13h2v2H9z M13 13h2v2h-2z M10 18h4v1h-4z',
 hound:'M2 9l5-5 3 3h5l4-3 1 4 3 3-3 2-2 6-4 2-3-2v-3l-4-2-2 1z M15 9a1 1 0 1 0 .1 0z M18 14l1 2-2 0z',
 gargoyle:'M12 7c2 0 3 2 3 4v8l-3 3-3-3v-8c0-2 1-4 3-4z M9 7l-1-4 3 3z M15 7l1-4-3 3z M9 11L1 6l2 8 6 1z M15 11l8-5-2 8-6 1z',
 golem:'M8 2h8v6H8z M4 9h16v8H4z M7 17h4v5H7z M13 17h4v5h-4z M2 10h2v8H2z M20 10h2v8h-2z M10 4h1v1h-1z M13 4h1v1h-1z',
 broom:'M3 21L15 9l1 1L4 22z M15 9l3-6 5 5-6 3z M17 5l2 2 M18 4l2 2',
 ghost:'M12 2c5 0 8 4 8 9v11l-3-2-2 2-3-2-3 2-2-2-3 2V11c0-5 3-9 8-9z M9 9a1 2 0 1 0 .1 0z M15 9a1 2 0 1 0 .1 0z',
 wraith:'M12 1l5 5c3 3 4 8 4 16l-4-3-2 3-3-3-3 3-2-3-4 3c0-8 1-13 4-16z M12 6c-2 0-3 2-3 4h6c0-2-1-4-3-4z',
 stitched:'M7 3h10v7H7z M5 10h14v8H5z M8 18h3v4H8z M13 18h3v4h-3z M7 6h10v1H7z M9 5v3 M12 5v3 M15 5v3 M5 14h14v1H5z',
 // buildings and places
 citadel:'M2 22V10h3v3h2V6l5-5 5 5v7h2v-3h3v12z M10 22v-5a2 2 0 0 1 4 0v5z M11 7h2v3h-2z',
 house:'M12 2l10 9h-3v11H5V11H2z M10 15h4v7h-4z',
 tower:'M7 2h2v2h2V2h2v2h2V2h2v5l-2 2v13H7V9L5 7V2z M11 12h2v3h-2z',
 wall:'M1 8h22v14H1z M1 12h22 M1 17h22 M6 8v4 M12 8v4 M18 8v4 M3 12v5 M9 12v5 M15 12v5 M21 12v5 M6 17v5 M12 17v5 M18 17v5 M1 5h3v3H1z M7 5h3v3H7z M14 5h3v3h-3z M20 5h3v3h-3z',
 trap:'M2 20h20v2H2z M4 20l3-10 3 10 M10 20l2-14 2 14 M14 20l3-10 3 10',
 bomb:'M10 8a7 7 0 1 0 .1 0z M14 6l3-3 2 2-3 3z M19 2l2-1 M20 4l2 0',
 gear:'M10 1h4l1 3 3 1 3-2 2 3-2 3 1 3 3 1v4l-3 1-1 3 2 3-3 2-3-2-3 1-1 3h-4l-1-3-3-1-3 2-2-3 2-3-1-3-3-1v-4l3-1 1-3-2-3 3-2 3 2 3-1z M12 8a4 4 0 1 0 .1 0z',
 flask:'M9 2h6v2h-1v5l6 10c1 2 0 3-2 3H6c-2 0-3-1-2-3l6-10V4H9z M8 15h8l2 4H6z',
 book:'M2 4c4-1 7 0 10 2 3-2 6-3 10-2v16c-4-1-7 0-10 2-3-2-6-3-10-2z M11 6v14h2V6z',
 rune:'M7 2h10l3 4v12l-3 4H7l-3-4V6z M11 6h2v12h-2z M9 8l6 4-6 4 1 1 7-5-7-5z',
 temple:'M12 1l11 6v2H1V7z M3 10h3v9H3z M8 10h3v9H8z M13 10h3v9h-3z M18 10h3v9h-3z M1 20h22v3H1z',
 anvil:'M2 6h17c2 0 3 1 3 3h-5l-2 4h-3l2 4h4v3H6v-3h4l2-4h-1c-3 0-6-2-9-4z',
 factory:'M2 22V10l6 4v-4l6 4v-4l6 4V2h2v20z M5 17h2v2H5z M11 17h2v2h-2z M17 17h2v2h-2z',
 hangar:'M1 20c0-10 5-15 11-15s11 5 11 15z M5 20c0-6 3-10 7-10s7 4 7 10z M9 14h6l-3-2z M8 15h8v1H8z',
 nest:'M2 14c3 5 7 7 10 7s7-2 10-7c-3 2-6 3-10 3S5 16 2 14z M8 10a3 3 0 1 1-.1 0z M14 9a3 3 0 1 1-.1 0z M4 13l3-1 M20 13l-3-1',
 portal:'M12 1c5 0 8 5 8 11s-3 11-8 11-8-5-8-11 3-11 8-11z M12 4c-3 0-5 4-5 8s2 8 5 8 5-4 5-8-2-8-5-8z M12 8c-1 1-2 2-2 4s1 3 2 4c1-1 2-2 2-4s-1-3-2-4z',
 gate:'M2 22V7l10-5 10 5v15h-5v-8a5 5 0 0 0-10 0v8z',
 altar:'M3 12h18v3H3z M5 15h14v7H5z M8 3c1 2 4 2 4 5H8c0-2 1-3 0-5z M13 4c2 2 3 3 3 5h-3c0-2 1-3 0-5z',
 circle:'M12 1a11 11 0 1 1-.1 0z M12 3a9 9 0 1 0 .1 0z M12 4l2 6h6l-5 4 2 6-5-4-5 4 2-6-5-4h6z',
 pit:'M1 14h22l-3 7H4z M6 14c0-4 2-7 6-7s6 3 6 7z M10 10h4v4h-4z',
 vat:'M4 6h16v13c0 2-2 3-4 3H8c-2 0-4-1-4-3z M2 4h20v2H2z M8 11a1 1 0 1 0 .1 0z M14 14a2 2 0 1 0 .1 0z M10 17a1 1 0 1 0 .1 0z',
 pillar:'M7 2h10v3H7z M9 5h6v14H9z M6 19h12v3H6z',
 statue:'M12 1a3 3 0 1 1-.1 0z M9 7h6l1 8h-2v4h-4v-4H8z M6 19h12v4H6z M15 7l4-3 1 1-4 4z',
 statueEye:'M12 4a7 7 0 1 1-.1 0z M12 7a4 4 0 1 0 .1 0z M12 9a2 2 0 1 1-.1 0z M6 20h12v3H6z M10 17h4v3h-4z',
 throne:'M5 2h14v9H5z M4 11h16v4H4z M5 15h3v7H5z M16 15h3v7h-3z M8 4h8v5H8z',
 chest:'M3 9h18v12H3z M3 5c0-2 2-3 4-3h10c2 0 4 1 4 3v4H3z M10 11h4v4h-4z',
 kennel:'M12 3l10 7v12H2V10z M8 22v-6a4 4 0 0 1 8 0v6z',
 courtyard:'M2 2h20v20H2z M5 5v14h14V5z M10 10h4v4h-4z M2 11h3v2H2z M19 11h3v2h-3z',
 maze:'M2 2h20v20H2z M4 4v16h16V4z M6 6h12v2H8v4h8v2H6z M6 16h12v2H6z',
 quarry:'M1 22l6-12 4 4 5-10 7 18z M15 9l2 4-3 0z',
 crystalTower:'M12 1l4 6-2 1v14h-4V8L8 7z M6 22h12v1H6z',
 lab:'M3 22V9l9-7 9 7v13z M8 22v-6h3v6z M14 13h4v4h-4z M10 10a2 2 0 1 0 .1 0z',
 tree:'M12 1c5 0 8 4 8 8s-3 7-6 7v6h-4v-6c-3 0-6-3-6-7s3-8 8-8z',
 storehouse:'M2 9l10-7 10 7v13H2z M6 13h12v9H6z M6 16h12 M6 19h12',
 // resources
 ore:'M4 15l4-8 7-3 6 6-2 9-9 3z M8 7l4 6 7-3 M12 13l-3 9',
 oil:'M12 1c4 7 8 11 8 15a8 8 0 0 1-16 0c0-4 4-8 8-15z M8 15c0 3 2 5 4 5-3-1-4-3-4-5z',
 aether:'M12 1l5 7-5 15-5-15z M12 1v22 M7 8h10',
 rift:'M12 1l3 5 6 1-4 5 2 7-7-3-7 3 2-7-4-5 6-1z M12 7l-2 4 2 1-1 4 3-5-2-1z',
 // orders and commands
 move:'M12 1l6 7h-4v7h-4V8H6z M8 19a4 2 0 1 0 8 0 4 2 0 1 0-8 0z',
 attackMove:'M3 21l12-12-2-2 6-5 3 3-5 6-2-2L3 23z M14 16l4 4 2-2-4-4z',
 attack:'M12 2a10 10 0 1 1-.1 0z M12 5a7 7 0 1 0 .1 0z M11 1h2v7h-2z M11 16h2v7h-2z M1 11h7v2H1z M16 11h7v2h-7z',
 stop:'M7 1h10l6 6v10l-6 6H7l-6-6V7z M8 8h8v8H8z',
 hold:'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4z M8 9h3v8H8z M13 9h3v8h-3z',
 patrol:'M5 11a7 7 0 0 1 12-5l2-2v7h-7l3-3a4 4 0 0 0-7 3z M19 13a7 7 0 0 1-12 5l-2 2v-7h7l-3 3a4 4 0 0 0 7-3z',
 gather:'M3 22L13 12l-2-2C14 5 18 3 23 3c0 5-2 9-7 12l-2-2L4 23z',
 build:'M3 18l9-9 3 3-9 9z M13 3h6l2 2v6l-3 1-6-6z',
 repair:'M15 2a6 6 0 0 0-5 8L2 18l4 4 8-8a6 6 0 0 0 8-5l-4 2-3-1-1-3 4-4c-1 0-2-1-3-1z M17 16h2v6h-2z M15 18h6v2h-6z',
 rally:'M5 2h2v20H5z M7 2h13l-3 4 3 4H7z',
 unload:'M3 3h18v10H3z M11 13h2v5h3l-4 5-4-5h3z',
 garrison:'M12 2l10 8v12H2V10z M8 14h3v3H8z M13 14h3v3h-3z M10 19h4v3h-4z',
 cancel:'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',
 scatter:'M4 4a2 2 0 1 0 .1 0z M12 3a2 2 0 1 0 .1 0z M20 5a2 2 0 1 0 .1 0z M6 12a2 2 0 1 0 .1 0z M17 12a2 2 0 1 0 .1 0z M4 20a2 2 0 1 0 .1 0z M12 19a2 2 0 1 0 .1 0z M20 20a2 2 0 1 0 .1 0z',
 line:'M2 10h4v4H2z M7 10h4v4H7z M13 10h4v4h-4z M18 10h4v4h-4z',
 column:'M10 1h4v4h-4z M10 7h4v4h-4z M10 13h4v4h-4z M10 19h4v4h-4z',
 wedge:'M10 3h4v4h-4z M6 9h4v4H6z M14 9h4v4h-4z M2 15h4v4H2z M18 15h4v4h-4z',
 ring:'M10 1h4v4h-4z M18 5h4v4h-4z M18 15h4v4h-4z M10 19h4v4h-4z M2 15h4v4H2z M2 5h4v4H2z',
 explore:'M12 1a11 11 0 1 1-.1 0z M12 3a9 9 0 1 0 .1 0z M16 6l-3 7-5 5 3-7z M12 11a1 1 0 1 0 .1 0z',
 ability:'M13 1L4 14h6l-2 9 10-13h-6z',
 trade:'M3 7h14l-3-3 2-2 6 6-6 6-2-2 3-3H3z M21 17H7l3 3-2 2-6-6 6-6 2 2-3 3h14z',
 select:'M4 2l14 10-6 1 4 8-3 1-4-8-5 4z',
 research:'M9 2h6v2h-1v5l6 10c1 2 0 3-2 3H6c-2 0-3-1-2-3l6-10V4H9z M10 15a2 2 0 1 0 .1 0z M14 17a1 1 0 1 0 .1 0z',
 upgrade:'M12 1l9 9h-5v6H8v-6H3z M8 18h8v2H8z M8 21h8v2H8z',
 hull:'M1 13h22l-4 8H5z M4 9h8v4H4z M13 10h6v3h-6z M7 5h2v4H7z',
 power:'M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z',
 root2:'M8 2h8v6H8z M11 8h2v6l5 4-1 1-4-3v5h-2v-5l-4 3-1-1 5-4z',
 trash:'M8 2h8v2h5v2H3V4h5z M5 7h14l-1 15H6z M9 9v11h1.5V9z M13.5 9v11H15V9z',
 uproot:'M8 14h8v6H8z M11 2h2v12h-2z M7 6l5-5 5 5h-3v1h-4V6z'
};
// Badges: small role marks drawn in the lower-right corner.
const B={aa:'M12 4l8 9h-5v7H9v-7H4z',siege:'M12 2l3 6 7-2-4 6 4 6-7-2-3 6-3-6-7 2 4-6-4-6 7 2z',scout:G.eye,support:G.cross,heal:G.cross,elite:'M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z',heavy:G.shield,naval:G.anchor,air:G.wing,merchant:G.coins,transport:G.crate,worker:G.pick,stealth:G.cloak,fighter:G.jet,gunship:G.bomb,tank:'M3 9h18v8H3z M7 5h8v4H7z',melee:G.sword,rifle:'M2 10h16v4H2z',giant:G.crown,tier1:'M10 4h4v16h-4z',tier2:'M6 4h4v16H6z M14 4h4v16h-4z',tier3:'M3 4h4v16H3z M10 4h4v16h-4z M17 4h4v16h-4z',upgrade:'M12 2l8 8h-5v3H9v-3H4z M12 12l8 8h-5v3H9v-3H4z',ranged:'M3 12h14l-3-3 2-1 5 5-5 5-2-1 3-3H3z',fire:G.flame,blood:G.bloodDrop,acid:G.acid,rune:G.rune,magic:G.spark,poison:G.acid,venom:G.acid,flak:'M12 4l8 9h-5v7H9v-7H4z'};

// Civilization emblems, used as the badge on otherwise shared civic buttons (headquarters, houses, walls, towers,
// docks, markets, bombers), so each civilization's buttons stay its own.
const EMBLEM={humans:'power',reptilians:'snake',machines:'gear',insects:'antSolid',primates:'gorilla',wizards:'spark',elders:'rune',myth:'pillar',dragons:'dragonHead',night:'bat',infernal:'imp',symbiotes:'spore'};
for(const [f,g]of Object.entries(EMBLEM))B['em_'+f]=G[g];
// Specific name rules come first, then broad ones, then role and kind fallbacks. [pattern, glyph, badge?]
const NAME=[
 // signature units and buildings named in the request and their peers
 [/lycan.*(training|compound)/i,'wolf','support'],[/vampire.*academy/i,'bat','support'],[/^barracks$/i,'rifle','support'],
 [/lycan tracker/i,'wolf','scout'],[/lycan heavy/i,'wolf','heavy'],[/lycan/i,'wolf','melee'],[/vampire operative/i,'bat','scout'],[/vampire marksman/i,'scopeRifle','blood'],[/ancient vampire/i,'bat','elite'],[/vampire/i,'bat','melee'],
 [/acid spitter/i,'acid','rifle'],[/acid spire/i,'acid','siege'],[/blade drone/i,'blade'],[/repair drone/i,'drone','support'],[/interceptor drone/i,'drone','fighter'],[/lift drone bomber/i,'bomber'],[/lift drone/i,'drone','transport'],[/drone hive/i,'drone','air'],
 [/^rifleman$/i,'rifle'],[/venom rifleman/i,'rifle','venom'],[/rocket/i,'rocket'],[/medic/i,'cross'],[/heavy gunner/i,'gatling'],[/fighting vehicle/i,'ifv'],[/battle tank|imperial tank/i,'tank'],[/self-propelled|artillery|bombard\b/i,'artillery'],
 [/fighter aircraft/i,'jet'],[/^gunship$/i,'heli','gunship'],[/^bomber$/i,'bomber'],[/cargo helicopter/i,'heli','transport'],[/commando/i,'cloak','stealth'],
 
 
 [/merchant|trader|caravan|pack trader|freight|trade organism|cargo caste/i,'cart','merchant'],
 [/roc carrier bomber/i,'wing','gunship'],[/roc carrier/i,'wing','transport'],[/sky barge bomber|airship bomber|skyship bomber|carriage bomber|carrier bomber|sky carrier bomber/i,'blimp','gunship'],[/sky barge|airship|skyship|carriage|carrier/i,'blimp','transport'],
 [/^engineer$/i,'wrench','worker'],[/^scout$/i,'eye'],[/skink/i,'lizard','scout'],[/legionnaire/i,'shield','melee'],[/shock guard/i,'spark','heavy'],[/subjugator/i,'brain','elite'],[/thrall enforcer/i,'fist','heavy'],[/thrall/i,'fist'],[/mindjack/i,'brain','worker'],[/war-beast/i,'lizard','tank'],[/siege walker/i,'walker','siege'],[/winged hunter/i,'wing','fighter'],[/imperial guard/i,'helmet','elite'],
 [/recon spider/i,'spider','scout'],[/pulse sentry/i,'sentry'],[/heavy walker/i,'walker'],[/siege crawler/i,'spider','siege'],[/sentinel$/i,'drone','gunship'],[/hunter-killer/i,'drone','elite'],[/command relay/i,'relay'],[/juggernaut/i,'juggernaut'],
 [/worker ant/i,'antSolid','worker'],[/scout ant/i,'antSolid','scout'],[/soldier ant/i,'antSolid','melee'],[/shield termite/i,'termite','heavy'],[/sapper termite/i,'termite','stealth'],[/siege termite/i,'termite','siege'],[/warrior lancer/i,'spear','aa'],[/winged scout/i,'wasp','scout'],[/flying stinger/i,'stinger'],[/royal guard/i,'beetle','elite'],[/bombardier/i,'beetle','siege'],
 [/gatherer/i,'pick','worker'],[/runner/i,'eye','scout'],[/club/i,'club'],[/spear warrior/i,'spear','aa'],[/^slinger$/i,'sling'],[/kobold slinger/i,'sling','fire'],[/javelin/i,'javelin'],[/shieldback/i,'shield','heavy'],[/powder gunner/i,'musket'],[/firepot/i,'flame','heavy'],[/battering ram/i,'ram'],[/heavy catapult/i,'catapult'],[/silverback/i,'gorilla','elite'],[/great stone thrower/i,'catapult','giant'],[/condor spear rider/i,'wing','gunship'],
 [/apprentice/i,'book','worker'],[/familiar/i,'eye','magic'],[/spellguard/i,'staff','rifle'],[/^duelist$/i,'sword','magic'],[/^healer$/i,'cross','magic'],[/hexer/i,'spark','aa'],[/wardbreaker/i,'rune','siege'],[/transfigurer/i,'spark','elite'],[/golem/i,'golem'],[/broom/i,'broom'],[/magical beast/i,'lion','magic'],[/spell artillery/i,'artillery','magic'],[/grand wizard/i,'staff','elite'],
 [/goblin tinker/i,'gear','worker'],[/goblin worker/i,'wrench','worker'],[/goblin scout/i,'eye','scout'],[/dwarf miner/i,'pick','worker'],[/elf forager/i,'tree','worker'],[/shieldbearer/i,'shield','heavy'],[/crossbow/i,'crossbow'],[/elf archer|centaur archer/i,'bow'],[/spellweaver/i,'spark','aa'],[/orc warrior/i,'axe'],[/berserker/i,'axe','heavy'],[/goblin sapper/i,'bomb','stealth'],[/troll brute/i,'club','tank'],[/troll siege/i,'hammer','siege'],[/runic siege/i,'rune','siege'],
 [/satyr worker/i,'pick','worker'],[/centaur scout/i,'horse','scout'],[/minotaur guardian/i,'bull','heavy'],[/minotaur champion/i,'bull','elite'],[/sacred minotaur/i,'bull','magic'],[/gorgon/i,'gorgon','aa'],[/cyclops stone|cyclopean/i,'cyclops','siege'],[/harpy scout/i,'harpy','scout'],[/storm harpy/i,'harpy','magic'],[/harpy/i,'harpy','gunship'],[/temple chimera/i,'lion','magic'],[/chimera/i,'lion','tank'],[/hydra/i,'hydra'],
 [/kobold worker/i,'pick','fire'],[/kobold scout/i,'eye','fire'],[/draconian spearman/i,'spear','aa'],[/flameguard/i,'flame','heavy'],[/armored drake/i,'dragonHead','tank'],[/^drake$/i,'dragonHead','melee'],[/wyvern/i,'wing','fighter'],[/dragon whelp/i,'dragon','gunship'],[/dragon sage/i,'dragonHead','magic'],[/mature dragon/i,'dragon','elite'],[/ancient dragon/i,'dragon','giant'],
 [/ghoul/i,'skull','worker'],[/blood mage/i,'bloodDrop','magic'],[/revenant soldier/i,'skull','aa'],[/stitched/i,'stitched'],[/ghost/i,'ghost'],[/wraith/i,'wraith'],[/undead knight/i,'knight'],[/nightbreaker/i,'tank','blood'],
 [/imp worker/i,'imp','worker'],[/imp scout/i,'imp','scout'],[/imp skirmisher/i,'imp','rifle'],[/demon footsoldier/i,'demon','melee'],[/hellhound/i,'wolf','fire'],[/flamecaster/i,'flame','aa'],[/infernal guard/i,'demon','heavy'],[/gargoyle$/i,'gargoyle'],[/siege fiend/i,'demon','siege'],[/tormentor/i,'demon','tank'],[/greater demon/i,'demon','elite'],[/archdemon/i,'demon','giant'],
 [/harvester/i,'tendril','worker'],[/prowler/i,'claw','scout'],[/^talon$/i,'claw'],[/spore dart/i,'spore','rifle'],[/listener/i,'brain','aa'],[/^husk$/i,'tendril','melee'],[/stalker/i,'claw','heavy'],[/^spitter$/i,'acid','aa'],[/^brute$/i,'fist','tank'],[/carapace/i,'beetle','tank'],[/spore flyer/i,'spore','gunship'],[/neural binder/i,'brain','elite'],[/root colossus/i,'root','giant'],
 ['--buildings--'],
 [/sky aerie|harpy aerie|gargoyle roost|sky roost|high aviary|wing hatchery/i,'nest'],
 [/ore collection/i,'ore'],[/lastrian extraction/i,'oil'],[/aetherite mine/i,'aether'],[/rift observatory/i,'rift'],[/·\s*ore$/i,'ore','upgrade'],[/·\s*lastrian oil$/i,'oil','upgrade'],[/·\s*aetherite$/i,'aether','upgrade'],[/·\s*rift crystal$/i,'rift','upgrade'],
 [/land mine|pressure mine|mechanical mine|cinder mine|silver-nitrate/i,'bomb'],[/rune trap|runic ground mine/i,'bomb','rune'],[/spore trap|spore snare/i,'spore','siege'],[/ember trap/i,'flame','siege'],[/thorn pit|covered pit/i,'trap'],
 [/harbor|dock|quay|anchorage|landing|pier|tidal/i,'anchor'],[/prime heart/i,'heart'],[/hoard throne|infernal throne/i,'throne'],[/command center|throne|seat|citadel|great lodge|wizarding hall|high council|central kernel|queen chamber|great agora/i,'citadel'],
 [/trading post|exchange|market|agora|barter/i,'coins'],
 [/residential|residences|quarters|brood mound|vein colony|charge node|cinder pits|storehouse/i,'house'],
 [/wall|rampart|palisade|bulwark/i,'wall'],
 [/turret|watch spire|watchtower|cliff watch|warding sanctum|gothic defense|ash tower|spine tower|flame tower|force-field/i,'tower'],[/sentinel statue/i,'statueEye'],
 [/engineering depot/i,'gear'],[/vehicle factory|war foundry|night foundry|assembly foundry|resin foundry/i,'factory'],[/airfield/i,'hangar'],[/advanced research/i,'flask','elite'],
 [/legion barracks/i,'shield','support'],[/dominion armory|black armory/i,'anvil'],[/capture pens/i,'gate','support'],[/beast kennels|hell kennels/i,'kennel'],[/imperial sanctum/i,'temple','elite'],
 [/reclamation station/i,'gear','support'],[/fabricator/i,'gear'],[/logic array/i,'brain','magic'],[/signal spire/i,'relay','support'],[/replication core/i,'gear','elite'],
 [/nutrient extractor/i,'vat'],[/caste nursery/i,'egg'],[/soldier warren/i,'antSolid','support'],[/caste research/i,'antSolid','magic'],[/pheromone relay/i,'relay','magic'],[/royal brood/i,'crown','support'],
 [/gathering yard/i,'storehouse'],[/war circle/i,'club','support'],[/hunting grounds/i,'javelin','support'],[/toolsmith/i,'hammer','support'],[/stoneworks/i,'quarry'],[/powder workshop/i,'musket','support'],[/siege yard/i,'catapult','support'],[/great war council/i,'fist','elite'],
 [/evocation/i,'spark','support'],[/enchantment academy/i,'book','magic'],[/alchemy/i,'flask'],[/transfiguration/i,'golem','support'],[/creatures conservatory/i,'lion','support'],[/flight enchantment/i,'broom','support'],[/grand academy/i,'book','elite'],
 [/resource hall/i,'storehouse'],[/mixed barracks/i,'swords','support'],[/runeforge/i,'anvil','rune'],[/elven grove/i,'tree'],[/orc war hall/i,'axe','support'],[/goblin artifice/i,'gear','support'],[/troll hall/i,'club','support'],[/transit hub/i,'bomber','air'],[/council of the five/i,'crown','elite'],
 [/sacred resource/i,'storehouse','magic'],[/training courtyard/i,'courtyard'],[/labyrinth/i,'maze'],[/oracle temple/i,'temple'],[/cyclops quarry/i,'quarry','siege'],[/stone circle/i,'pillar','magic'],[/beast sanctuary/i,'lion','support'],[/great pantheon/i,'temple','elite'],
 [/ember well/i,'flame','support'],[/scale barracks/i,'shield','fire'],[/furnace forge/i,'anvil','fire'],[/^hatchery$/i,'egg','fire'],[/treasure vault/i,'chest'],[/elder lair/i,'dragon','support'],
 [/blood research/i,'bloodDrop','support'],[/revenant laboratory/i,'skull','support'],[/spectral research/i,'ghost','support'],[/elder court/i,'crown','blood'],
 [/soul furnace/i,'flame','worker'],[/imp warrens/i,'imp','support'],[/legion gate/i,'gate'],[/hellforge/i,'anvil','fire'],[/sacrificial altar/i,'altar'],[/summoning circle/i,'circle'],[/abyssal gate/i,'portal'],
 [/digestive pit/i,'pit'],[/growth pool/i,'egg','magic'],[/neural lobe/i,'brain','support'],[/reclamation vat/i,'vat','support'],[/graft chamber/i,'claw','support'],[/spore canopy/i,'spore','air'],[/cortex spire/i,'crystalTower','magic']
];
const ROLE={worker:'pick',scout:'eye',rifle:'rifle',melee:'sword',aa:'rocket',heavy:'shield',tank:'tank',siege:'artillery',fighter:'jet',gunship:'bomber',stealth:'cloak',elite:'crown',support:'cross',giant:'juggernaut',transport:'crate',merchant:'cart',navalMerchant:'cargoShip'};
const KIND={hq:'citadel',house:'house',inf:'swords',lab:'flask',armor:'factory',air:'hangar',elite:'crown',defense:'tower',extractor:'pick',wall:'wall',trap:'trap',dock:'anchor',market:'coins',depot:'storehouse',counter:'gate',deepMine:'pick',support:'flask'};
const ORDER={Move:'move','Attack-move':'attackMove','Attack move':'attackMove',Attack:'attack',Stop:'stop',Hold:'hold','Hold position':'hold',Patrol:'patrol',Gather:'gather',Build:'build',Repair:'repair','Set rally point':'rally',Rally:'rally','Unload passengers':'unload','Release garrison':'unload',Garrison:'garrison','Cancel foundation':'cancel',Cancel:'cancel',Scatter:'scatter',Line:'line',Column:'column',Wedge:'wedge',Circle:'ring','Auto-explore':'explore',Explore:'explore',Ability:'ability','Trade for Credits':'trade','Trade for resources':'trade','Select all miners':'select','Assign workers':'pick','Clear mines':'bomb','Convert to gate':'gate','Take root':'root2',Uproot:'uproot','Acquire allegiance':'crown','Delete / demolish':'trash','Stop exploring':'stop','Cancel planned building':'cancel','Refuel:':'oil','Field ability':'ability'};
// Research, powers and spells: an icon from what the name says it does.
const ACTION_WORDS=[[/fireball|flame|fire|ember|burn|inferno|hellfire|cinder/i,'flame'],[/meteor|bomb|bombard|barrage|blast|explos/i,'bomb'],[/heal|mend|restor|regenerat|renewal|salve/i,'cross'],[/storm|lightning|shock|thunder|spark/i,'spark'],[/summon|portal|gate|rift/i,'portal'],[/quagmire|mire|swamp|snare|web|entangle/i,'trap'],[/sight|vision|scry|reveal|recon|eye/i,'eye'],[/armou?r|plate|carapace|shield|ward|stone|reinforc|hide|scale|bulwark|weave/i,'shield'],[/weapon|blade|edge|sharpen|bloodsteel|ordnance|firing|marksman|ballistic|munition|damage|fang|claw/i,'sword'],[/gather|harvest|excavat|mining|deep|extraction|yield|economy|crew|labou?r|delving/i,'pick'],[/population|quarters|housing|residen/i,'house'],[/speed|drill|march|haste|sprint|swift/i,'move'],[/blood/i,'bloodDrop'],[/patron|blessing|favou?r|divine/i,'crown'],[/doctrine|program|training|discipline|tactic|school/i,'book']];

// Ships: a hull that says what kind of vessel it is, and the naval role as the badge.
const NAVAL_BADGE={tank:'tank',scout:'scout',aa:'aa',siege:'siege',transport:'transport',navalMerchant:'merchant',merchant:'merchant',escort:'aa'};
function hull(name){return /galley/i.test(name)?'galley':/canoe|outrigger/i.test(name)?'canoe':/raft/i.test(name)?'raft':/penteconter|trireme|skiff|windrunner/i.test(name)?'sailShip':/merchant|ferry|transport|cargo|barge$|pilgrim|platform/i.test(name)&&!/railgun|siege|furnace|hellfire/i.test(name)?'cargoShip':'ship';}
const SPLIT=NAME.findIndex(r=>r[0]==='--buildings--'),UNIT_RULES=NAME.slice(0,SPLIT),BUILDING_RULES=NAME.slice(SPLIT+1);
function factionOf(def){return def.faction||String(def.id||'').split('_')[0];}
function choose(def){const c=pick(def),fac=def&&factionOf(def);if(!c.badge&&def&&EMBLEM[fac]&&!def.role&&!def.naval)c.badge='em_'+fac;return c;}
function pick(def){if(!def)return{glyph:'select'};const name=def.name||'';
 if(def.naval)return{glyph:hull(name),badge:NAVAL_BADGE[def.navalRole]||NAVAL_BADGE[def.role]||null};
 const building=!def.role&&!!def.kind;for(const [re,glyph,badge]of(building?[...BUILDING_RULES,...UNIT_RULES]:UNIT_RULES))if(re.test(name))return{glyph,badge:badge||null};
 if(def.role)return{glyph:ROLE[def.role]||'sword',badge:def.naval?'naval':def.air?'air':null};return{glyph:KIND[def.kind]||'house',badge:null};}
function forOrder(label){const key=Object.keys(ORDER).find(k=>label===k||label.startsWith(k+' ')||k.endsWith(':')&&label.startsWith(k));if(key)return{glyph:ORDER[key],badge:null};if(/^Recruiting/.test(label))return{glyph:'crown',badge:null};const w=ACTION_WORDS.find(([re])=>re.test(label)),rank=(label.match(/\s(I{1,3})$/)||[])[1];return{glyph:w?w[1]:'research',badge:rank?'tier'+rank.length:null};}
function signature(item){return item.glyph+'|'+(item.badge||'');}

// Civilization plate colours: rim accent and glyph tint. Simple and consistent: one dark plate, one accent, one ivory glyph.
const PALETTE={humans:['#2d4f78','#141414'],reptilians:['#2f6b3f','#141414'],machines:['#4d5966','#141414'],insects:['#8a6514','#141414'],primates:['#7a4f22','#141414'],wizards:['#54388f','#141414'],elders:['#3c6e46','#141414'],myth:['#8f7426','#141414'],dragons:['#9b3320','#141414'],night:['#6e1f33','#141414'],infernal:['#a2421a','#141414'],symbiotes:['#2f7a66','#141414'],neutral:['#6b5a32','#141414']};
// Glyphs whose inner lines separate parts (mortar, crate edges, folds): drawn dark over the fill. Others are stroked
// in the glyph colour so legs, antennae and strings show and silhouettes stay firm at 40 pixels.
const SEPARATED=new Set(['wall','crate','egg','brain','book','storehouse','stitched','aether','ore','maze','courtyard']);
const TILT={rifle:.6,musket:.6,scopeRifle:.6,crossbow:0,javelin:0};
const cache=new Map();
function paint(item,faction,size=48){const key=signature(item)+'|'+faction+'|'+size;if(cache.has(key))return cache.get(key);
 const c=(typeof document!=='undefined')?document.createElement('canvas'):null;if(!c)return null;const s=size,r=window.devicePixelRatio>1?2:1;c.width=s*r;c.height=s*r;const x=c.getContext('2d');x.scale(r,r);
 const [accent,ink]=PALETTE[faction]||PALETTE.neutral;
 // plate: a light glossy disc with a rim in the civilization's colour, a soft drop shadow and a dark silhouette
 const cx=s/2,cy=s/2-1,R=s/2-4;x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=s*.08;x.shadowOffsetY=s*.04;x.beginPath();x.arc(cx,cy,R,0,Math.PI*2);x.fillStyle=accent;x.fill();x.restore();
 const disc=x.createRadialGradient(cx-R*.3,cy-R*.4,R*.1,cx,cy,R);disc.addColorStop(0,'#ffffff');disc.addColorStop(.55,'#ececec');disc.addColorStop(1,'#c9ccd0');x.beginPath();x.arc(cx,cy,R-s*.055,0,Math.PI*2);x.fillStyle=disc;x.fill();
 x.beginPath();x.arc(cx,cy,R,0,Math.PI*2);x.lineWidth=s*.035;x.strokeStyle='rgba(0,0,0,.35)';x.stroke();
 const path=G[item.glyph]||G.select,g=new Path2D(path),scale=(R*1.32)/24;x.save();x.translate(cx,cy);if(TILT[item.glyph])x.rotate(TILT[item.glyph]);x.scale(scale,scale);x.translate(-12,-12);
 x.fillStyle='#141414';x.fill(g,'evenodd');if(SEPARATED.has(item.glyph)){x.strokeStyle='#e6e6e6';x.lineWidth=.9;}else{x.strokeStyle='#141414';x.lineWidth=.7;x.lineJoin='round';x.lineCap='round';}x.stroke(g);x.restore();
 if(item.badge&&B[item.badge]){const br=s*.15,bx=cx+R*.68,by=cy+R*.68;x.beginPath();x.arc(bx,by,br,0,Math.PI*2);x.fillStyle=accent;x.fill();x.lineWidth=1;x.strokeStyle='rgba(255,255,255,.9)';x.stroke();x.save();x.translate(bx,by);x.scale(br*1.25/24,br*1.25/24);x.translate(-12,-12);x.fillStyle='#ffffff';x.fill(new Path2D(B[item.badge]),'evenodd');x.restore();}
 cache.set(key,c);return c;}

const api={factionOf,glyphs:G,badges:B,choose,forOrder,signature,paint,palette:PALETTE};
if(typeof module!=='undefined')module.exports=api;root.FractureIcons=api;
})(typeof window!=='undefined'?window:globalThis);
