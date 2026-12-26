import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { judge, analyseGame, toAnalyse, hungAverage, weekSummary, DEEP } from '../js/mistakes.js';
import { startEngine } from './engine.js';

const { engine, stop } = startEngine();
after(stop);

// Judge the last move of a game or of a position, exactly as the app does.
async function verdict({ fen, moves }) {
  const chess = fen ? new Chess(fen) : new Chess();
  let last;
  for (const m of moves.split(' ')) last = chess.move(m);
  engine.newGame();
  const before = await engine.search(last.before, DEEP, 8);
  return judge(last.before, last, before, (await engine.search(last.after, DEEP))[0]);
}

const FLAGGED = [
  ['knight takes a protected pawn', { moves: 'e4 e5 Nf3 Nc6 Nxe5' }, 'hung', 'Nxe5'],
  ['queen takes a protected pawn', { moves: 'e4 e5 Qh5 Nc6 Qxe5+' }, 'hung', 'Nxe5'],
  ['bishop left where a pawn takes it', { moves: 'e4 e5 Bc4 Nf6 d3 d5 a3' }, 'hung', 'dxc4'],
  ['Elephant Trap: a pinned knight that could move after all', { moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5' }, 'hung', 'Nxd5'],
  ['a check that wins the rook next move', { moves: 'e4 e5 d4 Qh4 g3' }, 'hung', 'Qxe4+'],
  ['a fork that wins the queen', { moves: 'e4 e5 d4 exd4 Qxd4 Nc6 Qd3 Nb4 Qc4 a6 a3 b5 Qd4' }, 'hung', 'Nxc2+'],
  ['queen left hanging to a knight', { moves: 'e4 e5 Nf3 Qh4 d3' }, 'free', null, 'Nxh4'],
  ['Black ignores a free queen', { moves: 'e4 e5 Qh5 Nf6 Nc3 a6' }, 'free', null, 'Nxh5'],
  ['royal fork of king and rook', { fen: 'r3k3/pp3ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1', moves: 'Kd2' }, 'tactic', null, 'Nc7+'],
  ["scholar's mate not played", { moves: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Nc3' }, 'mate', null, 'Qxf7#'],
  ['back rank mate in two', { fen: '6k1/5ppp/8/8/8/2q5/5PPP/R5K1 w - - 0 1', moves: 'Rb1' }, 'mate', null, 'Ra8+'],
];
for (const [name, pos, type, answer, best] of FLAGGED) test(`flagged: ${name}`, async () => {
  const v = await verdict(pos);
  assert.equal(v?.type, type);
  if (answer) assert.equal(v.answer, answer);
  if (best) assert.equal(v.best, best);
  assert.ok(v.accept.length >= 1);
  assert.match(v.why, /\w.*\.$/);
});

const FINE = [
  ['defending a lost position badly', { fen: '4k3/8/8/8/8/8/q7/4K2R w - - 0 1', moves: 'Kf1' }],
  ['equal trade of bishop for knight', { moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6' }],
  ['equal queen trade', { moves: 'e4 e5 d4 exd4 Qxd4 Nc6 Qd1 Qe7 Nc3 Nf6 Bd3 Ne5 Qe2 Nxd3+ Qxd3' }],
  ['sound sacrifice: Fried Liver', { moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7' }],
  ["sound queen sacrifice: Legal's mate", { moves: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5' }],
  ['gambit pawn', { moves: 'd4 d5 c4' }],
  ['poisoned pawn left alone', { moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 e3' }],
  ['piece hung when already a queen and rook down', { fen: '3qk2r/5ppp/8/8/8/5N2/5PPP/6K1 w k - 0 1', moves: 'Ng5' }],
  ['piece hung when still winning easily', { fen: '6k1/5pp1/7p/8/8/5N2/5PPP/3QR1K1 w - - 0 1', moves: 'Ng5' }],
  ['the free piece was taken', { moves: 'e4 e5 Nf3 Qh4 Nxh4' }],
];
for (const [name, pos] of FINE) test(`not flagged: ${name}`, async () => assert.equal(await verdict(pos), null));

test('a whole game: only my own mistakes, with ids, in order', async () => {
  const game = { side: 'w', moves: 'e4 e5 Nf3 Qh4 d3 Qe7 Nc3 d6', url: 'https://www.chess.com/game/live/42', end: 100, opponent: 'x' };
  let ticks = 0;
  const r = await analyseGame(game, engine, () => { ticks++; });
  assert.deepEqual(r.mistakes.map(m => [m.id, m.type]), [['42-4', 'free']]);
  assert.ok(ticks >= 8);
});

test('queue: newest 20 rapid games, then only later ones', () => {
  const games = Array.from({ length: 30 }, (_, i) => ({ class: i === 29 ? 'blitz' : 'rapid', end: i + 1, url: `https://www.chess.com/game/live/${i + 1}` }));
  const a = toAnalyse(games, { games: {} });
  assert.deepEqual([a.queue.length, a.queue[0].end, a.since], [20, 29, 10]);
  const done = { since: a.since, games: Object.fromEntries(a.queue.map(g => [g.end, {}])) };
  assert.equal(toAnalyse(games, done).queue.length, 0);
  assert.deepEqual(toAnalyse([...games, { class: 'rapid', end: 50, url: 'https://x/50' }], done).queue.map(g => g.end), [50]);
});

test('hung average covers ten games, and the week sentence names the top mistake', () => {
  const now = Date.UTC(2026, 11, 26);
  const g = (daysAgo, ...types) => ({ end: now / 1000 - daysAgo * 86400, mistakes: types.map(type => ({ type })) });
  const list = [g(1, 'hung', 'hung', 'free'), g(2, 'hung'), ...Array.from({ length: 8 }, () => g(20)), g(30, 'hung', 'hung')];
  const done = { games: { ...list } };
  assert.deepEqual(hungAverage(done), { games: 10, value: 0.3 });
  assert.deepEqual(hungAverage(done, 10), { games: 1, value: 2 });
  assert.equal(weekSummary(done, now), 'Your most common mistake this week was leaving a piece where it could be taken: 3 times in 2 games.');
  assert.equal(weekSummary({ games: {} }, now), 'No rapid games checked this week.');
  assert.equal(hungAverage({ games: {} }), null);
});
