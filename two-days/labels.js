// labels.js: every tappable person and place at the Siege of the Bull Castle (DESIGN.md 5). Plug-ins register their
// targets by these keys with ctx.tag(key, getPos, { r, onTap }).
//   key: { type 'person' | 'place', kind (the small line), name, line, teach (optional: the source, or a plain note) }
// Every quotation was checked word for word on 2026-11-07 against the page it comes from (research.md 15):
//   Langtoft, trans. Wright (archive.org text, p. 357); Wyntoun, ed. Laing (archive.org text, p. 432);
//   Lanercost, trans. Maxwell (deremilitari.org); Froissart, trans. Johnes (elfinspell.com: Hennebont, Auberoche);
//   Froissart, trans. Berners (deremilitari.org: Crécy); Vegetius IV.14 (thelatinlibrary.com, Latin; the English is
//   ours); Villard de Honnecourt, trans. Contamine (as given on the Russell Miners trebuchet page); the Bodiam licence
//   of 1385 (as quoted on Wikipedia from Thackray); the Vita Edwardi Secundi (as quoted on Wikipedia, from Brown 2008).
// A quotation that ends mid-sentence is cut at a word, and nothing inside it is changed.
// The two-day siege's new labels (DESIGN.md 5, "New") quote research.md 17k as the fetch returned them: Barbour, The
// Bruce, trans. Eyre-Todd (archive.org OCR, p. 304); The Siege of Carlaverock, trans. Nicolas (deremilitari.org);
// Froissart, trans. Johnes (elfinspell.com, Hennebont, p. 107); Vegetius IV.16 and IV.18 (thelatinlibrary.com, Latin;
// the English is ours). STILL TO DO before the family sees them: check each against the page scan (research Gap 16, 17j 12).
window.LABELS = {
  // the castle
  castle: { type: 'place', kind: 'A castle', name: 'The Bull castle', line: '"strengthen with a wall of stone and lime, and crenellate"', teach: 'Built like Bodiam Castle, from its licence of 1385' },
  gatehouse: { type: 'place', kind: 'The gate', name: 'The gatehouse', line: 'Three portcullises, and holes in the vault to drop stones through.', teach: 'Bodiam Castle (National Trust)' },
  barbican: { type: 'place', kind: 'The outer gate', name: 'The barbican', line: 'The first gate an attacker must break, on its own island.' },
  moat: { type: 'place', kind: 'Water', name: 'The moat', line: 'Fed by springs, about 2 m deep.', teach: 'Bodiam\'s moat (RCHME survey, 1988)' },
  breach: { type: 'place', kind: 'Broken battlements', name: 'Where the stone struck', line: '"They overthrow the battlements around"', teach: 'Peter Langtoft, on the siege of Stirling, 1304' },
  bullGuns: { type: 'place', kind: 'Cannons', name: 'The Bull guns on the walls', line: 'Small guns, like the hand-guns Bodiam\'s gunloops were made for.', teach: 'Bodiam\'s gatehouse has keyhole gunloops at the bottom' },
  // inside the castle, for Soldier's eye (decision 24; research.md 18, Bodiam's rooms with its plan turned round).
  // Quotations are only those research 18f gives exactly; the rest are plain descriptions with their source.
  greatHall: { type: 'place', kind: 'A room', name: 'The great hall', line: '"The whole household would have eaten here at communal meals."', teach: 'National Trust, on Bodiam\'s great hall: 24 by 40 feet, with a large fireplace and the lord\'s table on a stepped dais' },
  screens: { type: 'place', kind: 'A passage', name: 'The screens passage', line: 'Three narrow arches: to the buttery, the kitchen and the pantry.', teach: 'Bodiam\'s three arches still stand (National Trust)' },
  buttery: { type: 'place', kind: 'A store room', name: 'The buttery', line: 'The cellar for the ale and the wine.', teach: 'Bodiam, beside the screens passage (Wikipedia; National Trust)' },
  pantry: { type: 'place', kind: 'A store room', name: 'The pantry', line: 'A store room beside the buttery, off the screens passage.', teach: 'Bodiam (Wikipedia; National Trust). The bread and cheese are ours' },
  kitchen: { type: 'place', kind: 'A room', name: 'The great kitchen', line: '"a huge roasting hearth in the south wall and a second hearth in the north, inset with bread or pastry ovens"', teach: 'National Trust, on Bodiam\'s kitchen (our castle faces the other way, so the big hearth is on the north wall here)' },
  well: { type: 'place', kind: 'Water', name: 'The well', line: 'A spring-fed well in the tower\'s basement, about 2.75 m across, down steps from the kitchen.', teach: 'Bodiam (Gatehouse Gazetteer; National Trust). Vegetius: "It is a great advantage when the wall encloses perennial springs"' },
  greatChamber: { type: 'place', kind: 'A room', name: 'The great chamber', line: 'The lord and lady\'s room, with a fireplace.', teach: 'Bodiam\'s lord\'s rooms (National Trust; Thackray). The bed, chest and hangings are ours, from the time' },
  chapel: { type: 'place', kind: 'A chapel', name: 'The chapel', line: 'A window of three plain pointed lights, coloured tiles and a carved screen.', teach: 'Bodiam\'s chapel (Gatehouse Gazetteer; National Trust)' },
  retainersHall: { type: 'place', kind: 'A room', name: 'The retainers\' hall', line: 'The garrison\'s own hall: benches, and no fireplace.', teach: 'Bodiam (Thackray, via Wikipedia)' },
  retainersKitchen: { type: 'place', kind: 'A room', name: 'The retainers\' kitchen', line: 'The garrison\'s own kitchen, next to their hall.', teach: 'Bodiam (Thackray, via Wikipedia)' },
  guardroom: { type: 'place', kind: 'A room', name: 'The guardroom', line: 'Beside the gate passage, where the gatekeepers waited.', teach: 'Bodiam\'s gatehouse has guardrooms either side of its passage (Thackray, via Wikipedia)' },
  gateStair: { type: 'place', kind: 'A spiral stair', name: 'The gatehouse stair', line: '"You could climb the steep spiral staircases to the top of the towers."', teach: 'National Trust, on Bodiam. This one comes out on the wall-walk' },
  cornerStair: { type: 'place', kind: 'A spiral stair', name: 'The north-west stair', line: 'A stone newel stair up to the wall-walk.', teach: 'Bodiam: "climb up an internal stair to the parapet walk in several places" (Britain Express)' },
  towerStair: { type: 'place', kind: 'A spiral stair', name: 'The tower stair', line: '"You could climb the steep spiral staircases to the top of the towers."', teach: 'National Trust, on Bodiam. It comes out through the stair turret onto the roof' },
  towerRoom: { type: 'place', kind: 'A tower room', name: 'Inside the tower', line: 'The wall-walk goes in at one door and out at the other.', teach: 'Ours: no source says how Bodiam\'s wall-walk met its towers' },
  wallWalk: { type: 'place', kind: 'The walls', name: 'The wall-walk', line: 'Behind the battlements, where the archers stand to shoot.', teach: 'A wall walk let defenders "fight or move from one part of the castle to another" (Wikipedia, Curtain wall)' },
  // the Lion siegeworks
  t1: { type: 'place', kind: 'A siege engine', name: 'The big trebuchet', line: '"If you want to make the strong engine which is called a trebuchet, pay close attention here."', teach: 'Villard de Honnecourt, about 1250' },
  t2: { type: 'place', kind: 'A siege engine', name: 'The small trebuchet', line: '"the counter-poise is very heavy, being a hopper full of earth"', teach: 'Villard de Honnecourt, about 1250' },
  guns: { type: 'place', kind: 'Cannons', name: 'The Lion gun line', line: 'Five early cannons: three big iron bombards and two small bronze guns, on wooden beds.', teach: 'Guns like these were at sieges by the 1380s' },
  ram: { type: 'place', kind: 'A siege engine', name: 'The ram', line: '"its head is clad in iron, and it is called the ram"', teach: 'Vegetius, On Military Matters, book IV (our translation from his Latin)' },
  pavise: { type: 'place', kind: 'A standing shield', name: 'The pavises', line: 'Archers shelter behind them to shoot.' },
  camp: { type: 'place', kind: 'A camp', name: 'The Lion camp', line: '"tents and pavilions"', teach: 'Jean Froissart, on the siege of Auberoche, 1345' },
  lionBanner: { type: 'place', kind: 'A banner', name: 'The Lion banner', line: '"under his own banner and pennon"', teach: 'Jean Froissart, on Crécy, 1346' },
  // the people
  lionArchers: { type: 'person', kind: 'Lion archers', name: 'The Lion bowmen', line: '"let fly their arrows so wholly [together] and so thick, that it seemed snow"', teach: 'Jean Froissart, on Crécy, 1346' },
  bullArchers: { type: 'person', kind: 'Bull archers', name: 'Archers on the walls', line: '"such dense volleys of darts and arrows, likewise stones"', teach: 'The Lanercost Chronicle, on the siege of Carlisle, 1315' },
  lionSpears: { type: 'person', kind: 'Lion spearmen', name: 'The Lion shield wall', line: 'Shoulder to shoulder, their shields overlapping.' },
  bullSpears: { type: 'person', kind: 'Bull spearmen', name: 'The Bull shield wall', line: '"like a thick-set hedge"', teach: 'The Life of Edward II, on Bannockburn, 1314' },
  gunner: { type: 'person', kind: 'A gunner', name: 'A Lion gunner', line: 'He lifts the shutter, then touches a hot iron to the touch-hole.' },
  bullGunner: { type: 'person', kind: 'A gunner', name: 'A Bull gunner', line: 'He touches a hot iron to a small gun over the battlements.' },
  ramCrew: { type: 'person', kind: 'Lion soldiers', name: 'The ram crew', line: 'They push the roofed ram to the gate and swing its iron-headed log.' },
  engineer: { type: 'person', kind: 'Trebuchet crew', name: 'The engineers', line: 'They walk inside the great wheels to wind the arm down.' },
  lionKnight: { type: 'person', kind: 'A Lion knight', name: 'Knight of the Lion', line: 'Plate armour, with his arms on his coat: a gold lion on blue.' },
  bullKnight: { type: 'person', kind: 'A Bull knight', name: 'Knight of the Bull', line: '"sallied quietly out of one of the gates"', teach: 'Jean Froissart, on the siege of Hennebont, 1342' },
  lady: { type: 'person', kind: 'The lady of the castle', name: 'The Lady of the Bull', line: '"she ascended a high tower, to see how her people behaved"', teach: 'Jean Froissart, on the Countess at Hennebont, 1342' },
  damsel: { type: 'person', kind: 'A defender', name: 'The damsel with the towel', line: '"Wipyt the wall, that thai mycht se"', teach: 'She wiped the wall where the stone hit, so they could see. Andrew of Wyntoun, on Dunbar, 1338' },
  trumpeter: { type: 'person', kind: 'A trumpeter', name: 'The Bull trumpeter', line: '"sounds of trumpets and other warlike instruments"', teach: 'Jean Froissart, on Hennebont, 1342' },
  horse: { type: 'person', kind: 'A horse', name: 'A knight\'s horse', line: 'Its cloth caparison carries its rider\'s arms.' },
  crows: { type: 'person', kind: 'Birds', name: 'Crows', line: '"a great number of crows"', teach: 'Jean Froissart, on Crécy, 1346' },

  // ---- the two-day siege (DESIGN.md 5) ----
  // (T1 is now 'The big trebuchet', so that T3 can be the great one: small, big, great)
  t3: { type: 'place', kind: 'A siege engine', name: 'The great trebuchet', line: '"the navy arrived with the engines and provisions,"', teach: 'The Siege of Carlaverock, 1300' },
  causeway: { type: 'place', kind: 'Filling the moat', name: 'The fascine path', line: 'Bundles of sticks, stones and earth, carried under shelters', teach: 'Vegetius, On Military Matters, book IV.16' },
  sallyParty: { type: 'person', kind: 'Bull defenders', name: 'The night raiders', line: '"while the enemy sleeps" they carry lamps in lanterns', teach: 'Vegetius, On Military Matters, book IV.18 (our translation from his Latin)' },
  burntRam: { type: 'place', kind: 'A siege engine', name: 'The scorched ram', line: '"The men within the sow ran out with the greatest speed"', teach: 'John Barbour, The Bruce, on Berwick, 1319' },
  column: { type: 'person', kind: 'The new Lions', name: 'The Lion column', line: '"arranged in four squadrons"', teach: 'The Siege of Carlaverock, 1300' },
  carts: { type: 'place', kind: 'Carts', name: 'The engine carts', line: 'Timbers for the great trebuchet, put together at the siege' },
  bullFriends: { type: 'person', kind: 'Bull knights', name: 'The Bull friends', line: '"I see the succours I have so long expected and wished for coming."', teach: 'Jean Froissart, on the Countess at Hennebont, 1342' },
  huts: { type: 'place', kind: 'Huts', name: 'The new Lions\' huts', line: 'Huts of boughs, strewn with "leaves, herbs, and flowers"', teach: 'The Siege of Carlaverock, 1300' },
  // (integration, from research.md: 283, 95 and 744; the two quotations are as research relays them and still need the
  // page check above)
  lionGuard: { type: 'person', kind: 'A Lion soldier', name: 'The night guard', line: 'He keeps watch by his little fire beside the ram, and nods off.', teach: 'Engines had guards: at Hennebont "those who guarded the machine fled" (Jean Froissart, 1342)' },
  carpenter: { type: 'person', kind: 'A Lion carpenter', name: 'The engine carpenters', line: 'They put the great trebuchet together and fill its box with earth, basket by basket.', teach: 'Stirling\'s great engine took "five master carpenters and forty-nine other labourers" (Michael Prestwich, Edward I)' },
  bullCarpenter: { type: 'person', kind: 'Bull carpenters', name: 'Mending the tower', line: 'By torchlight they fix a timber patch over the broken battlements.', teach: 'Defenders mended broken walls with timber and earth by night' },
  // ---- day two's fight on foot (decision 25; research 4b-4d) and the rangers (decisions 28, 29) ----
  lionSwords: { type: 'person', kind: 'Lion swordsmen', name: 'Lion soldiers with swords', line: 'A sword in the hand and a big shield on the arm, for the fight on foot.', teach: 'Shields were held by forearm straps that "gripped the shield tight to the arm" (research 4b)' },
  bullSwords: { type: 'person', kind: 'Bull swordsmen', name: 'Bull soldiers with swords', line: 'A sword in the hand and a big shield on the arm, for the fight on foot.', teach: 'Shields were held by forearm straps that "gripped the shield tight to the arm" (research 4b)' },
  lionLongspears: { type: 'person', kind: 'Lion long spears', name: 'The Lion long spears', line: 'Long spears held level, points toward the enemy, to keep him at a distance.', teach: 'Like the Scottish schiltron\'s "twelve foot spears" (Oman, via Wikipedia)' },
  bullLongspears: { type: 'person', kind: 'Bull long spears', name: 'The Bull long spears', line: 'The front man kneels with his spear braced, its point toward the enemy.', teach: 'Like the schiltron\'s front rank, kneeling with spear butts in the earth (Oman, via Wikipedia)' },
  rangerWat: { type: 'person', kind: 'A ranger', name: 'Wat the ranger', line: '"clad in cote and hood of grene"', teach: 'Dressed as Chaucer\'s Yeoman, with "a mighty bowe" and "a swerd and a bokeler" (General Prologue). The rangers and their names are ours.' },
  rangerHob: { type: 'person', kind: 'A ranger', name: 'Hob the ranger', line: '"clad in cote and hood of grene"', teach: 'Dressed as Chaucer\'s Yeoman, with "a mighty bowe" and "a swerd and a bokeler" (General Prologue). The rangers and their names are ours.' },
  rangerKit: { type: 'person', kind: 'A ranger', name: 'Kit the ranger', line: '"clad in cote and hood of grene"', teach: 'Dressed as Chaucer\'s Yeoman, with "a mighty bowe" and "a swerd and a bokeler" (General Prologue). The rangers and their names are ours.' },
  rangerJack: { type: 'person', kind: 'A ranger', name: 'Jack the ranger', line: '"clad in cote and hood of grene"', teach: 'Dressed as Chaucer\'s Yeoman, with "a mighty bowe" and "a swerd and a bokeler" (General Prologue). The rangers and their names are ours.' },
  rangerTom: { type: 'person', kind: 'A ranger', name: 'Tom the ranger', line: '"clad in cote and hood of grene"', teach: 'Dressed as Chaucer\'s Yeoman, with "a mighty bowe" and "a swerd and a bokeler" (General Prologue). The rangers and their names are ours.' },
  rangerWill: { type: 'person', kind: 'A ranger', name: 'Will the ranger', line: '"clad in cote and hood of grene"', teach: 'Dressed as Chaucer\'s Yeoman, with "a mighty bowe" and "a swerd and a bokeler" (General Prologue). The rangers and their names are ours.' },
  rangerHorse: { type: 'person', kind: 'A horse', name: 'A ranger\'s horse', line: 'A riding horse with a green saddle cloth. The rangers ride to the fight and fight on foot.' },
};

// The story panel at the top left: the two days' chapters in cycle seconds (DESIGN.md 5b, 600 s). Tapping one jumps the
// scene there. The two chapters that started last are open; a chapter's optional `peak: [from, to]` keeps it open
// during its big moment (decided: the big hit, the ram at the gate, the bridge fight, the fire, the column over the hill,
// T3's first shot, the ram at the wall, the Bull friends riding in).
window.STORY = [
  { from: 0, to: 30, title: 'Day one: morning', text: 'The Lion army has camped outside the Bull castle. The Bulls watch from their walls across the moat.', ref: 'Froissart: "tents and pavilions"' },
  { from: 26, to: 110, peak: [90, 104], title: 'The trebuchets', text: 'The Lion engineers wind down the great arm and load a stone. It flies, and knocks the battlements off a tower.', ref: 'Langtoft: "They overthrow the battlements around,"' },
  { from: 40, to: 120, title: 'Cannons and arrows', text: 'Cannons boom from the walls and the field, and arrows fly both ways like snow. The Bull archers duck behind the stones.', ref: 'Froissart: "it seemed snow"' },
  { from: 118, to: 165, peak: [132, 150], title: 'The ram', text: 'The Lions push their roofed ram across the bridge and bang on the gate. The Bulls drop stones on it, and the Lions drag it back to camp.', ref: 'Vegetius: "it is called the ram"' },
  { from: 160, to: 215, peak: [170, 200], title: 'The fight at the bridge', text: 'The Lion shield wall marches to the moat to take the bridge. The Bulls hold the outer gate and push them back.', ref: 'Barbour: the attack in sectors (ours)' },
  { from: 212, to: 252, title: 'Evening', text: 'Horns sound and both sides stop fighting. Everyone helps their own fallen back home.', ref: 'Barbour: "wounded, weary" (ours, gently)' },
  { from: 236, to: 340, peak: [300, 324], title: 'Night: the raid', text: 'A few Bulls slip out of the back gate with a hooded lantern. They set the Lion ram on fire, and the Lions run with buckets.', ref: 'Vegetius: "while the enemy sleeps"' },
  { from: 335, to: 420, peak: [354, 380], title: 'Day two: more Lions', text: 'New Lions come over the hill with knights, banners and carts full of timber. They build huts of leafy branches.', ref: 'Caerlaverock: "arranged in four squadrons"' },
  { from: 395, to: 460, peak: [449, 460], title: 'The great trebuchet', text: 'Carpenters raise a giant trebuchet and fill its box with earth. Lions tip bundles of sticks into the moat to make a path.', ref: 'Caerlaverock; Vegetius IV.16' },
  { from: 455, to: 515, peak: [474, 505], title: 'Everything at once', text: 'Three trebuchets, ten cannons, arrows and the mended ram all attack together. The ram crosses the path and bangs on the wall, but the wall holds.', ref: 'Barbour, Aiguillon, Ypres' },
  { from: 505, to: 565, peak: [505, 522], title: 'Help arrives', text: 'The lady sees Bull friends coming out of the western woods. The Bull knights ride out, and the knights clash in the meadow.', ref: 'Froissart: "I see the succours…"' },
  { from: 560, to: 600, title: 'The Lions go home', text: 'The Lions line up, wait, and then march away over the hill, leaving their engines. The Bulls cheer and blow their trumpets.', ref: 'Joan of Arc: "In God\'s Name, they are going; let them depart"' },
];
