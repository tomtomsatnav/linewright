# Linewright

A personal chess trainer: London, Caro-Kann and Slav lines, puzzles made from my own blunders, and warm-up tactics in one daily session.

It is plain HTML, CSS and JavaScript with no build step, account or server. "Linewright" is a working name. To change it, search the project for `Linewright` and `linewright`, and replace `icons/`. Changing the `linewright.` storage keys in `js/app.js` resets saved progress.

## Deploy to GitHub Pages

1. Create an empty repository on GitHub, for example `linewright`. On a free GitHub plan it must be public.
2. From this folder:

   ```sh
   git init -b main        # skip if this is already a git repository
   git add .
   git commit -m "Add Linewright"
   git remote add origin https://github.com/YOUR-NAME/linewright.git
   git push -u origin main
   ```

3. On GitHub open **Settings > Pages**. Under **Build and deployment** choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
4. After a minute or two the app is at `https://YOUR-NAME.github.io/linewright/`.
5. Open it on your phone. iPhone: Safari, Share, **Add to Home Screen**. Android: Chrome menu, **Install app**.

To update, run `npm run stamp` if you changed any code, then push to `main`. The app picks up new files the next time it opens online.

## Run and test locally

```sh
npm start                      # http://localhost:8123, needs Python 3
npm install                    # test tools only, the app itself has no install step
npx playwright install webkit  # the Chrome tests use your installed Google Chrome
npm test                       # lines, scheduling, engine, import, then 390px browser tests
npm run test:live -- erik      # one real import from api.chess.com
```

Opening `index.html` directly from disk does not work, because browsers block JavaScript modules there.

## How it works

- **Today's session.** "Train now" runs 25 minutes: 5 of opening lines, 10 of your own blunders, 10 of warm-up puzzles. Gaps are filled with warm-up. At most 4 new lines a week, London and Caro-Kann first. The Slav unlocks at 1000 rapid, or by hand.
- **Reviews.** A clean run moves a line or blunder up through 1, 3, 7, 14, 30, 60 and 120 days. Any mistake brings it back tomorrow.
- **Chess.com.** New games sync when the app opens, at most once an hour, through the public API. If that is blocked, upload a PGN file in Settings.
- **Mistakes.** Stockfish runs in a Web Worker on your device and checks rapid games, newest first: the first 20, then new ones. It looks for hung pieces, free pieces, missed tactics and missed mates, and skips positions already clearly won or lost. Results are kept.
- **Game review.** Open any game from the Games page for a verdict on every move, a reason for each verdict, an accuracy score and a rough "played like" rating for both players, a graph of your winning chance, and a second try at your mistakes. It takes a few seconds to a minute, runs on your device and is kept for the last 50 games. Accuracy uses Lichess's formula, so it differs from Chess.com's. Reviews are not in the backup, because they can be made again.
- **Repertoire check.** Games are compared with your lines by position, so transpositions count.
- **Your data.** Everything stays in this browser. Phones can clear it, so export a backup from Settings now and then. The save from the first version is also kept untouched under `linewright.progress.v1`.

## Files

| File | Purpose |
| --- | --- |
| `js/openings.js` | The 48 lines, lesson text and plans |
| `js/core.js` | Review schedule, saved progress, PGN, repertoire comparison |
| `js/session.js` | The 25-minute session, weekly limit, Slav lock, warm-up level |
| `js/mistakes.js` | Engine control and mistake detection |
| `js/review.js` | Game review: verdicts and accuracy |
| `js/chesscom.js` | Chess.com import and cache |
| `js/board.js` | The board and piece shapes |
| `js/app.js` | Pages, storage and navigation |
| `data/puzzles.json` | 2,000 puzzles from the [Lichess database](https://database.lichess.org/#puzzles), CC0 |
| `sw.js`, `manifest.webmanifest` | Offline use and installing |
| `vendor/chess.js` | Chess rules, [chess.js](https://github.com/jhlywa/chess.js) 1.4.0, BSD-2-Clause |
| `vendor/stockfish/` | Stockfish 19 lite, single-threaded WASM, unmodified from [stockfish.js](https://github.com/nmrugg/stockfish.js), GPL-3.0 |

Not affiliated with Chess.com or Lichess.
