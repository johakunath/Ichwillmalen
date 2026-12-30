# Ich will malen

A small creative studio for preschoolers, designed around pictures, big touch targets and open-ended play. The interface is in German. Everything runs locally in the browser: no accounts, ads, analytics, external fonts, backend or build step.

## Where things are written down

- [AGENTS.md](AGENTS.md): rules, product decisions and the repository map for coding agents. Start there.
- [HANDOVER.md](HANDOVER.md): current state and next step.
- [FEATURE-REQUESTS.md](FEATURE-REQUESTS.md): owner requirements, phases, device checks and findings.
- [docs/BACKLOG.md](docs/BACKLOG.md): open ideas.
- [docs/ART_BIBLE.md](docs/ART_BIBLE.md) and [docs/IMAGE_PIPELINE.md](docs/IMAGE_PIPELINE.md): picture style, content plan and how pictures are made.

This file describes how the app behaves today. Browser checks do not establish that the tablet feels right.

## Run

With Node.js 20 or later:

```sh
npm start
```

Open **http://127.0.0.1:8000**. Installing packages is only necessary for the optional browser tests; running the app needs no dependencies. Any other static server also works. Free drawing can still open directly from `free.html`; picture activities require HTTP/HTTPS.

## The studio

The home screen fills one tablet screen in three coloured bands: **Malen** (orange: Malatelier, Zauberwasser, Bunte Bilder and a drawing idea), **Spielen** (blue: Klebewelten, Bilderpuzzle, Suchspaß and the album) and **Entdecken** (violet, for the pen: Straßenmaler, Waschanlage, Sternbilder-Buch, Dino-Ausgrabung). Each card is a picture of what happens inside (`templates/cards/`, built by `tools/art/make_cards.py`; the violet ones by `tools/art/explore-cards.cjs`); the name below is a small line for parents. The idea card shows a sticker and opens Malatelier with it; its round arrow shows another idea. The album card shows the newest saved picture in a frame. Landscape shows four cards per band, portrait two by two; the violet band keeps its four in one row. Phones scroll. The mascot, a green dino with a hat, stands on the Malen band in the top bar and hops once when tapped; it never moves by itself. Every screen fades in gently. The ten activities:

Every activity has one fixed rail on the left with all its tools as pictures: the house and the picture choice on top, the tools in the middle, undo, the album and a fresh start below. Nothing to touch lies at the bottom or on the right, where the drawing hand rests; on phones the rail lies below the picture. A fresh sheet or another colouring page hangs unsaved work in the album first.

- **Malatelier:** colored pencil, fine liner, wax crayon, felt marker, brush, watercolor, spray and stars; the magic pens glitter, neon, dino footprints, tyre tracks, toy bricks and the wand; and an eraser. The wand has no color of its own: it turns what is already painted into other colors (red to green to blue, the dark one to violet) and leaves empty paper alone. A pencil or crayon held flat shades wide. All fifteen tools, twelve colors, five widths (1, 3, 6, 12 and 24 paper pixels), rainbow, mirror and the six-fold kaleidoscope stay visible. The rail also holds undo/redo, save, download, a new sheet, fullscreen and zoom controls. The canvas occupies about 80–83% of typical tablet viewports.
- **Zauberwasser:** wipe a soft cover away to discover a picture. Three big brush sizes, undo, restart, visual progress, and a next-picture button. Rotation preserves the reveal mask.
- **Bunte Bilder:** tap-to-fill coloring, undo and fourteen strong colors (`THEME.strong`; drawing keeps the softer `THEME.palette`). Dark painted regions can be recolored. The existing coloring library is retained.
- **Klebewelten:** ten picture backgrounds and 40 cut-out picture stickers in four groups (dinos, vehicles, bricks, people and things), listed in `templates/manifest.json` (`stages`, `stickers`). The stickers are in the rail (swipe up and down to scroll, pull sideways or tap to place). Move, resize, rotate, flip, copy, undo, an empty world, editable saved worlds. Worlds saved with the earlier drawn figures and backgrounds still open and save.
- **Bilderpuzzle:** all 32 water-library pictures become 4-, 6- or 9-piece puzzles. Pieces snap into place; tap a piece and then its place is an alternative to dragging. A finished puzzle grows into the room of the empty tray and stays until the child chooses what comes next; the rail then also offers the same pieces again.
- **Suchspaß:** a hidden-picture game. Four world pictures (Dino-Tal, Baustelle, Bahnhof, Bausteinstadt); each round five of the world's eight figures hide behind things (trees, crates, barrels) at fresh random places, with two more things hiding nobody. The rail shows all five; the child taps them in any order. Found figures step out in front and stay; when all are found they hop, and nothing starts by itself. A hint button wiggles one hiding place. Pictures are listed in `templates/manifest.json` (`find`, `findSprites`, `findProps`; `theme` names the world).

The four violet activities belong to the pen: it draws, while a finger taps things and otherwise sees a small pen where it touched (`js/pen-only.js`). Each has an ending that stays until the child chooses what comes next.

- **Straßenmaler:** draw a road from the car to whoever is waiting, in one go or in pieces. The car drives along it when the pen is lifted, friends beside the road hop, and on arrival something happens (the egg hatches) and the dino with the hat comes along. Twelve places with their own kind of road (dirt, asphalt, moon dust, snow, toy bricks, rainbow), ten vehicles, drive again, undo, a new road (undo brings the old one back) and the album. Every place remembers its road.
- **Waschanlage:** 32 muddy guests, vehicles and dinos. Sponge, shower and towel in any order that works: foam takes the mud, water takes the foam and leaves drops, the towel takes the drops. The clean guest gleams and hops. The bucket makes it muddy again.
- **Sternbilder-Buch:** join neighbouring stars, in any order and direction, with as many lines as needed. When all are joined the picture appears in the sky. Seventeen pages; the star positions come from the sticker outlines (`tools/art/make_stars.py`).
- **Dino-Ausgrabung:** six bones of a T-Rex lie in the sand, somewhere else each time. The pen brushes them free (pressing harder clears more) and carries them up into the shadow of the dinosaur, where each bone has a pale trace. A bone near its place snaps in; elsewhere it goes back and its place lights up. With the last one the T-Rex wakes up and stomps into the museum, night falls and the light goes out. The brush button shows a bone that is still to be found or carried. A dig is kept until a new one is started. Skeletons are drawn in `js/dig-bones.js` in the size of the sticker they belong to.

Hidden on the home screen since 2026-11-25, until they have new pictures (the pages still work and saved pictures open from the album):

- **Zauberspuren:** generated dotted lines, curves and shapes; letters are optional. The original tracing engine is retained, with a larger completion tolerance and a corrected U-shaped path.
- **Kästchenkunst:** chunky 8×8 free drawing and the existing pattern library. Color guides replace numeric instructions. Includes undo and saved drafts.
- **Farbenfreunde:** the existing paint-by-numbers library becomes color matching. Ghosted regions and matching paint pots provide the instructions; reading numbers is unnecessary.

There are no streaks, unlocks, scores, timers or automatic activity changes. Feedback is direct: colors appear, stickers lift, puzzle pieces settle and found characters get a small check.

Quiet sounds answer what the child does (`js/sound.js`): pens scratch, the sponge wipes, a puzzle piece clicks, the toy motor hums while the car drives, a constellation plays a climbing tune, and something finished ends with four soft notes. They are made with Web Audio, so there are no sound files. Nothing sounds on its own: no music, no voice, no sound when a screen opens. Parents switch them off in the panel behind the three-second hold; the tablet's media volume sets how loud they are.

## Artwork and drafts

`js/storage.js` uses IndexedDB for working drafts and finished artworks. Drawing, coloring, water reveal, sticker worlds, pixel pictures, puzzles, search rounds, roads and constellations remember their current state. The car wash remembers its guest, who is dirty again. Tracing and color matching start fresh.

The heart-in-a-frame button saves a creation into **Meine Bilder**. Drawing, coloring, sticker and pixel artworks can be reopened for further play. The old `kidpaint.gallery.v1` album is imported idempotently when the album opens; its original localStorage data is not deleted. The browser profile owns this data, so clearing site storage removes local artwork. Use **Mitnehmen** or the drawing toolbar's download button to keep an image separately.

The drawing paper uses a fixed 1600×1100 bitmap, independent of viewport size. Its history is bounded to eight snapshots. The camera fills the drawing area by default; some sheet edges may be outside the view. **Ganzes Blatt zeigen** fits the entire sheet without altering the bitmap. Visible +/− controls and wheel/pinch gestures zoom, while the hand tool allows one-finger panning. A second finger cancels the just-started stroke without discarding redo history. Pen contact takes priority over touch, but pen hover does not block pinch gestures. Brushes render pigment onto a separate stroke layer: pencil and wax have grain, the marker has a chisel tip, watercolor is translucent and brush width responds to pen pressure.

## Offline and home-screen installation

Open the app once over HTTPS or localhost. The service worker atomically caches the application shell, then downloads the complete template manifest with four concurrent workers. **Für die Großen** shows whether the full picture library is ready offline. Failed picture downloads are retried on a later visit. The PWA manifest includes 192px and 512px raster icons for home-screen installation.

An update copies unchanged pictures from the earlier cache (hashes in `templates/versions.json`, written by `npm run versions`) and downloads the rest. If a picture cannot be fetched, the update fails and the earlier version stays; the browser tries again later. Cache names include the service-worker scope, so sibling projects on the same origin are not deleted. An updated service worker waits until existing sessions close; it never reloads a child's drawing mid-session. **Bump the version in `sw.js` when changing shipped assets.** During development, unregister the service worker in browser devtools or use browser tests, which block it except in the dedicated offline check.

## Android tablet: fullscreen and staying in the app

Use **an installed fullscreen app plus Android app pinning with a device PIN**. Fullscreen hides browser controls; Android pinning prevents accidental switching to other apps. The website cannot enable or verify Android pinning itself.

1. Open the deployed HTTPS site in **Chrome on the tablet**. Choose **⋮ → Add to Home screen → Install** (German: **Zum Startbildschirm hinzufügen → Installieren**). Alternatively, open **Für die Großen**, hold the button for three seconds and release, then choose **App installieren** if Chrome offers it. The app never prompts a child to install automatically.
2. Launch **Malatelier using its own app icon**. The manifest requests fullscreen across every activity, with the browser's standard standalone fallback if fullscreen is unsupported. A shortcut that still opens a normal browser tab is not the installed app experience.
3. In Android Settings, search for **App pinning / App anheften**. On Samsung, look under **Security and privacy → More/Other security settings → Allow apps to be pinned / Pin app**. Enable the option to require the screen lock/PIN when unpinning. Set a device PIN if needed.
4. Open Malatelier, open **Recents**, tap its app icon above the preview, then choose **Pin this app / Diese App anheften**. Hand the tablet over after it is pinned. Pin the installed Malatelier app, rather than a Chrome tab with browser controls.
5. To finish, use Android's unpin gesture: **swipe up and hold** with gesture navigation, or **hold Back and Recents together** with three-button navigation. Enter your device PIN. Labels and gestures can vary with the Android/One UI version.

The parent panel includes these setup instructions offline. The three-second hold is a guard against accidental settings changes, not a security lock. A website cannot disable Android's Home button, system gestures, or the browser's fullscreen escape controls.

**Vollbild spielen** also works without installation in browsers supporting the Fullscreen API. A same-origin frame keeps the fullscreen document alive while the child changes activities. Exiting fullscreen preserves the live activity and its artwork; use the home button, **Für die Großen**, and another deliberate hold to resume fullscreen. The parent can also choose **Vollbild beenden** there. Drawing has its own permanently visible fullscreen button at the top right. Entering fullscreen transfers the current artwork, pen settings, camera and undo history to the persistent play frame; exiting via that button requires the parent hold gate. Fullscreen play suppresses long-press picture/link menus and pull-to-refresh overscroll. This browser fallback still needs Android pinning to restrict leaving the app.

After deploying an update, close existing app windows so the waiting service worker can activate. An already installed Android app may take time to pick up a changed display manifest; meanwhile the in-app fullscreen button is available. Do not clear site storage to refresh the app, as that removes saved pictures.

Official references: [Chrome app installation](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en-LR), [Android app pinning](https://support.google.com/android/answer/9455138), [Samsung pinning setup](https://www.samsung.com/us/support/answer/ANS10004865/), [Samsung PIN-protected unpinning](https://www.samsung.com/us/support/troubleshoot/TSG10004580/), and [fullscreen manifest behavior](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/display).

## Tests

Everything in one command, with a short summary (starts the local server itself and uses installed Edge on Windows when Playwright's Chromium is missing):

```sh
npm run check
```

Core checks alone have no dependencies:

```sh
npm test
```

These cover dark recoloring, similar-color traversal, outline boundaries, source syntax, local references, template consistency and offline-shell coverage. Service-worker regressions also cover cache-write lifetime, successful responses despite storage failures, HTTP errors, offline fallback, canonical query keys and isolation from unrelated apps.

For browser regressions:

```sh
npm ci
npx playwright install chromium
npm start
# In another terminal:
npm run test:browser
```

On Windows, installed Edge can be used instead of downloading Chromium:

```powershell
$env:BROWSER_CHANNEL = 'msedge'
npm run test:browser
```

`APP_URL` can point tests at another local server. Tests cover real mouse and multi-touch input, undo, navigation persistence, album reopening, sticker manipulation, puzzle completion, coloring, water masks, search, color matching, pixel play, three viewport sizes and offline access to every template. Screenshots and a result summary go into ignored `test-results/`.

The browser command also runs the tablet suite (`npm run test:tablet` to run it alone): short/interrupted holds, real touch and keyboard parent access, phone layout, rejected fullscreen requests, all activity navigation in fullscreen, uninterrupted artwork after leaving fullscreen, resuming without nested frames, deferred installation, and simulated installed-display detection. Installing a real Android app and PIN-protected system pinning require a hands-on tablet check. The drawing suite (`npm run test:drawing`) additionally checks canvas coverage, permanently visible tools, zoom anchoring, pen widths and pressure, gestures after pen hover, redo preservation and direct-fullscreen state transfer. The explore suite (`npm run test:explore`) plays the three pen activities to their endings and checks that a finger leaves no mark. The sound suite (`npm run test:sound`) measures every sound: it must be heard, stay quiet and end by itself.

The automated checks use a Chromium browser. Physical Samsung S Pen pressure, palm rejection and a child's independent use still need hands-on observation; these have not been verified on the actual tablet.

## Structure

| Location                                                        | Responsibility                                                                    |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `index.html`, `js/home.js`                                      | Studio home (three bands of picture cards, idea and album cards) and artwork album |
| `studio.css`, `js/studio.js`, `js/icons.js`                     | Shared navigation, controls, dialogs, feedback and styling                        |
| `js/sound.js`                                                   | Quiet sounds made with Web Audio, parent switch                                   |
| `js/tablet.js`                                                  | Fullscreen session, installation, parent hold gate and Android setup instructions |
| `js/art.js`                                                     | Original vector characters and four backgrounds                                   |
| `js/storage.js`                                                 | Transactional drafts and artwork storage                                          |
| `js/drawing.js`, `js/coloring.js`, `js/water.js`, `js/pixel.js` | Painting activities                                                               |
| `js/brushes.js`                                                 | Drawing pigments, nibs, textures, pressure response and soft-edge color           |
| `js/flood-fill.js`                                              | Independently tested coloring algorithm                                           |
| `js/drag.js`, `js/stickers.js`, `js/puzzle.js`                  | Shared drag lifecycle and composition/spatial play                                |
| `js/find.js`, `js/pbn.js`, `trace.html`                         | Search, color matching and tracing                                                |
| `js/pen-only.js`, `js/roads.js`, `js/wash.js`, `js/stars.js`    | Pen activities; star positions in `js/star-pictures.js` (generated)               |
| `gallery.js`, `templates/manifest.json`                         | Visual picture library and its metadata                                           |
| `templates/`                                                    | Existing picture library; original illustration files are preserved               |
| `sw.js`, `manifest.webmanifest`, `icons/`                       | Offline caching and installation                                                  |
| `tests/`, `tools/serve.cjs`                                     | Validation and local serving                                                      |

## Adding pictures

Add a file and a corresponding entry to `templates/manifest.json` with `name`, `file`, optional `level` (`easy`, `medium`, `hard`) and `theme` (`animals`, `vehicles`, `nature`, `everyday`, `shapes`). Run tests and bump the cache version.

- **Water/puzzle:** PNG, JPG, WebP or SVG. Existing water entries automatically become puzzles.
- **Coloring:** PNG or clean SVG line art, with closed, dark outlines and generous regions.
- **Pixel:** JSON with `cols`, `rows`, `palette` and an optional rectangular `target` matrix. Index zero is empty.
- **Color matching:** SVG elements with `class="region"`, `data-number` and `data-color`. The number groups regions internally; children use color cues.

## Deploy

The app remains a root-hosted static GitHub Pages site. Either deploy `main` from `/ (root)`, or select **GitHub Actions** as the Pages source and use `.github/workflows/pages.yml`. No application build is required. The test workflow runs separately before changes are merged.

History: the September 2026 code review and the older request log are in [docs/archive/](docs/archive/).
