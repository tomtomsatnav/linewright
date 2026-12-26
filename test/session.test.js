import test from 'node:test';
import assert from 'node:assert/strict';
import * as s from '../js/session.js';
import { emptyProgress, newCard, addDays, cardKey, review } from '../js/core.js';
import { OPENINGS } from '../js/openings.js';

const T = '2026-12-26', MIN = 60000;
const all = { lines: true, blunders: true };

test('a session is 5 minutes of lines, 10 of blunders and 10 of warm-up', () => {
  let x = s.sessionFor(null, T);
  const order = [];
  for (let step; (step = s.nextStep(x, all)) !== 'done';) { order.push(step); x = s.spend(x, step, MIN); }
  const count = k => order.filter(o => o === k).length;
  assert.deepEqual([count('lines'), count('blunders'), count('warmup')], [5, 10, 10]);
  assert.equal(order.join(), [...order].sort((a, b) => ['lines', 'blunders', 'warmup'].indexOf(a) - ['lines', 'blunders', 'warmup'].indexOf(b)).join());
});

test('gaps are filled with warm-up, still 25 minutes in total', () => {
  let x = s.sessionFor(null, T), warm = 0, n = 0;
  for (let step; (step = s.nextStep(x, { lines: n < 2, blunders: false })) !== 'done'; n++) { if (step === 'warmup') warm++; x = s.spend(x, step, MIN); }
  assert.deepEqual([n, warm], [25, 23]);
});

test('an idle phone counts for three minutes at most, and a new day starts again', () => {
  const x = s.spend(s.sessionFor(null, T), 'warmup', 60 * MIN);
  assert.equal(s.spentAll(x), 3 * MIN);
  assert.equal(s.sessionFor(x, T), x);
  assert.equal(s.spentAll(s.sessionFor(x, addDays(T, 1))), 0);
});

test('at most four new lines a week, London and Caro-Kann first', () => {
  const p = emptyProgress(), learned = [];
  for (let day = T, i = 0; i < 14; day = addDays(day, 1), i++) for (let l; (l = s.nextNewLine(p, OPENINGS, day));) { p.cards[cardKey(l.id, l.side)] = newCard(day); learned.push([i, l.opening]); }
  assert.deepEqual(learned.map(l => l[0]), [0, 0, 0, 0, 7, 7, 7, 7]);
  assert.ok(learned.every(l => l[1] === 'London System'));
  const old = emptyProgress();
  old.cards['london-main:w:0'] = { box: 3, due: T }; // from before the weekly limit existed
  assert.equal(s.newLeft(old, T), 4);
});

test('the Slav is locked below 1000 rapid, opens at 1000, and can be opened by hand', () => {
  const p = emptyProgress();
  for (const l of OPENINGS.slice(0, 2).flatMap(o => o.lines)) p.cards[cardKey(l.id, l.side)] = { box: 1, due: T };
  p.history = [[1, 527], [2, 999]];
  assert.equal(s.nextNewLine(p, OPENINGS, T), null);
  p.settings.slav = true;
  assert.equal(s.nextNewLine(p, OPENINGS, T).id, 'slav-main');
  p.settings.slav = false;
  p.history.push([3, 1000], [4, 980]); // stays open after a dip
  assert.equal(s.nextNewLine(p, OPENINGS, T).id, 'slav-main');
});

test('warm-up difficulty settles where I solve 80-85%', () => {
  // A solver whose chance falls with difficulty: 82.5% at 950.
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const chance = r => 1 / (1 + 10 ** ((r - 950 - 269) / 400));
  let rating = 800, right = 0, sum = 0;
  for (let i = 0; i < 6000; i++) {
    const ok = random() < chance(rating);
    rating = s.warmStep(rating, ok);
    if (i >= 1000) { right += ok; sum += rating; }
  }
  assert.ok(right / 5000 > 0.8 && right / 5000 < 0.85, `${right / 5000}`);
  assert.ok(Math.abs(sum / 5000 - 950) < 60, `${sum / 5000}`);
  assert.equal(s.warmStep(600, false), 600);
  assert.equal(s.warmStep(1600, true), 1600);
});

test('warm-up picks unseen puzzles near my level and starts over when all are seen', () => {
  const puzzles = Array.from({ length: 100 }, (_, i) => [`p${i}`, '', '', 600 + i * 10, 0]);
  const pick = s.pickWarmup(puzzles, { rating: 800, seen: ['p20'] }, () => 0);
  assert.ok(pick[0] !== 'p20' && Math.abs(pick[3] - 800) <= 10);
  assert.ok(s.pickWarmup(puzzles, { rating: 800, seen: puzzles.map(p => p[0]) }));
});

test('mistakes: due reviews first, then new ones from the newest game, on the usual schedule', () => {
  const done = { games: { a: { end: 1, mistakes: [{ id: 'a-1' }, { id: 'a-3' }] }, b: { end: 2, mistakes: [{ id: 'b-1' }, { id: 'b-2' }] } } };
  const cards = { 'a-1': { box: 1, due: T }, 'b-1': { box: 2, due: addDays(T, 1) } };
  assert.deepEqual(s.dueMistakes(done, cards, T).map(m => m.id), ['a-1', 'b-2', 'a-3']);
  assert.equal(review(undefined, true, T).due, addDays(T, 1));
  assert.equal(review(review(undefined, true, T), true, addDays(T, 1)).due, addDays(T, 4));
  assert.equal(review(undefined, false, T).due, addDays(T, 1));
});

test('stop after two rapid losses in a row today', () => {
  const at = h => new Date(2026, 11, 26, h).getTime() / 1000;
  const g = (h, result, kind = 'rapid') => ({ end: at(h), result, class: kind });
  assert.equal(s.shouldStop([g(9, 'loss'), g(10, 'loss')], T), true);
  assert.equal(s.shouldStop([g(9, 'loss'), g(10, 'loss'), g(11, 'win')], T), false);
  assert.equal(s.shouldStop([g(9, 'loss'), g(10, 'win'), g(11, 'loss')], T), false);
  assert.equal(s.shouldStop([g(9, 'loss'), g(10, 'loss', 'blitz')], T), false);
  assert.equal(s.shouldStop([g(-3, 'loss'), g(10, 'loss')], T), false); // one was yesterday
  assert.equal(s.shouldStop([], T), false);
});

test('weakest lines rank by how often I miss them, and old cards still count', () => {
  const [a, b, x] = OPENINGS[0].lines, key = l => cardKey(l.id, l.side);
  const cards = { [key(a)]: { box: 1, due: T }, [key(b)]: { box: 2, due: T, seen: 4, missed: 3 }, [key(x)]: { box: 5, due: T, seen: 5, missed: 0 } };
  assert.deepEqual(s.weakest(cards, OPENINGS[0].lines).map(w => w.line.id), [b.id, a.id]);
});
