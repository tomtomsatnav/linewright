import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { buildBook } from '../js/core.js';
import { OPENINGS } from '../js/openings.js';
import { reviewGame, accuracy, sacrifices, comment } from '../js/review.js';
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
  assert.match(comment(w, { moves, side: 'w' }, 5).text, /Your best answer: Qxf7#\.$/);
  assert.doesNotMatch(comment(b, { moves, side: 'b' }, 5).text, /Your best answer/);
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
  assert.deepEqual(r.moves[0], { kind: 'blunder', best: 'd4', ok: ['d2d4'], why: 'Because.' });
});

test('stalemate and one-move games are handled', async () => {
  assert.equal((await review('e4', 'b')).you, null);
  const draw = 'e3 a5 Qh5 Ra6 Qxa5 h5 h4 Rah6 Qxc7 f6 Qxd7+ Kf7 Qxb7 Qd3 Qxb8 Qh7 Qxc8 Kg6 Qe6';
  assert.equal((await review(draw)).chance.at(-1), 50);
});

test('sacrifices: real ones only', () => {
  const move = moves => { const c = new Chess(); return moves.split(' ').map(m => c.move(m)).at(-1); };
  assert.equal(sacrifices(move('e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7')), true);
  assert.equal(sacrifices(move('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6')), false); // a trade
  assert.equal(sacrifices(move('e4 e5 Nf3')), false);
});

test('accuracy: clean play near 100, one blunder costs more than its share', () => {
  const flat = Array(21).fill(50), each = loss => Array.from({ length: 10 }, (_, i) => ({ ply: i * 2, loss: loss(i) }));
  assert.equal(accuracy(flat, each(() => 0)), 100);
  const one = accuracy(flat, each(i => (i === 5 ? 40 : 0)));
  assert.ok(one > 50 && one < 91, String(one));
  assert.equal(accuracy([50], []), null);
});
