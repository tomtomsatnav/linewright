import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { buildBook } from '../js/core.js';
import { OPENINGS } from '../js/openings.js';
import { reviewGame, accuracy, sacrifices, kindOf, deed, playedLike } from '../js/review.js';
import { startEngine } from './engine.js';

const { engine, stop } = startEngine();
after(stop);
const review = (moves, side = 'w', more) => reviewGame({ moves, side }, engine, more);
const last = r => r.moves.at(-1).kind;

const VERDICTS = [
  ["Legal's mate gives up the queen", 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5', 'brilliant'],
  ['checkmate is best, not brilliant', 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', 'best'],
  ['hanging the queen', 'e4 e5 Qh5 Nc6 Qxe5+', 'blunder'],
  ['not taking a queen they just hung', 'e4 e5 Nf3 Qh4 d3', 'miss'],
  ['a plain recapture', 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6', 'best'],
];
for (const [name, moves, kind] of VERDICTS) test(`verdict: ${name}`, async () => assert.equal(last(await review(moves)), kind));

test('a whole game: one verdict per move, chances from my side, mate ends at 100 or 0', async () => {
  const moves = 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#';
  const w = await review(moves), b = await review(moves, 'b');
  assert.equal(w.moves.length, 7);
  assert.equal(w.chance.length, 8);
  assert.equal(w.chance.at(-1), 100);
  assert.equal(b.chance.at(-1), 0);
  assert.equal(w.moves[5].kind, 'blunder');
  assert.ok(w.you > w.them);
  assert.deepEqual([b.you, b.them], [w.them, w.you]);
  assert.match(w.moves[5].why, /Your best answer: Qxf7#\.$/);
  assert.doesNotMatch(b.moves[5].why, /Your best answer/);
});

test('moves from my lines are book, and never again after leaving them', async () => {
  const [line] = OPENINGS[0].lines, book = buildBook(OPENINGS.flatMap(o => o.lines));
  const r = await review([...line.moves.slice(0, 6).map(m => m.san), 'a4'].join(' '), 'w', { book });
  assert.deepEqual(r.moves.map(m => m.kind).slice(0, 6), Array(6).fill('book'));
  assert.notEqual(last(r), 'book');
});

test('a mistake the deeper check found keeps its reason and its size', async () => {
  const known = [{ ply: 0, from: 60, to: 35, best: 'd4', accept: ['d2d4'], why: 'Because.' }];
  const r = await review('e4 e5', 'w', { known });
  assert.deepEqual(r.moves[0], { kind: 'blunder', best: 'd4', ok: ['d2d4'], why: 'Because. d4 was better. Your winning chance fell from 60% to 35%.' });
});

test('stalemate and one-move games are handled', async () => {
  assert.equal((await review('e4', 'b')).you, null);
  const draw = 'e3 a5 Qh5 Ra6 Qxa5 h5 h4 Rah6 Qxc7 f6 Qxd7+ Kf7 Qxb7 Qd3 Qxb8 Qh7 Qxc8 Kg6 Qe6';
  assert.equal((await review(draw)).chance.at(-1), 50);
});

const move = (moves, fen) => { const c = new Chess(fen); return moves.split(' ').map(m => c.move(m)).at(-1); };
test('sacrifices: real ones only', () => {
  assert.equal(sacrifices(move('e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7')).san, 'Kxf7');
  assert.equal(sacrifices(move('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6')), undefined); // a trade
  assert.equal(sacrifices(move('e4 e5 Nf3')), undefined);
  assert.equal(sacrifices(move('e4 d5 Nc3 d4 a3')), undefined); // the knight was already attacked
});

test('leaving a rook to be taken is brilliant only if nothing quieter is as good', () => {
  // A real game: 10.b4 lets the bishop take a1, and three quiet moves were just as good.
  const m = move('b4', 'Bnbq1rk1/p4pbp/1pppp1p1/8/P3P3/3P4/1PPB1PPP/R2QK1NR w KQ - 0 10');
  assert.equal(sacrifices(m).san, 'Bxa1');
  assert.equal(kindOf({ m, loss: 0, did: 84, top: true, other: 83 }), 'best');
  assert.equal(kindOf({ m, loss: 1, did: 84, top: false, other: 83 }), 'excellent');
  assert.equal(kindOf({ m, loss: 0, did: 84, top: true, other: 70 }), 'brilliant');
});

const DEEDS = [
  ['e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', 'is checkmate'],
  ['e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6', 'takes back on c6'],
  ['e4 e5 Nf3', 'attacks the pawn on e5', 'brings a knight into play'],
  ['e4 e5 Nf3 Nc6 Bc4 Nf6 O-O', 'castles, which makes the king safer and brings a rook into play'],
  ['e4 e5 Qh5 Nc6 Bc4 g6 Qf3', 'moves the queen out of danger'],
  ['e4 e5 Nf3 Qh4 Nxh4', 'takes an undefended queen'],
  ['e4 e5 Nf3 d6 Bb5+', 'gives check'],
  ['e4 e5 Nf3 Nc6', 'protects the pawn on e5'],
];
for (const [moves, ...want] of DEEDS) test(`what ${moves.split(' ').at(-1)} does after ${moves.split(' ').length - 1} moves`, () => {
  const c = new Chess(), all = moves.split(' ').map(m => c.move(m));
  assert.equal(deed(all.at(-1), all.at(-2)), want.at(-1));
});
test('a fork names both targets', () => {
  assert.equal(deed(move('Nc7+', 'r3k3/pp3ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1')), 'attacks the rook on a8 and the king at the same time');
});

test('every move of both players has a reason, in the right words', async () => {
  const moves = 'e4 e5 Nf3 Nc6 Nxe5 Nxe5 d4 Ng6 Bc4 Nf6 O-O Nxe4 Re1 d5';
  const [w, b] = [await review(moves), await review(moves, 'b')];
  for (const r of [w, b]) for (const m of r.moves) assert.match(m.why, /^[A-Z].*\.$/, JSON.stringify(m));
  assert.match(w.moves[4].why, /^It leaves the knight on e5 to be taken by Nxe5\. .* was better.* Your winning chance fell from \d+% to \d+%\.$/);
  assert.match(b.moves[4].why, /Your winning chance rose from \d+% to \d+%\. Your best answer: Nxe5\.$/);
});

test('it says when a move allows or misses checkmate', async () => {
  const allows = await review('f3 e5 g4'), misses = await review('f3 e5 g4 a6', 'b');
  assert.match(allows.moves[2].why, /^It allows checkmate: 2\.\.\.Qh4#\./);
  assert.match(misses.moves[3].why, /^Qh4# was checkmate\./);
});

test('accuracy: clean play near 100, one blunder costs more than its share', () => {
  const flat = Array(21).fill(50), each = loss => Array.from({ length: 10 }, (_, i) => ({ ply: i * 2, loss: loss(i) }));
  assert.equal(accuracy(flat, each(() => 0)), 100);
  const one = accuracy(flat, each(i => (i === 5 ? 40 : 0)));
  assert.ok(one > 50 && one < 91, String(one));
  assert.equal(accuracy([50], []), null);
});

test('played like: the usual accuracy gives the real rating, better play gives more', () => {
  assert.equal(playedLike(65.4, 30, 530), 550);
  assert.ok(playedLike(90, 30, 530) > 900);
  assert.ok(playedLike(50, 30, 530) < 300);
  assert.equal(playedLike(5, 30, 530), 100);
  assert.equal(playedLike(90, 9, 530), null); // too few moves
  assert.equal(playedLike(90, 30, 0), null); // rating unknown
});
