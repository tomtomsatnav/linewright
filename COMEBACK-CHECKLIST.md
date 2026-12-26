# Comeback checklist

Every item in `COMEBACK.md`, with its file and its test.

## 1. My blunders as puzzles
- [x] Analyse imported rapid games in the browser: `js/mistakes.js` (`analyseGame`), `js/app.js` (`checkGames`)
- [x] Single-threaded Stockfish WASM in a Web Worker: `vendor/stockfish/`, `js/app.js` (`startEngine`)
- [x] Newest first, 20 to start, then new ones as they sync: `js/mistakes.js` (`toAnalyse`) (`test/mistakes.test.js`)
- [x] Progress shown, pause, cached results: `js/app.js` (`checkHtml`, `checkGames`) (`test/app.spec.js`, "responsive")
- [x] Hung piece, free piece, missed tactic, missed mate: `js/mistakes.js` (`judge`) (`test/mistakes.test.js`)
- [x] Positions already clearly won or lost are skipped: `js/mistakes.js` (`LOST`, `WON`) (`test/mistakes.test.js`)
- [x] Puzzle from the position before my mistake: `js/app.js` (`mistakePage`) (`test/app.spec.js`, "import: username kept")
- [x] Any move about as good as the best is accepted: `js/mistakes.js` (`accept`), `js/app.js` (`mistakePage`)
- [x] Afterwards: what I played, why it failed, link to the game: `js/app.js` (`mistakePage`) (`test/app.spec.js`)
- [x] Repeats on the existing schedule: `js/core.js` (`review`), `js/session.js` (`dueMistakes`) (`test/session.test.js`)

## 2. Warm-up puzzles
- [x] 2,000 from the open Lichess database, rated 600 to 1600: `data/puzzles.json` (`test/lines.test.js`, "bundled puzzles")
- [x] Hanging pieces, forks, pins, skewers, discovered attacks, mates in 1 to 3, 250 of each: `data/puzzles.json`
- [x] Starts at 800 and settles at 80 to 85% correct: `js/session.js` (`warmStep`, `pickWarmup`) (`test/session.test.js`)
- [x] Promotions ask which piece, because 16 puzzles need a knight: `js/board.js` (`choose`) (`test/app.spec.js`, "knight promotion")

## 3. Today's session
- [x] One 25-minute session, 5 + 10 + 10: `js/session.js` (`nextStep`, `spend`), `js/app.js` (`trainPage`) (`test/session.test.js`, `test/app.spec.js`, "Train now")
- [x] Gaps filled with warm-up: `js/session.js` (`nextStep`) (`test/session.test.js`)
- [x] At most 4 new lines a week, London and Caro-Kann first: `js/session.js` (`newLeft`, `nextNewLine`) (`test/session.test.js`)
- [x] Slav locked until 1000 rapid, with manual override: `js/session.js` (`slavOpen`), `js/app.js` (`linesPage`, `settingsPage`) (`test/session.test.js`, `test/app.spec.js`)
- [x] Ends with a prompt to play 15+10: `js/app.js` (`sessionDone`) (`test/app.spec.js`, "Train now")

## 4. Progress
- [x] Rapid rating with markers at 1000, 1200 and 1400: `js/app.js` (`drawRating`)
- [x] Pieces hung per game, 10-game average, as the main number: `js/mistakes.js` (`hungAverage`), `js/app.js` (`progressPage`) (`test/mistakes.test.js`)
- [x] Most common mistake this week in one sentence: `js/mistakes.js` (`weekSummary`) (`test/mistakes.test.js`)
- [x] Suggests stopping after two rapid losses in a row today: `js/session.js` (`shouldStop`), `js/app.js` (`homePage`) (`test/session.test.js`, `test/app.spec.js`)

## Tests
- [x] Mistake detection on 21 fixture positions, 10 of them not mistakes: `test/mistakes.test.js`
- [x] Puzzle scheduling, session timing, Slav lock: `test/session.test.js`
- [x] Old saved data still loads: `test/core.test.js`, `test/app.spec.js`, `test/saved-v1.json`
