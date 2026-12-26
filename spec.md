A chess trainer for one person: me. Own name, branding and lesson text. COMEBACK.md adds the blunder puzzles, warm-up, daily session and progress page.

PLATFORM
- Static web app in plain HTML/CSS/JS, no build step, on GitHub Pages
- Mobile first, installable to my home screen, works offline
- Progress saved in the browser, with JSON export/import. Updates never lose saved progress or settings

REPERTOIRE
- London (White), Caro-Kann (Black v 1.e4), Slav (Black v 1.d4, and c6/d5 setups v 1.c4 and 1.Nf3). Nothing else is built in
- 8+ lines per opening:
  - London: early ...c5 and ...Qb6, King's Indian setups, ...Bf5, ...Bd6, Dutch
  - Caro-Kann: Advance, Exchange, Panov, 3.Nc3, Two Knights, Fantasy
  - Slav: main line, Exchange, quiet e3 lines, the London as Black, 1.c4, 1.Nf3
- One consistent reply per position across all lines, with transpositions treated as the same position
- Each line stops at a sensible middlegame, then shows my plan in 2 sentences
- No position worse than -0.7 for my side, checked with Stockfish during development
- Add my own lines by pasting PGN

TRAINING
- Tap or drag board, legal moves only
- Learn mode: each move with a one-sentence reason
- Drill mode: I play from memory, the app replies, and mistakes are shown and repeated
- Spaced repetition per line, and a streak

HOME
- One main button, "Train now", with the number of lines due
- Below it: my weakest lines, and where my recent games left my repertoire. Tapping one starts that drill

CHESS.COM
- Username remembered, no password. New games sync when I open the app, at most once an hour
- Public API only, last 3 months, one request at a time, cached
- Win rate by opening and colour
- Unknown users, rate limits and blocked requests explained clearly
- Fallback: upload a PGN file

LOOK AND FEEL
- The board is as large as possible, controls in thumb reach, no layout shift during a drill
- Smooth piece movement, last-move and legal-move highlights, clear right and wrong feedback, optional sound, haptics where supported
- One accent colour, one type family, consistent spacing, proper dark mode. No gradients, nested cards, emoji icons or filler text
- Designed loading, empty, error and "all done today" states
- Keyboard shortcuts on desktop, and reduced motion respected

CHECKS
- Every line validated with a chess rules library, and for one reply per position
- Tests for old saved progress still loading
- Main flows tested at phone width
