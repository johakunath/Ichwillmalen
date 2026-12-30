# Backlog: open ideas

Everything that is not planned work yet. Planned phases and device checks are in [FEATURE-REQUESTS.md](../FEATURE-REQUESTS.md); this file is where ideas wait. Add new ideas here, one line each, and move an item out when it becomes part of a phase. Nothing here is approved until the owner says so.

Status words: **ask** (needs the owner's decision), **idea** (not decided), **planned** (already tied to a phase), **deferred** (decided: not now).

## Questions for the owner

| Item | Status | Note |
| --- | --- | --- |
| The mascot at activity endings (the dino waves when the book shuts or the car parks) | partly built | Owner said yes to the mascot on 2026-12-01. On the home screen since phase 1a, at the arrival in Straßenmaler since phase 3. |
| An own mascot picture | idea | The home mascot reuses the Suchspaß figure `dino-hut`. A dedicated picture (several poses: wave, sleep) would not double as something to find. |
| Where the ten human-body pictures live (`tools/art/jobs/body.json`): Zauberwasser and Bilderpuzzle, or a small "Mein Körper" picture book with a parent-read sentence per page | ask, mockup first | Owner asked for them on 2026-11-24 ("explaining how it works, but for kids"). Explaining needs words a parent reads aloud; pictures carry no text. |
| Stronger colours in Malatelier too | idea | Bunte Bilder has them since 2026-12-22. Malatelier keeps the softer palette until the owner asks. |
| Farbenfreunde, Kästchenkunst and Zauberspuren still show the old simple drawn pictures (behind "Noch mehr entdecken"). Hide them until they have new content, or redo them first? | decided 2026-11-25: hidden on the home screen until redone | Owner asked on 2026-11-24 to get rid of simple old SVG pictures; home cards, idea box, Klebewelten and Suchspaß are done. Farbenfreunde needs vector pictures with regions, not FLUX rasters. |
| Keep or drop Sternbilder-Buch | ask after its first test (PEN3-01) | He was not interested in the paper version; drop it if the reveal does not hold him. |

## Pictures and content

| Item | Status | Note |
| --- | --- | --- |
| Remove the last stray lettering in Bilderpuzzle `baustelle-kran` (excavator) and `stadtkreuzung` (van), the small face on the bow house in Zauberwasser `hafenkran`, and fill the solid black window in colouring `rakete` | idea | FLUX edits did not remove them; try Codex or a manual paint fix. |
| Brick builds through Blender renders restyled by FLUX | idea | FLUX alone gets brick geometry wrong. Codex is the fallback. |
| Shrink the 24 MB of colouring PNGs to 1-bit images | idea | About 50 KB each. Check that tap-fill behaves the same. |
| Raise the 1100 px working canvas in Zauberwasser and Bunte Bilder | idea | The Tab S9 has 2560×1600 pixels; pictures are upscaled about two times today. |
| Fresh content for Zauberspuren, Kästchenkunst and Farbenfreunde | idea | After the main six. Kästchenkunst should open with a picture to copy. |
| Unused files: `templates/find/*.svg` (retired, still downloaded), `templates/coloring/firetruck.svg` (listed nowhere) | idea | Check, then remove. |
| Suchspaß: hand-placed hiding spots per world (behind the cave, the excavator, the wagon) instead of random places on the open ground | idea | Would use the world picture itself as cover. Needs spot lists per world. |

## Activities

| Item | Status | Note |
| --- | --- | --- |
| A natural ending for each existing activity | idea | Brief rule: every activity closes (the book shuts, the car parks). Zauberwasser, Bilderpuzzle, Suchspaß and Bunte Bilder have none. Mockup first. |
| Zauberwasser cover that does not give the picture away, and a picture that fills a landscape screen | idea | |
| Dino-Ausgrabung: more dinosaurs (Triceratops, Langhals, Stegosaurus from the stickers), one dig site each | idea | After DIG-01. A skeleton is one entry in `js/dig-bones.js`; the picker and "next" button come with the second one. |
| Dino-Ausgrabung: a small chisel for stone as a second tool; one true fact per dinosaur for a parent to read aloud | idea | From the owner's Notion page. Left out of the first version: two tools ask for a choice before the fun starts, and he cannot read. |
| Straßenmaler variant: wide roads to trace inside | idea | After the basic version works. |
| Straßenmaler seen from above, with its own maps and vehicles | idea | Phase 3 uses the side view because those pictures exist. Only if he likes the activity; see the picture list in [ART_BIBLE.md](ART_BIBLE.md). |
| "Erzähl mir dein Bild": a voice note recorded with a picture in the album | idea | A role for the parent (Draw and Tell). Needs microphone permission and storage. |
| Colour riddle (object based) | idea | Different from Farbenfreunde. |
| Shadow matching, odd one out, sorting bins, simple mazes | idea | From the 2026-09 list. Counting and dots must work by picture, not by reading numerals. |
| Truly extendable paper in Malatelier (CANVAS-01) | deferred | The sheet is a fixed 1600×1100 bitmap with zoom and pan. Revisit only if real use shows a limit. |

## App feel and layout

| Item | Status | Note |
| --- | --- | --- |
| Canvas and control balance in the other painting activities (UI-01) | idea | Apply what the accepted Malatelier layout taught. |

## Data

| Item | Status | Note |
| --- | --- | --- |
| Whole-album export and import for moving between devices (DATA-01) | idea | Keep artworks and drafts editable; test the round trip. Single-picture download exists. |

## Technical

| Item | Status | Note |
| --- | --- | --- |
| Remove a replaced dialog at once in `Studio.modal` | idea | A closed dialog stays in the page until its close event fires. Not visible, but it made a test flaky. |
| Move the inline tracing engine out of `trace.html` into `js/` | idea | The largest file in the repo (27 KB). |
| Merge the older `styles.css` into `studio.css` during the palette work | idea | Two base stylesheets are loaded by every page. Check what is still used first. |
| Run `npm run check` in GitHub CI | idea | CI still runs the separate commands. |

## Code (from the audit of 2026-12-01)

| Item | Status | Note |
| --- | --- | --- |
| Album thumbnails in their own IndexedDB store | idea | The album reads every full-size picture to show thumbnails. Fine for dozens, slow after a few hundred saves. Needs a database upgrade, so test old albums carefully. |
| Encode drafts off the main thread (`toBlob`) in Malatelier and Zauberwasser | idea | Only if the tablet drops the start of a quick stroke after the previous one. |
| German picture names in `templates/manifest.json` instead of the English-to-German map in `gallery.js` | idea | One source for names. |
| Load `js/art.js` only where old drawn figures are still needed | idea | Old Klebewelten worlds and two picker chips. The home screen no longer loads it (phase 1a). |
