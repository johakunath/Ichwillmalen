# Requirements, phases and device findings

The owner's requirements, the phase plan and what was observed on the tablet. Product rules are in [AGENTS.md](AGENTS.md), the current state in [HANDOVER.md](HANDOVER.md), open ideas in [docs/BACKLOG.md](docs/BACKLOG.md). Earlier versions of this file are in git history and in `docs/archive/`.

Status words: **implemented** means code and browser checks exist; it does not mean accepted. **Needs device validation** means the owner has to try it on the Tab S9. Do not mark anything accepted because browser tests pass.

## Direction

The user is the owner's four-year-old son. Fun and his own experience come first: a beautiful, calm, tactile app that feels like a high-quality native tablet app and that he chooses on his own. Learning (pen control, planning a line, counting, colours, shapes) comes through play, without lessons or reading. Success is judged on the tablet and by what he does, not by screenshots.

## Malatelier requirements from the owner's tablet feedback (September 2026)

These stay in force. They replaced earlier attempts to simplify drawing by hiding tools.

| Requirement | Acceptance | State |
| --- | --- | --- |
| Drawing gets almost the whole screen | No top bar, compact palette, no decorative framing, in landscape and portrait | Implemented: the rail on the left leaves the canvas 80 to 83% at 1280×800, 1024×768 and 768×1024; a browser guard holds 80%. Needs device validation. |
| Pen type, colour and size are always visible | No overflow menu, parent gate or dialog for these; the selected tool is obvious | Implemented: nine tools, twelve colours, five sizes visible without scrolling. |
| A fullscreen button that is easy to find | Works from a new and a reopened picture; keeps artwork, settings, camera and undo | Implemented with a persistent play frame. Leaving through the button asks for the parent hold. |
| Dependable zoom and moving around the paper | Two-finger zoom and pan, +/− buttons, hand tool, whole-sheet view; no stray mark, redo survives; pen hover does not block fingers | Implemented and browser-tested. Needs the real S Pen. |
| More distinct, realistic and fine pens | Fine writing is possible; pens differ in pigment, nib, texture, transparency or pressure, not only in name | Implemented: coloured pencil, fineliner, wax crayon, felt marker, brush, watercolour, spray, stars, eraser; widths 1, 3, 6, 12 and 24 paper pixels. Feel and latency unverified. |

## Phases (brief of 2026-11-24)

One PR per phase. Each phase ends with a tablet test plan; findings go into the log below.

| Phase | Item | Status |
| --- | --- | --- |
| 0 | Audit, art bible, content plan, image pipeline, style samples, backlog, agent guide | Done in PR 14; style approved by the owner on 2026-11-24 |
| 0b | First picture batch: Bunte Bilder, Zauberwasser, Bilderpuzzle (own list); export step; retire weak pictures from the pickers | Done, merged 2026-11-24; not yet seen on the tablet |
| 0c | Remaining pictures: Klebewelten stickers and stages, Suchspaß worlds and sprites | Klebewelten done (40 stickers, 10 stages, tray on the left), not yet seen on the tablet. Suchspaß done as a hidden-picture game (4 worlds, 32 figures, 19 hiding things; owner chose "find them all in any order"), not yet seen on the tablet. |
| 0d | 15 new pictures for each of the five active picture modes | Implemented and browser-tested. Klebewelten has ten stages and five figures in the chosen Spielzeugwelt style. The other four modes use Bilderbuch. Needs device validation. |
| 0e | Picture clean-up after the owner's review of all 288 pictures | 11 weak pictures retired, the submarine relabelled, 17 replaced with Codex ImageGen (8 colouring pages, 2 stages, the Bergwacht world, 4 Suchspaß figures, 2 hiding things). Browser-tested; needs device validation. |
| audit | Code audit: safe offline updates, unsaved drafts kept, persistent storage, shared draft code | Implemented and browser-tested 2026-12-01. Needs device check SAFE-01. |
| 1a | Home screen, layout A chosen by the owner on 2026-12-01: two coloured bands (Malen, Spielen) of big picture cards, idea and album as picture cards, no welcome text, group palette, fade-in on every screen, the dino mascot (owner's yes) on the Malen band | Implemented and browser-tested 2026-12-01. Needs device check HOME-01. |
| 1b | Activity screens: one fixed tool rail on the left for every activity and the picture picker (owner decision 2026-12-22: the hand rests at the bottom and on the right; no function may be lost), picture buttons, band colours, bigger pictures | Implemented and browser-tested 2026-12-22. Needs device check RAIL-01. |
| 2 | Magic pens in Malatelier: Regenbogen, Glitzer, Neon, stamp brushes, Zauberstift, Kaleidoskop, pressure and tilt | Implemented and browser-tested 2026-12-22: glitter, neon, three trails (dino, tyre, brick), wand, kaleidoscope, flat pencil. Regenbogen existed. Needs device check PENS-01. |
| 3 | Pen-only activities: Straßenmaler, Waschanlage, Sternbilder-Buch | Implemented and browser-tested 2026-12-22 from existing pictures, without a mockup (owner asked to build the rest in one go). Needs device check PEN3-01. |
| content | Content batches, one PR after the other, merged by the agent after review (owner request 2026-12-24). Batch 1: eleven vector colouring pages. Batch 2: six more places and four vehicles in Straßenmaler, twelve more guests in the Waschanlage, nine more Sternbilder. Batch 3: 23 vector stickers, 12 scenes, 5 stages, 4 Suchspaß worlds. Batch 4: ten more colouring pages | Batches 1 to 3 implemented and browser-tested. Need device checks ART-03, PEN3-02 and ART-04. |
| 5 | Dino-Ausgrabung: brush bones out of the sand, put the skeleton together, the T-Rex walks into the museum and the light goes out (owner chose "dig below, build above" from three mockups on 2026-12-30) | Implemented and browser-tested 2026-12-30 with one T-Rex. Needs device check DIG-01. |
| 4 | Device test after every phase | Ongoing |

## Open device checks

| ID | Check | What to record |
| --- | --- | --- |
| TAB-01 | Accept the Malatelier workspace on the tablet | Tablet model, Android and browser version, orientation, installed app or browser. Is the canvas large enough, are all tools visible, can he hit them? |
| TAB-02 | Drawing-to-navigation transitions | Draw, lift the S Pen into hover, pinch at once, lift one finger, draw again; hand, +/− and fit-sheet. No stray marks, no lost redo, no changed bitmap. |
| TAB-03 | Pen feel and speed | Fineliner and pencil at small sizes, light and heavy pressure, slow curves, fast strokes, grain, watercolour overlap, soft edges, latency. |
| TAB-04 | Fullscreen and protection against leaving | Fullscreen from a new and a reopened picture; tools, camera, undo and picture survive. Install the app and test Android pinning with a PIN. |
| PLAY-01 | Independent use and return visits | What he chooses, what he returns to, where he needs help, what frustrates him, whether he stops without trouble at an ending. |
| ART-01 | Try the new pictures on the Tab S9 | Load the app once online and reopen it offline. Reveal the pear dinosaur, fill a sunflower-house window, place a piece in the lantern courtyard, put the forklift on a miniature stage, and find a dinosaur on the tide island. |
| ART-02 | Try the replaced pictures on the Tab S9 | Colour the new garbage truck and Ankylosaurus with tap fill (no leaks), put a sticker on the new helipad and brick-plate stages, and play the Baustein-Bergwacht and a building-site round in Suchspaß (cat, mole, child with digger). |
| ART-03 | The eleven new colouring pages (content batch 1) | In Bunte Bilder, colour the Dino-Bus, the Monstertruck and the Baustein-Langhals: does he hit the small areas (brick studs, wheel lugs, bus windows) or are they too fiddly? Which page does he pick again? Do the drawn pages look as good to him as the others? |
| ART-04 | The new stickers and scenes (content batch 3) | In Klebewelten: does he find the new vehicles and the sun, moon and rainbow in the longer tray? Do the drawn stickers and scenes fit the painted ones for you? Suchspaß on the Dino-Strand and the Bausteinpark: are the hidden figures easy enough to see? |
| ART-05 | Ten more colouring pages (content batch 4) | Can he hit the small areas (wheels of the train, windows of the submarine)? Which pages does he pick again? | Open |
| HOME-01 | The new home screen on the Tab S9 (phase 1a) | Landscape and portrait: do all eight cards fit without scrolling? Does he find each activity by its picture without help? Does he try the idea card and its round arrow, and does he find his own pictures through the framed album card? Does the fade between screens feel calm or slow? Does he tap the dino in the top bar, and does the hop please him or distract him from choosing? |
| SAFE-01 | Update and album safety on the Tab S9 (code audit 2026-12-01) | Open the installed app online and leave it open for a few minutes, close it, open it again, then switch to flight mode: every activity still shows its pictures. Draw in Malatelier without saving, open an older picture under „Meine Bilder“ with „Weitermachen“ and draw a line: the unsaved drawing now hangs in the album. In the parent panel, note the sentence about saved pictures. |
| RAIL-01 | The tool rail on the left (phase 1b) | Landscape, S Pen in the right hand, hand resting on the glass: does anything get pressed by accident, does a resting hand wipe or colour in Zauberwasser and Bunte Bilder, and does a finger still work after the pen was used? Does he find these without help: another picture, bigger sponge, cover again, sticker bigger/turn/copy/bin, four or nine puzzle pieces? Which picture button does he not understand? Are the size dots and pens in Malatelier large enough to hit? |
| PENS-01 | The magic pens (phase 2) | S Pen: draw a quick long line with each new pen and with the kaleidoscope on; does the line keep up with the hand? Hold the pencil flat: does it shade wide, and does it stay thin while he writes normally (the angle is a guess)? Does he find out alone what the wand does? Can he hit fifteen pens, or are they too small now? |
| PEN3-01 | The pen activities (phase 3) | S Pen, no help: does he understand that the road starts at the car, that the car wash goes sponge, shower, towel, and that neighbouring stars belong together? Does the resting hand get in the way? Does the car keep up, does the foam? Which of the three does he choose again on another day? If the Sternbilder-Buch does not hold him, it goes (docs/BACKLOG.md). |
| PEN3-02 | More places, guests and constellations (content batch 2) | Straßenmaler: does he find the new places through the picture button, and can he hit ten vehicles in the rail? Sternbilder-Buch: are the new pages guessable before the picture appears (Hubschrauber, Flugsaurier, Vulkan)? |
| DIG-01 | Dino-Ausgrabung (phase 5) | S Pen, no help: does he start brushing at the bone that looks out? Does pressing harder feel different, and do light strokes free a bone without tiring him? Does he understand that a loose bone goes up into the shadow, and does it snap in easily enough? Is the arm too small to pick up? Does he watch the walk and the light going out, and what does he do then? |
| SOUND-01 | Sounds and strong colours | At the media volume you normally use: is any sound annoying, too loud or not heard (pens, sponge, shower, motor)? Is the first stroke after opening a screen heard? Does he like it, or does he only make noise now? Is a colour missing in Bunte Bilder? |

## Device findings

None recorded yet. Add dated entries here: device, what was tried, what happened, what follows.

## Regression guards to keep

Canvas coverage and visible controls, every control inside the rail on the left (`tests/rail.browser.cjs`), one-pixel fineliner output, pressure variation, clean brush edges, zoom anchoring, gesture and redo preservation, fullscreen state transfer, and one soft-brush tint and composite per pointer event. Run `npm run check` when changing interaction, storage or rendering.
