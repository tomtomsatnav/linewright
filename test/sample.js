// Invented games in the exact shape api.chess.com returned on 2026-12-26.
const game = ({ white = 'SamplePlayer', black = 'rival', result, eco, moves, end, rules = 'chess', id }) => ({
  url: `https://www.chess.com/game/live/${id}`,
  pgn: `[Event "Live Chess"]\n[Site "Chess.com"]\n[Date "2026.11.05"]\n[White "${white}"]\n[Black "${black}"]\n[Result "${result}"]\n[ECOUrl "https://www.chess.com/openings/${eco}"]\n[UTCDate "2026.11.05"]\n[TimeControl "600"]\n[WhiteElo "510"]\n[BlackElo "520"]\n[Link "https://www.chess.com/game/live/${id}"]\n\n${
    moves.split(' ').map((m, i) => `${(i >> 1) + 1}${i % 2 ? '...' : '.'} ${m} {[%clk 0:09:5${i % 10}.1]}`).join(' ')} ${result}\n`,
  end_time: Date.parse(end) / 1000, rules, time_class: 'rapid',
  white: { username: white }, black: { username: black },
});

export const NOW = new Date('2026-12-26T12:00:00Z');
const base = 'https://api.chess.com/pub/player/sampleplayer/games';
export const RESPONSES = {
  [`${base}/archives`]: { archives: ['2025/01', '2026/09', '2026/11', '2026/12'].map(m => `${base}/${m}`) },
  [`${base}/2026/09`]: { games: [
    game({ id: 1, result: '1-0', eco: 'Italian-Game', moves: 'e4 e5 Nf3 Nc6 Bc4', end: '2026-09-02T10:00:00Z' }), // before the 3 month cutoff
  ] },
  [`${base}/2026/11`]: { games: [
    game({ id: 2, result: '1-0', eco: 'Ruy-Lopez-Opening-Morphy-Defense-3...a6', moves: 'e4 e5 Nf3 Nc6 Bb5 a6', end: '2026-11-05T10:00:00Z' }),
    game({ id: 3, result: '0-1', eco: 'Ruy-Lopez-Opening', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6', end: '2026-11-06T10:00:00Z' }),
    game({ id: 4, white: 'rival', black: 'SamplePlayer', result: '1/2-1/2', eco: 'Caro-Kann-Defense-Advance-Variation-3...Bf5', moves: 'e4 c6 d4 d5 e5 Bf5 h4', end: '2026-11-07T10:00:00Z' }),
    game({ id: 5, rules: 'chess960', result: '1-0', eco: 'x', moves: 'e4', end: '2026-11-08T10:00:00Z' }),
  ] },
  [`${base}/2026/12`]: { games: [
    game({ id: 6, white: 'rival', black: 'SamplePlayer', result: '0-1', eco: 'Caro-Kann-Defense', moves: 'e4 c6 d4 d5 Nc3 Nf6', end: '2026-12-20T10:00:00Z' }),
    game({ id: 7, result: '0-1', eco: 'Kings-Pawn-Opening', moves: 'e4 e5 Nf3 Nc6 Nxe5 Nxe5', end: '2026-12-21T10:00:00Z' }), // hangs a knight on move 3
  ] },
};
export const samplePgn = RESPONSES[`${base}/2026/11`].games.slice(0, 3).map(g => g.pgn).join('\n');
