# Handover: where the work stands

Rules, product decisions and the repository map are in [AGENTS.md](AGENTS.md). This file only says what was done last and what comes next. Keep it short: replace old state instead of adding to it.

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
- Every screen has a fullscreen button (`js/tablet.js`, `addFullscreenButton`); it hides while fullscreen is on, so leaving stays with the parents. Malatelier keeps its own button. Hidden on phone widths.
- **Klebewelten uses pictures** (phase 0c, first half): 40 cut-out stickers and 10 stages from the manifest, tray as a left column on landscape tablets (owner chose layout B). `js/stickers.js` keeps drawing the old `js/art.js` figures and scenes for worlds saved earlier; items have either `file` (picture) or `key` (old figure).
- **Suchspaß is a hidden-picture game** (phase 0c, second half): `js/find.js` reads worlds, figures and hiding things from the manifest and places them at random on the open ground of the world picture (lower 40%). Phase 0c is complete.
- **Home screen pictures:** the six activity cards show pictures built from shipped artwork (`tools/art/make_cards.py` writes `templates/cards/`; rerun it after swapping a picture it uses), and the idea box shows a sticker. Layout and text are unchanged; that is phase 1.
- Zauberspuren, Kästchenkunst and Farbenfreunde are **hidden on the home screen** (owner decision 2026-11-25) until they have new pictures; the pages and saved pictures still work.
- The style is approved; samples in `docs/art-samples/`.
- Device checks TAB-01 to TAB-04 and PLAY-01 in [FEATURE-REQUESTS.md](FEATURE-REQUESTS.md) are still open, plus the new pictures on the tablet.

## Next

1. Phase 1: home screen and app feel. Mockup first; start from docs/UI-REVIEW-CHILD-2026-11.md (points 1 to 5) and ask about sounds.
2. Then phase 2 (magic pens) and phase 3 (pen activities).
3. Open questions for the owner are in docs/BACKLOG.md (place for the body pictures, brighter colours in Bunte Bilder, sounds).

## Things that are easy to get wrong

- **Brush rendering:** add all coalesced pointer samples with `Brushes.render`, then call `Brushes.finish` once before compositing. Soft-brush tinting must not repeat for every stylus sample.
- **Fullscreen:** a persistent same-origin frame keeps fullscreen alive across activities. Entering it from Malatelier transfers artwork, camera, tools and undo history; keep that transfer intact.
- **The sheet** is a fixed 1600×1100 bitmap; filling the screen is a camera choice.
- **Service worker updates** wait until open app windows are closed; never reload a child's session. After changing pictures run `npm run versions`.
- **GPU:** other sessions use the same ComfyUI for 3D models. `make_art.py` waits for an idle queue; do not start a second GPU job beside it.

## Last validation

2026-12-01: `npm run check`, 55 checks, Linux Chromium. GitHub CI runs the same checks.
