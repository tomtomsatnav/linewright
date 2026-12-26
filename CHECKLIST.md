# Spec checklist

Every item in `spec.md`, with the file that implements it and the test that covers it.

## General
- [x] Own name, branding and lesson text: `index.html`, `icons/icon.svg`, `style.css`, `js/openings.js`, piece shapes in `js/board.js`

## Platform
- [x] Static HTML/CSS/JS, no build step, GitHub Pages ready: `index.html`, relative paths throughout, `.nojekyll`
- [x] Mobile first: `style.css` (`test/app.spec.js`, 390px)
- [x] Installable: `manifest.webmanifest`, `sw.js`, `icons/` (`test/app.spec.js`, "installable")
- [x] Progress saved in the browser: `js/app.js` (`save`, `load`)
- [x] JSON export and import: `js/app.js` (`backupPage`), `js/core.js` (`readProgress`) (`test/app.spec.js`, "backup")
- [x] Zip, README and deploy steps: `linewright.zip`, `README.md`

## Training
- [x] Tap or drag, legal moves only: `js/board.js` (`test/app.spec.js`, "learn", "drill")
- [x] Playable as White or Black: `js/app.js` (`openingPage`) (`test/app.spec.js`, "drill as Black", "other side")
- [x] Learn mode with a one-sentence reason per move: `js/app.js` (`learnPage`), `js/openings.js` (`test/lines.test.js`)
- [x] Drill mode with replies, mistakes shown and repeated: `js/core.js` (`Drill`), `js/app.js` (`drillPage`) (`test/core.test.js`, `test/app.spec.js`)
- [x] Spaced repetition per line: `js/core.js` (`review`) (`test/core.test.js`)
- [x] Due today queue and streak: `js/core.js` (`dueKeys`, `bumpStreak`), `js/app.js` (`todayPage`) (`test/core.test.js`)
- [x] Six starter openings, 4+ lines each (35 in total): `js/openings.js` (`test/lines.test.js`)
- [x] Add lines by pasting PGN: `js/core.js` (`linesFromPgn`), `js/app.js` (`addPage`) (`test/core.test.js`, `test/app.spec.js`)

## Chess.com
- [x] Username only, no password: `js/app.js` (`gamesPage`)
- [x] Last 3 months from api.chess.com/pub, one request at a time: `js/chesscom.js` (`importGames`) (`test/chesscom.test.js`)
- [x] Win rate by opening and colour: `js/core.js` (`winRates`), `js/app.js` (`showResults`)
- [x] First departure from the repertoire in each game: `js/core.js` (`findDeviation`, `analyse`) (`test/core.test.js`)
- [x] That position becomes a drill: `js/app.js` (`showResults`, `drillPage`) (`test/app.spec.js`, "departures")
- [x] Cached results: `js/chesscom.js` (`test/chesscom.test.js`, "cache")
- [x] Unknown users, rate limits and blocked requests explained: `js/chesscom.js` (`getJson`) (both import test files)
- [x] PGN file fallback: `js/core.js` (`gamesFromPgn`), `js/app.js` (`test/app.spec.js`, "PGN file fallback")

## Checks
- [x] Every line validated with chess.js: `test/lines.test.js`
- [x] Import tested with sample data: `test/sample.js`, `test/chesscom.test.js`
- [x] Import tried live: `test/live.js`. On 2026-12-26 player `erik` returned 50 games in Node, WebKit and normal Chrome. Headless Chrome was refused by Chess.com's bot protection.
- [x] Main flows at phone width: `test/app.spec.js`, 390px in Chrome and WebKit

## Left out of v1, as asked
Engine analysis, accounts, payments.
