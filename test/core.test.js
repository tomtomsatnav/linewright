import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as c from '../js/core.js';
import { OPENINGS } from '../js/openings.js';
import { samplePgn } from './sample.js';

const T = '2026-12-26';
const id = () => 'my-1';

test('days cross months, years and clock changes', () => {
  assert.equal(c.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(c.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(c.addDays('2026-03-28', 2), '2026-03-30');
  assert.equal(c.addDays('2026-10-24', 2), '2026-10-26');
});

test('clean reviews climb the intervals and stop at the longest', () => {
  let card = c.newCard(T), day = T;
  assert.equal(card.due, T);
  for (const gap of [...c.INTERVALS, c.INTERVALS.at(-1)]) {
    card = c.review(card, true, day);
    assert.equal(card.due, c.addDays(day, gap));
    day = card.due;
  }
});

test('a mistake resets the line to tomorrow', () => {
  assert.deepEqual(c.review({ box: 5, due: T, seen: 4, missed: 1 }, false, T), { box: 1, due: '2026-12-27', seen: 5, missed: 2 });
});

test('early clean practice leaves the schedule alone, early mistakes do not', () => {
  const card = { box: 3, due: '2027-01-02' };
  assert.deepEqual(c.review(card, true, T), { ...card, seen: 1, missed: 0 });
  assert.equal(c.review(card, false, T).due, '2026-12-27');
});

test('due queue holds overdue lines first and hides future ones', () => {
  const cards = { a: { due: T }, b: { due: '2026-12-27' }, c: { due: '2026-12-01' } };
  assert.deepEqual(c.dueKeys(cards, T), ['c', 'a']);
});

test('streak counts days once, continues from yesterday and breaks after a gap', () => {
  let s = c.bumpStreak({ last: '', count: 0 }, T);
  assert.equal(s.count, 1);
  assert.equal(c.bumpStreak(s, T).count, 1);
  s = c.bumpStreak(s, '2026-12-27');
  assert.equal(s.count, 2);
  assert.equal(c.liveStreak(s, '2026-12-28'), 2);
  assert.equal(c.liveStreak(s, '2026-12-29'), 0);
  assert.equal(c.bumpStreak(s, '2026-12-29').count, 1);
});

test('drill repeats each missed move until it is right first time', () => {
  const [line] = c.linesFromPgn('1. e4 e5 2. Nf3 Nc6', 'x', 'w', id);
  const d = new c.Drill(line, 'w');
  assert.equal(d.attempt('d4'), false);
  assert.equal(d.revealed, true);
  assert.equal(d.attempt('e4'), true);
  assert.equal(d.mine, false);
  d.advance();
  assert.equal(d.attempt('Nf3'), true);
  d.advance();
  assert.equal(d.repeating, true);
  assert.equal(d.move.san, 'e4');
  d.attempt('c4'); d.attempt('e4'); // missed again, so it comes round again
  assert.equal(d.done, false);
  d.attempt('e4');
  assert.equal(d.done, true);
  assert.deepEqual([...d.missed], [0]);
});

test('PGN import: comments, variations, NAGs, move glyphs and headers', () => {
  const lines = c.linesFromPgn(`[Event "Study [A]"]\n\n1. e4! {Centre [%cal Ge2e4]} e5 $1 (1... c5 {Sicilian} 2. Nf3 (2. c3)) 2. Nf3 Nc6?! *`, 'Mine', 'w', id);
  assert.deepEqual(lines.map(l => l.moves.map(m => m.san).join(' ')), ['e4 e5 Nf3 Nc6', 'e4 c5 c3', 'e4 c5 Nf3']);
  assert.equal(lines[0].moves[0].why, 'Centre');
  assert.equal(lines[2].moves[1].why, 'Sicilian');
  assert.deepEqual(lines.map(l => l.name), ['Mine 1', 'Mine 2', 'Mine 3']);
});

test('PGN import: castling, promotion, black numbering without spaces', () => {
  const [l] = c.linesFromPgn('1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.0-0', 'x', 'w', id);
  assert.equal(l.moves.at(-1).san, 'O-O');
  const [p] = c.linesFromPgn('1.a4 b5 2.axb5 a6 3.bxa6 Bb7 4.axb7 Nc6 5.bxa8=N', 'x', 'w', id);
  assert.equal(p.moves.at(-1).san, 'bxa8=N');
});

test('PGN import: clear errors', () => {
  const add = pgn => () => c.linesFromPgn(pgn, 'x', 'w', id);
  assert.throws(add('1. e4 e5 2. Ke3'), /Move 2\. "Ke3" is not legal/);
  assert.throws(add('   '), /No moves found/);
  assert.throws(add('1. e4 (1. d4'), /unclosed/);
  assert.throws(add('[FEN "8/8/8/8/8/8/8/K1k5 w - - 0 1"]\n\n1. Ka2'), /normal starting position/);
});

test('PGN file with many games: splits, finds the player on either side, skips the rest', () => {
  const file = '\uFEFF' + samplePgn.replace(/\n/g, '\r\n') + '\r\n[White "a"]\r\n[Black "b"]\r\n[Result "1-0"]\r\n\r\n1. e4 1-0\r\n';
  const { games, skipped } = c.gamesFromPgn(file, 'sampleplayer');
  assert.deepEqual(games.map(g => [g.side, g.result]), [['w', 'win'], ['w', 'loss'], ['b', 'draw']]);
  assert.equal(skipped, 1);
});

test('opening names group variations by family', () => {
  const name = slug => c.openingName({ ECOUrl: `https://www.chess.com/openings/${slug}` });
  assert.equal(name('Sicilian-Defense-Open-Najdorf-Variation-6.Be3'), 'Sicilian Defense');
  assert.equal(name('Queens-Gambit-Declined-3.Nc3-Nf6'), "Queen's Gambit");
  assert.equal(name('Queens-Pawn-Opening-Accelerated-London-System-2...Nf6'), 'London System');
  assert.equal(name('Caro-Kann-Defense'), 'Caro-Kann Defense');
  assert.equal(c.openingName({ Opening: 'Italian Game: Two Knights Defense' }), 'Italian Game');
  assert.equal(c.openingName({ ECO: 'B12' }), 'B12');
});

const find = (moves, side) => c.findDeviation({ moves, side }, c.buildBook(OPENINGS.flatMap(o => o.lines).filter(l => l.side === side)));

test('deviation: you, opponent, nobody, and transpositions', () => {
  const you = find('d4 d5 Bf4 Nf6 Nf3 e6', 'w');
  assert.deepEqual([you.by, you.ply, you.played, you.expected, you.linePly], ['you', 4, 'Nf3', ['e3'], 4]);
  assert.deepEqual(find('d4 b5 Bf4', 'w'), { by: 'opponent', ply: 1, played: 'b5' });
  assert.equal(find('d4 d5 Bf4', 'w').by, 'nobody');
  // 1.c4 c6 2.d4 is not a line, but it becomes the Slav and Black then goes wrong on move 4.
  const back = find('c4 c6 d4 d5 Nf3 Nf6 Nc3 e6', 'b');
  assert.deepEqual([back.by, back.played, back.expected], ['you', 'e6', ['dxc4']]);
});

test('time classes follow Chess.com', () => {
  assert.deepEqual(['60', '180', '300+5', '600', '900+10', '1/86400', ''].map(c.timeClass), ['bullet', 'blitz', 'blitz', 'rapid', 'rapid', 'daily', 'unknown']);
});

test('a save from the first version loads with nothing lost', async () => {
  const v1 = JSON.parse(await readFile(new URL('./saved-v1.json', import.meta.url)));
  const now = c.readProgress(v1);
  for (const k of ['cards', 'streak', 'custom', 'excluded']) assert.deepEqual(now[k], v1[k], k); // even cards for removed openings
  assert.deepEqual(now.warm, { rating: 800, seen: [] });
  assert.deepEqual(c.readProgress(JSON.parse(JSON.stringify(now))), now);
  // Every review of a line that still exists still points at a real position.
  const lines = new Map(OPENINGS.flatMap(o => o.lines).map(l => [l.id, l]));
  for (const key of Object.keys(v1.cards)) {
    const { lineId, start } = c.parseKey(key);
    if (/^(london|caro)-/.test(lineId)) assert.ok(start < lines.get(lineId).moves.length, key);
  }
});

test('backup round-trips and rejects damaged or hostile files', () => {
  const p = c.emptyProgress();
  p.settings = { user: 'me', sound: true, slav: true, paused: false };
  p.puzzles['42-4'] = { box: 1, due: T, seen: 1, missed: 1 };
  p.session = { day: T, spent: { lines: 1, blunders: 2, warmup: 3 } };
  p.history = [[100, 500]];
  p.cards['london-main:w:0'] = { box: 2, due: T };
  p.streak = { last: T, count: 4 };
  p.custom = c.linesFromPgn('1. e4 {Go} e5', 'x', 'w', id);
  p.excluded = ['london'];
  assert.deepEqual(c.readProgress(JSON.parse(JSON.stringify(p))), p);
  for (const bad of [null, {}, { ...p, version: 2 }, { ...p, puzzles: { '<b>': { box: 1, due: T } } }, { ...p, cards: { '"><img>': { box: 1, due: T } } }, { ...p, cards: { 'a:w:0': { box: 99, due: T } } },
    { ...p, custom: [{ ...p.custom[0], moves: [{ san: 'Ke2' }] }] }]) assert.throws(() => c.readProgress(bad), /not a Linewright backup/);
});
