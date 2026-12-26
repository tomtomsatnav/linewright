# Linewright

A chess opening trainer for your phone. Learn a line with a reason for every move, drill it from memory, and find where your own Chess.com games leave your repertoire.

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

To update, push to `main`. The app picks up new files the next time it opens online.

## Run and test locally

```sh
npm start                      # http://localhost:8123, needs Python 3
npm install                    # test tools only, the app itself has no install step
npx playwright install webkit  # the Chrome tests use your installed Google Chrome
npm test                       # rules, scheduling, PGN, import, then 390px browser tests
npm run test:live -- erik      # one real import from api.chess.com
```

Opening `index.html` directly from disk does not work, because browsers block JavaScript modules there.

## How it works

- **Reviews.** A clean drill moves a line up through 1, 3, 7, 14, 30, 60 and 120 days. Any mistake brings it back tomorrow. Practising early never delays a review.
- **Repertoire check.** Each game is compared by position with the lines for the colour you played, so transpositions count. Untick openings you do not play on their page.
- **Chess.com.** Only the public API is used, one request at a time. Finished months are cached for good and the current month for 10 minutes. If Chess.com blocks the request, upload a PGN file instead.
- **Your data.** Progress stays in the browser. Phones can clear it, so export a backup from the Backup tab now and then.

## Files

| File | Purpose |
| --- | --- |
| `js/openings.js` | The starter lines and lesson text |
| `js/core.js` | Scheduling, PGN, drills, repertoire comparison |
| `js/chesscom.js` | Chess.com import and cache |
| `js/board.js` | The board and piece shapes |
| `js/app.js` | Pages, storage and navigation |
| `sw.js`, `manifest.webmanifest` | Offline use and installing |
| `vendor/chess.js` | Chess rules, [chess.js](https://github.com/jhlywa/chess.js) 1.4.0, BSD-2-Clause |

Not affiliated with Chess.com.
