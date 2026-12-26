# Spec checklist

Every item in `spec.md`, with the file that implements it and its test. For `COMEBACK.md` see `COMEBACK-CHECKLIST.md`.

## Platform
- [x] Static, no build step: `index.html`, `.nojekyll`
- [x] Installable and offline: `manifest.webmanifest`, `sw.js` (`test/app.spec.js`, "installable")
- [x] Export and import: `js/app.js` (`settingsPage`) (`test/app.spec.js`, "backup")
- [x] Saved progress survives the update: `js/core.js` (`readProgress`), `js/app.js` (`load`) (`test/core.test.js`, "first version"; `test/app.spec.js`, "first version")

## Repertoire
- [x] London, Caro-Kann and Slav only, 16 lines each: `js/openings.js` (`test/lines.test.js`)
- [x] One reply per position, transpositions included: `js/openings.js` (`test/lines.test.js`, "one reply per position")
- [x] Two-sentence plan at the end: `js/openings.js`, `js/app.js` (`learnPage`, `drillPage`) (`test/lines.test.js`)
- [x] No position worse than -0.7: checked once with Stockfish 19, lowest is -0.63. Not part of the test run
- [x] Lines from PGN: `js/core.js` (`linesFromPgn`), `js/app.js` (`addPage`) (`test/app.spec.js`)

## Training
- [x] Learn and drill: `js/app.js`, `js/board.js` (`test/app.spec.js`, "learn", "drill")
- [x] Spaced repetition and streak: `js/core.js` (`test/core.test.js`)

## Home
- [x] Train now with lines due, weakest lines, recent departures: `js/app.js` (`homePage`), `js/session.js` (`weakest`) (`test/session.test.js`, `test/app.spec.js`)

## Chess.com
- [x] Username kept, sync at most once an hour: `js/app.js` (`syncGames`) (`test/app.spec.js`, "syncs again")
- [x] Import, cache and errors: `js/chesscom.js` (`test/chesscom.test.js`, `test/app.spec.js`)
- [x] PGN upload: `js/app.js` (`settingsPage`) (`test/app.spec.js`, "PGN file fallback")

## Look and feel
- [x] Full-width board, fixed buttons, no layout shift: `style.css`, `js/app.js` (`trainScreen`) (`test/app.spec.js`, "drill", "the board fills")
- [x] Movement, highlights, right and wrong marks: `js/board.js`, `style.css`
- [x] Sound and haptics: `js/app.js` (`feedback`). iPhones do not support web vibration
- [x] Loading, empty, error and done states: `js/app.js`
- [x] Keyboard shortcuts and reduced motion: `js/app.js`, `js/board.js`, `style.css` (`test/app.spec.js`, "keyboard")
