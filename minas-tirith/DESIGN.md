# The Siege of Minas Tirith and the Battle of the Pelennor Fields: design document

The great battle of *The Return of the King* (Book V, chapters 4–6), as a ten-minute living diorama. It starts under Mordor's darkness, with the white city of Gondor besieged by the hosts of the Red Eye. Their engines hurl stones and fire into the lower city, and before dawn trolls swing the ram Grond against the Great Gate until it breaks. The Witch-king rides into the gateway, where Gandalf waits alone on Shadowfax. A cock crows, and the horns of Rohan answer from the north. The Riders sweep down onto the Pelennor as the darkness breaks. Théoden casts down the Haradrim's standard and falls, and Éowyn and Merry stand against the Witch-king. Then black ships come up the river and unfurl the banner of the King: Aragorn, his grey rangers, Gimli and Legolas come ashore. By sunset Mordor's host is broken. Built for a family whose children are 8 to 10, who love the book (and some of the films' look).

**The mood.** Darkness and red firelight at the start, never horror: the orcs are blocky and a bit comic, the darkness is deep brown-red, not black. Then the great lift at dawn: horns, the sun breaking through, the green and white of Rohan pouring across the fields. Big moments about every minute.

**How faithful.** The book is the source (research.md, every detail cited by chapter). Two looks come from the films because the family asked: the orcs' and Uruk-hai's armour and faces (blocky tusks and scars, no gore), and the White Tree putting out new leaves when the King's banner comes. Invented by the family: dwarves coming out of the city, orc captains on dark horses, big curved shields for the foot soldiers. Compressed: a battle of a night and a day into ten minutes; a city 700 ft high into a model about a quarter of that; tens of thousands into a few hundred.

## How we read it

Built from `research.md`. The book itself (RotK V 1, 2, 4, 5, 6) is being photographed by the family from their own copy; until those pages are read, quotations come from reference pages that cite the chapter (Wikipedia, Encyclopedia of Arda, Valar Guild, acoup.blog), marked to be checked.

**Gentle handling** (children 8 to 10; the family's choices):
- The fallen lie still on their backs like toy soldiers, eyes closed, no blood, nothing stuck in anyone, nobody struck once down; horses are never hurt.
- The engines throw stones and fire-pots only (the book's heads are left out). Denethor's pyre is left out entirely.
- The Witch-king rides to the gate "as in the book": a tall dark rider on a black horse, a crown above an empty hood; no shrieks, no menace close to the camera. He turns away at the horns.
- Théoden "falls gently": thrown from Snowmane (who is unhurt and stands by him, departing from the book), and his Riders gather round.
- Éowyn and Merry "like the book": the fell beast lands; Éowyn strikes and it collapses and lies still (no beheading shown); Merry strikes from behind; Éowyn's last stroke, and the Witch-king's empty mantle and crown fall to the ground. No wounds.
- Orcs: blocky, dot eyes, two chunky tusks and a pale scar stripe; no skulls, trophies or gore.

## 1. The look

| | |
| --- | --- |
| **Style** | Blocky low-poly (docs/STYLE.md). The city's white stone in big clean planes; the first wall black; Mordor's host dark with red banners. |
| **Season and weather** | Mid-March. The Dawnless Day's darkness (brown-red smoke cloud) until the cock crows; then the wind from the sea breaks it and the sun comes through; a clear afternoon; a gold sunset. |
| **Palette** | city white `#e8e4da`, white shade `#b9b4a8`, first wall black `#2a2a2e`, Mindolluin rock `#8c8a86`, Pelennor grass `#7f9a4a`, fields `#a6a05c`, road `#b8a27a`, river `#5f7f86`, fire `#ff8a2a`, darkness sky `#3b2620`, Gondor black `#1c1c22` and silver `#d9dde2`, Rohan green `#3e7a3a` and white `#f2efe6`, Rohan gold `#d9a92c`, Mordor black `#1e1a1a` and red `#b3261e`, orc skin `#6f7a52` / `#8a8a6a`, Uruk skin `#5a5048`, Harad scarlet `#b0281e`, Grey Company grey `#5d6066`. |
| **Light** | The darkness: dim, red-brown, lit by the fire trenches, burning roofs and torches. Dawn at the horns: the sky splits, gold light from the east across the field. Day. Sunset gold. A short night under smoke to reset. |
| **Motion** | Banners, smoke, fire flicker, the river, crows and gulls (gulls by the ships), soldiers breathing; one big moment about every minute. |

## 2. The layout

The city stands in the west against Mount Mindolluin; the camera's home is out on the Pelennor to the east, looking west at the Great Gate (which faces east). x runs north, y up, z east (toward the camera). Metres, compressed.

```
                         Mindolluin (west, behind)
                ┌─ seventh circle: White Tower, Court of the Fountain, White Tree
                │   (circles 2–6 rising as white tiers, the keel-rock jutting east)
   north ←  first wall (black), the Great Gate facing east (0, 0)
                         │ the causeway road east
        Rohan breaks the Rammas here ↓       fire trenches (ring, z 60–70)
   (north, x 120)   ── the Pelennor ──   Mordor's engines and camp (z 80–140)
                         Mûmakil and Haradrim (south-east)
             the Harlond quays on Anduin (south-east, x -90, z 110): the black ships
                         camera, east (+z)
```

| Place | Position (x, z) | Note |
| --- | --- | --- |
| The Great Gate | (0, 0), facing east | in the black first wall, about 12 m tall; broken by Grond |
| First wall | a half-ring round the city, radius ~45 m | black, crenellated, gate towers |
| Circles 2–7 | rising tiers to the west, each ~6 m higher, radius shrinking | white walls, roofs, the zig-zag gates (shapes) |
| The keel rock | a wedge jutting east through the tiers | "sharp as a ship-keel facing east" |
| The Citadel | top tier (~ -60, y 45) | the White Tower (~40 m), the Court of the Fountain, the White Tree (bare; leafs at the banner), the plain white Steward's banner |
| Mindolluin | behind (west), rising to ~150 m | grey rock, snow on top |
| Fire trenches | a ring at z 60–70 (beyond bowshot) | glowing in the dark, smoke |
| Mordor's engines | z 80–100 | six catapult engines "for the casting of missiles", siege towers (2) |
| Mordor's camp | z 100–150 | tents, black-and-red banners, the Red Eye |
| The causeway road | from the gate east | Grond comes up it |
| The Rammas Echor | a low wall far out (z 180, and north at x 140) | Rohan breaks through in the north |
| The Harlond | quays on Anduin, south-east (x -90, z 110) | the black ships come up the river |
| Mûmakil | south-east field (x -40, z 120) | two or three, with towers |

## 3. The camera

- **Automatic:** home on the Pelennor east of the gate, looking west up the city. Drifts: to the engines as they throw; down the road with Grond; close (not too close) at the gate for the Witch-king and Gandalf; north to the Rammas for the horns and the charge; across the field with the Riders; to Théoden and Éowyn (from a respectful distance); south-east to the river as the ships come; up to the White Tree as it leafs; wide over the field at sunset.
- **Tour (`?tour=1`):** 12 views of 50 s.
- **Buttons:** Fly, Soldier's eye (walk the first circle's wall, the gate, the Pelennor; climb to the citadel by the road and see the White Tree), and two side buttons: **"Gondor side"** (on the walls, at the gate, in the citadel) and **"Mordor side"** (in the camp, by the engines, behind Grond).

## 4. Light and time of day (600 s)

| s | Light |
| --- | --- |
| 0–230 | the Darkness: brown-red sky, fires and torches |
| 230–260 | the cock crows; the horns; the sky breaks from the south-east, light pours in |
| 260–540 | day |
| 540–580 | gold sunset |
| 580–600 | dusk and smoke roll over; reset to the Darkness |

## 5. Tapping

Labels for the city, the gate, the White Tower, the White Tree, the Steward's banner, the Rammas, the Pelennor, the fire trenches, the engines, Grond, the Witch-king (kind "The Lord of the Nazgûl", line plain and quiet), Gandalf, Shadowfax, Théoden, Snowmane, Éomer, Éowyn, Merry, the Riders, the Guards of the Citadel, Gondor's soldiers, orcs (each kind), Uruks, trolls, the orc captains, the Haradrim, the Mûmakil, the black ships, Aragorn, the King's banner, the Grey Company, Gimli, Legolas, the dwarves. Lines quoted from research.md §12 (checked against the family's photos first).

Tap moments (gestures): a Rider raises his spear; Gimli lifts his axe; Legolas draws; a dwarf thumps his shield; an orc shakes his scimitar; a troll scratches his head; Gandalf raises his staff; a gull takes off; the King's banner streams.

## 5b. The story panel

| Window (s) | Title | Two sentences | Source |
| --- | --- | --- | --- |
| 0–60 | The Darkness | Mordor's darkness covers the sky over the white city. The host of the Red Eye camps on the fields, ringed with trenches of fire. | RotK V 4 |
| 40–130 | The engines | Great engines hurl stones and fire into the first circle. Gondor's soldiers keep watch on the black wall. | "great engines for the casting of missiles" |
| 120–195 | Grond | Great beasts draw the ram Grond up the road, and trolls swing it at the gate. With the last stroke the Great Gate breaks. | RotK V 4 |
| 190–235 | Gandalf at the gate | The Lord of the Nazgûl rides into the gateway. Gandalf on Shadowfax stands alone and does not move. | RotK V 4 |
| 228–270 | The horns of Rohan | A cock crows, and far away horns answer from the north. The Riders of Rohan have come. | "great horns of the North wildly blowing" |
| 255–330 | The charge | King Théoden leads the Riders across the Pelennor as the darkness breaks. They sing as they ride. | RotK V 5 |
| 320–400 | Théoden and Éowyn | Théoden casts down the black serpent and falls. Éowyn and Merry stand against the Lord of the Nazgûl. | RotK V 6 |
| 380–440 | The oliphaunts | The great beasts of the south stand like towers in the field. The Riders sweep round them, and dwarves march out of the city. | RotK V 6 |
| 420–480 | The black ships | Black ships come up the river, and the enemy cheers. Then the first ship unfurls a banner: the white tree, seven stars and a crown. | "the signs of Elendil" |
| 470–545 | The King returns | Aragorn, his rangers, Gimli and Legolas leap ashore. Aragorn and Éomer meet in the midst of the battle. | RotK V 6 |
| 540–600 | Sunset | By evening the host of Mordor is broken and flees east. Above the city the White Tree is in leaf. | RotK V 6 (leaves: the films) |

## 6. Characters

Each is built on the character sheet and approved by the family before it goes in. From `kit/blocky.js` (faceted head, dot eyes, no mouth).

| Key | Who | Look (source) |
| --- | --- | --- |
| guard | Guard of the Citadel | black surcoat with the white tree, crown and stars in silver, mail, a tall silver helm with white sea-bird wings (V 1) |
| gondorSoldier | Soldier of Gondor | mail, a plain dark-grey tunic, a round steel helm, a big curved shield with the white tree (the shield's the family's choice) |
| rider | Rider of Rohan | knee-length mail, a green cloak, a painted shield (white horse on green), an ash spear, a long sword, flaxen hair, a helm (II 2) |
| rohanHorse | Rohan's horses | bay, grey, dun; green and white trappings |
| theoden | Théoden King | gold-trimmed helm and mail, green and gold, a white horse Snowmane |
| eomer | Éomer | a white horse-tail crest on his helm (V 6), on Firefoot |
| eowyn | Éowyn as Dernhelm | a Rider's mail and helm, a shield; her golden hair shows when the helm comes off |
| merry | Merry | a hobbit in Rohan's green with a small sword |
| gandalf | Gandalf the White | white robes, white beard, a staff (to check with the family's pages) |
| shadowfax | Shadowfax | a great silver-grey horse, no saddle or bridle |
| aragorn | Aragorn | grey cloak and mail, the sword Andúril, the King's banner carried beside him |
| ranger | Ranger of the Grey Company | dark grey hooded cloak over a helm, a silver rayed-star brooch on the left shoulder, spear, bow and sword (V 2) |
| gimli | Gimli | dwarf in mail with a broad axe, a long beard, a helm |
| legolas | Legolas | elf, green and brown, a long bow, fair hair |
| dwarf | Dwarves (invented) | dwarves in mail with axes, mattocks and round shields, bright hoods and beards |
| witchKing | The Lord of the Nazgûl | tall, black robes, a crown above an empty hood; on a black horse; later on a fell beast |
| fellBeast | The fell beast | a huge dark winged creature, blocky, no teeth shown |
| orcSnaga | Small orc | small, bow-legged, long-armed, rags and a leather cap, a short scimitar (films' scrappy armour) |
| orcSoldier | Orc of Mordor | rough dark plate and mail (films), a scimitar, a big curved shield with the Red Eye |
| uruk | Uruk of Mordor | tall and broad, dark skin, heavy dark armour, a helm with the Red Eye, a broad blade or pike |
| orcArcher | Orc archer | a horn bow, a quiver, light armour |
| orcPike | Orc pikeman | a long pike, armour, the Red Eye shield on his back |
| orcCaptain | Orc captain (invented) | heavier armour, a tall helm, on a dark horse with ragged red trappings |
| troll | Mountain-troll | huge, blocky, grey-green hide, a leather harness, works Grond |
| grondBeast | The beasts that draw Grond | the book doesn't say what kind: great shaggy dark oxen-like beasts (ours) |
| haradrim | Haradrim | scarlet and gold, long spears, round shields; the chieftain's black-serpent standard |
| mumak | Mûmak | a huge blocky elephant with four tusks, a wooden war-tower with red banners |

The massed soldiers are tokens of these figures.

## 7. Buildings, land, water

- **Minas Tirith:** seven tiers of white wall and roofs on a cone against Mindolluin, the first wall black; the keel rock; the Great Gate (iron-bound doors that break in two); the citadel with the White Tower, the Court of the Fountain, a pool, the White Tree (bare; small leaves and white blossom appear at ~450 s). Some first-circle roofs catch fire and smoke from the engines (no people in them).
- **Grond:** a 30 m ram (compressed from 100 ft) on a wheeled frame under a dark housing, its head a blocky black wolf's head, swung on chains.
- **Mordor's engines:** six catapults, two siege towers; wagons; the camp; the fire trenches.
- **The Pelennor:** farmland, orchards, roads, the Rammas wall far off.
- **Anduin and the Harlond:** the river to the south-east, quays, the black ships (four) with black sails, the first with the King's banner.
- **Mindolluin** behind, snow on its top.

## 8. Files and builders

| File | What it builds | Draws / triangles | Builder |
| --- | --- | --- | --- |
| index.html | the base: land, cycle, light (the darkness and the dawn), camera, buttons, sound | 12 / 22k | main session |
| city.js | Minas Tirith, the gate, the citadel, the White Tree, banners, fires in the lower city | 12 / 18k | set-builder |
| pelennor.js | the fields, the Rammas, the river and the Harlond, Mindolluin, trees, crows and gulls, the darkness's smoke | 12 / 12k | land-builder |
| siege.js | Grond, the engines and their missiles, siege towers, the camp, the fire trenches, the black ships, arrows | 16 / 14k | set-builder |
| people.js | the heroes and the near figures (Gandalf, the Witch-king, Théoden, Éomer, Éowyn, Merry, Aragorn, Gimli, Legolas, captains, trolls, beasts) | 16 / 26k | choreographer |
| armies.js | the massed tokens: Gondor on the walls, orcs of every kind, Riders, Haradrim, rangers, dwarves | 12 / 16k | choreographer |

About 110k triangles and 110 draws at the busiest moment.

## 9. The cycle (600 s)

| s | What happens |
| --- | --- |
| 0–40 | The Darkness. Fire trenches glow round the field. Orcs in their companies; Gondor's guards on the black wall. |
| 40–120 | The engines wind and throw: stones and fire-pots arc into the first circle; roofs smoke. Orc archers shoot; Gondor's archers answer. Siege towers creak forward. |
| 120–170 | Grond comes up the road, drawn by great beasts, trolls walking beside. Orcs with big shields cover it. |
| 170–192 | Grond swings: one, two, three strokes. The Witch-king, behind it, raises his arm. At the third the gate bursts. |
| 192–228 | The Witch-king rides slowly into the gateway. Gandalf on Shadowfax waits in the open space within, and does not move. Stillness. |
| 228 | A cock crows in the city. |
| 232–250 | Horns, horns, horns from the north. The Witch-king turns and rides away. |
| 245–270 | The darkness breaks from the south-east; gold light floods the field. The Riders break through the Rammas in the north in three bodies. |
| 260–320 | The charge: the left wing breaks the orcs on the north; the right wing frees the walls and burns the engines (fire-pots catch; engines smoke); Théoden at the front on Snowmane; the Riders sing. |
| 310–330 | Théoden meets the Haradrim chieftain and casts down the black serpent standard. |
| 330–345 | The fell beast swoops (high, then lands near the king); Snowmane rears; Théoden is thrown and lies still; Snowmane stands by. |
| 345–375 | Dernhelm stands before the king; the helm falls: Éowyn. The beast strikes, she strikes; it falls and lies still. Merry strikes from behind; Éowyn's last stroke: the empty mantle and crown sink to the ground. Riders gather round Théoden. |
| 375–420 | Éomer leads on. The Mûmakil stand like towers; the Riders ride round them. Dwarves march out of the broken gate with axes (and Gondor's soldiers with them). |
| 420–445 | Black ships come up Anduin; the enemy cheers; the Riders falter. |
| 445–455 | The first ship unfurls the banner: the white tree, seven stars and the crown. In the Court of the Fountain, the White Tree puts out small leaves and blossom. |
| 455–500 | Aragorn, the Grey Company, Gimli and Legolas leap ashore at the Harlond and fight up from the river; Gandalf rides out on Shadowfax. |
| 500–540 | Aragorn and Éomer meet in the midst of the battle. The host of Mordor breaks. |
| 540–580 | Sunset. The orcs flee east; banners raised; horns; the Riders and Gondor's soldiers stand together; the Mûmakil lumber away. |
| 580–600 | Dusk and smoke roll over; under them everything is put back for the Darkness. |

## 10. Decisions from the family

1. 2026-11-30. A Lord of the Rings battle at a castle, "only Lord of the Rings": the siege of Minas Tirith and the Pelennor Fields. All of them: Gimli and Legolas, Aragorn, Gandalf, Théoden and Éomer (and Éowyn and Merry, "like the book").
2. 2026-11-30. Mordor's orcs with the Red Eye; "all sorts" of orcs (small orcs, orc soldiers, Uruks, archers, pikemen), trolls; orc captains on dark horses (invented); the films' look for the orcs (armour, weapons), with tusks and scars in a blocky way.
3. 2026-11-30. Dwarves come out of the city (invented: only Gimli in the book).
4. 2026-11-30. The Witch-king "as in the book" at the gate; Théoden "falls gently"; Éowyn and Merry "like the book".
5. 2026-11-30. The White Tree: new leaves "like the movie". Aragorn's rangers grey "like the book". Oliphaunts: yes.
6. 2026-11-30. Big curved shields for foot soldiers (carried over from the castle siege).
8. 2026-11-30. Plan approved ("Yes, build it"). Also in: Pippin (in the Guards' livery), Prince Imrahil and his knights of Dol Amroth (the silver swan-ship on blue), Elladan and Elrohir.
9. 2026-11-30. Heights: hobbits a little taller (~1.2 m), dwarves taller than hobbits (~1.4 m), men ~1.8 m (book: hobbits 3–4 ft, dwarves 4–5 ft).
10. 2026-11-30. Every character approved ("Approve all", "Approve", "Approve"): orcs (six kinds), Gondor (guard, soldier, archer, Pippin, Imrahil, swan knight), Rohan (Riders, Théoden with the golden shield, Éomer, Éowyn, Merry), dwarves, the Witch-king, the Haradrim and their chieftain, the heroes (Gandalf, Aragorn, the Grey Company, Gimli, Legolas with dark-gold hair, Elladan and Elrohir), the horses, and the beasts (troll, Grond's beasts, the mûmak with two tusks and a tower, the fell beast).
7. 2026-11-30. The family will send photos of their copy of RotK V 1, 2, 4, 5, 6.

## 11. Still open

1. The pages from the book, to check quotations and details (Gandalf's and Shadowfax's look, Gimli's and Legolas's gear, the Riders' shields).
3. The length: ten minutes, as the castle siege.

## 12. What's from the source, from the films, and ours

**From the book:** the city's seven circles, black first wall, gate facing east, keel rock, White Tower and plain white banner; the Darkness; the fire trenches and engines; Grond, its wolf head and trolls; the Witch-king at the gate and Gandalf on Shadowfax; the cock and the horns; the Riders' charge in three bodies, singing; the black serpent; Théoden's fall; Éowyn and Merry; the Mûmakil; the black ships and the banner of the white tree, seven stars and crown; Aragorn, the Grey Company in grey with star brooches, Gimli, Legolas; the Riders' mail, ash spears and white horse on green; the Guards' black and silver; the orcs' scimitars and the Red Eye; sunset.

**From the films (the family's choice):** the orcs' armour and faces (blocky tusks and scars), the White Tree's new leaves.

**Ours:** the dwarves; the orc captains on horses; the big curved shields; Snowmane unhurt; how Éowyn's fight is shown (no wounds, the beast lies still); the beasts that draw Grond; every distance, number and time; the city's model at a quarter scale.

## Sources

research.md §14.
