# Handover: where the work stands

Rules, product decisions and the repository map are in [AGENTS.md](AGENTS.md). This file only says what was done last and what comes next. Keep it short: replace old state instead of adding to it.

## Dino-Ausgrabung on 2026-12-30

- Fourth activity in **Entdecken** (`dig.html`, `js/dig.js`, `js/dig-bones.js`), from the owner's Notion idea. He chose layout A ("dig below, build above") with the museum ending from three mockups. What it does is in the README.
- Bones are code, not pictures: drawn in the coordinates of the T-Rex sticker, so the skeleton turns into the sticker without a jump. The app asks at points all over a bone whether the sand is off (72%) and whether the pen is on it.
- The draft keeps the bones and a small mask of the sand; the grains are always the same. The walk is not kept: a dig whose bones are all in opens at night.
- `Splash` (drops that fly off) moved from `js/wash.js` to `js/pen-only.js`; points from `PenArea` carry the pen pressure now. How strong pressure works is a guess until DIG-01.
- Cache `studio-v26`. Suites extended: explore, sound, rail, tablet, browser.

## Content batches from 2026-12-24

- The owner asked for steady content growth: one PR at a time; the agent fixes review findings and merges itself, then goes on. Device checks no longer hold this up.
- **Batch 1:** eleven new colouring pages (`tools/art/jobs/vector-coloring.json`), drawn as vectors because the cloud session has no FLUX: Dino-Bus, Monstertruck, T-Rex im Rennauto, Betonmischer, Baustein-Langhals, Autotransporter, Radlader, Dino im Heißluftballon, Abschleppwagen, Straßenwalze, Baustein-Schiff. Drawing kit and steps are in docs/IMAGE_PIPELINE.md. Cache `studio-v22`. Device check ART-03.
- **Batch 2:** more for the pen activities from pictures that already ship: Straßenmaler has twelve places (new: Bausteinland, Winterdorf, Strand, Berge, Lokschuppen, Spielzimmer) with snow and brick roads and ten vehicles (two rows on a phone), Waschanlage 24 guests, Sternbilder-Buch 17 pages. Cache `studio-v23`. Device check PEN3-02.
- **Batch 3:** 23 stickers drawn as coloured vectors (`tools/art/vector/stickers.py`): building machines, racing car, monster truck, boats, balloon, ufo, and things for the scenery (house, trees, sun, moon, rainbow). Eight of them are guests in the Waschanlage (32 now); monster truck and racing car drive in Straßenmaler instead of the mixer and the ambulance. Cache `studio-v24`. Device check ART-04.
- **Batch 3, scenes** (`tools/art/vector/scenes.py`): seven pictures for Zauberwasser, five for Bilderpuzzle, five stages for Klebewelten and four worlds for Suchspaß. The dinos and people in them are the FLUX stickers. Same cache version.
- **Batch 4:** ten more colouring pages made from the coloured drawings (`tools/art/vector/lines.py`): submarine, ufo, lighthouse, racing car, bulldozer, post van, tent, balloons, train, house under the rainbow. Cache `studio-v25`. Device check ART-05. The same script writes tap-to-fill versions for Farbenfreunde into `tools/art/sources/vector-regions/`; they are not in the app, because bringing that activity back is the owner's choice.

## Sounds and strong colours on 2026-12-22

- The owner said yes to both open questions.
- **Sounds:** `js/sound.js` makes everything with Web Audio. `Sound.play(name)` is one short sound, `Sound.rub(name, way)` and `Sound.drive(speed)` sound while something moves and fade by themselves. Buttons tick through one listener; `data-sound` on a button names another sound. Restored pictures and finished puzzles stay silent when they open. On by default, the switch "Geräusche" is in the parent panel (`localStorage`, `studio-sound`) and reaches every open screen. The screen left behind the fullscreen frame is never heard (review of PR 28).
- Nobody has heard the sounds yet: levels were measured in the browser (all below a quarter of full scale), whether they are pleasant is SOUND-01.
- **Bunte Bilder** has fourteen strong colours (`THEME.strong` in `theme.js`), with sand for faces and two greys. Malatelier and Zauberspuren keep `THEME.palette`. Pictures already coloured stay as they are.
- Cache `studio-v21`. New suite `tests/sound.browser.cjs`.

## Phase 3: pen activities on 2026-12-22

- Third band on the home screen, **Entdecken**: Straßenmaler, Waschanlage, Sternbilder-Buch. What they do is in the README.
- **Built without a mockup:** the owner asked to build and merge the rest of the plan in one go. Everything uses pictures that already ship (stages, stickers, Suchspaß figures), so no new FLUX batch was needed. Straßenmaler is therefore seen from the side, not from above as the art bible had planned.
- `PenArea` in `js/pen-only.js` owns pointers for all three: pen and mouse draw, a finger taps or gets the pen hint. It reads the position of the surface at every event, because a new page slides in for 0.45 s. Pressing a button ends the stroke that is being drawn and keeps it (review of PR 27).
- **Straßenmaler** keeps roads as point lists per place (`drawn` in the draft). The car waits at the end of an unfinished road, and the next piece starts there.
- **Waschanlage** draws mud, foam and drops as layers in the outline of the guest. "Clean" is checked when the pen is lifted; small leftovers are forgiven and wiped away.
- **Sternbilder-Buch:** a stroke that brushes a third star on the way still joins the two it came from (`reach` in `js/stars.js`).
- New suite `tests/explore.browser.cjs`.

## Phase 2: magic pens on 2026-12-22

- Malatelier has fifteen pens. New in `js/magic-pens.js`: glitter, neon, dino footprints, tyre tracks, toy bricks and the wand; `js/brushes.js` calls them. The rail got one more row; colours now sit four in a row.
- **Wand:** has no colour. It reads the sheet once at the start of a stroke (`wandSource`) and swaps colours only where something is painted. A wand that met no colour leaves no undo step. The little lights that follow it are page elements, never part of the picture.
- **Eraser and wand have no colours** (`colorless`): choosing a colour or the rainbow returns to the last real pen, not always to the pencil.
- **Kaleidoscope** draws the stroke once and copies the ink layer twelve times (six turns, each mirrored), only the part the stroke has reached. It and the mirror switch each other off.
- **Tilt:** pencil and crayon shade wide when the pen lies flat (from 48 to 65 degrees; a guess until PENS-01).

## Phase 1b: one tool rail on the left on 2026-12-22

- The owner saw three mockups and decided differently: **every control sits in one fixed rail on the left**, because the drawing hand rests at the bottom and on the right. No function may be lost. This holds for all six visible activities, Malatelier included, and for the picture picker.
- `Studio.mount` builds the rail (`.rail`): house and picture choice on top, the activity's tools in the middle (elements with `data-rail` in the page), undo, album, fresh start and fullscreen below. Styles are in the new `rail.css`; the picture beside it fills the rest. On phones the rail lies below the picture. Pixel, pbn and trace (hidden) keep the old top bar.
- Buttons are coloured pictures (`pictures` in `js/icons.js`). "Next" shows the next picture, the sticker buttons show the chosen sticker smaller, bigger, turned, mirrored or doubled, pens and size dots carry the current colour (or the rainbow), the puzzle button shows the number of pieces. Titles are only for screen readers.
- New: a second copy of a sticker, an empty world, the sticker moved last lies on top, a saved picture flies into the album button. The question before a fresh start is two pictures (`Studio.confirmNew`).
- **Nothing coloured is lost:** a fresh sheet or world and another colouring page hang unsaved work in the album first.
- **Resting hand:** `Studio.stray` ignores very wide touches (over 80 px) and touches within 0.7 s of the pen in Zauberwasser, Bunte Bilder, Klebewelten and Bilderpuzzle. The two numbers are guesses until RAIL-01 is done. Malatelier keeps its own pen and finger rules.
- Fixed on the way: placed puzzle pieces were shown at 35% opacity (disabled buttons), so a finished puzzle never appeared in full colour.
- The grey progress dots in Zauberwasser and Bilderpuzzle are gone (they looked like a score).
- A finished puzzle grows into the room of the empty tray; "once more" is a button in the rail (review of PR 25).
- New suite `tests/rail.browser.cjs`.

## Phase 1a: home screen on 2026-12-01

- The owner chose **layout A** from three mockups (big cards, toy shelf, landscape). The home screen is now one screen of two coloured bands: **Malen** (Malatelier, Zauberwasser, Bunte Bilder, idea card) and **Spielen** (Klebewelten, Bilderpuzzle, Suchspaß, album card). The welcome text, subtitles, arrows, idea sentence box and footer are gone; card names are a small parent line.
- Card pictures are 5 : 4 now (`tools/art/make_cards.py`, boxes as fractions of the card). The album card shows the newest saved picture in a frame. The home page no longer loads `js/art.js` (the brand mark is `icon.svg`).
- Group colours are CSS variables in `studio.css` (`--paint-*`, `--play-*`, `--explore-*` for the phase 3 band). Every screen fades in over 0.22 s. Cross-document view transitions were tried and dropped: Chromium threw unhandled errors on navigations it did not animate.
- Cache `studio-v16`. `npm run check`: 55 checks pass (the home check now covers portrait). Device check HOME-01 is open.
- **Mascot:** the owner said yes. The green dino with a hat (`templates/find/sprites/dino-hut.webp`) stands on the Malen band in the top bar and hops once when tapped (`.mascot` in `studio.css`); no idle motion. It is meant to appear at activity endings later (phases 1b and 3).

## Code audit and stabilisation on 2026-12-01

A full code audit led to fixes that do not change how the app looks or plays:

- **Updates keep offline play.** An update that cannot fetch every picture fails and the earlier version keeps serving; the browser tries again later. Unchanged pictures are copied from the earlier cache by content hash (`templates/versions.json`, written by `npm run versions`; `npm run check` fails when it is out of date). The shell is fetched past the HTTP cache. Cache `studio-v14`; this first update still downloads everything once.
- **No unsaved draft is replaced.** Drafts carry `unsaved`. When "Weitermachen" on an album picture would replace an unsaved draft (Malatelier, Bunte Bilder, Klebewelten, Kästchenkunst), that draft is hung in the album first, without a message. `Studio.drafts` in `js/studio.js` owns draft writing for these activities and Zauberwasser.
- The app asks the browser for persistent storage; the parent panel shows the answer.
- Malatelier: undoing back to an empty sheet shows the drawing hint again.
- Shared helpers `Studio.library` (manifest, fetched once per page) and `Studio.shuffle`; unused Suchspaß rules removed from `discovery.css` (screens compared pixel by pixel).
- CI checks a pull request once (pushes only on `main`). `npm run check` passed all 55 checks on Linux Chromium.
- Not seen on the tablet yet: check SAFE-01 in [FEATURE-REQUESTS.md](FEATURE-REQUESTS.md).

## Pictures on 2026-11-30 (phases 0d and 0e)

- 0d: 75 new pictures wired into the pickers; recipes in `tools/art/jobs/expansion-*.json`, provenance in `templates/SOURCES.md`. Suchspaß worlds can share figures and props by theme.
- 0e: the owner reviewed all 288 pictures. 11 retired, 17 replaced with Codex ImageGen (`tools/art/jobs/codex-fix-*.json`); the Bergwacht world, four Suchspaß figures and two hiding things were overwritten in place. The Suchspaß home card was rebuilt.
- Tablet checks ART-01 and ART-02 are open.

## State on 2026-11-24

- **Phases 0 and 0b are merged.** 53 new FLUX pictures ship: 25 colouring pages (with the new Space Shuttle), 16 Zauberwasser scenes, 12 Bilderpuzzle scenes (its own list now). 37 weak old pictures are retired: hidden from the pickers, files still cached so old drafts open. Sources in `templates/SOURCES.md`.
- Ten human-body pictures are made and picked (`tools/art/jobs/body.json`, files in `art-work/body/`) but not exported: where they live is a question for the owner (see docs/BACKLOG.md).
- Every screen has a fullscreen button (`js/tablet.js`, `addFullscreenButton`); it hides while fullscreen is on, so leaving stays with the parents. Malatelier keeps its own button.
- **Klebewelten uses pictures** (phase 0c, first half): 40 cut-out stickers and 10 stages from the manifest, tray as a left column on landscape tablets (owner chose layout B). `js/stickers.js` keeps drawing the old `js/art.js` figures and scenes for worlds saved earlier; items have either `file` (picture) or `key` (old figure).
- **Suchspaß is a hidden-picture game** (phase 0c, second half): `js/find.js` reads worlds, figures and hiding things from the manifest and places them at random on the open ground of the world picture (lower 40%). Phase 0c is complete.
- Zauberspuren, Kästchenkunst and Farbenfreunde are **hidden on the home screen** (owner decision 2026-11-25) until they have new pictures; the pages and saved pictures still work.
- The style is approved; samples in `docs/art-samples/`.
- Device checks TAB-01 to TAB-04 and PLAY-01 in [FEATURE-REQUESTS.md](FEATURE-REQUESTS.md) are still open, plus the new pictures on the tablet.

## Next

1. Device checks RAIL-01, TAB-03, PENS-01, PEN3-01, DIG-01 and SOUND-01 on the tablet, plus ART-03. All four phases of the plan are built; content batches go on beside the checks.
2. Open questions for the owner are in docs/BACKLOG.md (place for the body pictures).

## Things that are easy to get wrong

- **Brush rendering:** add all coalesced pointer samples with `Brushes.render`, then call `Brushes.finish` once before compositing. Soft-brush tinting must not repeat for every stylus sample.
- **Fullscreen:** a persistent same-origin frame keeps fullscreen alive across activities. Entering it from Malatelier transfers artwork, camera, tools and undo history; keep that transfer intact.
- **The sheet** is a fixed 1600×1100 bitmap; filling the screen is a camera choice.
- **Service worker updates** wait until open app windows are closed; never reload a child's session. After changing pictures run `npm run versions`.
- **GPU:** other sessions use the same ComfyUI for 3D models. `make_art.py` waits for an idle queue; do not start a second GPU job beside it.

## Last validation

2026-12-30 (Dino-Ausgrabung): core tests and all six browser suites pass, Chromium on Linux. Not tried on the tablet.
