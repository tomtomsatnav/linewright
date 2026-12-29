import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Chess } from '../vendor/chess.js';
import { OPENINGS } from '../js/openings.js';
import { posKey } from '../js/core.js';
import { stamped } from '../stamp.js';

const lines = OPENINGS.flatMap(o => o.lines);

test('London, Caro-Kann and Slav with at least eight lines each', () => {
  assert.deepEqual(OPENINGS.map(o => [o.name, o.side]), [['London System', 'w'], ['Caro-Kann Defence', 'b'], ['Slav Defence', 'b']]);
  for (const o of OPENINGS) assert.ok(o.lines.length >= 8, o.name);
  assert.equal(new Set(lines.map(l => l.id)).size, lines.length);
  assert.equal(new Set(lines.map(l => l.moves.map(m => m.san).join(' '))).size, lines.length);
});

for (const line of lines) test(`${line.opening}, ${line.name}: legal, explained, with a two sentence plan`, () => {
  const chess = new Chess();
  for (const { san, why } of line.moves) {
    assert.equal(chess.move(san).san, san); // throws if illegal
    // Dots inside "3.Nc3" and "...c5" are not sentence ends.
    assert.match(why.replace(/\d+\.(?=\S)|\.\.\./g, ''), /^[A-Z0-9a-z][^.]*\.$/, `one sentence for ${san}: ${why}`);
  }
  assert.ok(line.moves.length >= 15, 'reaches a middlegame');
  assert.equal(line.plan.replace(/\d+\.(?=\S)|\.\.\./g, '').match(/\.(?= |$)/g).length, 2, line.plan);
});

test('one reply per position for each colour, counting transpositions as the same position', () => {
  for (const side of ['w', 'b']) {
    const reply = new Map();
    for (const line of lines.filter(l => l.side === side)) {
      const chess = new Chess();
      for (const { san } of line.moves) {
        if (chess.turn() === side) {
          const at = posKey(chess.fen()), known = reply.get(at);
          assert.ok(!known || known.san === san, `${line.id} plays ${san} where ${known?.id} plays ${known?.san}`);
          reply.set(at, { san, id: line.id });
        }
        chess.move(san);
      }
    }
  }
});

test('bundled puzzles: 2,000 real Lichess positions with legal solutions', async () => {
  const puzzles = JSON.parse(await readFile(new URL('../data/puzzles.json', import.meta.url)));
  assert.equal(puzzles.length, 2000);
  assert.equal(new Set(puzzles.map(p => p[0])).size, 2000);
  const themes = Array(8).fill(0);
  for (const [id, fen, moves, rating, theme] of puzzles) {
    assert.ok(rating >= 600 && rating < 1600, id);
    themes[theme]++;
    const chess = new Chess(fen), list = moves.split(' ');
    for (const u of list) chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    assert.equal(list.length % 2, 0, `${id}: opponent first, then my moves`);
    if (theme >= 5) assert.ok(chess.isCheckmate() && list.length === (theme - 4) * 2, id);
  }
  assert.ok(themes.every(n => n >= 100), String(themes));
});

test('index.html carries the version of the current code (npm run stamp)', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(html, stamped(html));
  for (const f of ['app', 'mistakes', 'board', 'chesscom', 'core', 'openings', 'review', 'session']) assert.match(html, new RegExp(`js/${f}\\.js\\?v=\\w{10}"`));
});

test('no file has a name that ad blockers take for tracking', async () => {
  // js/analyse.js was blocked on a real iPhone, which stopped the whole app.
  const files = [await readFile(new URL('../index.html', import.meta.url), 'utf8'), await readFile(new URL('../sw.js', import.meta.url), 'utf8')].join().match(/[\w./-]+\.(js|css|json|wasm)/g);
  assert.ok(files.length > 10);
  assert.deepEqual(files.filter(f => /analy|track|metric|stat|pixel|beacon|telemetr|\bads?\b/i.test(f)), []);
});
