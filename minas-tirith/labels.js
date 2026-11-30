// labels.js: every tappable person and place at the Siege of Minas Tirith and the Battle of the Pelennor Fields
// (DESIGN.md 5). Plug-ins register their targets by these keys with ctx.tag(key, getPos, { r, scale, onTap }).
//   key: { type 'person' | 'place', kind (the small line), name, line, teach (the source, or a plain note) }
// Quotations are copied exactly as research.md prints them (§12 and §15, from pages that cite the chapter: the book
// itself was not read). STILL TO DO before the family sees them: check each against the family's photos of their copy
// (DESIGN.md 11.1). Lines without quotation marks are plain descriptions, with their source in `teach`. Nothing here is
// remembered from the films or invented as a quotation. Gentle: no line about death, wounds or the frightening lines
// research.md §11 and §15 flag (the archway line, the crown "upon no head", the Far Harad line).
// RotK = The Return of the King; TT = The Two Towers; FotR = The Fellowship of the Ring.
window.LABELS = {
  // ---- the city (city.js) ----
  city: { type: 'place', kind: 'The City of Gondor', name: 'Minas Tirith', line: 'Seven circles, one within another, each with its own wall, climbing the hill.', teach: 'RotK V 1. The walls are white; the first is black.' },
  firstWall: { type: 'place', kind: 'The first wall', name: 'The black wall', line: 'Black, of the same stone as Orthanc: the tallest and strongest of the walls.', teach: 'RotK V 1' },
  gate: { type: 'place', kind: 'The city’s gate', name: 'The Great Gate', line: 'The gate in the black wall, facing east across the fields.', teach: 'RotK V 1, V 4' },
  keel: { type: 'place', kind: 'The great rock', name: 'The keel of the city', line: '"sharp as a ship-keel facing east"', teach: 'RotK V 1' },
  whiteTower: { type: 'place', kind: 'The Tower of Ecthelion', name: 'The White Tower', line: '"fifty fathoms from its base to the pinnacle"', teach: 'RotK V 1' },
  stewardBanner: { type: 'place', kind: 'A banner', name: 'The banner of the Stewards', line: '"the banner of the Stewards floated a thousand feet above the plain"', teach: 'RotK V 1. It is plain white.' },
  court: { type: 'place', kind: 'The citadel', name: 'The Court of the Fountain', line: 'A green court with a fountain, before the doors of the White Tower.', teach: 'RotK V 1' },
  whiteTree: { type: 'place', kind: 'A tree', name: 'The White Tree', line: 'In the book it stands dead and bare. Here, as in the films, it puts out new leaves when the King comes.', teach: 'RotK V 1; the leaves are the films’' },
  // the seven circles (moved here from city.js at integration, wording unchanged)
  circle1: { type: 'place', kind: 'A circle of the city', name: 'The first circle', line: 'The lowest level, inside the black wall. Its gate is the Great Gate, facing east.', teach: 'RotK V 1; Encyclopedia of Arda, "Seven Gates". The first wall is black.' },
  circle2: { type: 'place', kind: 'A circle of the city', name: 'The second circle', line: 'Each circle stands about a hundred feet above the last. This gate faces south-east.', teach: 'RotK V 1; Encyclopedia of Arda, "Seven Gates". The walls are white.' },
  circle3: { type: 'place', kind: 'A circle of the city', name: 'The third circle', line: 'The gates zig-zag up the hill: this one faces north-east.', teach: 'RotK V 1; Encyclopedia of Arda, "Seven Gates". The walls are white.' },
  circle4: { type: 'place', kind: 'A circle of the city', name: 'The fourth circle', line: 'Its gate faces south-east. The road runs through tunnels in the great rock.', teach: 'RotK V 1; Encyclopedia of Arda, "Seven Gates". The walls are white.' },
  circle5: { type: 'place', kind: 'A circle of the city', name: 'The fifth circle', line: 'Its gate faces north-east, like the third.', teach: 'RotK V 1; Encyclopedia of Arda, "Seven Gates". The walls are white.' },
  circle6: { type: 'place', kind: 'A circle of the city', name: 'The sixth circle', line: 'Past its gate the road turns west through the rock to the seventh gate.', teach: 'RotK V 1; Encyclopedia of Arda, "Seven Gates". The walls are white.' },
  circle7: { type: 'place', kind: 'A circle of the city', name: 'The Citadel', line: 'The seventh circle, at the top: the White Tower, the Court of the Fountain and the White Tree.', teach: 'RotK V 1; Encyclopedia of Arda, "Seven Gates". The walls are white.' },
  cock: { type: 'person', kind: 'A cockerel', name: 'The cock that crowed', line: 'In the city a cock crowed, and the horns of the North answered.', teach: 'RotK V 4' },

  // ---- the Pelennor (pelennor.js) ----
  pelennor: { type: 'place', kind: 'Farmland', name: 'The Pelennor Fields', line: 'The city’s farms, orchards and roads, ringed by a long wall.', teach: 'RotK V 1' },
  rammas: { type: 'place', kind: 'A wall round the fields', name: 'The Rammas Echor', line: 'A long wall built round the Pelennor to guard its farms. The enemy broke it.', teach: 'RotK V 1' },
  causeway: { type: 'place', kind: 'A road', name: 'The Causeway', line: 'The road from the Great Gate east toward Osgiliath.', teach: 'Encyclopedia of Arda: Pelennor' },
  anduin: { type: 'place', kind: 'The Great River', name: 'Anduin', line: 'The great river, flowing south past the Pelennor.', teach: 'RotK V 6' },
  harlond: { type: 'place', kind: 'The quays', name: 'The Harlond', line: 'The city’s quays on the river, where the black ships came in.', teach: 'RotK V 6' },
  mindolluin: { type: 'place', kind: 'A mountain', name: 'Mount Mindolluin', line: 'The city is built against its eastern side, joined to it by a saddle of rock.', teach: 'RotK V 1' },
  heroHill: { type: 'place', kind: 'A low hill', name: 'Éomer’s stand', line: 'A rise in the field where Éomer made his stand, and where he and Aragorn met.', teach: 'RotK V 6' },
  gulls: { type: 'person', kind: 'Sea-birds', name: 'Gulls', line: 'Gulls follow the ships up the river.', teach: 'Ours' },
  crows: { type: 'person', kind: 'Birds', name: 'Crows', line: 'Crows wheel over the fields.', teach: 'Ours' },

  // ---- the siege (siege.js) ----
  fireTrenches: { type: 'place', kind: 'Fire', name: 'The fire trenches', line: 'Dug in a ring beyond bowshot and filled with fire, though nobody could see how it burned.', teach: 'RotK V 4' },
  engines: { type: 'place', kind: 'Siege engines', name: 'The engines of Mordor', line: '"great engines for the casting of missiles"', teach: 'RotK V 4. Here they throw stones and fire-pots.' },
  siegeTowers: { type: 'place', kind: 'Siege towers', name: 'A siege tower', line: 'A tall wooden tower pushed up to the walls.', teach: 'Named in the siege; the book doesn’t describe them.' },
  grond: { type: 'place', kind: 'A battering ram', name: 'Grond', line: 'A great ram with a head of black steel shaped like a wolf’s head, named after the Hammer of the Underworld.', teach: 'RotK V 4 (here a quarter of its length)' },
  camp: { type: 'place', kind: 'A camp', name: 'The camp of Mordor', line: 'Tents and banners of black and red across the fields.', teach: 'RotK V 4' },
  redEye: { type: 'place', kind: 'A banner', name: 'The Red Eye', line: 'The sign of Sauron, painted on black banners, on helmets and on shields.', teach: 'TT III 1' },
  blackShips: { type: 'place', kind: 'Ships', name: 'The black ships', line: 'Black sails on the river: the enemy cheered, thinking their friends had come.', teach: 'RotK V 6' },
  kingsBanner: { type: 'place', kind: 'The King’s banner', name: 'The banner of Elendil', line: '"There flowered a White Tree, and that was for Gondor; but Seven Stars were about it, and a high crown above it"', teach: 'RotK V 6' },
  serpentStandard: { type: 'place', kind: 'A standard', name: 'The black serpent', line: '"black serpent upon scarlet"', teach: 'RotK V 6: the standard of the chieftain of Harad' },

  // ---- Gondor (people.js, armies.js) ----
  gandalf: { type: 'person', kind: 'The White Rider', name: 'Gandalf', line: '"gleaming white was his robe"', teach: 'TT III 5' },
  shadowfax: { type: 'person', kind: 'A great horse', name: 'Shadowfax', line: '"By day his coat was like silver, by night like unseen shade"', teach: 'FotR II 2' },
  guard: { type: 'person', kind: 'Guard of the Citadel', name: 'A Guard of the Citadel', line: '"beneath a silver crown and many-pointed stars"', teach: 'RotK V 1: the white tree on their black surcoats' },
  gondorSoldier: { type: 'person', kind: 'Gondor', name: 'A soldier of Gondor', line: 'A soldier of the city, in mail and a steel helm.', teach: 'RotK V 1' },
  gondorArcher: { type: 'person', kind: 'Gondor', name: 'An archer of Gondor', line: 'Shooting from the black wall at the host below.', teach: 'RotK V 4' },
  pippin: { type: 'person', kind: 'A hobbit of the Guard', name: 'Peregrin Took', line: 'A hobbit in the black and silver of the Guards of the Citadel.', teach: 'RotK V 4' },
  imrahil: { type: 'person', kind: 'Prince of Dol Amroth', name: 'Prince Imrahil', line: '"a banner, silver upon blue, a ship swan-prowed faring on the sea"', teach: 'RotK VI 4' },
  swanKnight: { type: 'person', kind: 'Dol Amroth', name: 'A swan knight', line: 'One of the Prince’s knights, on a grey horse.', teach: 'Encyclopedia of Arda: Swan-knights' },

  // ---- Rohan (people.js, armies.js) ----
  theoden: { type: 'person', kind: 'King of Rohan', name: 'Théoden King', line: '"borne up on Snowmane like a god of old"', teach: 'RotK V 5' },
  snowmane: { type: 'person', kind: 'The king’s horse', name: 'Snowmane', line: 'Théoden’s white horse. Here he is unhurt, and stands by his king.', teach: 'RotK V 5–6 (unhurt: our choice)' },
  eomer: { type: 'person', kind: 'A Rider of Rohan', name: 'Éomer', line: '"the white horsetail on his helm floating in his speed"', teach: 'RotK V 5' },
  eowyn: { type: 'person', kind: 'A Rider of Rohan', name: 'Éowyn', line: '"her long hair was like a river of gold"', teach: 'TT III 6. She rode to battle as Dernhelm.' },
  merry: { type: 'person', kind: 'A hobbit', name: 'Meriadoc Brandybuck', line: 'A hobbit of the Shire, who rode to the battle with Dernhelm.', teach: 'RotK V 3, V 6' },
  riders: { type: 'person', kind: 'The Rohirrim', name: 'A Rider of Rohan', line: '"And then all the host of Rohan burst into song"', teach: 'RotK V 5' },
  rohanBanner: { type: 'place', kind: 'A banner', name: 'The banner of Rohan', line: '"Behind him his banner blew in the wind, white horse upon a field of green"', teach: 'RotK V 5' },
  horns: { type: 'place', kind: 'The horns of Rohan', name: 'Horns in the north', line: '"great horns of the North wildly blowing"', teach: 'RotK V 4' },

  // ---- the King and his company (people.js, armies.js) ----
  aragorn: { type: 'person', kind: 'The King', name: 'Aragorn', line: '"upon his brow was the Star of Elendil"', teach: 'RotK V 6' },
  ranger: { type: 'person', kind: 'The Grey Company', name: 'A Ranger of the North', line: 'Dark grey hooded cloaks, and a silver star brooch on the left shoulder.', teach: 'RotK V 2' },
  elladan: { type: 'person', kind: 'A son of Elrond', name: 'Elladan', line: '"Elladan and Elrohir with stars on their brow"', teach: 'RotK V 6' },
  elrohir: { type: 'person', kind: 'A son of Elrond', name: 'Elrohir', line: '"Elladan and Elrohir with stars on their brow"', teach: 'RotK V 6' },
  gimli: { type: 'person', kind: 'A dwarf', name: 'Gimli', line: 'A dwarf in a short shirt of steel rings, with a broad-bladed axe.', teach: 'FotR II 3' },
  legolas: { type: 'person', kind: 'An elf', name: 'Legolas', line: '"a strange Elf clad in green and brown"', teach: 'FotR II 2' },
  dwarf: { type: 'person', kind: 'Dwarves', name: 'A dwarf warrior', line: 'Dwarves march out of the broken gate with axes and hammers.', teach: 'Ours: in the book Gimli is the only dwarf at the battle' },

  // ---- the host of Mordor and its allies (people.js, armies.js) ----
  witchKing: { type: 'person', kind: 'The Lord of the Nazgûl', name: 'The Witch-king', line: 'He rode to the gate on a black horse, and turned away when the horns blew.', teach: 'RotK V 4' },
  fellBeast: { type: 'person', kind: 'A winged steed', name: 'The fell beast', line: 'The great winged creature the Lord of the Nazgûl rode over the field.', teach: 'RotK V 6' },
  orcSnaga: { type: 'person', kind: 'A small orc', name: 'A snaga', line: 'A small orc of Mordor, with a short curved blade.', teach: 'Snaga means “slave” (RotK Appendix F)' },
  orcSoldier: { type: 'person', kind: 'An orc of Mordor', name: 'An orc soldier', line: '"fanged, bow-legged and long-armed"', teach: 'TT III 3. The Red Eye on their shields.' },
  uruk: { type: 'person', kind: 'A great orc', name: 'An Uruk of Mordor', line: '"black orcs of great strength"', teach: 'RotK Appendix A' },
  orcArcher: { type: 'person', kind: 'An orc archer', name: 'An orc archer', line: 'A short bow of horn, and a quiver at his hip.', teach: 'Orcs’ bows were of wood, horn or steel' },
  orcPike: { type: 'person', kind: 'An orc pikeman', name: 'An orc with a pike', line: 'A long pike, with the Red Eye shield slung on his back.', teach: 'The films’ look (the family’s choice)' },
  orcCaptain: { type: 'person', kind: 'An orc captain', name: 'An orc captain', line: 'An orc captain on a dark horse, with a tall helm.', teach: 'Ours' },
  troll: { type: 'person', kind: 'A mountain-troll', name: 'A troll', line: 'Trolls from the mountains swung the great ram.', teach: 'RotK V 4' },
  grondBeast: { type: 'person', kind: 'A great beast', name: 'One of Grond’s beasts', line: 'Great beasts drew the ram. The book doesn’t say what kind: ours are shaggy, like oxen.', teach: 'RotK V 4' },
  haradrim: { type: 'person', kind: 'The men of Harad', name: 'A Southron', line: '"Southrons in scarlet"', teach: 'RotK V 6' },
  haradChief: { type: 'person', kind: 'The chieftain of Harad', name: 'The Haradrim’s chieftain', line: 'He fought under the black serpent, until Théoden cast his standard down.', teach: 'RotK V 6' },
  mumak: { type: 'person', kind: 'An oliphaunt', name: 'A mûmak', line: '"his great legs like trees, enormous sail-like ears spread out"', teach: 'TT IV 4' },
};

// The story panel at the top left: the battle's chapters in cycle seconds (DESIGN.md 5b). The ones happening now open
// to show two sentences a child can follow and the source; tapping one jumps the scene there. `peak: [from, to]` keeps a
// chapter open at its big moment (MT.times). ?toc=0 hides the panel.
//   { from, to, peak, title, text, ref } (from > to wraps round the seam; `start` is where a tap jumps to)
window.STORY = [
  { from: 585, to: 60, start: 0, title: 'The Darkness', text: 'Mordor’s darkness covers the sky over the white city. The host of the Red Eye camps on the fields, ringed with trenches of fire.', ref: 'The Return of the King, V 4' },
  { from: 40, to: 130, peak: [44, 120], title: 'The engines', text: 'Great engines hurl stones and fire into the first circle. Gondor’s soldiers keep watch on the black wall.', ref: 'V 4: "great engines for the casting of missiles"' },
  { from: 120, to: 195, peak: [168, 192], title: 'Grond', text: 'Great beasts draw the ram Grond up the road, and trolls swing it at the gate. With the last stroke the Great Gate breaks.', ref: 'The Return of the King, V 4' },
  { from: 190, to: 235, peak: [192, 228], title: 'Gandalf at the gate', text: 'The Lord of the Nazgûl rides into the gateway. Gandalf on Shadowfax stands alone and does not move.', ref: 'V 4: "Gandalf did not move"' },
  { from: 228, to: 270, peak: [228, 252], title: 'The horns of Rohan', text: 'A cock crows, and far away horns answer from the north. The Riders of Rohan have come.', ref: 'V 4: "great horns of the North wildly blowing"' },
  { from: 246, to: 312, peak: [248, 300], title: 'The charge', text: 'King Théoden leads the Riders across the Pelennor as the darkness breaks. They sing as they ride.', ref: 'V 5: "And then all the host of Rohan burst into song"' },
  { from: 306, to: 400, peak: [308, 372], title: 'Théoden and Éowyn', text: 'Théoden casts down the black serpent and falls. Éowyn and Merry stand against the Lord of the Nazgûl.', ref: 'The Return of the King, V 6' },
  { from: 380, to: 440, peak: [394, 420], title: 'The oliphaunts', text: 'The great beasts of the south stand like towers in the field. The Riders sweep round them, and dwarves march out of the city.', ref: 'The Return of the King, V 6 (the dwarves are ours)' },
  { from: 420, to: 470, peak: [440, 458], title: 'The black ships', text: 'Black ships come up the river, and the enemy cheers. Then the first ship unfurls a banner: the white tree, seven stars and a crown.', ref: 'V 6: "the signs of Elendil"' },
  { from: 455, to: 545, peak: [504, 520], title: 'The King returns', text: 'Aragorn, his rangers, Gimli and Legolas leap ashore. Aragorn and Éomer meet in the midst of the battle.', ref: 'The Return of the King, V 6' },
  { from: 540, to: 585, title: 'Sunset', text: 'By evening the host of Mordor is broken and flees east. Above the city the White Tree is in leaf.', ref: 'V 6 (the leaves: the films)' },
];
