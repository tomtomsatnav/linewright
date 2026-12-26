Build me a chess opening trainer inspired by Chessreps, with my own name, branding and original lesson text. Don't copy their courses or design.

PLATFORM
- Static web app in plain HTML/CSS/JS, no build step, ready for GitHub Pages
- Mobile first, installable to my home screen
- Progress saved in the browser, with JSON export/import
- Give me the project as a zip with a README and deploy steps

TRAINING
- Tap or drag board, legal moves only, playable as White or Black
- Learn mode: shows each move with a one-sentence reason
- Drill mode: I play from memory, the app plays the replies, and mistakes are shown and repeated
- Spaced repetition per line, with a "due today" queue and streak
- 6 starter openings, 4+ lines each: Italian, London, Queen's Gambit, Caro-Kann, Sicilian, King's Indian
- Add my own lines by pasting PGN

CHESS.COM
- I enter my username, no password
- Use the public API at api.chess.com/pub to import my last 3 months of games, one request at a time
- Show my win rate by opening and colour
- Find where I first left my repertoire in each game, and turn that position into a drill
- Cache results, and handle unknown users, rate limits and blocked requests clearly
- Fallback: upload a PGN file

CHECKS
- Validate every opening line with a chess rules library
- Test the import with sample data, and tell me if you couldn't test it live
- Test the main flows at phone width

Do brief research, then build it all without stopping for approval. Leave out engine analysis, accounts and payments for v1.
