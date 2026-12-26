import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { OPENINGS } from '../js/openings.js';
import { posKey } from '../js/core.js';

test('the six starter openings each have at least four lines', () => {
  assert.deepEqual(OPENINGS.map(o => o.name), ['Italian Game', 'London System', "Queen's Gambit", 'Caro-Kann Defence', 'Sicilian Defence', "King's Indian Defence"]);
  for (const o of OPENINGS) assert.ok(o.lines.length >= 4, o.name);
  const ids = OPENINGS.flatMap(o => o.lines.map(l => l.id));
  assert.equal(new Set(ids).size, ids.length);
});

for (const o of OPENINGS) {
  const trained = new Map();
  for (const line of o.lines) {
    test(`${o.name}, ${line.name}: legal, explained and consistent`, () => {
      const chess = new Chess();
      for (const [i, { san, why }] of line.moves.entries()) {
        const at = posKey(chess.fen());
        if (chess.turn() === o.side) {
          assert.equal(trained.get(at) ?? san, san, `two different answers for one position at half-move ${i}`);
          trained.set(at, san);
        }
        assert.equal(chess.move(san).san, san); // throws if illegal
        assert.match(why, /^[A-Z][^.]*(\.\.\.[^.]*)*\.$/, `one sentence for ${san}: ${why}`);
      }
    });
  }
}
